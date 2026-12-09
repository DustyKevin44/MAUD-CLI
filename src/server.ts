import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { auditToolCall, type AuditorResult, type RollingResult, type ToolCall } from "./audit.ts";

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ENV_PATH = path.join(ROOT_DIR, ".env");
if (existsSync(ENV_PATH) && typeof process.loadEnvFile === "function") {
  try { process.loadEnvFile(ENV_PATH); } catch { /* ignore malformed .env */ }
}

const ROLLING_PATH = path.join(ROOT_DIR, "rollingstate.js");
if (!existsSync(ROLLING_PATH)) {
  console.error("Missing rollingstate.js. Run `npm run rollingstate` first.");
  process.exit(1);
}
const { evaluateAndTrack } = (await import("../rollingstate.js")) as {
  evaluateAndTrack: (toolCall: ToolCall, state: Record<string, unknown>) => RollingResult;
};

const PORT = Number(process.env.PORT) || 4317;
const HOST = "127.0.0.1";
const STATE_PATH = path.join(ROOT_DIR, ".maud-state.json");
const AUDIT_LOG_PATH = path.join(ROOT_DIR, ".maud-audit.jsonl");

function loadState(): Record<string, unknown> {
  if (!existsSync(STATE_PATH)) return {};
  try { return JSON.parse(readFileSync(STATE_PATH, "utf8")) as Record<string, unknown>; } catch { return {}; }
}

function saveState(state: Record<string, unknown>): void {
  writeFileSync(STATE_PATH, JSON.stringify(state, null, 2), "utf8");
}

function stripMcpPrefix(name: string): string {
  const m = /^mcp__.+?__(.+)$/.exec(name) || /^mcp_[^_]+_(.+)$/.exec(name);
  return m ? m[1] : name;
}

function normalizeIncomingPayload(body: Record<string, any>): ToolCall {
  let rawToolName = String(body?.toolCall?.name || body?.tool_name || body?.toolName || "unknown_tool");
  let toolInput = (body?.toolCall?.args || body?.tool_input || body?.toolInput || {}) as Record<string, unknown>;
  if (typeof toolInput !== "object" || toolInput === null || Array.isArray(toolInput)) toolInput = {};

  if (rawToolName === "call_mcp_tool" && (toolInput.ToolName || toolInput.tool_name)) {
    rawToolName = String(toolInput.ToolName || toolInput.tool_name);
    const inner = toolInput.Arguments || toolInput.arguments;
    toolInput = inner && typeof inner === "object" && !Array.isArray(inner) ? (inner as Record<string, unknown>) : toolInput;
  }

  return {
    rawToolName,
    normalizedTool: stripMcpPrefix(rawToolName),
    toolInput,
    actor: String(body?.actor || body?.agent_id || body?.agent_type || "agent"),
    sessionId: String(body?.conversationId || body?.session_id || "local"),
    timestamp: new Date().toISOString(),
  };
}

function readJsonBody(req: http.IncomingMessage): Promise<Record<string, any>> {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => {
      data += chunk;
      if (data.length > 1_000_000) {
        req.destroy();
        reject(new Error("Payload too large"));
      }
    });
    req.on("end", () => {
      try { resolve(data.trim() ? JSON.parse(data) : {}); } catch { reject(new Error("Invalid JSON")); }
    });
    req.on("error", reject);
  });
}

function wrapText(text: string, width: number): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if (line && line.length + 1 + w.length > width) {
      lines.push(line);
      line = w;
    } else {
      line = line ? `${line} ${w}` : w;
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

function printAuditTable(toolCall: ToolCall, verdict: string, auditors: AuditorResult[], flags: string[]): void {
  const flagNote = flags.length ? `  (flags: ${flags.join(", ")})` : "";
  console.log(`\n[${toolCall.timestamp.slice(11, 19)}] ${verdict.toUpperCase()}  ${toolCall.normalizedTool}${flagNote}`);
  console.log(`${"Agent".padEnd(11)}  ${"Verdict".padEnd(8)}  Reason`);
  console.log(`${"-".repeat(11)}  ${"-".repeat(8)}  ${"-".repeat(72)}`);
  for (const a of auditors) {
    const detail = a.ruleCited ? `${a.ruleCited} — ${a.reason}` : a.reason || "ok";
    const lines = wrapText(detail, 72);
    console.log(`${a.id.padEnd(11)}  ${a.verdict.padEnd(8)}  ${lines[0]}`);
    for (let i = 1; i < lines.length; i++) {
      console.log(`${" ".repeat(23)}${lines[i]}`);
    }
  }
}

export function startServer(): http.Server {
  let auditQueue: Promise<void> = Promise.resolve();

  const server = http.createServer(async (req, res) => {
    const pathname = new URL(req.url || "/", "http://127.0.0.1").pathname;
    if (req.method === "GET" && pathname === "/health") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end('{"ok":true}');
      return;
    }

    if (req.method !== "POST" || pathname !== "/pretooluse") {
      res.writeHead(404, { "Content-Type": "application/json" });
      res.end('{"error":"Not found"}');
      return;
    }

    try {
      const body = await readJsonBody(req);
      const toolCall = normalizeIncomingPayload(body);
      const runAudit = async () => {
        const rolling = evaluateAndTrack(toolCall, loadState());
        const result = await auditToolCall(toolCall, rolling);

        if (result.verdict === "accepted") {
          saveState(rolling.nextState);
        }
        return { rolling, result };
      };
      const queued = auditQueue.then(runAudit);
      auditQueue = queued.then(() => {}, () => {});
      const { rolling, result } = await queued;

      const responseBody = {
        verdict: result.verdict,
        reason: result.reason,
        auditors: Object.fromEntries(
          result.auditors.map((a) => [a.id, { verdict: a.verdict, rule: a.ruleCited, reason: a.reason, mode: a.mode }]),
        ),
        flags: rolling.flags.map((f) => f.code),
      };
      appendFileSync(
        AUDIT_LOG_PATH,
        `${JSON.stringify({ ts: toolCall.timestamp, verdict: result.verdict, sessionId: toolCall.sessionId, actor: toolCall.actor, tool: toolCall.normalizedTool, ...responseBody })}\n`,
        "utf8",
      );
      const serialized = JSON.stringify(responseBody);
      printAuditTable(toolCall, result.verdict, result.auditors, responseBody.flags);

      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(serialized);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!res.headersSent && !res.destroyed) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: msg }));
      }
    }
  });

  return server.listen(PORT, HOST, () => {
    console.log(`Listening on port:${PORT}`);
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  startServer();
}

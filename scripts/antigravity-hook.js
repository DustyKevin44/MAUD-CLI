import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envPath = path.join(rootDir, ".env");
if (existsSync(envPath) && typeof process.loadEnvFile === "function") {
  try { process.loadEnvFile(envPath); } catch { /* ignore malformed .env */ }
}

const PORT = Number(process.env.PORT) || 4317;
const isClaude = process.argv.includes("--claude");

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8");
}

function out(decision, reason) {
  const payload = isClaude
    ? {
        hookSpecificOutput: {
          hookEventName: "PreToolUse",
          permissionDecision: decision === "force_ask" ? "ask" : decision,
          ...(reason ? { permissionDecisionReason: reason } : {}),
        },
      }
    : { decision, ...(reason ? { reason } : {}) };
  process.stdout.write(`${JSON.stringify(payload)}\n`);
  process.exit(0);
}

try {
  const raw = await readStdin();
  const res = await fetch(`http://127.0.0.1:${PORT}/pretooluse`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: raw.trim() || "{}",
    signal: AbortSignal.timeout(25000),
  });
  if (!res.ok) {
    out("force_ask", `MAUD local daemon returned HTTP ${res.status}`);
  }
  const data = await res.json();
  const reason = typeof data.reason === "string" ? data.reason.slice(0, 300) : "MAUD oversight check";

  if (data.verdict === "accepted") out("allow");
  if (data.verdict === "rejected") out("deny", reason);
  if (data.verdict === "paused") out("force_ask", reason);
  out("force_ask", "MAUD returned unknown verdict");
} catch {
  out("force_ask", "MAUD local daemon unreachable");
}

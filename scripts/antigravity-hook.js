import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envPath = path.join(rootDir, ".env");
if (existsSync(envPath) && typeof process.loadEnvFile === "function") {
  try { process.loadEnvFile(envPath); } catch { /* ignore malformed .env */ }
}

const PORT = Number(process.env.PORT) || 4317;

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8");
}

function out(obj) {
  process.stdout.write(`${JSON.stringify(obj)}\n`);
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
    out({ decision: "force_ask", reason: `MAUD local daemon returned HTTP ${res.status}` });
  }
  const data = await res.json();
  const reason = typeof data.reason === "string" ? data.reason.slice(0, 300) : "MAUD oversight check";

  if (data.verdict === "accepted") out({ decision: "allow" });
  if (data.verdict === "rejected") out({ decision: "deny", reason });
  if (data.verdict === "paused") out({ decision: "force_ask", reason });
  out({ decision: "force_ask", reason: "MAUD returned unknown verdict" });
} catch {
  out({ decision: "force_ask", reason: "MAUD local daemon unreachable" });
}

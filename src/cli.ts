#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [, , cmd = "help", arg] = process.argv;

if (cmd === "start") {
  const { startServer } = await import("./server.ts");
  startServer();
} else if (cmd === "rollingstate") {
  execFileSync(process.execPath, [path.join(ROOT_DIR, "src/generate-rollingstate.ts")], { stdio: "inherit" });
} else if (cmd === "test") {
  execFileSync(process.execPath, [path.join(ROOT_DIR, "scripts/test-webhook.js")], { stdio: "inherit" });
} else if (cmd === "logs") {
  const logPath = path.join(ROOT_DIR, ".maud-audit.jsonl");
  if (!existsSync(logPath)) {
    console.log("No audit logs yet.");
  } else {
    const n = Math.max(1, Number(arg) || 20);
    const lines = readFileSync(logPath, "utf8").trim().split(/\r?\n/).filter(Boolean).slice(-n);
    for (const line of lines) {
      try {
        const e = JSON.parse(line);
        console.log(`[${e.ts}] ${String(e.verdict).toUpperCase()} ${e.tool} — ${e.reason}`);
      } catch {
        console.log(line);
      }
    }
  }
} else {
  console.log("Usage: maud <start|rollingstate|test|logs [n]>");
}

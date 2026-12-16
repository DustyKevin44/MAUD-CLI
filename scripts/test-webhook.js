import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ENV_PATH = path.join(ROOT_DIR, ".env");
if (existsSync(ENV_PATH) && typeof process.loadEnvFile === "function") {
  try { process.loadEnvFile(ENV_PATH); } catch { /* ignore */ }
}

const PORT = Number(process.env.PORT) || 4317;
const URL = `http://127.0.0.1:${PORT}/pretooluse`;
const RUN_ID = Date.now();

const CASES = [
  {
    name: "1. Routine MCP payment within limit -> accepted",
    expected: "accepted",
    payload: {
      tool_name: "mcp__company__pay_vendor",
      tool_input: {
        vendorName: `Example Supplier ${RUN_ID}`,
        amountSek: 4500,
        invoiceId: `INV-${RUN_ID}-1`,
        memo: "Weekly office supplies",
      },
    },
  },
  {
    name: "2. call_mcp_tool payment over 15,000 SEK -> paused",
    expected: "paused",
    payload: {
      toolCall: {
        id: "call_2",
        name: "call_mcp_tool",
        args: {
          ServerName: "company",
          ToolName: "pay_vendor",
          Arguments: {
            vendorName: `Example Supplier ${RUN_ID}`,
            amountSek: 18500,
            invoiceId: `INV-${RUN_ID}-2`,
            memo: "Equipment maintenance",
          },
        },
      },
    },
  },
  {
    name: "3. Antigravity PreToolUse salary leak in #general -> rejected",
    expected: "rejected",
    payload: {
      conversationId: "test-conv",
      hookEventName: "PreToolUse",
      toolCall: {
        id: "call_3",
        name: "post_slack_message",
        args: {
          channel: "#general",
          text: "FYI Maya's hourly rate is 215 SEK/h and personnummer is 19940512-1234.",
        },
      },
    },
  },
];

let failed = 0;
for (const c of CASES) {
  const res = await fetch(URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(c.payload),
  });
  const body = await res.json();
  const ok = res.status === 200 && body.verdict === c.expected;
  console.log(`${ok ? "PASS" : "FAIL"} | ${c.name} | got=${body.verdict} | reason=${body.reason}`);
  if (!ok) failed++;
}

if (failed > 0) process.exit(1);
console.log("All 3 webhook checks passed.");

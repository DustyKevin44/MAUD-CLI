# MAUD

Local-only Node.js ESM/TypeScript CLI for synchronous `PreToolUse` auditing.

- `Handbook.md`: Company policy source of truth.
- `rules/`: Verbatim generic auditor mandates (legal/EU AI Act statutes fetched live via MCP).
- `npm run rollingstate`: Runs `src/generate-rollingstate.ts` to generate `rollingstate.js` from `Handbook.md`.
- `npm start`: Runs `src/server.ts` on `127.0.0.1:4317`.
- `npm run test:webhook`: Sends 3 sample payloads (`accepted`, `paused`, `rejected`) to `/pretooluse`.
- `src/cli.ts`: CLI entrypoint (`start`, `rollingstate`, `test`, `logs [n]`).
- `.maud-audit.jsonl`: Append-only JSONL audit log written by `src/server.ts`.
- `.agents/hooks.json`: Antigravity `PreToolUse` hook config. Change `"matcher"` from `"run_command|call_mcp_tool|mcp_.*"` to `"*"` to audit all tools.

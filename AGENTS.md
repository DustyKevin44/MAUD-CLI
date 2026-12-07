# MAUD

Local-only Node.js ESM/TypeScript CLI for synchronous `PreToolUse` auditing.

- `Handbook.md`: Company policy source of truth.
- `rules/`: Verbatim auditor mandates and legal/EU AI Act trigger indexes (`handbook-auditor.md`, `swedish-law.md`, `eu-ai-act.md`).
- `npm run rollingstate`: Runs `src/generate-rollingstate.ts` to generate `rollingstate.js` from `Handbook.md`.
- `npm start`: Runs `src/server.ts` on `127.0.0.1:4317`.
- `npm run test:webhook`: Sends 3 sample payloads (`accepted`, `paused`, `rejected`) to `/pretooluse`.
- `.agents/hooks.json`: Antigravity `PreToolUse` hook config. Change `"matcher"` from `"run_command|call_mcp_tool|mcp_.*"` to `"*"` to audit all tools.

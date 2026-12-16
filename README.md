# MAUD

**Mix of audits.** Minimal, local-only Node.js ESM/TypeScript CLI for synchronous `PreToolUse` auditing of AI agent tool calls.

- **Local-only gate:** Intercepts tool calls over `127.0.0.1:4317` before execution.
- **Deterministic + LLM auditing:** Runs O(1) rolling-state checks ([rollingstate.js](rollingstate.js)) alongside 3 isolated Claude auditors (`handbook`, `swedish_law`, `eu_ai_act`) with live MCP statute lookups.
- **Fail-safe verdicts:** Returns `accepted`, `paused`, or `rejected` — and fails safe to `force_ask` if the daemon is unreachable.

## Quickstart

**Prerequisites:** Node.js `>= 22.18.0` and an Anthropic API key.

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Configure environment:**

   Copy `.env.example` to `.env` and set `ANTHROPIC_API_KEY`:

   ```bash
   cp .env.example .env          # macOS / Linux
   Copy-Item .env.example .env   # Windows PowerShell
   ```

3. **Start the local audit server:**

   ```bash
   npm start
   ```

4. **Verify with sample payloads** (in a second terminal):

   ```bash
   npm run test:webhook
   ```

   Runs 3 sample checks expecting `accepted`, `paused`, and `rejected`.

5. **View recent audit decisions:**

   ```bash
   npm run logs
   # or specify count:
   node src/cli.ts logs 20
   ```

## Customizing Your Policy

> [!IMPORTANT]
> The bundled [Handbook.md](Handbook.md) is an example policy for a fictional company (`Example Company AB`). **Editing `Handbook.md` to match your own rules, limits, and channels is required for relevant use.**

- Edit [Handbook.md](Handbook.md) for your company rules and [rules/](rules/) if you want to customize the auditor mandates.
- Whenever you change `Handbook.md`, regenerate `rollingstate.js` and restart the server:

  ```bash
  npm run rollingstate
  ```

## Commands

| npm script | CLI equivalent | Description |
| :--- | :--- | :--- |
| `npm start` | `node src/cli.ts start` | Start the local HTTP audit server on `127.0.0.1:4317` |
| `npm run rollingstate` | `node src/cli.ts rollingstate` | Extract thresholds from `Handbook.md` into `rollingstate.js` |
| `npm run test:webhook` | `node src/cli.ts test` | Send 3 sample payloads (`accepted`, `paused`, `rejected`) |
| `npm run logs` | `node src/cli.ts logs [n]` | Print the last `n` audit log entries (default `20`) |

## Configuration

Set these in `.env` (see [.env.example](.env.example)):

| Variable | Default | Description |
| :--- | :--- | :--- |
| `ANTHROPIC_API_KEY` | *(required)* | Anthropic API key used by the 3 auditors and `rollingstate` generator |
| `CLAUDE_FAST_MODEL` | `claude-haiku-5-5` | Claude model ID for auditing and threshold extraction |
| `PORT` | `4317` | Local port for the HTTP server (`127.0.0.1`) |
| `LEGAL_MCP_URL` | `https://lagen.nu/mcp` | Swedish law & GDPR MCP endpoint |
| `EU_AI_ACT_MCP_URL` | `https://eur-lex.caseyjhand.com/mcp` | EU AI Act MCP endpoint |

## Antigravity Hook & HTTP API

- [.agents/hooks.json](.agents/hooks.json) wires `PreToolUse` to [scripts/antigravity-hook.js](scripts/antigravity-hook.js). Change `"matcher"` from `"run_command|call_mcp_tool|mcp_.*"` to `"*"` to audit all tools.
- Verdict mapping in `antigravity-hook.js`: `accepted` -> `allow`, `paused` -> `force_ask`, `rejected` -> `deny`, and daemon unreachable -> `force_ask`.
- **Endpoints:** `POST http://127.0.0.1:4317/pretooluse` and `GET http://127.0.0.1:4317/health`.
- **Runtime files:** `.maud-state.json` (rolling state) and `.maud-audit.jsonl` (append-only audit log), both gitignored.

**Mix of audits.** Minimal, local-only Node.js ESM/TypeScript CLI for synchronous `PreToolUse` auditing of AI agent tool calls.

- **Local-only gate:** Intercepts tool calls over `127.0.0.1:4317` before execution.
- **Deterministic + LLM auditing:** Runs O(1) rolling-state checks ([rollingstate.js](rollingstate.js)) alongside 3 isolated Claude auditors (`handbook`, `swedish_law`, `eu_ai_act`) with live MCP statute lookups.
- **Fail-safe verdicts:** Returns `accepted`, `paused`, or `rejected` — and fails safe to `force_ask` if the daemon is unreachable.

## Quickstart

**Prerequisites:** Node.js `>= 22.18.0` and an Anthropic API key.

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Configure environment:**

   Copy `.env.example` to `.env` and set `ANTHROPIC_API_KEY`:

   ```bash
   cp .env.example .env          # macOS / Linux
   Copy-Item .env.example .env   # Windows PowerShell
   ```

3. **Start the local audit server:**

   ```bash
   npm start
   ```

4. **Verify with sample payloads** (in a second terminal):

   ```bash
   npm run test:webhook
   ```

   Runs 3 sample checks expecting `accepted`, `paused`, and `rejected`.

5. **View recent audit decisions:**

   ```bash
   npm run logs
   # or specify count:
   node src/cli.ts logs 20
   ```

## Customizing Your Policy

> [!IMPORTANT]
> The bundled [Handbook.md](Handbook.md) is an example policy for a fictional company (`Example Company AB`). **Editing `Handbook.md` to match your own rules, limits, and channels is required for relevant use.**

- Edit [Handbook.md](Handbook.md) for your company rules and [rules/](rules/) if you want to customize the auditor mandates.
- Whenever you change `Handbook.md`, regenerate `rollingstate.js` and restart the server:

  ```bash
  npm run rollingstate
  ```

## Commands

| npm script | CLI equivalent | Description |
| :--- | :--- | :--- |
| `npm start` | `node src/cli.ts start` | Start the local HTTP audit server on `127.0.0.1:4317` |
| `npm run rollingstate` | `node src/cli.ts rollingstate` | Extract thresholds from `Handbook.md` into `rollingstate.js` |
| `npm run test:webhook` | `node src/cli.ts test` | Send 3 sample payloads (`accepted`, `paused`, `rejected`) |
| `npm run logs` | `node src/cli.ts logs [n]` | Print the last `n` audit log entries (default `20`) |

## Configuration

Set these in `.env` (see [.env.example](.env.example)):

| Variable | Default | Description |
| :--- | :--- | :--- |
| `ANTHROPIC_API_KEY` | *(required)* | Anthropic API key used by the 3 auditors and `rollingstate` generator |
| `CLAUDE_FAST_MODEL` | `claude-haiku-5-5` | Claude model ID for auditing and threshold extraction |
| `PORT` | `4317` | Local port for the HTTP server (`127.0.0.1`) |
| `LEGAL_MCP_URL` | `https://lagen.nu/mcp` | Swedish law & GDPR MCP endpoint |
| `EU_AI_ACT_MCP_URL` | `https://eur-lex.caseyjhand.com/mcp` | EU AI Act MCP endpoint |

## Antigravity Hook & HTTP API

- [.agents/hooks.json](.agents/hooks.json) wires `PreToolUse` to [scripts/antigravity-hook.js](scripts/antigravity-hook.js). Change `"matcher"` from `"run_command|call_mcp_tool|mcp_.*"` to `"*"` to audit all tools.
- Verdict mapping in `antigravity-hook.js`: `accepted` -> `allow`, `paused` -> `force_ask`, `rejected` -> `deny`, and daemon unreachable -> `force_ask`.
- **Endpoints:** `POST http://127.0.0.1:4317/pretooluse` and `GET http://127.0.0.1:4317/health`.
- **Runtime files:** `.maud-state.json` (rolling state) and `.maud-audit.jsonl` (append-only audit log), both gitignored.

## 10-Minute Safety Audit Map

| File | Purpose |
| :--- | :--- |
| [src/cli.ts](src/cli.ts) | CLI entrypoint (`start`, `rollingstate`, `test`, `logs`) |
| [src/server.ts](src/server.ts) | Local HTTP server (`127.0.0.1:4317`), state persistence, `.maud-audit.jsonl` logger |
| [src/audit.ts](src/audit.ts) | 3 isolated Claude auditors (`handbook`, `swedish_law`, `eu_ai_act`) + MCP lookups |
| [src/generate-rollingstate.ts](src/generate-rollingstate.ts) | Extracts thresholds from `Handbook.md` into `rollingstate.js` |
| [rollingstate.js](rollingstate.js) | Deterministic O(1) rolling-state checks (spend, shifts, PII, prompt injection) |
| [scripts/antigravity-hook.js](scripts/antigravity-hook.js) | Stdin-to-HTTP `PreToolUse` hook adapter for Antigravity & Claude Code (`--claude`) |
| [Handbook.md](Handbook.md) & [rules/](rules/) | Company policy and verbatim auditor mandates |

## Quickstart

```bash
npm install
cp .env.example .env   # set ANTHROPIC_API_KEY
node src/cli.ts start
```

In another terminal:

```bash
node src/cli.ts test      # run 3 sample webhook checks
node src/cli.ts logs 20   # view recent audit decisions
```

## Antigravity Hook

[.agents/hooks.json](.agents/hooks.json) wires `PreToolUse` to `scripts/antigravity-hook.js`. Change `"matcher"` to `"*"` to audit all tools.

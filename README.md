# MAUD
Mix of audits.
Minimal local Node.js ESM/TypeScript CLI for synchronous `PreToolUse` auditing of AI agent tool calls.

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

Requires Node >= 22.18.0. State and audit logs stay local; auditing calls the Anthropic API and the configured legal MCP endpoints.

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

## Hooks

### Antigravity

[.agents/hooks.json](.agents/hooks.json) wires `PreToolUse` to `scripts/antigravity-hook.js`. Change `"matcher"` to `"*"` to audit all tools.

### Claude Code

Add a `PreToolUse` entry to `.claude/settings.json` (or `~/.claude/settings.json`) using `--claude` (use `"matcher": "*"` or `""` to audit all tools, or `node scripts/antigravity-hook.js --claude` inside this repo):

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash|mcp__.*",
        "hooks": [
          {
            "type": "command",
            "command": "node /path/to/MAUD-CLI/scripts/antigravity-hook.js --claude",
            "timeout": 30
          }
        ]
      }
    ]
  }
}
```

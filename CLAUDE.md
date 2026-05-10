# Claude Project Guide

Token Tracker is a local desktop app for tracking Claude Code and Codex token usage from local JSONL logs.

Use this file as Claude's root orientation. Detailed project context lives under `.claude/context/`.

## Important Context

- `.claude/context/project.md` explains the app architecture and product goals.
- `.claude/context/engineering-rules.md` defines implementation standards.
- `.claude/context/privacy-and-security.md` defines local-first safety expectations.
- `.claude/commands/` contains repeatable maintenance workflows.
- `.claude/agents/` contains focused reviewer roles.

## Core Rules

- Local-first is the product. Do not add telemetry, analytics, cloud sync, or network upload behavior without explicit user approval and docs updates.
- Treat local logs as sensitive. They may contain paths, prompts, branch names, command output, and project names.
- Keep source parsing best-effort and resilient.
- Keep Electron main/preload/renderer boundaries clear.
- Do not commit generated builds, dependencies, local settings, or real usage logs.

## Checks

```powershell
npm run check
node --check src/main.js
node --check src/preload.js
node --check src/usage-reader.js
node --check src/renderer/renderer.js
```

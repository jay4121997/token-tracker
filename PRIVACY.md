# Privacy

Token Tracker is local-first.

## What the app reads

The app reads JSONL usage/session files from folders configured in Settings. By default, those are:

- `%USERPROFILE%\.claude\projects`
- `%USERPROFILE%\.codex\sessions`

The parser extracts usage counts and limited session metadata when available, such as:

- token counts
- model names
- session timestamps
- local file paths
- working directory names
- branch names
- tool, hook, plugin, and MCP signal names

## What the app does not do

Token Tracker does not:

- send logs to a server
- require cloud authentication
- require OpenAI, Anthropic, Claude, or Codex API keys
- include analytics or telemetry
- upload prompts, completions, transcripts, or project files

## Local settings

Settings are stored by Electron in the app user data folder on your computer. The settings file contains source folder paths, enabled sources, refresh interval, and default dashboard range.

## Sensitive information

Local logs can include sensitive project names, paths, prompts, command output, or other context depending on what the upstream tools store. Token Tracker aims to display summary usage, but users should still treat screenshots and bug reports as potentially sensitive.

Before posting screenshots or issue details publicly, check for:

- full local paths
- private repository or customer names
- branch names
- prompt or command snippets
- plugin or MCP server names that reveal internal systems

## Network access

The application code does not intentionally perform network requests. Development tooling such as `npm install` and Electron Builder may access package registries or download build dependencies while developing or packaging the app.

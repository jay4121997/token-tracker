# Engineering Rules

- Keep the app local-first and simple.
- Do not introduce a web server for the desktop app unless explicitly requested.
- Do not add telemetry or network upload behavior.
- Keep direct filesystem and native dialog behavior in `src/main.js`.
- Keep `src/preload.js` as a narrow API surface.
- Keep parser changes resilient to missing, malformed, and evolving log records.
- Do not commit generated artifacts or local data.
- Prefer clear source-specific parser helpers over broad fragile matching.
- Keep UI desktop-like and polished: no unnecessary text selection, no broken graphs, no web landing-page feel.

## Before Completion

Run relevant checks and report any that could not be run.

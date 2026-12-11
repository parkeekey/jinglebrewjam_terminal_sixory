# Mandatory Diagnostic & File Inspection Protocol

## Rule 1: Always Use the Project Aid Script (NEVER Raw Build/Type Commands)
- **NEVER** run raw `npx tsc`, `npm run build`, `npm run lint`, or `python -m py_compile` directly.
- **ALWAYS** run:
  `powershell -ExecutionPolicy Bypass -File "C:\Users\wwwpa\Downloads\AI brain\aid.ps1" -Agent`
- To run a full build check, append `-Build`:
  `powershell -ExecutionPolicy Bypass -File "C:\Users\wwwpa\Downloads\AI brain\aid.ps1" -Agent -Build`

## Rule 2: Slice Large Files Instead of Full Reads
- Before reading any file over 120 lines, inspect targeted line ranges (max 100 lines per call) using:
  `powershell -ExecutionPolicy Bypass -File "C:\Users\wwwpa\Downloads\AI brain\aid.ps1" -Agent -File "<relative-path>" -Lines "<start>-<end>"`

## Rule 3: Post-Edit Verification Loop
- After editing any code file, you **MUST** run `aid.ps1 -Agent` before finishing your turn.
- If `aid.ps1 -Agent` reports an error, fix ONLY the flagged line range and re-run `aid.ps1 -Agent` until it outputs `[OK]`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

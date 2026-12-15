# AGENTS.md

Guidance for AI coding agents working in this repository. This file is the entry
point; detailed, structured context lives in [`agents/`](./agents/README.md).

## What this is

A lightweight, personal job-application tracker deployed to Cloudflare Workers.

| Layer    | Tech                                                    |
| -------- | ------------------------------------------------------- |
| Backend  | Hono 4.x on Cloudflare Workers (TypeScript, strict)      |
| Storage  | Cloudflare D1 (SQLite)                                   |
| Frontend | Vanilla HTML/CSS/JS (no framework, no build step)        |
| Design   | Linear-inspired dark UI with lots of animations          |

## Hard rules

- **Keep it lightweight.** Do not introduce React/Next/Vue, a bundler for the
  frontend, or any new framework unless explicitly asked.
- **Migrations are append-only.** Schema changes go in `migrations/` as
  sequentially numbered files. Never edit a migration that has already been
  applied.
- **Escape all user text.** Anything a user could type (company, role, notes,
  link) must be rendered through `escapeHtml()` in `public/app.js`.
- **Respect reduced motion.** New animations must honor `prefers-reduced-motion`.
- **No secrets.** The `database_id` in `wrangler.jsonc` is a placeholder
  (`REPLACE_WITH_YOUR_DATABASE_ID`). Never commit real credentials.

## Quick start

```bash
npm run dev          # local dev → http://localhost:8787
npm run typecheck    # tsc --noEmit (src + tests)
npm test             # vitest: API tests in workerd, frontend tests in happy-dom
npm run db:apply:local   # apply new migrations to the local D1
```

## Context map

- `agents/architecture.md` — how the pieces fit together, request flow
- `agents/data-model.md` — schema, statuses, API shapes
- `agents/conventions.md` — code style and patterns
- `agents/commands.md` — run / test / deploy workflows

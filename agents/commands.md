# Commands

Run from the repo root. Requires Node (≥ 18, tested on 24) and npm.

## Install / run

```bash
npm install          # install dependencies
npm run dev          # local dev server → http://localhost:8787
npm run typecheck    # tsc --noEmit
```

## Database (D1)

```bash
npm run db:create        # create the remote D1 DB (once) — copy the id into wrangler.jsonc
npm run db:apply:local   # apply migrations to the local D1
npm run db:apply:remote  # apply migrations to the remote D1
```

## Deploy

```bash
npm run deploy           # wrangler deploy
```

## Smoke test (local, optional)

`wrangler dev` simulates Workers + D1 locally via Miniflare. A quick manual
check:

1. `npm run dev`
2. `curl http://127.0.0.1:8787/api/applications` → `{"applications":[]}`
3. `curl http://127.0.0.1:8787/` → returns the HTML shell

## Typical workflow

- **New schema change:** add `migrations/000N_*.sql` → `npm run db:apply:local`
  → update `src/index.ts` + `public/*` → `npm run typecheck` → smoke test.
- **UI change:** edit `public/*` only; hard-refresh the browser (no build step).
- **Deploy a feature:** `npm run db:apply:remote` (if schema changed) then
  `npm run deploy`.

## Gotchas

- `wrangler.jsonc` contains `"database_id": "REPLACE_WITH_YOUR_DATABASE_ID"` —
  `wrangler dev` works without it, but `wrangler deploy` will fail until you run
  `npm run db:create` and paste the real id.
- Wrangler is pinned to `^3.x` (currently 3.114.x). A v4 major exists; upgrading
  is optional and out of scope unless asked.
- The frontend has no cache-busting; a hard refresh may be needed after edits in
  some setups.

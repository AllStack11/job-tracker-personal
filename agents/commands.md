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

## Secrets (auth)

```bash
npx wrangler secret put APP_PASSWORD    # the login password
npx wrangler secret put SESSION_SECRET  # signs the session cookie (HMAC)
```

Local dev reads these from `.dev.vars` (copy `.dev.vars.example`).

## Deploy

```bash
npm run deploy           # wrangler deploy
```

## Smoke test (local, optional)

`wrangler dev` simulates Workers + D1 locally via Miniflare. A quick manual
check:

1. `npm run dev`
2. `curl http://127.0.0.1:8787/api/applications` → `401` (auth required)
3. `curl http://127.0.0.1:8787/` → returns the HTML shell (shows the login screen)
4. Log in with the `devpassword` from `.dev.vars` to see data.

## Typical workflow

- **New schema change:** add `migrations/000N_*.sql` → `npm run db:apply:local`
  → update `src/index.ts` + `public/*` → `npm run typecheck` → smoke test.
- **UI change:** edit `public/*` only; hard-refresh the browser (no build step).
- **Deploy a feature:** `npm run db:apply:remote` (if schema changed) then
  `npm run deploy`.

## Gotchas

- `wrangler.jsonc` contains a real `database_id`. To point at a different DB,
  run `npm run db:create` and paste the new id.
- Wrangler is pinned to `^3.x` (currently 3.114.x). A v4 major exists; upgrading
  is optional and out of scope unless asked.
- The frontend has no cache-busting; a hard refresh may be needed after edits in
  some setups.

# Commands

Run from the repo root. Requires Node (≥ 18, tested on 24) and npm.

## Install / run

```bash
npm install          # install dependencies
npm run dev          # local dev server → http://localhost:8787
npm run typecheck    # tsc --noEmit (src + test/)
```

## Testing

```bash
npm test              # all suites once (api + frontend)
npm run test:watch    # watch mode
npm run test:api      # API integration tests only (workerd + D1)
npm run test:frontend # frontend DOM tests only (happy-dom)
```

- `test/api/**` runs the real Worker (`src/index.ts`) inside the Workers
  runtime via `@cloudflare/vitest-pool-workers` with a Miniflare D1. Migrations
  from `migrations/` are applied once per test file (`test/setup.ts`) and
  isolated storage rolls back writes after each test. Requests go through
  `SELF.fetch`; helpers in `test/api/helpers.ts` log in, sign cookies, and seed
  rows.
- `test/frontend/**` imports `public/app.js` against a fresh happy-dom window
  built from `public/index.html`, with `fetch` stubbed by the in-memory fake
  API in `test/frontend/fake-server.ts`. No network or D1 needed.
- Vitest is pinned to 2.1.x and `@cloudflare/vitest-pool-workers` to 0.6.x to
  match Wrangler 3.x; do not bump Vitest to 3.x without moving to Wrangler 4.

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
  → update `src/index.ts` + `public/*` → `npm run typecheck` → `npm test` → smoke test.
- **UI change:** edit `public/*` only; hard-refresh the browser (no build step).
  Run `npm run test:frontend` to check behaviour/DOM assertions.
- **API change:** update `src/index.ts` and `test/api/**`, then `npm test`.
- **Deploy a feature:** `npm run db:apply:remote` (if schema changed) then
  `npm run deploy`.

## Gotchas

- `wrangler.jsonc` contains a real `database_id`. To point at a different DB,
  run `npm run db:create` and paste the new id.
- Wrangler is pinned to `^3.x` (currently 3.114.x). A v4 major exists; upgrading
  is optional and out of scope unless asked.
- The frontend has no cache-busting; a hard refresh may be needed after edits in
  some setups.

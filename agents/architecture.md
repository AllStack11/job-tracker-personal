# Architecture

## High-level

```
Browser ──► Cloudflare ──► Static Assets (public/*)   …when the path matches a file
                      └──► Worker (src/index.ts)      …everything else (/api/*)
                                 └──► D1 (SQLite)
```

Routing is **assets-first**: if a request URL matches a file in `public/`,
Cloudflare serves it directly without running Worker code. `/api/*` never matches
a static file, so those requests always hit the Worker. The Worker ends with a
catch-all that defers any unknown path back to the assets binding.

## Components

### Worker — `src/index.ts`
A single Hono app (`export default app`). Typed via a `Bindings` type:

```ts
type Bindings = { DB: D1Database; ASSETS: Fetcher; APP_PASSWORD?: string; SESSION_SECRET?: string };
```

Routes (see `data-model.md` for full shapes):
- `POST /api/login`, `POST /api/logout`, `GET /api/session` — auth (public)
- `GET /api/applications` — list, ordered by `applied_date` desc then `created_at` desc
- `POST /api/applications` — create (validates company/role/status/date)
- `PUT /api/applications/:id` — **partial** update (only provided fields change)
- `DELETE /api/applications/:id`
- `app.all('*')` — fallback to `c.env.ASSETS.fetch(c.req.raw)`

The four application routes are guarded by a `requireAuth` middleware that checks a
signed `jt_session` cookie (HMAC-SHA256 of the expiry timestamp). Secrets come from
`APP_PASSWORD` / `SESSION_SECRET` (Worker secrets in prod, `.dev.vars` locally).

IDs are `crypto.randomUUID()`. `created_at` / `updated_at` are ISO strings set in
JavaScript (never relied on DB defaults).

### Frontend — `public/`
- `index.html` — markup for topbar, stats, filters, list, modal, popover, toasts
- `styles.css` — all styling via CSS custom properties in `:root`
- `app.js` — single-file state + rendering (no modules, no framework)

State is kept in module-level variables (`applications`, `filter`, `query`,
`editingId`, `selectedStatus`, `lastChangedId`). Rendering is full innerHTML
re-render (`renderStats` / `renderFilters` / `renderList` / `renderAll`) — cheap
at personal scale.

### Config — `wrangler.jsonc`
- `assets.directory: "./public"` with `binding: "ASSETS"`
- `d1_databases[0].binding: "DB"` (local dev works without a real `database_id`)

## Request flow (create)

1. User submits the modal → `modalForm` submit handler builds a payload
2. `api()` (`fetch` wrapper) POSTs JSON to `/api/applications`
3. Hono validates → INSERT into D1 → returns the new row
4. `loadApplications()` re-fetches → `renderAll()` re-renders stats/filters/list

## Tests — `test/`

Two Vitest projects run together through `vitest.workspace.ts`:

- `test/api/**` (`vitest.config.ts`) — boots the real Worker via
  `@cloudflare/vitest-pool-workers` (Miniflare D1 + assets binding from
  `wrangler.jsonc`). `test/setup.ts` applies `migrations/` with
  `applyD1Migrations`; requests go through `SELF.fetch`. Helpers in
  `test/api/helpers.ts` handle login/cookie signing and row seeding.
- `test/frontend/**` (`vitest.frontend.config.ts`, Node env) — builds a fresh
  happy-dom `Window` from `public/index.html` (`test/frontend/dom.ts`), stubs
  `fetch` with the in-memory API (`test/frontend/fake-server.ts`), then imports
  `public/app.js` and drives the real DOM.

## Adding a feature

Typical touch points for a new field, for example:
1. `migrations/000N_*.sql` — schema change
2. `src/index.ts` — `Application` type + POST/PUT handling
3. `public/index.html` — form input in the modal
4. `public/app.js` — DOM ref, `openModal` population, submit payload, card render
5. `public/styles.css` — styles for any new UI element

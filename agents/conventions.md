# Conventions

## Backend (`src/index.ts`)

- TypeScript `strict` mode; single Hono app; no classes, no DI.
- Validate input at the boundary, return `c.json({ error }, 400)` on failure.
- Reuse the `STATUSES` const for status validation; add new statuses there **and**
  in `public/app.js` (colors) in the same change.
- Set `created_at` / `updated_at` as `new Date().toISOString()` in JS.
- Keep routes thin; logic can live in helper functions but keep it proportional to
  the tiny scope of this app.

## Frontend (`public/`)

- Vanilla JS only. No modules, no framework, no bundler.
- `const $ = (sel) => document.querySelector(sel)` is the DOM accessor.
- Icons are Lucide-style 24×24 SVG path templates in `ICON_PATHS`, rendered via
  `icon(name, size, className)`; shared icon constants (`CHEVRON`, `EDIT_ICON`,
  `TRASH_ICON`, `LINK_ICON`) sit next to the list renderer. Static HTML icons
  are inlined SVGs using the same stroke style (1.8, round caps).
- **Always** escape user data: `escapeHtml()` for company/role/notes/link.
- `api(path, opts)` returns `{ ok, status, data }`; check `.ok` and read
  `data.error` for messages.
- Rendering: `renderAll()` → `renderStats()` + `renderFilters()` + `renderList()`.
  `renderStats` animates counters; `renderFilters`/`renderList` are also called
  alone for filter/search changes.
- User feedback via `toast(message, type)` where type is `info` | `success` |
  `error`.

## CSS (`public/styles.css`)

- All theming via `:root` custom properties (colors, radius, shadows, `--ease`).
- Status/company colors are passed as inline `--c` / `--av` custom properties;
  derive shades with `color-mix(in srgb, var(--c) 14%, transparent)`.
- Motion uses `cubic-bezier(0.22, 1, 0.36, 1)` (`--ease`).
- Entrance animations use keyframes + `animation-fill-mode: both`; hover effects
  use `transition`.
- Modal open/close is transition-driven via the `.open` class (not keyframes).
- Keep a `@media (prefers-reduced-motion: reduce)` block for all new motion.

## Tests (`test/`)

- Two projects: `test/api/**` (Worker + D1 integration in workerd) and
  `test/frontend/**` (DOM behaviour against the real `public/app.js`).
- API tests go through `SELF.fetch` with a cookie from `test/api/helpers.ts`;
  seed deterministic rows with `seedApplication()` or the HTTP API — never mock
  D1.
- Frontend tests must not touch the network: wire `createFakeServer()` to
  `globalThis.fetch`, query with `q()`/`qa()`, drive events with
  `click()`/`typeInto()`/`submit()`/`pressKey()`, and wait for async renders
  with `vi.waitFor()`.
- Assert escaped output and error paths, not just happy paths.
- Don't assert on happy-dom's `innerHTML` serialization of attribute values
  (it doesn't escape `<`); assert on parsed DOM nodes/attributes instead.
- Every behaviour change or bug fix gets a regression test in the matching
  suite.

## General

- Naming: camelCase in JS/TS, kebab-case in CSS/HTML, `snake_case` in SQL.
- No secrets in `wrangler.jsonc`; `database_id` stays a placeholder.
- Validate locally before handing off: `npm run typecheck`, `npm test`,
  `node --check public/app.js`, `npm run db:apply:local`.

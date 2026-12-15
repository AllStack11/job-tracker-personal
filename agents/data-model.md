# Data model

## Table: `applications`

| Column        | Type   | Notes                                   |
| ------------- | ------ | --------------------------------------- |
| `id`          | TEXT   | PK, `crypto.randomUUID()`               |
| `company`     | TEXT   | required                                |
| `role`        | TEXT   | required                                |
| `status`      | TEXT   | one of the statuses below (default `Applied`) |
| `applied_date`| TEXT   | `YYYY-MM-DD` (real calendar date), required |
| `link`        | TEXT   | optional URL to the job posting         |
| `notes`       | TEXT   | optional                                |
| `created_at`  | TEXT   | ISO timestamp, set in JS                |
| `updated_at`  | TEXT   | ISO timestamp, set in JS                |

Indexes: `status`, `company`.

## Statuses

Defined in `public/app.js` (`STATUSES`) and validated in `src/index.ts`
(`STATUSES`). Colors are the single source of truth in `app.js`.

| Status       | Color    |
| ------------ | -------- |
| Saved        | `#8b8e96`|
| Applied      | `#4d7cfe`|
| Interviewing | `#8b5cf6`|
| Offer        | `#2fbf71`|
| Rejected     | `#f2555e`|

## API

The four `/api/applications` routes require a valid session cookie (set by
`POST /api/login`).

### `POST /api/login`
Body: `{ "password": "…" }` → `200 { "ok": true }` + `Set-Cookie` · `401 { "error": "Incorrect password" }`

### `POST /api/logout`
`→ 200 { "ok": true }` + a clearing `Set-Cookie`

### `GET /api/session`
`→ 200 { "authenticated": true | false }`

### `GET /api/applications`
```json
{ "applications": [ { "id": "...", "company": "...", "role": "...", "status": "Applied", "applied_date": "2026-12-14", "link": "", "notes": "", "created_at": "...", "updated_at": "..." } ] }
```

### `POST /api/applications`
Body: `{ "company", "role", "status"?, "applied_date", "link"?, "notes"? }`
→ `201 { "application": { ... } }` · `400 { "error": "..." }`

### `PUT /api/applications/:id` — partial
Only provided keys are updated. `→ 200 { "application": { ... } }` · `404` / `400`.

### `DELETE /api/applications/:id`
`→ 200 { "ok": true }` · `404 { "error": "Application not found" }`

Validation notes (create and update):
- All string fields are trimmed on write (`company`, `role`, `applied_date`,
  `link`, `notes`).
- `applied_date` must be a real calendar date in `YYYY-MM-DD` form; anything
  else returns `400 { "error": "Applied date must be YYYY-MM-DD" }`.
- `status` must match one of the five statuses exactly (case-sensitive).

## Migrations

Append-only, in `migrations/`, numbered sequentially:
- `0001_init.sql` — creates `applications` table + indexes
- `0002_add_link.sql` — `ALTER TABLE ... ADD COLUMN link`

Never modify a migration that has been applied; add a new numbered file instead.

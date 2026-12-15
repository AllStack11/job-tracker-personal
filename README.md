# Job Tracker — Personal

A lightweight, Linear-inspired job application tracker. **Job Application Tracker Pro Premium Plus** — it's only slightly better than a spreadsheet. Track companies, roles, status, and dates with a vivid, animated dark UI.

- **Frontend**: vanilla HTML/CSS/JS (no framework) served as static assets
- **Backend**: [Hono](https://hono.dev) on Cloudflare Workers
- **Storage**: Cloudflare D1 (SQLite)

## Features

- Track **company**, **role**, **status**, **applied date**, **link**, and **notes**
- Status pipeline: `Saved → Applied → Interviewing → Offer → Rejected`
- Filter by status, search by company/role
- Live summary stats (total, interviewing, offers, response rate) with animated counters
- Keyboard shortcuts: `/` to search, `N` for new application, `Esc` to dismiss
- Password-protected with a simple single-password login (signed, HTTP-only session cookie)
- Colorful Linear-inspired dark UI with animated aurora, an animated pipeline hero, Lucide-style icons, staggered card entrances, status color transitions, modal/popover/toast animations

## Local development

```bash
npm install

# (optional, local D1 only — works without a Cloudflare account)
npm run db:apply:local

npm run dev
```

Open http://localhost:8787.

## Deploy to Cloudflare

1. **Create the D1 database** (do this once):

   ```bash
   npm run db:create
   ```

   Copy the returned `database_id` into `wrangler.jsonc` (replace `REPLACE_WITH_YOUR_DATABASE_ID`).

2. **Apply the schema** (remote):

   ```bash
   npm run db:apply:remote
   ```

3. **Deploy**:

   ```bash
   npm run deploy
   ```

## Authentication

The app is protected by a single password. Two secrets drive it:

| Secret           | Purpose                        |
| ---------------- | ------------------------------ |
| `APP_PASSWORD`   | The password you log in with   |
| `SESSION_SECRET` | Signs the session cookie (HMAC)|

Set them in production:

```bash
npx wrangler secret put APP_PASSWORD
npx wrangler secret put SESSION_SECRET
```

For local dev, copy `.dev.vars.example` to `.dev.vars` (default password `devpassword`).

To change the password later, re-run `npx wrangler secret put APP_PASSWORD`.

## Project structure

```
├── migrations/0001_init.sql   # D1 schema
├── public/                    # Static frontend
│   ├── index.html
│   ├── styles.css
│   ├── app.js
│   └── favicon.svg
├── src/index.ts               # Worker API (Hono)
├── wrangler.jsonc             # Cloudflare config
└── package.json
```

## API

| Method | Path                    | Description                         |
| ------ | ----------------------- | ----------------------------------- |
| POST   | `/api/login`            | Log in with `{ "password": "…" }`  |
| POST   | `/api/logout`           | Log out (clears the session cookie) |
| GET    | `/api/session`          | Check if authenticated              |
| GET    | `/api/applications`     | List applications (auth required)   |
| POST   | `/api/applications`     | Create an application (auth)        |
| PUT    | `/api/applications/:id` | Update an application (auth)        |
| DELETE | `/api/applications/:id` | Delete an application (auth)        |

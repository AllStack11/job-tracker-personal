# Job Tracker — Personal

A lightweight, Linear-inspired job application tracker. Track companies, roles, status, and dates with a polished, animated dark UI.

- **Frontend**: vanilla HTML/CSS/JS (no framework) served as static assets
- **Backend**: [Hono](https://hono.dev) on Cloudflare Workers
- **Storage**: Cloudflare D1 (SQLite)

## Features

- Track **company**, **role**, **status**, **applied date**, **link**, and **notes**
- Status pipeline: `Saved → Applied → Interviewing → Offer → Rejected`
- Filter by status, search by company/role
- Live summary stats (total, interviewing, offers, response rate) with animated counters
- Keyboard shortcuts: `/` to search, `N` for new application, `Esc` to dismiss
- Linear-inspired dark UI with staggered card entrances, status color transitions, modal/popover/toast animations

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

| Method | Path                   | Description               |
| ------ | ---------------------- | ------------------------- |
| GET    | `/api/applications`    | List all applications     |
| POST   | `/api/applications`    | Create an application     |
| PUT    | `/api/applications/:id`| Update an application     |
| DELETE | `/api/applications/:id`| Delete an application     |

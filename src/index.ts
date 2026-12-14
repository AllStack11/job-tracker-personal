import { Hono } from 'hono';

type Bindings = {
  DB: D1Database;
  ASSETS: Fetcher;
};

type Application = {
  id: string;
  company: string;
  role: string;
  status: string;
  applied_date: string;
  notes: string;
  link: string;
  created_at: string;
  updated_at: string;
};

const STATUSES = ['Saved', 'Applied', 'Interviewing', 'Offer', 'Rejected'] as const;
const isValidStatus = (s: unknown): s is (typeof STATUSES)[number] =>
  typeof s === 'string' && (STATUSES as readonly string[]).includes(s);

const app = new Hono<{ Bindings: Bindings }>();

app.get('/api/applications', async (c) => {
  const { results } = await c.env.DB.prepare(
    'SELECT * FROM applications ORDER BY datetime(applied_date) DESC, datetime(created_at) DESC'
  ).all<Application>();
  return c.json({ applications: results ?? [] });
});

app.post('/api/applications', async (c) => {
  let body: Record<string, unknown>;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Invalid JSON body' }, 400);
  }

  const company = String(body.company ?? '').trim();
  const role = String(body.role ?? '').trim();
  const status = String(body.status ?? 'Applied');
  const appliedDate = String(body.applied_date ?? '').trim();
  const notes = String(body.notes ?? '').trim();
  const link = String(body.link ?? '').trim();

  if (!company) return c.json({ error: 'Company is required' }, 400);
  if (!role) return c.json({ error: 'Role is required' }, 400);
  if (!isValidStatus(status)) return c.json({ error: 'Invalid status' }, 400);
  if (!appliedDate) return c.json({ error: 'Applied date is required' }, 400);

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const record: Application = {
    id,
    company,
    role,
    status,
    applied_date: appliedDate,
    notes,
    link,
    created_at: now,
    updated_at: now,
  };

  await c.env.DB.prepare(
    `INSERT INTO applications (id, company, role, status, applied_date, notes, link, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(id, company, role, status, appliedDate, notes, link, now, now)
    .run();

  return c.json({ application: record }, 201);
});

app.put('/api/applications/:id', async (c) => {
  const id = c.req.param('id');

  const existing = await c.env.DB.prepare(
    'SELECT * FROM applications WHERE id = ?'
  )
    .bind(id)
    .first<Application>();
  if (!existing) return c.json({ error: 'Application not found' }, 404);

  let body: Record<string, unknown>;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Invalid JSON body' }, 400);
  }

  const company = body.company !== undefined ? String(body.company).trim() : existing.company;
  const role = body.role !== undefined ? String(body.role).trim() : existing.role;
  const status = body.status !== undefined ? String(body.status) : existing.status;
  const appliedDate =
    body.applied_date !== undefined ? String(body.applied_date).trim() : existing.applied_date;
  const notes = body.notes !== undefined ? String(body.notes) : existing.notes;
  const link = body.link !== undefined ? String(body.link).trim() : existing.link;

  if (!company) return c.json({ error: 'Company is required' }, 400);
  if (!role) return c.json({ error: 'Role is required' }, 400);
  if (!isValidStatus(status)) return c.json({ error: 'Invalid status' }, 400);
  if (!appliedDate) return c.json({ error: 'Applied date is required' }, 400);

  const now = new Date().toISOString();

  await c.env.DB.prepare(
    `UPDATE applications
     SET company = ?, role = ?, status = ?, applied_date = ?, notes = ?, link = ?, updated_at = ?
     WHERE id = ?`
  )
    .bind(company, role, status, appliedDate, notes, link, now, id)
    .run();

  const updated: Application = { ...existing, company, role, status, applied_date: appliedDate, notes, link, updated_at: now };
  return c.json({ application: updated });
});

app.delete('/api/applications/:id', async (c) => {
  const id = c.req.param('id');
  const result = await c.env.DB.prepare('DELETE FROM applications WHERE id = ?').bind(id).run();
  if (!result.meta?.changes) return c.json({ error: 'Application not found' }, 404);
  return c.json({ ok: true });
});

// Fallback: any non-API path is served from the static assets binding.
app.all('*', (c) => c.env.ASSETS.fetch(c.req.raw));

export default app;

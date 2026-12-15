import { Hono, type Context, type Next } from 'hono';

type Bindings = {
  DB: D1Database;
  ASSETS: Fetcher;
  APP_PASSWORD?: string;
  SESSION_SECRET?: string;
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

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
/** Accepts only real calendar dates in `YYYY-MM-DD` form (e.g. rejects 2026-02-30). */
function isValidDate(s: string): boolean {
  if (!DATE_RE.test(s)) return false;
  const [year, month, day] = s.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

const app = new Hono<{ Bindings: Bindings }>();

/* ---------- Auth ---------- */
const SESSION_COOKIE = 'jt_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

function toHex(bytes: Uint8Array): string {
  let hex = '';
  for (let i = 0; i < bytes.length; i++) hex += bytes[i].toString(16).padStart(2, '0');
  return hex;
}

async function hmac(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return toHex(new Uint8Array(sig));
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return result === 0;
}

function parseCookies(header: string | null | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim();
    if (key) out[key] = part.slice(eq + 1).trim();
  }
  return out;
}

async function isValidSession(token: string | undefined, env: Bindings): Promise<boolean> {
  if (!token || !env.SESSION_SECRET) return false;
  const [expiryStr, sig] = token.split('.');
  if (!expiryStr || !sig) return false;
  const expiry = Number(expiryStr);
  if (!Number.isFinite(expiry) || expiry < Date.now() / 1000) return false;
  const expected = await hmac(env.SESSION_SECRET, expiryStr);
  return timingSafeEqual(sig, expected);
}

function sessionCookie(token: string, secure: boolean, maxAge: number): string {
  const parts = [`${SESSION_COOKIE}=${token}`, 'HttpOnly', 'Path=/', 'SameSite=Lax'];
  if (secure) parts.push('Secure');
  if (maxAge >= 0) parts.push(`Max-Age=${maxAge}`);
  return parts.join('; ');
}

function isSecure(c: Context<{ Bindings: Bindings }>): boolean {
  return new URL(c.req.url).protocol === 'https:';
}

async function requireAuth(c: Context<{ Bindings: Bindings }>, next: Next) {
  const token = parseCookies(c.req.header('Cookie'))[SESSION_COOKIE];
  if (!(await isValidSession(token, c.env))) {
    return c.json({ error: 'Unauthorized' }, 401);
  }
  await next();
}

app.post('/api/login', async (c) => {
  const password = c.env.APP_PASSWORD;
  const secret = c.env.SESSION_SECRET;
  if (!password || !secret) return c.json({ error: 'Login is not configured' }, 500);

  let body: Record<string, unknown>;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Invalid JSON body' }, 400);
  }

  const supplied = String(body.password ?? '');
  if (!timingSafeEqual(supplied, password)) {
    return c.json({ error: 'Incorrect password' }, 401);
  }

  const expiry = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const sig = await hmac(secret, String(expiry));
  return c.json({ ok: true }, 200, { 'Set-Cookie': sessionCookie(`${expiry}.${sig}`, isSecure(c), SESSION_TTL_SECONDS) });
});

app.post('/api/logout', async (c) => {
  return c.json({ ok: true }, 200, { 'Set-Cookie': sessionCookie('', isSecure(c), 0) });
});

app.get('/api/session', async (c) => {
  const token = parseCookies(c.req.header('Cookie'))[SESSION_COOKIE];
  return c.json({ authenticated: await isValidSession(token, c.env) });
});

app.get('/api/applications', requireAuth, async (c) => {
  const { results } = await c.env.DB.prepare(
    'SELECT * FROM applications ORDER BY datetime(applied_date) DESC, datetime(created_at) DESC'
  ).all<Application>();
  return c.json({ applications: results ?? [] });
});

app.post('/api/applications', requireAuth, async (c) => {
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
  if (!isValidDate(appliedDate)) return c.json({ error: 'Applied date must be YYYY-MM-DD' }, 400);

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

app.put('/api/applications/:id', requireAuth, async (c) => {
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
  const notes = body.notes !== undefined ? String(body.notes).trim() : existing.notes;
  const link = body.link !== undefined ? String(body.link).trim() : existing.link;

  if (!company) return c.json({ error: 'Company is required' }, 400);
  if (!role) return c.json({ error: 'Role is required' }, 400);
  if (!isValidStatus(status)) return c.json({ error: 'Invalid status' }, 400);
  if (!appliedDate) return c.json({ error: 'Applied date is required' }, 400);
  if (!isValidDate(appliedDate)) return c.json({ error: 'Applied date must be YYYY-MM-DD' }, 400);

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

app.delete('/api/applications/:id', requireAuth, async (c) => {
  const id = c.req.param('id');
  const result = await c.env.DB.prepare('DELETE FROM applications WHERE id = ?').bind(id).run();
  if (!result.meta?.changes) return c.json({ error: 'Application not found' }, 404);
  return c.json({ ok: true });
});

// Fallback: any non-API path is served from the static assets binding.
app.all('*', (c) => c.env.ASSETS.fetch(c.req.raw));

export default app;

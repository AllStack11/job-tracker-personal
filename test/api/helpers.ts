import { env, SELF } from 'cloudflare:test';

export const TEST_PASSWORD = 'test-password';
export const TEST_SESSION_SECRET = 'test-session-secret';
export const BASE = 'https://job-tracker.test';

export type ApplicationRow = {
  id: string;
  company: string;
  role: string;
  status: string;
  applied_date: string;
  link: string;
  notes: string;
  created_at: string;
  updated_at: string;
};

export function json(body: unknown): RequestInit {
  return {
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
}

export function withCookie(cookie: string, init: RequestInit = {}): RequestInit {
  const headers = new Headers(init.headers);
  headers.set('Cookie', cookie);
  return { ...init, headers };
}

/** Log in and return the `Cookie` header value for subsequent requests. */
export async function login(password = TEST_PASSWORD): Promise<string> {
  const res = await SELF.fetch(`${BASE}/api/login`, {
    method: 'POST',
    ...json({ password }),
  });
  if (res.status !== 200) throw new Error(`Login failed with status ${res.status}`);
  const setCookie = res.headers.get('Set-Cookie') ?? '';
  const match = setCookie.match(/jt_session=([^;]*)/);
  if (!match) throw new Error('Login response did not set a session cookie');
  return `jt_session=${match[1]}`;
}

/** Sign a session token the same way the Worker does (HMAC-SHA256 of expiry). */
export async function signSessionToken(secret: string, expiry: number): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(String(expiry)));
  const hex = [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${expiry}.${hex}`;
}

export async function seedApplication(overrides: Partial<ApplicationRow> = {}): Promise<ApplicationRow> {
  const row: ApplicationRow = {
    id: crypto.randomUUID(),
    company: 'Acme',
    role: 'Software Engineer',
    status: 'Applied',
    applied_date: '2026-01-15',
    link: '',
    notes: '',
    created_at: '2026-01-15T10:00:00.000Z',
    updated_at: '2026-01-15T10:00:00.000Z',
    ...overrides,
  };
  await env.DB.prepare(
    `INSERT INTO applications (id, company, role, status, applied_date, link, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      row.id,
      row.company,
      row.role,
      row.status,
      row.applied_date,
      row.link,
      row.notes,
      row.created_at,
      row.updated_at,
    )
    .run();
  return row;
}

export async function allRows(): Promise<ApplicationRow[]> {
  const { results } = await env.DB.prepare('SELECT * FROM applications').all<ApplicationRow>();
  return results ?? [];
}

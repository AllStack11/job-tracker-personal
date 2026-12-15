import { SELF } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { allRows, BASE, json, withCookie } from './helpers';

describe('requireAuth on application routes', () => {
  const routes: Array<[string, string]> = [
    ['GET', '/api/applications'],
    ['POST', '/api/applications'],
    ['PUT', '/api/applications/some-id'],
    ['DELETE', '/api/applications/some-id'],
  ];

  it.each(routes)('%s %s returns 401 without a session', async (method, path) => {
    const init: RequestInit = { method };
    if (method === 'POST' || method === 'PUT') init.body = JSON.stringify({});
    const res = await SELF.fetch(`${BASE}${path}`, init);
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: 'Unauthorized' });
  });

  it.each(routes)('%s %s returns 401 with a forged cookie', async (method, path) => {
    const res = await SELF.fetch(
      `${BASE}${path}`,
      withCookie('jt_session=9999999999.deadbeef', { method }),
    );
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: 'Unauthorized' });
  });

  it('does not write to the database when unauthorized', async () => {
    const res = await SELF.fetch(`${BASE}/api/applications`, {
      method: 'POST',
      ...json({ company: 'Acme', role: 'Engineer', applied_date: '2026-03-01' }),
    });
    expect(res.status).toBe(401);
    expect(await allRows()).toHaveLength(0);
  });
});

import { SELF } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { allRows, BASE, json, login, seedApplication, withCookie } from './helpers';

describe('PUT /api/applications/:id', () => {
  it('updates only the provided fields and bumps updated_at', async () => {
    const cookie = await login();
    const existing = await seedApplication({
      company: 'Acme',
      role: 'Engineer',
      status: 'Applied',
      applied_date: '2026-01-15',
      link: 'https://acme.test/job',
      notes: 'Original notes',
      created_at: '2026-01-15T10:00:00.000Z',
      updated_at: '2026-01-15T10:00:00.000Z',
    });

    const res = await SELF.fetch(
      `${BASE}/api/applications/${existing.id}`,
      { method: 'PUT', ...withCookie(cookie, json({ status: 'Interviewing' })) },
    );

    expect(res.status).toBe(200);
    const { application } = (await res.json()) as { application: Record<string, string> };
    expect(application).toMatchObject({
      id: existing.id,
      company: 'Acme',
      role: 'Engineer',
      status: 'Interviewing',
      applied_date: '2026-01-15',
      link: 'https://acme.test/job',
      notes: 'Original notes',
      created_at: '2026-01-15T10:00:00.000Z',
    });
    expect(application.updated_at).not.toBe(existing.updated_at);
    expect(Date.parse(application.updated_at)).toBeGreaterThan(
      Date.parse(existing.updated_at),
    );

    const [row] = await allRows();
    expect(row).toEqual(application);
  });

  it('updates multiple fields and trims whitespace', async () => {
    const cookie = await login();
    const existing = await seedApplication();

    const res = await SELF.fetch(
      `${BASE}/api/applications/${existing.id}`,
      {
        method: 'PUT',
        ...withCookie(
          cookie,
          json({
            company: '  Globex  ',
            role: '  Staff Engineer ',
            status: 'Offer',
            applied_date: ' 2026-04-02 ',
            link: '  globex.test/job  ',
            notes: '  Negotiating  ',
          }),
        ),
      },
    );

    expect(res.status).toBe(200);
    const { application } = (await res.json()) as { application: Record<string, string> };
    expect(application).toMatchObject({
      company: 'Globex',
      role: 'Staff Engineer',
      status: 'Offer',
      applied_date: '2026-04-02',
      link: 'globex.test/job',
      notes: 'Negotiating',
      created_at: existing.created_at,
    });
  });

  it('returns 404 for an unknown id without parsing the body', async () => {
    const cookie = await login();
    const res = await SELF.fetch(`${BASE}/api/applications/does-not-exist`, {
      method: 'PUT',
      ...withCookie(cookie, {
        headers: { 'Content-Type': 'application/json' },
        body: '{not json',
      }),
    });
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: 'Application not found' });
  });

  it('rejects malformed JSON for an existing application', async () => {
    const cookie = await login();
    const existing = await seedApplication();
    const res = await SELF.fetch(`${BASE}/api/applications/${existing.id}`, {
      method: 'PUT',
      ...withCookie(cookie, {
        headers: { 'Content-Type': 'application/json' },
        body: '{not json',
      }),
    });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Invalid JSON body' });
  });

  const invalid: Array<[string, Record<string, unknown>, string]> = [
    ['empty company', { company: '' }, 'Company is required'],
    ['blank role', { role: '   ' }, 'Role is required'],
    ['unknown status', { status: 'Hired' }, 'Invalid status'],
    ['null status', { status: null }, 'Invalid status'],
    ['empty date', { applied_date: '' }, 'Applied date is required'],
    ['malformed date', { applied_date: '2026/01/01' }, 'Applied date must be YYYY-MM-DD'],
    ['impossible date', { applied_date: '2026-02-31' }, 'Applied date must be YYYY-MM-DD'],
  ];

  it.each(invalid)('rejects %s and leaves the row untouched', async (_name, payload, error) => {
    const cookie = await login();
    const existing = await seedApplication();
    const res = await SELF.fetch(`${BASE}/api/applications/${existing.id}`, {
      method: 'PUT',
      ...withCookie(cookie, json(payload)),
    });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error });
    expect(await allRows()).toEqual([existing]);
  });
});

describe('DELETE /api/applications/:id', () => {
  it('deletes an existing application', async () => {
    const cookie = await login();
    const existing = await seedApplication();

    const res = await SELF.fetch(`${BASE}/api/applications/${existing.id}`, {
      method: 'DELETE',
      ...withCookie(cookie),
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(await allRows()).toHaveLength(0);

    const again = await SELF.fetch(`${BASE}/api/applications/${existing.id}`, {
      method: 'DELETE',
      ...withCookie(cookie),
    });
    expect(again.status).toBe(404);
    expect(await again.json()).toEqual({ error: 'Application not found' });
  });

  it('returns 404 for an unknown id', async () => {
    const cookie = await login();
    const res = await SELF.fetch(`${BASE}/api/applications/missing`, {
      method: 'DELETE',
      ...withCookie(cookie),
    });
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: 'Application not found' });
  });
});

import { SELF } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { allRows, BASE, json, login, withCookie } from './helpers';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

describe('POST /api/applications', () => {
  it('creates an application with defaults for optional fields', async () => {
    const cookie = await login();
    const res = await SELF.fetch(
      `${BASE}/api/applications`,
      {
        method: 'POST',
        ...withCookie(cookie, json({ company: 'Acme', role: 'Engineer', applied_date: '2026-03-01' })),
      },
    );

    expect(res.status).toBe(201);
    const { application } = (await res.json()) as { application: Record<string, string> };
    expect(application).toMatchObject({
      company: 'Acme',
      role: 'Engineer',
      status: 'Applied',
      applied_date: '2026-03-01',
      link: '',
      notes: '',
    });
    expect(application.id).toMatch(UUID_RE);
    expect(application.created_at).toMatch(ISO_RE);
    expect(application.created_at).toBe(application.updated_at);

    const listRes = await SELF.fetch(`${BASE}/api/applications`, withCookie(cookie));
    expect(await listRes.json()).toEqual({ applications: [application] });
  });

  it('trims surrounding whitespace and keeps explicit fields', async () => {
    const cookie = await login();
    const res = await SELF.fetch(
      `${BASE}/api/applications`,
      {
        method: 'POST',
        ...withCookie(
          cookie,
          json({
            company: '  Stripe  ',
            role: ' Frontend Engineer ',
            status: 'Saved',
            applied_date: ' 2026-02-14 ',
            link: '  https://stripe.com/jobs/1  ',
            notes: '  Referral: Ana  ',
          }),
        ),
      },
    );

    expect(res.status).toBe(201);
    const { application } = (await res.json()) as { application: Record<string, string> };
    expect(application).toMatchObject({
      company: 'Stripe',
      role: 'Frontend Engineer',
      status: 'Saved',
      applied_date: '2026-02-14',
      link: 'https://stripe.com/jobs/1',
      notes: 'Referral: Ana',
    });
  });

  it.each(['Saved', 'Applied', 'Interviewing', 'Offer', 'Rejected'])(
    'accepts the %s status',
    async (status) => {
      const cookie = await login();
      const res = await SELF.fetch(`${BASE}/api/applications`, {
        method: 'POST',
        ...withCookie(
          cookie,
          json({ company: 'Acme', role: 'Engineer', status, applied_date: '2026-03-01' }),
        ),
      });
      expect(res.status).toBe(201);
      const { application } = (await res.json()) as { application: { status: string } };
      expect(application.status).toBe(status);
    },
  );

  it('rejects malformed JSON bodies', async () => {
    const cookie = await login();
    const res = await SELF.fetch(`${BASE}/api/applications`, {
      method: 'POST',
      ...withCookie(cookie, {
        headers: { 'Content-Type': 'application/json' },
        body: '{not json',
      }),
    });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Invalid JSON body' });
  });
});

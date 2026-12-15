import { SELF } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { BASE, login, seedApplication, withCookie } from './helpers';

describe('GET /api/applications', () => {
  it('returns an empty list when there are no applications', async () => {
    const cookie = await login();
    const res = await SELF.fetch(`${BASE}/api/applications`, withCookie(cookie));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ applications: [] });
  });

  it('orders by applied_date desc, then created_at desc', async () => {
    const cookie = await login();
    const older = await seedApplication({
      company: 'Older',
      applied_date: '2025-12-31',
      created_at: '2026-01-01T00:00:00.000Z',
    });
    const firstInDay = await seedApplication({
      company: 'First in day',
      applied_date: '2026-02-01',
      created_at: '2026-02-01T08:00:00.000Z',
    });
    const laterInDay = await seedApplication({
      company: 'Later in day',
      applied_date: '2026-02-01',
      created_at: '2026-02-02T08:00:00.000Z',
    });
    const middle = await seedApplication({
      company: 'Middle',
      applied_date: '2026-01-10',
      created_at: '2026-01-10T08:00:00.000Z',
    });

    const res = await SELF.fetch(`${BASE}/api/applications`, withCookie(cookie));
    const { applications } = (await res.json()) as { applications: Array<{ id: string }> };
    expect(applications.map((a) => a.id)).toEqual([
      laterInDay.id,
      firstInDay.id,
      middle.id,
      older.id,
    ]);
  });

  it('returns every stored field for each application', async () => {
    const cookie = await login();
    const seeded = await seedApplication({
      company: 'Stripe',
      role: 'Frontend Engineer',
      status: 'Interviewing',
      applied_date: '2026-02-14',
      link: 'https://stripe.com/jobs/1',
      notes: 'Recruiter: Ana',
    });
    const res = await SELF.fetch(`${BASE}/api/applications`, withCookie(cookie));
    expect(await res.json()).toEqual({ applications: [seeded] });
  });
});

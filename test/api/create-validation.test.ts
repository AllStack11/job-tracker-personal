import { SELF } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { allRows, BASE, json, login, withCookie } from './helpers';

const invalid: Array<[string, Record<string, unknown>, string]> = [
  ['missing company', { role: 'Engineer', applied_date: '2026-03-01' }, 'Company is required'],
  [
    'blank company',
    { company: '   ', role: 'Engineer', applied_date: '2026-03-01' },
    'Company is required',
  ],
  ['missing role', { company: 'Acme', applied_date: '2026-03-01' }, 'Role is required'],
  ['blank role', { company: 'Acme', role: '  ', applied_date: '2026-03-01' }, 'Role is required'],
  ['missing date', { company: 'Acme', role: 'Engineer' }, 'Applied date is required'],
  [
    'blank date',
    { company: 'Acme', role: 'Engineer', applied_date: '   ' },
    'Applied date is required',
  ],
  [
    'unknown status',
    { company: 'Acme', role: 'Engineer', applied_date: '2026-03-01', status: 'Hired' },
    'Invalid status',
  ],
  [
    'wrong-case status',
    { company: 'Acme', role: 'Engineer', applied_date: '2026-03-01', status: 'applied' },
    'Invalid status',
  ],
  [
    'empty status string',
    { company: 'Acme', role: 'Engineer', applied_date: '2026-03-01', status: '' },
    'Invalid status',
  ],
  [
    'non-ISO date',
    { company: 'Acme', role: 'Engineer', applied_date: '03/01/2026' },
    'Applied date must be YYYY-MM-DD',
  ],
  [
    'non-padded date',
    { company: 'Acme', role: 'Engineer', applied_date: '2026-3-1' },
    'Applied date must be YYYY-MM-DD',
  ],
  [
    'impossible calendar date',
    { company: 'Acme', role: 'Engineer', applied_date: '2026-02-30' },
    'Applied date must be YYYY-MM-DD',
  ],
  [
    'impossible month',
    { company: 'Acme', role: 'Engineer', applied_date: '2026-13-01' },
    'Applied date must be YYYY-MM-DD',
  ],
];

describe('POST /api/applications validation', () => {
  it.each(invalid)('rejects %s', async (_name, payload, error) => {
    const cookie = await login();
    const res = await SELF.fetch(`${BASE}/api/applications`, {
      method: 'POST',
      ...withCookie(cookie, json(payload)),
    });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error });
    expect(await allRows()).toHaveLength(0);
  });
});

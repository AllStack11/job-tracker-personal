import { SELF } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { BASE } from './helpers';

describe('static asset fallback', () => {
  it('serves the HTML shell for /', async () => {
    const res = await SELF.fetch(`${BASE}/`);
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('text/html');
    const html = await res.text();
    expect(html).toContain('Job Application Tracker');
    expect(html).toContain('/app.js');
  });

  it('serves the stylesheet and script', async () => {
    const css = await SELF.fetch(`${BASE}/styles.css`);
    expect(css.status).toBe(200);
    expect(css.headers.get('Content-Type')).toContain('text/css');

    const js = await SELF.fetch(`${BASE}/app.js`);
    expect(js.status).toBe(200);
    expect(js.headers.get('Content-Type')).toContain('javascript');
  });

  it('serves a 404 for unknown non-API paths', async () => {
    const res = await SELF.fetch(`${BASE}/does-not-exist`);
    expect(res.status).toBe(404);
  });

  it('does not serve the HTML shell for unknown API paths', async () => {
    const res = await SELF.fetch(`${BASE}/api/does-not-exist`);
    expect(res.status).toBe(404);
    expect(res.headers.get('Content-Type') ?? '').not.toContain('text/html');
  });
});

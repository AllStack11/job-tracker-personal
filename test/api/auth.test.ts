import { SELF } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import {
  BASE,
  json,
  login,
  signSessionToken,
  TEST_PASSWORD,
  TEST_SESSION_SECRET,
  withCookie,
} from './helpers';

describe('POST /api/login', () => {
  it('sets a signed session cookie for the correct password', async () => {
    const res = await SELF.fetch(`${BASE}/api/login`, {
      method: 'POST',
      ...json({ password: TEST_PASSWORD }),
    });

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });

    const setCookie = res.headers.get('Set-Cookie') ?? '';
    expect(setCookie).toMatch(/^jt_session=\d+\.[0-9a-f]{64}; /);
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('Path=/');
    expect(setCookie).toContain('SameSite=Lax');
    expect(setCookie).toContain('Max-Age=2592000');
  });

  it('marks the cookie Secure only for https requests', async () => {
    const secureRes = await SELF.fetch(`${BASE}/api/login`, {
      method: 'POST',
      ...json({ password: TEST_PASSWORD }),
    });
    expect(secureRes.headers.get('Set-Cookie')).toContain('Secure');

    const insecureRes = await SELF.fetch('http://localhost:8787/api/login', {
      method: 'POST',
      ...json({ password: TEST_PASSWORD }),
    });
    expect(insecureRes.status).toBe(200);
    expect(insecureRes.headers.get('Set-Cookie')).not.toContain('Secure');
  });

  it('rejects a wrong or missing password', async () => {
    const wrong = await SELF.fetch(`${BASE}/api/login`, {
      method: 'POST',
      ...json({ password: 'wrong-password' }),
    });
    expect(wrong.status).toBe(401);
    expect(await wrong.json()).toEqual({ error: 'Incorrect password' });
    expect(wrong.headers.get('Set-Cookie')).toBeNull();

    const missing = await SELF.fetch(`${BASE}/api/login`, {
      method: 'POST',
      ...json({}),
    });
    expect(missing.status).toBe(401);
    expect(await missing.json()).toEqual({ error: 'Incorrect password' });
  });

  it('rejects malformed JSON bodies', async () => {
    const res = await SELF.fetch(`${BASE}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{not json',
    });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Invalid JSON body' });
  });

  it('issues a cookie that authenticates /api/session', async () => {
    const cookie = await login();
    const res = await SELF.fetch(`${BASE}/api/session`, withCookie(cookie));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ authenticated: true });
  });
});

describe('POST /api/logout', () => {
  it('clears the session cookie', async () => {
    const res = await SELF.fetch(`${BASE}/api/logout`, { method: 'POST' });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });

    const setCookie = res.headers.get('Set-Cookie') ?? '';
    expect(setCookie).toContain('jt_session=;');
    expect(setCookie).toContain('Max-Age=0');
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('Path=/');
  });
});

describe('GET /api/session', () => {
  it('reports unauthenticated when no cookie is sent', async () => {
    const res = await SELF.fetch(`${BASE}/api/session`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ authenticated: false });
  });

  it('reports authenticated for a fresh login cookie', async () => {
    const cookie = await login();
    const res = await SELF.fetch(`${BASE}/api/session`, withCookie(cookie));
    expect(await res.json()).toEqual({ authenticated: true });
  });

  it('accepts a correctly signed unexpired token', async () => {
    const expiry = Math.floor(Date.now() / 1000) + 60;
    const token = await signSessionToken(TEST_SESSION_SECRET, expiry);
    const res = await SELF.fetch(`${BASE}/api/session`, withCookie(`jt_session=${token}`));
    expect(await res.json()).toEqual({ authenticated: true });
  });

  it('rejects tampered, expired, malformed and wrong-secret tokens', async () => {
    const future = Math.floor(Date.now() / 1000) + 60;
    const valid = await signSessionToken(TEST_SESSION_SECRET, future);
    const tampered = `${valid.slice(0, -1)}${valid.endsWith('0') ? '1' : '0'}`;

    const expired = await signSessionToken(TEST_SESSION_SECRET, Math.floor(Date.now() / 1000) - 10);
    const wrongSecret = await signSessionToken('some-other-secret', future);

    const cases = [
      'jt_session=',
      'jt_session=not-a-token',
      `jt_session=${tampered}`,
      `jt_session=${expired}`,
      `jt_session=${wrongSecret}`,
      'jt_session=abc.def',
    ];

    for (const cookie of cases) {
      const res = await SELF.fetch(`${BASE}/api/session`, withCookie(cookie));
      expect(await res.json(), cookie).toEqual({ authenticated: false });
    }
  });

  it('ignores unrelated cookies', async () => {
    const cookie = await login();
    const res = await SELF.fetch(`${BASE}/api/session`, withCookie(`theme=dark; ${cookie}`));
    expect(await res.json()).toEqual({ authenticated: true });
  });
});

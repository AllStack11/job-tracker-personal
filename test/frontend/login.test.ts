import type { Window } from 'happy-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { click, mountApp, q, qa, setupDom, submit } from './dom';
import { createFakeServer, type FakeServer, type FakeServerOptions } from './fake-server';

const originalFetch = globalThis.fetch;

let window: Window;
let server: FakeServer;

function startServer(options: FakeServerOptions = {}): FakeServer {
  server = createFakeServer(options);
  (globalThis as unknown as { fetch: unknown }).fetch = server.fetch;
  return server;
}

beforeEach(() => {
  vi.resetModules();
  window = setupDom();
});

afterEach(() => {
  (globalThis as unknown as { fetch: unknown }).fetch = originalFetch;
});

describe('login and logout', () => {
  it('shows an error for a wrong password, then logs in', async () => {
    startServer({ authenticated: false, password: 'secret' });
    await mountApp();
    await vi.waitFor(() => expect(q(window, '#login').hidden).toBe(false));

    const passwordInput = q<HTMLInputElement>(window, '#login-password');
    const loginForm = q<HTMLFormElement>(window, '#login-form');

    passwordInput.value = 'wrong';
    submit(window, loginForm);
    await vi.waitFor(() => expect(q(window, '#login-error').hidden).toBe(false));
    expect(q(window, '#login-error').textContent).toBe('Incorrect password');
    expect(q(window, '.app').hidden).toBe(true);

    passwordInput.value = 'secret';
    submit(window, loginForm);
    await vi.waitFor(() => expect(q(window, '.app').hidden).toBe(false));
    expect(q(window, '#login').hidden).toBe(true);
    expect(passwordInput.value).toBe('');

    const loginRequests = server.requests.filter((r) => r.path === '/api/login');
    expect(loginRequests.map((r) => r.body)).toEqual([
      { password: 'wrong' },
      { password: 'secret' },
    ]);
    expect(server.requests.some((r) => r.path === '/api/applications')).toBe(true);
  });

  it('does nothing when the password field is empty', async () => {
    startServer({ authenticated: false });
    await mountApp();
    await vi.waitFor(() => expect(q(window, '#login').hidden).toBe(false));

    submit(window, q<HTMLFormElement>(window, '#login-form'));
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(server.requests.some((r) => r.path === '/api/login')).toBe(false);
  });

  it('logs out and returns to the login screen', async () => {
    startServer({
      authenticated: true,
      applications: [{ company: 'Acme' }, { company: 'Globex' }],
    });
    await mountApp();
    await vi.waitFor(() => expect(qa(window, '.card')).toHaveLength(2));

    click(window, q(window, '#logout-btn'));
    await vi.waitFor(() => expect(q(window, '#login').hidden).toBe(false));
    expect(q(window, '.app').hidden).toBe(true);
    expect(server.requests.some((r) => r.method === 'POST' && r.path === '/api/logout')).toBe(true);
  });
});

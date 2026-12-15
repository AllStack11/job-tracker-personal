import type { Window } from 'happy-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountApp, q, qa, setupDom } from './dom';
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

describe('boot', () => {
  it('shows the login screen when there is no session', async () => {
    startServer({ authenticated: false });
    await mountApp();

    await vi.waitFor(() => expect(q(window, '#login').hidden).toBe(false));
    expect(q(window, '.app').hidden).toBe(true);
    expect(server.requests[0]).toEqual({ method: 'GET', path: '/api/session', body: undefined });
  });

  it('shows the app and renders applications when authenticated', async () => {
    startServer({
      authenticated: true,
      applications: [
        {
          company: 'Older Co',
          applied_date: '2026-01-01',
          created_at: '2026-01-01T10:00:00.000Z',
        },
        {
          company: 'Newer Co',
          applied_date: '2026-02-01',
          created_at: '2026-02-01T10:00:00.000Z',
        },
      ],
    });
    await mountApp();

    await vi.waitFor(() => expect(qa(window, '.card')).toHaveLength(2));
    expect(q(window, '.app').hidden).toBe(false);
    expect(q(window, '#login').hidden).toBe(true);
    expect(qa(window, '.card-company').map((el) => el.textContent)).toEqual([
      'Newer Co',
      'Older Co',
    ]);
    expect(q(window, '#empty').hidden).toBe(true);
    expect(qa(window, '.skeleton')).toHaveLength(0);
  });

  it('returns to the login screen when the API replies 401', async () => {
    startServer({
      authenticated: true,
      intercept: (req) =>
        req.path === '/api/applications'
          ? new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 })
          : undefined,
    });
    await mountApp();

    await vi.waitFor(() => expect(q(window, '#login').hidden).toBe(false));
    expect(q(window, '.app').hidden).toBe(true);
  });

  it('toasts an error when applications fail to load', async () => {
    startServer({
      authenticated: true,
      intercept: (req) =>
        req.path === '/api/applications'
          ? new Response(JSON.stringify({ error: 'Database unavailable' }), { status: 500 })
          : undefined,
    });
    await mountApp();

    await vi.waitFor(() =>
      expect(q(window, '.toast-msg').textContent).toBe('Database unavailable'),
    );
    expect(q(window, '.toast').className).toContain('error');
    expect(q(window, '#empty').hidden).toBe(false);
  });
});

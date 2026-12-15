import type { Window } from 'happy-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cardByCompany, click, mountApp, q, qa, setupDom } from './dom';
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

describe('status popover', () => {
  it('lists all statuses, marks the current one, and updates via PUT', async () => {
    startServer({
      authenticated: true,
      applications: [{ company: 'Acme', status: 'Applied' }],
    });
    await mountApp();
    await vi.waitFor(() => expect(qa(window, '.card')).toHaveLength(1));

    const popover = q(window, '#popover');
    expect(popover.hidden).toBe(true);

    click(window, q(window, '.status-pill'));
    await vi.waitFor(() => expect(popover.hidden).toBe(false));
    expect(qa(window, '.popover-item')).toHaveLength(5);
    expect(qa(window, '.popover-item').map((el) => el.getAttribute('data-status'))).toEqual([
      'Saved',
      'Applied',
      'Interviewing',
      'Offer',
      'Rejected',
    ]);
    expect(q(window, '.popover-item.selected').getAttribute('data-status')).toBe('Applied');

    click(window, q(window, '.popover-item[data-status="Offer"]'));
    await vi.waitFor(() => expect(popover.hidden).toBe(true));

    const id = server.state.applications[0].id;
    await vi.waitFor(() => {
      const put = server.requests.find((r) => r.method === 'PUT');
      expect(put).toEqual({
        method: 'PUT',
        path: `/api/applications/${id}`,
        body: { status: 'Offer' },
      });
    });

    await vi.waitFor(() => expect(q(window, '.status-pill').textContent).toContain('Offer'));
    await vi.waitFor(() => expect(q(window, '.toast-msg').textContent).toBe('Moved to Offer'));
    expect(q(window, '#list').textContent).toContain('Offer');
  });

  it('closes when clicking outside the popover', async () => {
    startServer({ authenticated: true, applications: [{ company: 'Acme' }] });
    await mountApp();
    await vi.waitFor(() => expect(qa(window, '.card')).toHaveLength(1));

    click(window, q(window, '.status-pill'));
    await vi.waitFor(() => expect(q(window, '#popover').hidden).toBe(false));

    click(window, q(window, '.hero-title'));
    await vi.waitFor(() => expect(q(window, '#popover').hidden).toBe(true));
  });
});

describe('delete application', () => {
  it('deletes the application and removes its card', async () => {
    startServer({
      authenticated: true,
      applications: [{ company: 'Acme' }, { company: 'Globex' }],
    });
    await mountApp();
    await vi.waitFor(() => expect(qa(window, '.card')).toHaveLength(2));

    const card = cardByCompany(window, 'Acme');
    const deletedId = card.getAttribute('data-id');
    click(window, card.querySelector('[data-action="delete"]') as Element);

    await vi.waitFor(() =>
      expect(server.requests.some((r) => r.method === 'DELETE')).toBe(true),
    );
    const del = server.requests.find((r) => r.method === 'DELETE');
    expect(del?.path).toBe(`/api/applications/${deletedId}`);

    await vi.waitFor(() => expect(qa(window, '.card')).toHaveLength(1));
    expect(q(window, '.card-company').textContent).toBe('Globex');
    await vi.waitFor(() => expect(q(window, '.toast-msg').textContent).toBe('Application deleted'));
  });

  it('restores the card and toasts when delete fails', async () => {
    startServer({
      authenticated: true,
      applications: [{ company: 'Acme' }],
      intercept: (req) =>
        req.method === 'DELETE'
          ? new Response(JSON.stringify({ error: 'Application not found' }), { status: 404 })
          : undefined,
    });
    await mountApp();
    await vi.waitFor(() => expect(qa(window, '.card')).toHaveLength(1));

    const card = cardByCompany(window, 'Acme');
    click(window, card.querySelector('[data-action="delete"]') as Element);

    await vi.waitFor(() =>
      expect(q(window, '.toast-msg').textContent).toBe('Application not found'),
    );
    expect(qa(window, '.card')).toHaveLength(1);
    expect(card.classList.contains('leaving')).toBe(false);
  });
});

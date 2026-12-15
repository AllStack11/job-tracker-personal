import type { Window } from 'happy-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  click,
  isoDateOffset,
  mountApp,
  q,
  qa,
  setupDom,
  submit,
  typeInto,
} from './dom';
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

async function openNewModal(): Promise<void> {
  await vi.waitFor(() => expect(q(window, '.app').hidden).toBe(false));
  click(window, q(window, '#new-btn'));
  await vi.waitFor(() => expect(q(window, '#modal').hidden).toBe(false));
  await vi.waitFor(() => expect(q(window, '#modal').classList.contains('open')).toBe(true));
}

describe('create application modal', () => {
  it('defaults the form, posts the payload, and renders the new card', async () => {
    startServer({ authenticated: true, applications: [] });
    await mountApp();
    await openNewModal();

    expect(q(window, '#modal-title').textContent).toBe('New application');
    expect(q<HTMLInputElement>(window, '#m-date').value).toBe(isoDateOffset(0));
    expect(q(window, '.status-option.selected').getAttribute('data-status')).toBe('Applied');
    expect(qa(window, '.status-option')).toHaveLength(5);

    typeInto(window, q<HTMLInputElement>(window, '#m-company'), 'Acme');
    typeInto(window, q<HTMLInputElement>(window, '#m-role'), 'Engineer');
    typeInto(window, q<HTMLInputElement>(window, '#m-link'), 'https://acme.test/job');
    typeInto(window, q<HTMLTextAreaElement>(window, '#m-notes'), 'Hello');
    click(window, q(window, '.status-option[data-status="Saved"]'));

    expect(q(window, '.status-option.selected').getAttribute('data-status')).toBe('Saved');

    submit(window, q<HTMLFormElement>(window, '#modal-form'));

    await vi.waitFor(() => expect(qa(window, '.card')).toHaveLength(1));
    const post = server.requests.find((r) => r.method === 'POST' && r.path === '/api/applications');
    expect(post?.body).toEqual({
      company: 'Acme',
      role: 'Engineer',
      link: 'https://acme.test/job',
      status: 'Saved',
      applied_date: isoDateOffset(0),
      notes: 'Hello',
    });

    expect(q(window, '.card-company').textContent).toBe('Acme');
    expect(q(window, '.status-pill').textContent).toContain('Saved');
    await vi.waitFor(() => expect(q(window, '.toast-msg').textContent).toBe('Application added'));
    await vi.waitFor(() => expect(q(window, '#modal').hidden).toBe(true));
    expect(q(window, '#empty').hidden).toBe(true);
  });

  it('requires company, role, and date before submitting', async () => {
    startServer({ authenticated: true, applications: [] });
    await mountApp();
    await openNewModal();

    submit(window, q<HTMLFormElement>(window, '#modal-form'));

    await vi.waitFor(() =>
      expect(q(window, '.toast-msg').textContent).toBe('Company, role and date are required'),
    );
    expect(server.requests.some((r) => r.method === 'POST')).toBe(false);
    expect(q(window, '#modal').hidden).toBe(false);
  });

  it('keeps the modal open and shows the API error when save fails', async () => {
    startServer({
      authenticated: true,
      applications: [],
      intercept: (req) =>
        req.method === 'POST' && req.path === '/api/applications'
          ? new Response(JSON.stringify({ error: 'Applied date must be YYYY-MM-DD' }), {
              status: 400,
            })
          : undefined,
    });
    await mountApp();
    await openNewModal();

    typeInto(window, q<HTMLInputElement>(window, '#m-company'), 'Acme');
    typeInto(window, q<HTMLInputElement>(window, '#m-role'), 'Engineer');
    submit(window, q<HTMLFormElement>(window, '#modal-form'));

    await vi.waitFor(() =>
      expect(q(window, '.toast-msg').textContent).toBe('Applied date must be YYYY-MM-DD'),
    );
    expect(q(window, '#modal').hidden).toBe(false);
    expect(q<HTMLButtonElement>(window, '#m-save').disabled).toBe(false);
  });
});

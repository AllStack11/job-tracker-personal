import type { Window } from 'happy-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cardByCompany, click, mountApp, q, qa, setupDom, submit, typeInto } from './dom';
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

describe('edit application modal', () => {
  it('prefills the form and submits a full update payload', async () => {
    startServer({
      authenticated: true,
      applications: [
        {
          company: 'Acme',
          role: 'Engineer',
          status: 'Interviewing',
          applied_date: '2026-01-15',
          link: 'https://acme.test/job',
          notes: 'Recruiter: Ana',
        },
      ],
    });
    await mountApp();
    await vi.waitFor(() => expect(qa(window, '.card')).toHaveLength(1));

    const card = cardByCompany(window, 'Acme');
    click(window, card.querySelector('[data-action="edit"]') as Element);
    await vi.waitFor(() => expect(q(window, '#modal').hidden).toBe(false));

    expect(q(window, '#modal-title').textContent).toBe('Edit application');
    expect(q<HTMLInputElement>(window, '#m-company').value).toBe('Acme');
    expect(q<HTMLInputElement>(window, '#m-role').value).toBe('Engineer');
    expect(q<HTMLInputElement>(window, '#m-link').value).toBe('https://acme.test/job');
    expect(q<HTMLInputElement>(window, '#m-date').value).toBe('2026-01-15');
    expect(q<HTMLTextAreaElement>(window, '#m-notes').value).toBe('Recruiter: Ana');
    expect(q(window, '.status-option.selected').getAttribute('data-status')).toBe('Interviewing');

    typeInto(window, q<HTMLInputElement>(window, '#m-company'), 'Globex');
    click(window, q(window, '.status-option[data-status="Offer"]'));
    submit(window, q<HTMLFormElement>(window, '#modal-form'));

    await vi.waitFor(() => expect(q(window, '.card-company').textContent).toBe('Globex'));
    const put = server.requests.find((r) => r.method === 'PUT');
    expect(put?.path).toBe(`/api/applications/${server.state.applications[0].id}`);
    expect(put?.body).toEqual({
      company: 'Globex',
      role: 'Engineer',
      link: 'https://acme.test/job',
      status: 'Offer',
      applied_date: '2026-01-15',
      notes: 'Recruiter: Ana',
    });
    expect(q(window, '.status-pill').textContent).toContain('Offer');
    await vi.waitFor(() => expect(q(window, '.toast-msg').textContent).toBe('Application updated'));
    await vi.waitFor(() => expect(q(window, '#modal').hidden).toBe(true));
  });

  it('trims whitespace in the submitted payload', async () => {
    startServer({
      authenticated: true,
      applications: [{ company: 'Acme', role: 'Engineer', applied_date: '2026-01-15' }],
    });
    await mountApp();
    await vi.waitFor(() => expect(qa(window, '.card')).toHaveLength(1));

    const card = cardByCompany(window, 'Acme');
    click(window, card.querySelector('[data-action="edit"]') as Element);
    await vi.waitFor(() => expect(q(window, '#modal').hidden).toBe(false));

    typeInto(window, q<HTMLInputElement>(window, '#m-company'), '  Globex  ');
    typeInto(window, q<HTMLTextAreaElement>(window, '#m-notes'), '  spaced  ');
    submit(window, q<HTMLFormElement>(window, '#modal-form'));

    await vi.waitFor(() => expect(server.requests.some((r) => r.method === 'PUT')).toBe(true));
    const put = server.requests.find((r) => r.method === 'PUT');
    expect(put?.body).toMatchObject({
      company: 'Globex',
      role: 'Engineer',
      notes: 'spaced',
    });
  });

  it('closes via cancel and the backdrop', async () => {
    startServer({ authenticated: true, applications: [] });
    await mountApp();
    await vi.waitFor(() => expect(q(window, '.app').hidden).toBe(false));

    click(window, q(window, '#new-btn'));
    await vi.waitFor(() => expect(q(window, '#modal').hidden).toBe(false));

    click(window, q(window, '#modal-cancel'));
    await vi.waitFor(() => expect(q(window, '#modal').hidden).toBe(true));

    click(window, q(window, '#new-btn'));
    await vi.waitFor(() => expect(q(window, '#modal').hidden).toBe(false));

    const modal = q(window, '#modal');
    modal.dispatchEvent(
      new (window as unknown as { MouseEvent: typeof MouseEvent }).MouseEvent('mousedown', {
        bubbles: true,
      }),
    );
    await vi.waitFor(() => expect(modal.hidden).toBe(true));
  });
});

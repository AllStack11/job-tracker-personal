import type { Window } from 'happy-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { click, mountApp, pressKey, q, qa, setupDom, typeInto } from './dom';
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

const twoApplications = [
  { company: 'Acme', role: 'Frontend Engineer', status: 'Applied', applied_date: '2026-01-10' },
  { company: 'Globex', role: 'Product Designer', status: 'Offer', applied_date: '2026-02-10' },
];

describe('search and filters', () => {
  it('filters by search query across company and role, case-insensitively', async () => {
    startServer({ authenticated: true, applications: twoApplications });
    await mountApp();
    await vi.waitFor(() => expect(qa(window, '.card')).toHaveLength(2));

    const search = q<HTMLInputElement>(window, '#search');

    typeInto(window, search, 'GLOBEX');
    expect(qa(window, '.card')).toHaveLength(1);
    expect(q(window, '.card-company').textContent).toBe('Globex');

    typeInto(window, search, 'product designer');
    expect(qa(window, '.card')).toHaveLength(1);
    expect(q(window, '.card-company').textContent).toBe('Globex');

    typeInto(window, search, 'engineer');
    expect(q(window, '.card-company').textContent).toBe('Acme');

    typeInto(window, search, 'no such company');
    expect(qa(window, '.card')).toHaveLength(0);
    expect(q(window, '#empty').hidden).toBe(false);

    typeInto(window, search, '');
    expect(qa(window, '.card')).toHaveLength(2);
    expect(q(window, '#empty').hidden).toBe(true);
  });

  it('filters by status pill and marks the active pill', async () => {
    startServer({ authenticated: true, applications: twoApplications });
    await mountApp();
    await vi.waitFor(() => expect(qa(window, '.card')).toHaveLength(2));

    click(window, q(window, '.filter-pill[data-filter="Offer"]'));
    expect(qa(window, '.card')).toHaveLength(1);
    expect(q(window, '.card-company').textContent).toBe('Globex');

    const active = qa(window, '.filter-pill').filter((p) => p.classList.contains('active'));
    expect(active.map((p) => p.getAttribute('data-filter'))).toEqual(['Offer']);

    click(window, q(window, '.filter-pill[data-filter="All"]'));
    expect(qa(window, '.card')).toHaveLength(2);
    expect(
      qa(window, '.filter-pill')
        .filter((p) => p.classList.contains('active'))
        .map((p) => p.getAttribute('data-filter')),
    ).toEqual(['All']);
  });

  it('combines the status filter and the search query', async () => {
    startServer({
      authenticated: true,
      applications: [
        { company: 'Acme', status: 'Applied', applied_date: '2026-03-01' },
        { company: 'Acme Labs', status: 'Offer', applied_date: '2026-02-01' },
        { company: 'Globex', status: 'Offer', applied_date: '2026-01-01' },
      ],
    });
    await mountApp();
    await vi.waitFor(() => expect(qa(window, '.card')).toHaveLength(3));

    click(window, q(window, '.filter-pill[data-filter="Offer"]'));
    expect(qa(window, '.card-company').map((el) => el.textContent)).toEqual([
      'Acme Labs',
      'Globex',
    ]);

    typeInto(window, q<HTMLInputElement>(window, '#search'), 'acme');
    expect(qa(window, '.card-company').map((el) => el.textContent)).toEqual(['Acme Labs']);
  });
});

describe('keyboard shortcuts', () => {
  it('focuses search with /, opens the modal with n, and closes it with Escape', async () => {
    startServer({ authenticated: true, applications: twoApplications });
    await mountApp();
    await vi.waitFor(() => expect(qa(window, '.card')).toHaveLength(2));

    const search = q<HTMLInputElement>(window, '#search');
    const modal = q(window, '#modal');

    expect(window.document.activeElement).not.toBe(search);
    pressKey(window, '/');
    expect(window.document.activeElement).toBe(search);

    // Shortcuts must not fire while typing in an input.
    pressKey(window, 'n');
    expect(modal.hidden).toBe(true);

    search.blur();
    pressKey(window, 'n');
    expect(modal.hidden).toBe(false);
    await vi.waitFor(() => expect(modal.classList.contains('open')).toBe(true));

    pressKey(window, 'Escape');
    expect(modal.classList.contains('open')).toBe(false);
    await vi.waitFor(() => expect(modal.hidden).toBe(true));
  });
});

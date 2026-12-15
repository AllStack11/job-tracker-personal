import type { Window } from 'happy-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cardByCompany, mountApp, q, qa, setupDom } from './dom';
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

describe('list rendering', () => {
  it('shows the empty state when there are no applications', async () => {
    startServer({ authenticated: true, applications: [] });
    await mountApp();

    await vi.waitFor(() => expect(q(window, '#empty').hidden).toBe(false));
    expect(qa(window, '.card')).toHaveLength(0);
    expect(q(window, '#list').textContent?.trim()).toBe('');
  });

  it('escapes untrusted company, role and notes', async () => {
    startServer({
      authenticated: true,
      applications: [
        {
          company: '<img src=x onerror="alert(1)">',
          role: '<script>alert(2)</script>',
          notes: 'A & B "quoted" <b>bold</b>',
        },
      ],
    });
    await mountApp();
    await vi.waitFor(() => expect(qa(window, '.card')).toHaveLength(1));

    const list = q(window, '#list');
    expect(list.innerHTML).not.toContain('<img');
    expect(list.innerHTML).not.toContain('<script');
    expect(list.innerHTML).not.toContain('<b>');
    expect(list.innerHTML).toContain('&lt;img');
    expect(q(window, '.card-company').textContent).toBe('<img src=x onerror="alert(1)">');
    expect(q(window, '.card-role').textContent).toBe('<script>alert(2)</script>');
    expect(q(window, '.card-notes').textContent).toBe('A & B "quoted" <b>bold</b>');
  });

  it('escapes unexpected status values coming from the database', async () => {
    const evilStatus = '"><img src=x onerror=alert(1)>';
    startServer({
      authenticated: true,
      applications: [{ company: 'Acme', status: evilStatus }],
    });
    await mountApp();
    await vi.waitFor(() => expect(qa(window, '.card')).toHaveLength(1));

    // No injected markup survives parsing.
    expect(qa(window, 'img')).toHaveLength(0);
    expect(q(window, '#list').querySelectorAll('script, b, img')).toHaveLength(0);
    const pill = q(window, '.status-pill');
    expect(pill.getAttribute('data-status')).toBe(evilStatus);
    expect(pill.textContent).toContain(evilStatus);
  });

  it('renders notes only when present', async () => {
    startServer({
      authenticated: true,
      applications: [
        { company: 'With notes', notes: 'Call back Friday' },
        { company: 'Without notes', notes: '' },
      ],
    });
    await mountApp();
    await vi.waitFor(() => expect(qa(window, '.card')).toHaveLength(2));

    expect(qa(window, '.card-notes')).toHaveLength(1);
    expect(q(window, '.card-notes').textContent).toBe('Call back Friday');
  });

  it('normalizes links and hides unsafe protocols behind https', async () => {
    startServer({
      authenticated: true,
      applications: [
        { company: 'Plain', link: 'example.com/jobs/1' },
        { company: 'Script', link: 'javascript:alert(1)' },
        { company: 'No link', link: '' },
      ],
    });
    await mountApp();
    await vi.waitFor(() => expect(qa(window, '.card')).toHaveLength(3));

    const plainLink = cardByCompany(window, 'Plain').querySelector('.card-link') as HTMLAnchorElement;
    expect(plainLink.getAttribute('href')).toBe('https://example.com/jobs/1');
    expect(plainLink.getAttribute('target')).toBe('_blank');
    expect(plainLink.getAttribute('rel')).toContain('noopener');

    const scriptLink = cardByCompany(window, 'Script').querySelector(
      '.card-link',
    ) as HTMLAnchorElement;
    expect(scriptLink.getAttribute('href')).toBe('https://javascript:alert(1)');

    expect(cardByCompany(window, 'No link').querySelector('.card-link')).toBeNull();
  });
});

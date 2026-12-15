import type { Window } from 'happy-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cardByCompany, isoDateOffset, mountApp, q, qa, setupDom } from './dom';
import { createFakeServer, makeApplication, type FakeServer, type FakeServerOptions } from './fake-server';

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

describe('list metadata', () => {
  it('formats applied dates and relative time', async () => {
    const today = isoDateOffset(0);
    const threeDaysAgo = isoDateOffset(-3);
    const upcoming = isoDateOffset(5);
    startServer({
      authenticated: true,
      applications: [
        { company: 'Today', applied_date: today },
        { company: 'Past', applied_date: threeDaysAgo },
        { company: 'Future', applied_date: upcoming },
      ],
    });
    await mountApp();
    await vi.waitFor(() => expect(qa(window, '.card')).toHaveLength(3));

    expect(cardByCompany(window, 'Today').querySelector('.meta-ago')?.textContent).toBe('today');
    expect(cardByCompany(window, 'Past').querySelector('.meta-ago')?.textContent).toBe('3d ago');
    expect(cardByCompany(window, 'Future').querySelector('.meta-ago')?.textContent).toBe(
      'upcoming',
    );

    const [y, m, d] = threeDaysAgo.split('-').map(Number);
    const expectedDate = new Date(y, m - 1, d).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    expect(cardByCompany(window, 'Past').querySelector('.meta-date')?.textContent).toBe(
      expectedDate,
    );
  });

  it('renders filter pills with per-status counts', async () => {
    startServer({
      authenticated: true,
      applications: [
        { company: 'A', status: 'Saved' },
        { company: 'B', status: 'Applied' },
        { company: 'C', status: 'Applied' },
        { company: 'D', status: 'Interviewing' },
        { company: 'E', status: 'Offer' },
        { company: 'F', status: 'Rejected' },
      ],
    });
    await mountApp();
    await vi.waitFor(() => expect(qa(window, '.card')).toHaveLength(6));

    const pills = qa(window, '.filter-pill').map((pill) => [
      pill.getAttribute('data-filter'),
      pill.querySelector('.count')?.textContent,
    ]);
    expect(pills).toEqual([
      ['All', '6'],
      ['Saved', '1'],
      ['Applied', '2'],
      ['Interviewing', '1'],
      ['Offer', '1'],
      ['Rejected', '1'],
    ]);
    expect(q(window, '.filter-pill').classList.contains('active')).toBe(true);
  });

  it('renders summary stats including the response rate', async () => {
    startServer({
      authenticated: true,
      applications: [
        { company: 'A', status: 'Saved' },
        { company: 'B', status: 'Applied' },
        { company: 'C', status: 'Applied' },
        { company: 'D', status: 'Interviewing' },
        { company: 'E', status: 'Offer' },
        { company: 'F', status: 'Rejected' },
      ],
    });
    await mountApp();
    await vi.waitFor(() => expect(qa(window, '.card')).toHaveLength(6));

    expect(qa(window, '.stat-label').map((el) => el.textContent)).toEqual([
      'Total applications',
      'Interviewing',
      'Offers',
      'Response rate',
    ]);
    expect(qa(window, '.stat-sub').map((el) => el.textContent)).toEqual([
      '1 saved',
      'in progress',
      'received',
      'to interview / offer',
    ]);

    // Counters animate from zero, so wait for the final values.
    await vi.waitFor(
      () => {
        expect(qa(window, '.stat-value').map((el) => el.textContent)).toEqual([
          '6',
          '1',
          '1',
          '40%',
        ]);
      },
      { timeout: 5000 },
    );
  });

  it('shows an em dash for the response rate with no responded applications', async () => {
    startServer({
      authenticated: true,
      applications: [makeApplication({ company: 'Saved only', status: 'Saved' })],
    });
    await mountApp();
    await vi.waitFor(() => expect(qa(window, '.card')).toHaveLength(1));

    expect(qa(window, '.stat-value')[3].textContent).toBe('—');
  });
});

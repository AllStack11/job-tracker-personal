import { vi } from 'vitest';
import type { TestApplication } from './dom';

export type RecordedRequest = { method: string; path: string; body: any };

export type FakeServerOptions = {
  applications?: Array<Partial<TestApplication>>;
  authenticated?: boolean;
  password?: string;
  /** Return a Response to short-circuit the default handler. */
  intercept?: (req: RecordedRequest) => Response | undefined;
};

let idCounter = 0;

export function makeApplication(overrides: Partial<TestApplication> = {}): TestApplication {
  idCounter += 1;
  return {
    id: `app-${idCounter}`,
    company: 'Acme',
    role: 'Software Engineer',
    status: 'Applied',
    applied_date: '2026-01-15',
    link: '',
    notes: '',
    created_at: '2026-01-15T10:00:00.000Z',
    updated_at: '2026-01-15T10:00:00.000Z',
    ...overrides,
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export type FakeServer = {
  fetch: ReturnType<typeof vi.fn>;
  requests: RecordedRequest[];
  state: { applications: TestApplication[]; authenticated: boolean };
};

/** In-memory stand-in for the Worker API, mirroring its behaviour and shapes. */
export function createFakeServer(options: FakeServerOptions = {}): FakeServer {
  const password = options.password ?? 'secret';
  let applications = (options.applications ?? []).map(makeApplication);
  let authenticated = options.authenticated ?? false;
  const requests: RecordedRequest[] = [];

  const handler = async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const pathname = url.startsWith('http') ? new URL(url).pathname : url.split('?')[0];
    const method = (init.method ?? 'GET').toUpperCase();
    const body = typeof init.body === 'string' && init.body ? JSON.parse(init.body) : undefined;

    const req: RecordedRequest = { method, path: pathname, body };
    requests.push(req);

    const intercepted = options.intercept?.(req);
    if (intercepted) return intercepted;

    if (pathname === '/api/session' && method === 'GET') return jsonResponse({ authenticated });

    if (pathname === '/api/login' && method === 'POST') {
      if (body?.password === password) {
        authenticated = true;
        return jsonResponse({ ok: true });
      }
      return jsonResponse({ error: 'Incorrect password' }, 401);
    }

    if (pathname === '/api/logout' && method === 'POST') {
      authenticated = false;
      return jsonResponse({ ok: true });
    }

    if (!authenticated) return jsonResponse({ error: 'Unauthorized' }, 401);

    if (pathname === '/api/applications' && method === 'GET') {
      return jsonResponse({ applications: applications.map((a) => ({ ...a })) });
    }

    if (pathname === '/api/applications' && method === 'POST') {
      if (!body?.company) return jsonResponse({ error: 'Company is required' }, 400);
      if (!body?.role) return jsonResponse({ error: 'Role is required' }, 400);
      const now = '2026-06-01T12:00:00.000Z';
      const created: TestApplication = {
        id: `new-${applications.length + 1}`,
        company: String(body.company),
        role: String(body.role),
        status: body.status ?? 'Applied',
        applied_date: String(body.applied_date ?? ''),
        link: body.link ?? '',
        notes: body.notes ?? '',
        created_at: now,
        updated_at: now,
      };
      applications.push(created);
      return jsonResponse({ application: { ...created } }, 201);
    }

    const match = pathname.match(/^\/api\/applications\/([^/]+)$/);
    if (match && method === 'PUT') {
      const found = applications.find((a) => a.id === decodeURIComponent(match[1]));
      if (!found) return jsonResponse({ error: 'Application not found' }, 404);
      Object.assign(found, body, { updated_at: '2026-06-02T12:00:00.000Z' });
      return jsonResponse({ application: { ...found } });
    }

    if (match && method === 'DELETE') {
      const index = applications.findIndex((a) => a.id === decodeURIComponent(match[1]));
      if (index === -1) return jsonResponse({ error: 'Application not found' }, 404);
      applications.splice(index, 1);
      return jsonResponse({ ok: true });
    }

    return jsonResponse({ error: 'Not found' }, 404);
  };

  return {
    fetch: vi.fn(handler),
    requests,
    state: {
      get applications() {
        return applications;
      },
      set applications(value: TestApplication[]) {
        applications = value;
      },
      get authenticated() {
        return authenticated;
      },
      set authenticated(value: boolean) {
        authenticated = value;
      },
    },
  };
}

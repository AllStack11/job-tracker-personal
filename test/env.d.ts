import type { D1Migration } from '@cloudflare/vitest-pool-workers/config';

declare module 'cloudflare:test' {
  interface ProvidedEnv {
    DB: D1Database;
    ASSETS: Fetcher;
    APP_PASSWORD?: string;
    SESSION_SECRET?: string;
    TEST_MIGRATIONS: D1Migration[];
  }
}

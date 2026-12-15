import { defineWorkersConfig, readD1Migrations } from '@cloudflare/vitest-pool-workers/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineWorkersConfig(async () => {
  const migrations = await readD1Migrations(path.join(root, 'migrations'));

  return {
    test: {
      name: 'api',
      include: ['test/api/**/*.test.ts'],
      setupFiles: [path.join(root, 'test/setup.ts')],
      poolOptions: {
        workers: {
          singleWorker: true,
          wrangler: { configPath: path.join(root, 'wrangler.jsonc') },
          miniflare: {
            bindings: {
              APP_PASSWORD: 'test-password',
              SESSION_SECRET: 'test-session-secret',
              TEST_MIGRATIONS: migrations,
            },
          },
        },
      },
    },
  };
});

import { applyD1Migrations, env } from 'cloudflare:test';

// Runs once per test file, before any test. Isolated storage keeps the schema
// but rolls back per-test writes, so every test starts with empty tables.
await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getPlatformProxy } from 'wrangler';
import worker from '../src/index.js';

test('readiness reports a missing binding or schema and accepts a migrated local D1', async t => {
  const platform = await getPlatformProxy({
    configPath: 'wrangler.atomic-test.jsonc',
    persist: false,
    remoteBindings: false,
    envFiles: []
  });
  t.after(() => platform.dispose());
  const DB = platform.env.DB;
  const request = (path, env) => worker.fetch(new Request(`http://registry.local${path}`), env);
  const expected = { ok: false, service: 'domislink-central-services-registry', database: 'unavailable' };

  assert.equal((await request('/health', {})).status, 200);
  for (const env of [{}, { DB }]) {
    const response = await request('/ready', env);
    assert.equal(response.status, 503);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await response.json(), expected);
  }

  const migration = readFileSync(new URL('../migrations/0001_initial.sql', import.meta.url), 'utf8');
  for (const statement of migration.split(';').filter(sql => sql.trim())) {
    await DB.prepare(statement).run();
  }
  const response = await request('/ready', { DB });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ...expected, ok: true, database: 'ready' });
  assert.equal((await request('/v1/services', { DB })).status, 401);
  assert.equal((await DB.prepare('SELECT count(*) AS total FROM audit_events').first()).total, 0);
});

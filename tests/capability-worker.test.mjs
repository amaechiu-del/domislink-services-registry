import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import test from 'node:test';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import { CENTRES } from '../sdk/integrations.mjs';
import { createRegistryClient } from '../sdk/registry-client.mjs';

const requireWranglerDependency = createRequire(import.meta.resolve('wrangler'));
const { build } = requireWranglerDependency('esbuild');
const { Miniflare, Response, convertV4MiniflareOptions } = requireWranglerDependency('miniflare');

async function applyMigration(db, filename) {
  const source = await readFile(new URL('../migrations/' + filename, import.meta.url), 'utf8');
  const statements = source.replace(/^\s*--.*$/gm, '').split(';').map(sql => sql.trim()).filter(Boolean);
  await db.batch(statements.map(sql => db.prepare(sql)));
}

test('Registry Worker discovers capabilities with signed roles and local D1 inventory', async t => {
  const issuer = 'https://fixture-issuer.example';
  const audience = 'domislink-central-services-registry';
  const registryOrigin = 'https://fixture-registry.example';
  const { privateKey, publicKey } = await generateKeyPair('RS256');
  const jwk = { ...await exportJWK(publicKey), kid: 'registry-fixture', alg: 'RS256' };
  const { outputFiles } = await build({
    entryPoints: ['src/index.js'], bundle: true, format: 'esm', platform: 'browser', write: false
  });
  const worker = new Miniflare(convertV4MiniflareOptions({
    script: outputFiles[0].text, modules: true, compatibilityDate: '2025-01-09',
    d1Databases: ['DB'],
    bindings: {
      SSO_ISSUER: issuer,
      SSO_JWKS_URL: issuer + '/oauth/jwks',
      REGISTRY_AUDIENCE: audience
    },
    outboundService: request => {
      assert.equal(request.url, issuer + '/oauth/jwks');
      return Response.json({ keys: [jwk] });
    }
  }));
  t.after(() => worker.dispose());

  const db = await worker.getD1Database('DB');
  await applyMigration(db, '0001_initial.sql');
  await db.prepare(`INSERT INTO services (id, name, category, lifecycle, environment) VALUES
    ('portal', 'OneLink', 'identity', 'ready', 'staging'),
    ('studio', 'AI Studio', 'identity', 'ready', 'staging'),
    ('billing', 'Payment', 'payments', 'ready', 'staging')`).run();

  const issue = ({ claims = { scope: 'services:read' }, issuerValue = issuer, aud = audience, expires = '5m' } = {}) => {
    const token = new SignJWT(claims).setProtectedHeader({ alg: 'RS256', kid: jwk.kid })
      .setIssuer(issuerValue).setAudience(aud).setSubject('fixture-operator');
    if (expires) token.setExpirationTime(expires);
    return token.sign(privateKey);
  };

  const call = (path, token, method = 'GET') => worker.dispatchFetch(registryOrigin + path, {
    method,
    headers: token ? { authorization: 'Bearer ' + token } : {}
  });
  const reader = await issue();
  const capabilityPath = '/v1/capabilities';
  assert.equal((await call(capabilityPath)).status, 401);
  assert.equal((await call(capabilityPath, await issue({ aud: 'different-service' }))).status, 401);
  assert.equal((await call(capabilityPath, await issue({ issuerValue: 'https://different.example' }))).status, 401);
  assert.equal((await call(capabilityPath, await issue({ expires: '0s' }))).status, 401);
  assert.equal((await call(capabilityPath, await issue({ expires: null }))).status, 401);
  assert.equal((await call(capabilityPath, await issue({ claims: { scope: 'openid' } }))).status, 403);
  assert.equal((await call(capabilityPath, reader, 'POST')).status, 405);
  assert.equal((await call('/v1/services', reader, 'POST')).status, 403);
  assert.equal((await call('/v1/approvals', reader)).status, 403);

  const client = createRegistryClient({
    origin: registryOrigin, accessToken: reader, fetchImpl: (url, options) => worker.dispatchFetch(url.href, options)
  });
  assert.equal((await client.listServices()).services.length, 3);
  const redirectedClient = createRegistryClient({
    origin: registryOrigin, accessToken: reader, fetchImpl: async (url, options) => {
      assert.equal(options.redirect, 'manual');
      return Response.redirect('https://different.example/');
    }
  });
  await assert.rejects(redirectedClient.listCapabilities(), { status: 302 });
  assert.deepEqual(await client.listCapabilities(), {
    schemaVersion: 1,
    capabilities: Object.entries(CENTRES).map(([id, { name, required }]) => ({ id, name, required }))
  });

  await applyMigration(db, '0002_service_capabilities.sql');
  await db.prepare(`INSERT INTO service_capabilities (service_id, capability_id) VALUES
    ('portal', 'identity'), ('studio', 'identity'), ('studio', 'ai'), ('billing', 'payments')`).run();

  const filters = { capability: 'identity', environment: 'staging', limit: 1 };
  const page1 = await client.listServices(filters);
  assert.deepEqual(page1.services.map(service => service.id), ['studio']);
  assert.equal(page1.nextCursor, 'studio');
  const page2 = await client.listServices({ ...filters, cursor: page1.nextCursor });
  assert.deepEqual(page2.services.map(service => service.id), ['portal']);
  assert.equal(page2.nextCursor, null);
  const studios = await client.listServices({ capability: 'ai', environment: 'staging' });
  assert.deepEqual(studios.services.map(({ id, name }) => ({ id, name })), [{ id: 'studio', name: 'AI Studio' }]);
  assert.deepEqual((await client.listServices({ capability: 'advertising' })).services, []);
  await assert.rejects(client.listServices({ ...filters, cursor: 'billing' }), { status: 400 });
  await assert.rejects(client.listServices({ capability: 'missing' }), { status: 400 });
  assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM services').first()).n, 3);
  assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM service_capabilities').first()).n, 4);
  assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM audit_events').first()).n, 0);
  assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM integration_approvals').first()).n, 0);
});

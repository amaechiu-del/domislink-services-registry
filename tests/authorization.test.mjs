import assert from 'node:assert/strict';
import test from 'node:test';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import {makeWorker} from '../src/index.js';

test('registry enforces the token audience, read scope and administrator permissions', async t => {
  const { privateKey, publicKey } = await generateKeyPair('RS256');
  const jwk = { ...await exportJWK(publicKey), kid: 'registry-test', alg: 'RS256' };
  const worker=makeWorker(()=>createLocalJWKSet({keys:[jwk]}));

  const batches = [];
  const env = {
    SSO_ISSUER: 'https://sso.domislink.com',
    SSO_JWKS_URL: 'https://sso.domislink.com/oauth/jwks',
    APP_ENV:'production',REGISTRY_LEGACY_OPERATOR_ENABLED:'true',
    REGISTRY_AUDIENCE: 'domislink-central-services-registry',
    DB: {
      prepare: sql => ({
        bind: (...args) => ({ sql, args, all: async () => ({ results: [] }) })
      }),
      batch: async statements => batches.push(statements)
    }
  };
  const issue = (claims, audience = env.REGISTRY_AUDIENCE) => {
    const now=Math.floor(Date.now()/1000);
    return new SignJWT(claims).setProtectedHeader({alg:'RS256',kid:jwk.kid})
      .setIssuer(env.SSO_ISSUER).setAudience(audience).setSubject('test-user')
      .setIssuedAt(now).setNotBefore(now).setExpirationTime(now+900).setJti('fixture-'+crypto.randomUUID()).sign(privateKey);
  };
  const request = (token, method = 'GET') => worker.fetch(new Request(
    'https://registry.example/v1/services',
    {
      method,
      headers: token ? { authorization: `Bearer ${token}` } : {},
      body: method === 'POST' ? JSON.stringify({ id: 'sample', name: 'Sample', category: 'test' }) : undefined
    }
  ), env);

  assert.equal((await request()).status, 401);
  assert.equal((await request('opaque-token')).status, 401);
  assert.equal((await request(await issue({ scope: 'services:read' }, 'another-app'))).status, 401);
  assert.equal((await request(await issue({ scope: 'openid' }))).status, 403);

  const reader = await issue({ scope: 'services:read' });
  assert.equal((await request(reader)).status, 200);
  assert.equal((await request(reader, 'POST')).status, 403);
  assert.equal((await request(await issue({ scope: 'services:write' }), 'POST')).status, 403);

  const admin = await issue({ scope: 'services:write', roles: ['domislink:services:admin'] });
  assert.equal((await request(admin, 'POST')).status, 201);
  assert.equal(batches.length, 1);
  assert.match(batches[0][0].sql, /INSERT INTO services/);
  assert.match(batches[0][1].sql, /INSERT INTO audit_events/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPair,SignJWT} from 'jose';
import {authenticate,registryAuthConfig,serviceReadClients,requireReader,requireAdmin} from '../src/auth.mjs';
const issuer='https://sso.domislink.com',audience='domislink-central-services-registry';
const {privateKey,publicKey}=await generateKeyPair('RS256');
const wrong=await generateKeyPair('RS256');
const map=[{clientId:'approved-client',subject:'service:approved-client',allowedServices:['identity','city']}];
const env={APP_ENV:'production',SSO_ISSUER:issuer,SSO_JWKS_URL:issuer+'/oauth/jwks',REGISTRY_AUDIENCE:audience,REGISTRY_SERVICE_READ_ENABLED:'true',REGISTRY_SERVICE_READ_CLIENTS_JSON:JSON.stringify(map)};
const request=value=>new Request('https://registry.domislink.com/v1/services',{headers:value?{Authorization:'Bearer '+value}:{}});
const check=(token,e=env)=>authenticate(request(token),e,()=>publicKey);
const issue=(overrides={},key=privateKey,header={alg:'RS256',typ:'JWT'})=>{
 const now=Math.floor(Date.now()/1000);
 return new SignJWT({iss:issuer,aud:audience,sub:'service:approved-client',client_id:'approved-client',token_use:'service',scope:'services:read',iat:now,nbf:now,exp:now+300,jti:crypto.randomUUID(),...overrides}).setProtectedHeader(header).sign(key);
};
test('fixed exact issuer, OAuth JWKS and audience; staging cannot trust production',()=>{
 assert.ok(registryAuthConfig(env));for(const patch of [{SSO_JWKS_URL:issuer+'/.well-known/jwks.json'},{SSO_JWKS_URL:'https://attacker.test/oauth/jwks'},{SSO_ISSUER:'https://attacker.test'},{REGISTRY_AUDIENCE:'other'},{APP_ENV:'staging'},{APP_ENV:'unknown'}])assert.equal(registryAuthConfig({...env,...patch}),null);
 const staging='https://sso-staging.domislink.com';assert.ok(registryAuthConfig({...env,APP_ENV:'staging',SSO_ISSUER:staging,SSO_JWKS_URL:staging+'/oauth/jwks'}));
});
test('service mapping is explicit, bounded and fails closed for malformed/duplicate grants',()=>{
 assert.deepEqual(serviceReadClients(env).get('approved-client'),{subject:'service:approved-client',allowedServices:['identity','city']});
 for(const rows of [[],[...map,...map],[{...map[0],subject:'operator'}],[{...map[0],allowedServices:['identity','identity']}],[{...map[0],allowedServices:['*']}],[{...map[0],extra:true}]])assert.equal(serviceReadClients({...env,REGISTRY_SERVICE_READ_CLIENTS_JSON:JSON.stringify(rows)}),null);
 assert.equal(serviceReadClients({...env,REGISTRY_SERVICE_READ_ENABLED:'false'}),null);
});
test('exact real SSO machine grant grants only read and configured IDs',async()=>{
 const actor=await check(await issue());assert.deepEqual(actor,{kind:'service',sub:'service:approved-client',allowedServices:['identity','city']});assert.equal(requireReader(actor),true);assert.equal(requireAdmin(actor),false);
 assert.equal(await check(await issue(),{...env,REGISTRY_SERVICE_READ_ENABLED:'false'}),null);
 assert.equal(await check(await issue(),{...env,REGISTRY_SERVICE_READ_CLIENTS_JSON:'[]'}),null);
});
test('rejects opaque browser tokens, wrong signature, multi-audience, wrong purpose, unapproved subject and scope widening',async()=>{
 assert.equal(await check('a'.repeat(43)),null);assert.equal(await check(null),null);assert.equal(await check(await issue({},wrong.privateKey)),null);
 for(const patch of [{aud:'other'},{aud:[audience]},{iss:'https://other.domislink.com'},{client_id:'unapproved-client'},{sub:'service:other'},{scope:'services:write'},{scope:'services:read services:write'},{token_use:'identity'},{roles:[]},{permissions:[]},{jti:'not-uuid'}])assert.equal(await check(await issue(patch)),null);
 for(const field of ['exp','nbf','iat','jti'])assert.equal(await check(await issue({[field]:undefined})),null);
 const now=Math.floor(Date.now()/1000);for(const patch of [{iat:now-360,nbf:now-360,exp:now-60},{exp:now+900},{nbf:now+60,iat:now+60,exp:now+360}])assert.equal(await check(await issue(patch)),null);
 assert.equal(await check(await issue({},privateKey,{alg:'RS256'})),null);
});
test('ordinary login is never operator authority; legacy reviewed operator token requires explicit flag and current signed 900s contract',async()=>{
 const now=Math.floor(Date.now()/1000),legacy=await issue({sub:'operator-fixture',token_use:undefined,client_id:undefined,iat:now,nbf:now,exp:now+900,scope:'services:write',roles:['domislink:services:admin']});
 assert.equal(await check(legacy),null);const actor=await check(legacy,{...env,REGISTRY_LEGACY_OPERATOR_ENABLED:'true'});assert.equal(requireAdmin(actor),true);
 const login=await issue({sub:'operator-fixture',token_use:undefined,client_id:undefined,iat:now,nbf:undefined,exp:now+900,jti:undefined,scope:'openid'});
 assert.equal(await check(login,{...env,REGISTRY_LEGACY_OPERATOR_ENABLED:'true'}),null);
});

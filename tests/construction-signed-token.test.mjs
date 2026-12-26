import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {generateKeyPairSync,sign} from 'node:crypto';
import worker from '../src/index.js';

test('signed RS256 tokens enforce dashboard and evidence access end to end',async t=>{
 const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048});
 const jwk={...publicKey.export({format:'jwk'}),kid:'fixture',alg:'RS256',use:'sig'};
 const server=createServer((req,res)=>{
  if(req.url!=='/jwks'){res.writeHead(404).end();return;}
  res.writeHead(200,{'content-type':'application/json'}).end(JSON.stringify({keys:[jwk]}));
 });
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 t.after(()=>new Promise(resolve=>server.close(resolve)));
 const issuer='https://issuer.example.test',audience='registry-fixture';
 const now=Math.floor(Date.now()/1000);
 const claims={iss:issuer,aud:audience,sub:'fixture-user',exp:now+600,scope:'construction:read',appIds:['private']};
 const encode=value=>Buffer.from(JSON.stringify(value)).toString('base64url');
 const token=(overrides={},header={})=>{
  const body={...claims,...overrides};
  for(const key of Object.keys(body))if(body[key]===undefined)delete body[key];
  const input=encode({alg:'RS256',kid:'fixture',typ:'JWT',...header})+'.'+encode(body);
  return input+'.'+sign('RSA-SHA256',Buffer.from(input),privateKey).toString('base64url');
 };
 const dbCalls=[];
 const db={prepare(sql){return {bind(...args){
  dbCalls.push({sql,args});
  if(sql.includes('construction_application_grant')){
   assert.equal(args[0],'fixture-user');
   assert.ok(Number.isSafeInteger(args[1]));
   return {all:async()=>({results:[{appId:'allowed'}]})};
  }
  if(sql.includes('FROM services')){assert.deepEqual(args,['allowed']);return {first:async()=>({repository:'owner/repo'})};}
  assert.equal(args[0],'allowed');
  return {all:async()=>({results:[]})};
 }}}};
 const env={DB:db,SSO_ISSUER:issuer,REGISTRY_AUDIENCE:audience,SSO_JWKS_URL:'http://127.0.0.1:'+server.address().port+'/jwks',CONSTRUCTION_DASHBOARD_ENABLED:'true'};
 const dashboard='/v1/construction/dashboard?app=allowed';
 const evidence='/v1/construction/evidence?app=allowed&item=fixture';
 const call=(path,jwt,overrides={})=>worker.fetch(new Request('https://registry.example.test'+path,{headers:{authorization:'Bearer '+jwt,'x-app-ids':'private'}}),{...env,...overrides});

 const valid=token();
 for(const path of [dashboard,evidence]){
  const res=await call(path,valid);
  assert.equal(res.status,200);
  assert.equal(res.headers.get('cache-control'),'no-store');
  const before=dbCalls.length;
  const [header,payload,signature]=valid.split('.');
  const invalid=[
   token({iss:'https://wrong.example.test'}),token({aud:'wrong'}),
   token({exp:now-10}),token({exp:undefined}),token({sub:undefined}),
   token({nbf:now+3600}),
   token({}, {kid:'unknown'}),
   header+'.'+encode({...claims,sub:'forged'})+'.'+signature
  ];
  for(const jwt of invalid)assert.equal((await call(path,jwt)).status,401);
  assert.equal((await call(path,token({scope:'services:read'}))).status,403);
  assert.equal((await call(path,valid,{CONSTRUCTION_DASHBOARD_ENABLED:'false'})).status,404);
  assert.equal(dbCalls.length,before,'invalid credentials, scope or disabled routes must not query D1');
  const privatePath=path.replace('app=allowed','app=private');
  assert.equal((await call(privatePath,valid)).status,403);
  assert.equal(dbCalls.length,before+1,'only trusted grants may be looked up for denied application');
 }
});

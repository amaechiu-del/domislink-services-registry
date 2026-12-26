import test from 'node:test';
import assert from 'node:assert/strict';
import {cloudflareEvidenceLink as link} from '../lib/cloudflare-evidence-links.mjs';
test('Cloudflare project navigation requires approved target and deployment identifier',()=>{
 const target={accountId:'a'.repeat(32),kind:'worker',environment:'preview',project:'registry',deploymentId:'12345678-1234-1234-1234-123456789abc'};
 assert.equal(link(target,[target]).url,'https://dash.cloudflare.com/'+target.accountId+'/workers/services/view/registry');
 for(const change of [{accountId:'b'.repeat(32)},{project:'other'},{environment:'production'},{environment:undefined},{kind:'pages'},{project:'../evil'},{deploymentId:'invalid'}])assert.equal(link({...target,...change},[target]),null);
 const pages={...target,kind:'pages'};
 assert.equal(link(pages,[pages]).url,'https://dash.cloudflare.com/'+target.accountId+'/pages/view/registry');
});

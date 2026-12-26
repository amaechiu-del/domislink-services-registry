import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectAssetSignature} from '../lib/intelligence-asset-inspection.mjs';
test('signature checks reject mismatched types and short inputs',()=>{
 const png=new Uint8Array([137,80,78,71,13,10,26,10,0,0,0,0]);
 assert.equal(inspectAssetSignature(png,'image/png'),true);
 assert.equal(inspectAssetSignature(png,'application/pdf'),false);
 assert.equal(inspectAssetSignature(new TextEncoder().encode('<html>bad</html>'),'image/png'),false);
 assert.equal(inspectAssetSignature(png.slice(0,8),'image/png'),false);
});

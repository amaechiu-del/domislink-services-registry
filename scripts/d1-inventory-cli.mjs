import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {readInventory} from './d1-inventory-readonly.mjs';
import {readWorkerBindings,compareBindings} from './d1-worker-bindings.mjs';
import {discoverScripts,driftReport} from './d1-account-discovery.mjs';
import {extendedDiscovery} from './d1-extended-discovery.mjs';
import {snapshot,forecast} from './d1-history.mjs';
import {readiness,redact} from './d1-readiness.mjs';
import {report} from './d1-governance-report.mjs';
export async function run(args,env,fetcher=fetch){
 if(args[0]==='--review-snapshot'){
 if(args.length!==4)throw Error('Expected scan, evidence and independently administered trust files');
 const load=p=>JSON.parse(readFileSync(p,'utf8').replace(/^\uFEFF/,''));
 const scan=load(args[1]),bundle=load(args[2]),trust=load(args[3]);
 return redact(scan,readiness(scan,bundle,trust));
 }
 if(args.length!==2||!['--read-only','--account-scan'].includes(args[0]))throw Error('Usage: --read-only <local worker selection JSON>');
 const account=env.CLOUDFLARE_ACCOUNT_ID,token=env.CLOUDFLARE_API_TOKEN;
 const selection=JSON.parse(readFileSync(args[1],'utf8'));
 if(selection.account!==account||selection.mode!=='read-only'||(args[0]==='--read-only'&&!Array.isArray(selection.workers)))throw Error('Account or mode mismatch');
 const manifest=JSON.parse(readFileSync(new URL('./d1-ownership-manifest.json',import.meta.url),'utf8'));
 const inventory=await readInventory({account,token,fetcher});
 if(args[0]==='--account-scan'){
 const discovery=await discoverScripts({account,token,fetcher});
 const extended=await extendedDiscovery({account,token,environments:selection.environments??[],fetcher});
 const combined=[...discovery.bindings,...extended.bindings.map(b=>({...b,worker:b.kind+':'+b.name+':'+b.environment,uuid:b.uuid.toLowerCase()}))];
 return {...driftReport({inventory,discovery:{...discovery,bindings:combined,limitations:[...discovery.limitations,...extended.limitations]},expected:selection.expectedBindings??[]}),extendedIssues:extended.issues,snapshot:snapshot({account,observedAt:inventory.observedAt,databases:inventory.databases,bindings:combined,source:'cloudflare-api'}),quotaForecast:selection.forecast?forecast({...selection.forecast,count:inventory.databases.length}):null};
 }
 const observed=await readWorkerBindings({account,token,workers:selection.workers,fetcher});
 return {...report({inventory,manifest,bindings:observed.bindings,quotaEvidence:selection.quotaEvidence}),bindingCoverage:observed.coverage,missingBindings:observed.missing,bindingReview:compareBindings(inventory,manifest,observed)};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{console.log(JSON.stringify(await run(process.argv.slice(2),process.env),null,2));}catch{console.error('Read-only inventory failed; no changes made. Check account, token permissions and selection.');process.exitCode=1;}
}

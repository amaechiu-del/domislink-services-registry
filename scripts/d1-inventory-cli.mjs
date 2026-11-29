import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {readInventory} from './d1-inventory-readonly.mjs';
import {readWorkerBindings,compareBindings} from './d1-worker-bindings.mjs';
import {discoverScripts,driftReport} from './d1-account-discovery.mjs';
import {report} from './d1-governance-report.mjs';
export async function run(args,env,fetcher=fetch){
 if(args.length!==2||!['--read-only','--account-scan'].includes(args[0]))throw Error('Usage: --read-only <local worker selection JSON>');
 const account=env.CLOUDFLARE_ACCOUNT_ID,token=env.CLOUDFLARE_API_TOKEN;
 const selection=JSON.parse(readFileSync(args[1],'utf8'));
 if(selection.account!==account||selection.mode!=='read-only'||(args[0]==='--read-only'&&!Array.isArray(selection.workers)))throw Error('Account or mode mismatch');
 const manifest=JSON.parse(readFileSync(new URL('./d1-ownership-manifest.json',import.meta.url),'utf8'));
 const inventory=await readInventory({account,token,fetcher});
 if(args[0]==='--account-scan'){
 const discovery=await discoverScripts({account,token,fetcher});
 return driftReport({inventory,discovery,expected:selection.expectedBindings??[]});
 }
 const observed=await readWorkerBindings({account,token,workers:selection.workers,fetcher});
 return {...report({inventory,manifest,bindings:observed.bindings,quotaEvidence:selection.quotaEvidence}),bindingCoverage:observed.coverage,missingBindings:observed.missing,bindingReview:compareBindings(inventory,manifest,observed)};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{console.log(JSON.stringify(await run(process.argv.slice(2),process.env),null,2));}catch{console.error('Read-only inventory failed; no changes made. Check account, token permissions and selection.');process.exitCode=1;}
}

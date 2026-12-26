export async function collectGitHubEvidence({repository,sha,approvedRepositories,workflowId,token,fetcher=fetch}) {
 if(!Array.isArray(approvedRepositories)||!approvedRepositories.includes(repository)||!/^[-\w.]+\/[-\w.]+$/.test(repository)||!/^[a-f0-9]{40}$/.test(sha)||!Number.isSafeInteger(workflowId)||workflowId<=0||typeof token!=='string'||!token) throw new Error('Invalid evidence request');
 const base='https://api.github.com/repos/'+repository;
 const get=async path=>{
  const response=await fetcher(base+path,{headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},redirect:'error',signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw new Error('GitHub evidence unavailable');
  return response.json();
 };
 const commit=await get('/commits/'+sha);
 if(commit.sha!==sha)throw new Error('Commit mismatch');
 const data=await get('/actions/workflows/'+workflowId+'/runs?head_sha='+sha+'&per_page=100');
 const evidence=[{kind:'commit',sourceRef:'https://github.com/'+repository+'/commit/'+sha}];
 for(const run of data.workflow_runs??[]){
  if(run.head_sha===sha&&run.workflow_id===workflowId&&run.status==='completed'&&run.conclusion==='success'&&Number.isSafeInteger(run.id)) evidence.push({kind:'test',sourceRef:'https://github.com/'+repository+'/actions/runs/'+run.id});
 }
 return {repository,sha,evidence,partial:data.total_count>100};
}

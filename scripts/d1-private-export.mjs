import {realpathSync,openSync,writeFileSync,closeSync,lstatSync} from 'node:fs';
import {resolve,relative,isAbsolute,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {randomUUID} from 'node:crypto';
export function exportPrivate(report,directory,repository){
 const dir=realpathSync(directory),root=realpathSync(repository),rel=relative(root,dir);
 if(!rel||(!(rel==='..'||rel.startsWith('..'+(process.platform==='win32'?'\\':'/')))&&!isAbsolute(rel)))throw Error('Outside repository required');
 const info=lstatSync(dir);
 if(!info.isDirectory()||(process.platform!=='win32'&&(info.mode&0o077)!==0))throw Error('Restricted directory required');
 if(report.executionAuthorized!==false||report.accountCoverageComplete!==false)throw Error('Unsafe report');
 const path=join(dir,'d1-scan-'+randomUUID()+'.json'),fd=openSync(path,'wx',0o600);
 try{writeFileSync(fd,JSON.stringify(report,null,2),{encoding:'utf8'});}finally{closeSync(fd);}
 return path;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{const chunks=[];for await(const c of process.stdin)chunks.push(c);exportPrivate(JSON.parse(Buffer.concat(chunks).toString('utf8')),process.argv[2],process.argv[3]);}catch{console.error('Private export refused');process.exitCode=1;}
}

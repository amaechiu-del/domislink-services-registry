import {realpathSync,openSync,writeFileSync,closeSync,lstatSync} from 'node:fs';
import {resolve,relative,isAbsolute,join} from 'node:path';
import {randomUUID} from 'node:crypto';
export function exportPrivate(report,directory,repository){
 const dir=realpathSync(directory),root=realpathSync(repository),rel=relative(root,dir);
 if(!rel||(!rel.startsWith('..')&&!isAbsolute(rel)))throw Error('Outside repository required');
 const info=lstatSync(dir);
 if(!info.isDirectory()||(process.platform!=='win32'&&(info.mode&0o077)!==0))throw Error('Restricted directory required');
 if(report.executionAuthorized!==false||report.accountCoverageComplete!==false)throw Error('Unsafe report');
 const path=join(dir,'d1-scan-'+randomUUID()+'.json'),fd=openSync(path,'wx',0o600);
 try{writeFileSync(fd,JSON.stringify(report,null,2),{encoding:'utf8'});}finally{closeSync(fd);}
 return path;
}

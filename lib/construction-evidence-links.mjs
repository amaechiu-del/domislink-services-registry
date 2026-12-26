export function constructionEvidenceLink(kind,sourceRef,approvedRepositories){
 if(typeof sourceRef!=='string'||!Array.isArray(approvedRepositories))return null;
 const match=/^https:\/\/github\.com\/([a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+)\/(commit\/([a-f0-9]{40})|actions\/runs\/([0-9]+))$/.exec(sourceRef);
 if(!match||!approvedRepositories.includes(match[1]))return null;
 if(kind==='commit'&&match[3])return {label:'Source commit',url:sourceRef};
 if(kind==='test'&&match[4])return {label:'CI evidence',url:sourceRef};
 return null;
}

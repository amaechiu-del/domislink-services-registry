export function inspectAssetSignature(bytes,type){
 if(!(bytes instanceof Uint8Array)||bytes.length<12)return false;
 const at=(offset,signature)=>signature.every((v,i)=>bytes[offset+i]===v);
 switch(type){
 case 'image/png':return at(0,[137,80,78,71,13,10,26,10]);
 case 'image/jpeg':return at(0,[255,216,255]);
 case 'image/webp':return at(0,[82,73,70,70])&&at(8,[87,69,66,80]);
 case 'audio/wav':return at(0,[82,73,70,70])&&at(8,[87,65,86,69]);
 case 'audio/mpeg':return at(0,[73,68,51])||(bytes[0]===255&&(bytes[1]&224)===224);
 case 'video/mp4':return at(4,[102,116,121,112]);
 case 'application/pdf':return at(0,[37,80,68,70,45]);
 default:return false;
 }
}

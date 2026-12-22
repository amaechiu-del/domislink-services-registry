#!/usr/bin/env node
import {readFile,writeFile} from "node:fs/promises";
import {auditLocaleBundles} from "../sdk/locale-bundles.mjs";
const args=process.argv.slice(2);
const input=args.find(value=>!value.startsWith("--"));
const outputIndex=args.indexOf("--report");
const requireReady=args.includes("--require-ready");
if(!input){
 console.error("Usage: node scripts/audit-locale-bundles.mjs <bundle-config.json> [--report <report.json>] [--require-ready]");
 process.exitCode=2;
}else{
 try{
  const config=JSON.parse(await readFile(input,"utf8"));
  const report=auditLocaleBundles(config);
  const json=JSON.stringify(report,null,2)+"\n";
  if(outputIndex>=0){
   const output=args[outputIndex+1];
   if(!output)throw new Error("--report requires a path");
   await writeFile(output,json,{flag:"wx",mode:0o600});
  }
  console.log(json);
  if(requireReady&&!report.ready)process.exitCode=1;
 }catch(error){
  console.error(error.message);
  process.exitCode=1;
 }
}

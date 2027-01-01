#!/usr/bin/env node
import {bootstrapApplication} from "../sdk/bootstrap.mjs";
const args=process.argv.slice(2);
const get=(flag)=>{const i=args.indexOf(flag);return i>=0?args[i+1]:undefined;};
const root=get("--target"),id=get("--id"),repository=get("--repository"),origin=get("--origin");
const enabled=(get("--enable")||"").split(",").map(s=>s.trim()).filter(Boolean);
const defaultLocale=get("--default-locale")||"en";
const supportedLocales=(get("--locales")||defaultLocale).split(",").map(s=>s.trim()).filter(Boolean);
const defaultCurrency=get("--default-currency")||"NGN";
const supportedCurrencies=(get("--currencies")||defaultCurrency).split(",").map(s=>s.trim()).filter(Boolean);
const regionCurrencyMap={};
for(const pair of (get("--region-currencies")||"").split(",").filter(Boolean)){
 const [region,code,...extra]=pair.split("=");
 if(extra.length||!region||!code){console.error("Region currencies must use REGION=ISO_CODE pairs");process.exit(2);}
 regionCurrencyMap[region.trim().toUpperCase()]=code.trim().toUpperCase();
}
const write=args.includes("--write");
if(!root||!id||!repository||!origin){
 console.error("Usage: node scripts/bootstrap-app.mjs --target <folder> --id <id> --repository <owner/repo> --origin <https-origin> [--enable messaging,whatsapp] [--default-locale en] [--locales en,fr,ar] [--default-currency NGN] [--currencies NGN,USD,EUR] [--region-currencies NG=NGN,US=USD,GB=GBP] [--write]");
 process.exitCode=2;
}else{
 try{
  const result=await bootstrapApplication(root,{id,repository,origin,enabled,locales:{defaultLocale,supportedLocales},adoption:{defaultCurrency,supportedCurrencies,regionCurrencyMap}},{dryRun:!write});
  console.log(JSON.stringify({dryRun:result.dryRun,written:result.written,manifest:result.manifest,locales:result.locales,adoption:result.adoption,readiness:result.readiness},null,2));
 }catch(error){console.error(error.message);process.exitCode=1;}
}

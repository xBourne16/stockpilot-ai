import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);require('@next/env').loadEnvConfig(process.cwd());
// Exercise the actual HTTP routes. Does not substitute provider responses.
const origin=process.env.APP_ORIGIN||'http://127.0.0.1:3100';
const stage=process.argv[2]||'market';
async function response(url,options){const res=await fetch(url,options);const body=await res.json();if(!res.ok)throw new Error(body.error||`HTTP ${res.status}`);return {res,body};}
try{
 if(stage==='market'){
  const {body}=await response(`${origin}/api/market?symbol=AAPL`);
  if(!body.bars?.length||body.provider!=='Twelve Data')throw new Error('Unexpected provider response');
  console.log(`PASS: Twelve Data AAPL, ${body.bars.length} daily observations; source session ${body.asOf}.`);
 }else if(stage==='ai'){
  if(!process.env.ANALYSIS_ACCESS_TOKEN)throw new Error('Evaluator access token is not configured');
  const session=await response(`${origin}/api/reports`);const cookie=session.res.headers.get('set-cookie')?.split(';')[0]||'';
  const {body}=await response(`${origin}/api/reports`,{method:'POST',signal:AbortSignal.timeout(190000),headers:{Origin:origin,'Content-Type':'application/json','x-analysis-token':process.env.ANALYSIS_ACCESS_TOKEN,Cookie:cookie},body:JSON.stringify({symbol:'AAPL'})});
  fs.mkdirSync('data/live-verification',{recursive:true});const file=path.join('data/live-verification',`${body.report.id}.json`);fs.writeFileSync(file,JSON.stringify(body,null,2));
  console.log(`PASS: Live Bull/Bear/Judge report saved in ignored ${file}; persistence=${body.persistence}.`);
 }else throw new Error('Use market or ai as the verification stage');
}catch(e){console.error(e instanceof Error?e.message:'Live verification failed');process.exitCode=1;}

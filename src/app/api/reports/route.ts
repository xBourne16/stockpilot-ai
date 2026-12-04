import { NextRequest } from 'next/server';
import { json,error,identity,authorize,reserve } from '@/lib/http';
import { getMarket,getTokens,symbolSchema } from '@/lib/market';
import { debate } from '@/lib/ai';
import { listReports,saveReport } from '@/lib/store';
import { z } from 'zod';
import { chargeDemo } from '@/lib/demo-access';
export const maxDuration=180;
export async function GET(req:NextRequest){try{const {owner,session}=identity(req);const res=json(req,await listReports(owner));res.cookies.set('stockpilot-session',session,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/',maxAge:7776000});return res;}catch(e){return error(req,e);}}
export async function POST(req:NextRequest){let release:(()=>void)|undefined;try{const accessMode=authorize(req);if(process.env.NODE_ENV==='production'&&!process.env.DATABASE_URL)throw new Error('SETUP: PostgreSQL is required before generating reports in production');const text=await req.text();if(text.length>2048)throw new Error('Invalid request size');const body=z.object({symbol:symbolSchema,tokenAddress:z.string().regex(/^0x[a-fA-F0-9]{40}$/).optional()}).parse(JSON.parse(text));const {owner,session}=identity(req);release=reserve(owner);if(accessMode==='public')await chargeDemo(owner,body.symbol);const market=await getMarket(body.symbol);if(market.availability==='cached-fallback')throw new Error('Cached history is for display only; fresh provider evidence is required for AI');if(Date.now()-Date.parse(market.asOf+'T21:00:00Z')>7*86400000)throw new Error('Market evidence is too old for a new analysis');let token;
 if(body.tokenAddress){token=(await getTokens()).tokens.find(t=>t.contract_address.toLowerCase()===body.tokenAddress!.toLowerCase());if(!token)throw new Error('Token reference not found');const expected=token.symbol.replace(/c$/,'').toUpperCase();if(expected!==market.symbol)throw new Error('Token / underlying symbol mismatch');}
 const report=await debate(market,token);const saved=await saveReport(owner,report);const res=json(req,saved);res.cookies.set('stockpilot-session',session,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/',maxAge:7776000});return res;}catch(e){return error(req,e);}finally{release?.();}}

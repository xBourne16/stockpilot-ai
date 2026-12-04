import { z } from 'zod';
import type { Market, Evidence, TokenRecord } from './types';
import { demoDb } from './demo-access';
import type { Prisma } from '@prisma/client';
export const symbolSchema = z.string().trim().toUpperCase().regex(/^[A-Z][A-Z0-9.-]{0,14}$/);
const price=z.coerce.number().finite().positive();
const day=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v=>Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v,'Invalid calendar date');
const volume=z.union([z.number(),z.string().trim().min(1)]).transform(Number).pipe(z.number().finite().nonnegative());
const barSchema=z.object({datetime:day,open:price,high:price,low:price,close:price,volume});
const tokenNumber=z.union([z.number().finite().nonnegative(),z.string().regex(/^\d+(\.\d+)?$/)]).transform(String);
const tokenSchema=z.object({contract_address:z.string().regex(/^0x[a-fA-F0-9]{40}$/),symbol:z.string().min(1).max(30),name:z.string().min(1).max(200),description:z.string().max(4000).optional(),multiplier:tokenNumber.optional(),nav_price:tokenNumber.optional(),nav_price_updated_at:z.iso.datetime().optional(),isin:z.string().max(32).optional()});
const cache=new Map<string,{expires:number;data:Market}>();
export async function getMarket(raw:string):Promise<Market> {
 const symbol=symbolSchema.parse(raw); const cached=cache.get(symbol); if(cached&&cached.expires>Date.now()) return cached.data;
 try {
 if(!process.env.MARKET_API_KEY) throw new Error('SETUP: Add MARKET_API_KEY for licensed Twelve Data daily history. No market prices are simulated.');
 const url=new URL('https://api.twelvedata.com/time_series');
 for(const [k,v] of Object.entries({symbol,interval:'1day',outputsize:'260',order:'ASC',apikey:process.env.MARKET_API_KEY,adjust:'all'})) url.searchParams.set(k,v);
 const res=await fetch(url,{signal:AbortSignal.timeout(15000),cache:'no-store'});
 if(!res.ok) throw new Error('Market provider unavailable; retry later');
 const rawData=await res.json(); if(rawData.status==='error') throw new Error('Market provider rejected the request. Check symbol, plan entitlement, and quota.');
 const data=z.object({meta:z.object({symbol:z.string(),currency:z.literal('USD'),exchange:z.string(),type:z.string().optional()}),values:z.array(barSchema).min(2)}).parse(rawData);
 if(data.meta.symbol.toUpperCase()!==symbol) throw new Error('Provider symbol mismatch');
 if(data.meta.type && !['Common Stock','American Depositary Receipt','Depositary Receipt','ETF'].includes(data.meta.type)) throw new Error('Only USD equities and ETFs are supported');
 // Exclude current exchange-calendar date to avoid treating a partial daily bar as a completed session.
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const bars=data.values.filter(v=>v.datetime<today).map(v=>({date:v.datetime,open:v.open,high:v.high,low:v.low,close:v.close,volume:v.volume})).sort((a,b)=>a.date.localeCompare(b.date));
 if(bars.length<2||bars.some((b,i)=>b.high<Math.max(b.open,b.close,b.low)||b.low>Math.min(b.open,b.close)||(i>0&&bars[i-1].date===b.date))) throw new Error('Provider returned invalid price history');
 const market:Market={symbol,name:symbol,currency:data.meta.currency,exchange:data.meta.exchange,kind:'equity',provider:'Twelve Data',sourceUrl:'https://twelvedata.com',fetchedAt:new Date().toISOString(),asOf:bars.at(-1)!.date,bars};
 if(cache.size>100) cache.clear();cache.set(symbol,{expires:Date.now()+300000,data:market});
 if(process.env.DATABASE_URL)await demoDb().marketSnapshot.upsert({where:{symbol},create:{symbol,payload:market as unknown as Prisma.InputJsonValue},update:{payload:market as unknown as Prisma.InputJsonValue}}).catch(()=>{});
 return market;
 }catch(error){
  const stored=cached?.data??(process.env.DATABASE_URL?await demoDb().marketSnapshot.findUnique({where:{symbol}}).then(r=>r?.payload).catch(()=>null):null);
  const snapshot=validateSnapshot(stored,symbol);
  if(snapshot)return {...snapshot,availability:'cached-fallback'};
  throw error;
 }
}
export function validateSnapshot(value:unknown,symbol:string):Market|null {
 const parsed=z.object({symbol:z.literal(symbol),name:z.string(),currency:z.literal('USD'),exchange:z.string(),kind:z.literal('equity'),provider:z.literal('Twelve Data'),sourceUrl:z.literal('https://twelvedata.com'),fetchedAt:z.iso.datetime(),asOf:day,bars:z.array(z.object({date:day,open:price,high:price,low:price,close:price,volume})).min(2).max(260)}).safeParse(value);
 if(!parsed.success)return null;
 const m=parsed.data,age=Date.now()-Date.parse(m.fetchedAt);
 if(age<0||age>7*86400000||m.asOf!==m.bars.at(-1)!.date||Date.now()-Date.parse(m.asOf)>14*86400000)return null;
 if(m.bars.some((b,i)=>b.high<Math.max(b.open,b.close,b.low)||b.low>Math.min(b.open,b.close)||(i>0&&m.bars[i-1].date>=b.date)))return null;
 return m;
}
export function evidenceFor(m:Market):Evidence[] {
 const last=m.bars.at(-1)!; const first=m.bars[0]; const closes=m.bars.map(b=>b.close); const mean=closes.reduce((a,b)=>a+b,0)/closes.length;
 return [
 {id:'E1',title:'Latest completed daily close',value:`${m.symbol}: ${last.close} ${m.currency}; daily volume ${last.volume}`,sourceUrl:m.sourceUrl,asOf:m.asOf},
 {id:'E2',title:'Observed price window',value:`${first.date} to ${last.date}, ${m.bars.length} sessions. First close ${first.close}; last close ${last.close}; price return ${((last.close/first.close-1)*100).toFixed(2)}%.`,sourceUrl:m.sourceUrl,asOf:m.asOf},
 {id:'E3',title:'Window distribution',value:`Mean close ${mean.toFixed(2)}; minimum close ${Math.min(...closes)}; maximum close ${Math.max(...closes)}. Adjusted daily provider series.`,sourceUrl:m.sourceUrl,asOf:m.asOf},
 {id:'E4',title:'Evidence limitations',value:'Price and volume only. No verified earnings, valuation, news, financial statements, or forward estimates were retrieved. Historical prices cannot establish future returns.',sourceUrl:m.sourceUrl,asOf:m.fetchedAt}
 ];
}
export async function getTokens():Promise<{tokens:TokenRecord[];fetchedAt:string}> {
 const tokens:TokenRecord[]=[];let page='';const seenPages=new Set<string>();const seenTokens=new Set<string>();
 for(let i=0;i<10;i++) {
  const url=new URL('https://api.coinbase.com/v1/tokenized-stocks');url.searchParams.set('page_size','500');if(page) url.searchParams.set('page_token',page);
  const res=await fetch(url,{signal:AbortSignal.timeout(15000),next:{revalidate:300}}); if(!res.ok) throw new Error('Coinbase token reference service unavailable');
  const data=await res.json(); const rows=data.tokenized_stocks ?? data.tokens;
  if(!Array.isArray(rows)) throw new Error('Unexpected token reference schema; no records displayed');
  for(const row of rows){const token=tokenSchema.parse(row);const address=token.contract_address.toLowerCase();if(seenTokens.has(address))throw new Error('Token reference catalog contains duplicate contracts');seenTokens.add(address);tokens.push(token);}
  page=z.string().max(4096).parse(data.next_page_token??'');if(!page) return {tokens,fetchedAt:new Date().toISOString()};
  if(seenPages.has(page))throw new Error('Token reference pagination repeated a cursor');seenPages.add(page);
 }
 throw new Error('Token catalog exceeded pagination safety limit');
}

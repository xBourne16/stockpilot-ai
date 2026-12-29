import { NextRequest, NextResponse } from 'next/server';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { ZodError } from 'zod';
export function identity(req:NextRequest){const candidate=req.cookies.get('stockpilot-session')?.value;const session=candidate&&/^[a-f0-9]{64}$/.test(candidate)?candidate:randomBytes(32).toString('hex');return {session,owner:createHash('sha256').update(session).digest('hex')};}
export function json(_req:NextRequest,data:unknown,status=200){const res=NextResponse.json(data,{status});res.headers.set('Cache-Control','no-store');return res;}
export function error(req:NextRequest,e:unknown){const message=e instanceof ZodError?'Invalid input or upstream data schema':e instanceof Error?e.message:'Request failed';const safe=message.startsWith('SETUP:')||/provider|Agent cited|AI output|Invalid|Insufficient|Token|token reference|configured|access|Origin|limit|busy|symbol|evidence|history/i.test(message)?message:'Request could not be completed. Check server configuration.';return json(req,{error:safe},message.startsWith('SETUP:')?503:400);}
// Vercel preview requests must use the exact assigned branch alias, never a wildcard
// or a host supplied by the caller. Production still uses its existing APP_ORIGIN.
function expectedOrigin(req:NextRequest):string {
 const branchHost=process.env.VERCEL_BRANCH_URL;
 if(process.env.VERCEL_ENV==='preview'&&branchHost&&/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.vercel\.app$/i.test(branchHost))return 'https://'+branchHost.toLowerCase();
 return process.env.APP_ORIGIN||req.nextUrl.origin;
}
export function authorize(req:NextRequest){const origin=req.headers.get('origin');const expected=expectedOrigin(req);if(origin!==expected)throw new Error('Origin rejected');if(process.env.PUBLIC_DEMO_ENABLED==='true'&&!req.headers.get('x-analysis-token'))return 'public' as const;const expectedToken=process.env.ANALYSIS_ACCESS_TOKEN;if(!expectedToken)throw new Error('SETUP: Configure ANALYSIS_ACCESS_TOKEN to enable AI requests');const got=req.headers.get('x-analysis-token')||'';const a=Buffer.from(got);const b=Buffer.from(expectedToken);if(a.length!==b.length||!timingSafeEqual(a,b))throw new Error('Analysis access token is invalid');}
const limits=new Map<string,{count:number;reset:number}>();let active=0;
export function reserve(owner:string){const now=Date.now();for(const [k,v]of limits)if(v.reset<now)limits.delete(k);const entry=limits.get(owner)??{count:0,reset:now+3600000};const global=limits.get('global')??{count:0,reset:now+3600000};if(entry.count>=5||global.count>=30)throw new Error('Analysis limit reached; retry next hour');if(active>=2)throw new Error('Analysis service busy; retry later');entry.count++;global.count++;limits.set(owner,entry);limits.set('global',global);active++;return ()=>{active--;};}

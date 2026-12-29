import { afterEach,expect,it,vi } from 'vitest';
import { NextRequest } from 'next/server';
import { authorize,identity,json,reserve } from '../src/lib/http';
afterEach(()=>vi.unstubAllEnvs());
it('keeps an existing session identity stable',()=>{const req=new NextRequest('https://example.com',{headers:{cookie:'stockpilot-session='+'a'.repeat(64)}});expect(identity(req)).toEqual(identity(req));expect(identity(req).owner).not.toBe('a'.repeat(64));});
it('market responses cannot overwrite report ownership cookies',()=>{const req=new NextRequest('https://example.com');expect(json(req,{ok:true}).headers.get('set-cookie')).toBeNull();});
it('rejects cross-origin and incorrect evaluator tokens',()=>{vi.stubEnv('APP_ORIGIN','https://example.com');vi.stubEnv('ANALYSIS_ACCESS_TOKEN','test-only-access');expect(()=>authorize(new NextRequest('https://example.com',{headers:{origin:'https://attacker.invalid','x-analysis-token':'test-only-access'}}))).toThrow('Origin');expect(()=>authorize(new NextRequest('https://example.com',{headers:{origin:'https://example.com','x-analysis-token':'wrong'}}))).toThrow('invalid');expect(()=>authorize(new NextRequest('https://example.com',{headers:{origin:'https://example.com','x-analysis-token':'test-only-access'}}))).not.toThrow();});
it('enforces concurrency and releases completed slots',()=>{const a=reserve('test-a'),b=reserve('test-b');expect(()=>reserve('test-c')).toThrow('busy');a();const c=reserve('test-c');b();c();});
it('allows only the exact Vercel preview branch alias while preserving authorization',()=>{
 vi.stubEnv('VERCEL_ENV','preview');
 vi.stubEnv('VERCEL_BRANCH_URL','stockpilot-ai-git-feature-ai-track-record-xbourne16s-projects.vercel.app');
 vi.stubEnv('APP_ORIGIN','https://stockpilot-ai-dusky.vercel.app');
 vi.stubEnv('PUBLIC_DEMO_ENABLED','false');
 vi.stubEnv('ANALYSIS_ACCESS_TOKEN','test-only-access');
 const preview='https://stockpilot-ai-git-feature-ai-track-record-xbourne16s-projects.vercel.app';
 const request=(origin:string,token='test-only-access')=>new NextRequest(preview,{headers:{origin,'x-analysis-token':token}});
 expect(()=>authorize(request(preview))).not.toThrow();
 expect(()=>authorize(request(preview,'wrong'))).toThrow('invalid');
 for(const origin of ['https://attacker.vercel.app','https://stockpilot-ai-dusky.vercel.app',preview+'.attacker.invalid','null'])expect(()=>authorize(request(origin))).toThrow('Origin rejected');
 expect(()=>authorize(new NextRequest(preview))).toThrow('Origin rejected');
});
it('does not use the preview alias in production',()=>{
 vi.stubEnv('VERCEL_ENV','production');
 vi.stubEnv('VERCEL_BRANCH_URL','preview.vercel.app');
 vi.stubEnv('APP_ORIGIN','https://production.vercel.app');
 vi.stubEnv('PUBLIC_DEMO_ENABLED','true');
 expect(authorize(new NextRequest('https://production.vercel.app',{headers:{origin:'https://production.vercel.app'}}))).toBe('public');
 expect(()=>authorize(new NextRequest('https://production.vercel.app',{headers:{origin:'https://preview.vercel.app'}}))).toThrow('Origin rejected');
});
it('uses the configured exact origin if preview branch metadata is missing or malformed',()=>{
 vi.stubEnv('VERCEL_ENV','preview');
 vi.stubEnv('APP_ORIGIN','https://configured.vercel.app');
 vi.stubEnv('PUBLIC_DEMO_ENABLED','true');
 for(const value of ['', 'https://example.vercel.app', 'example.vercel.app.evil.invalid']){
  vi.stubEnv('VERCEL_BRANCH_URL',value);
  expect(authorize(new NextRequest('https://configured.vercel.app',{headers:{origin:'https://configured.vercel.app'}}))).toBe('public');
  expect(()=>authorize(new NextRequest('https://configured.vercel.app',{headers:{origin:'https://example.vercel.app'}}))).toThrow('Origin rejected');
 }
});

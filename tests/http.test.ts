import { afterEach,expect,it,vi } from 'vitest';
import { NextRequest } from 'next/server';
import { authorize,identity,json,reserve } from '../src/lib/http';
afterEach(()=>vi.unstubAllEnvs());
it('keeps an existing session identity stable',()=>{const req=new NextRequest('https://example.com',{headers:{cookie:'stockpilot-session='+'a'.repeat(64)}});expect(identity(req)).toEqual(identity(req));expect(identity(req).owner).not.toBe('a'.repeat(64));});
it('market responses cannot overwrite report ownership cookies',()=>{const req=new NextRequest('https://example.com');expect(json(req,{ok:true}).headers.get('set-cookie')).toBeNull();});
it('rejects cross-origin and incorrect evaluator tokens',()=>{vi.stubEnv('APP_ORIGIN','https://example.com');vi.stubEnv('ANALYSIS_ACCESS_TOKEN','test-only-access');expect(()=>authorize(new NextRequest('https://example.com',{headers:{origin:'https://attacker.invalid','x-analysis-token':'test-only-access'}}))).toThrow('Origin');expect(()=>authorize(new NextRequest('https://example.com',{headers:{origin:'https://example.com','x-analysis-token':'wrong'}}))).toThrow('invalid');expect(()=>authorize(new NextRequest('https://example.com',{headers:{origin:'https://example.com','x-analysis-token':'test-only-access'}}))).not.toThrow();});
it('enforces concurrency and releases completed slots',()=>{const a=reserve('test-a'),b=reserve('test-b');expect(()=>reserve('test-c')).toThrow('busy');a();const c=reserve('test-c');b();c();});

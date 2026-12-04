import { afterEach, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { authorize } from '../src/lib/http';
import { validateSnapshot } from '../src/lib/market';
afterEach(()=>vi.unstubAllEnvs());
it('permits tokenless visitor analysis only when explicitly enabled and same-origin',()=>{
 vi.stubEnv('PUBLIC_DEMO_ENABLED','true');vi.stubEnv('APP_ORIGIN','https://example.com');
 expect(authorize(new NextRequest('https://example.com',{headers:{origin:'https://example.com'}}))).toBe('public');
 expect(()=>authorize(new NextRequest('https://example.com',{headers:{origin:'https://attacker.invalid'}}))).toThrow('Origin');
 vi.stubEnv('PUBLIC_DEMO_ENABLED','false');vi.stubEnv('ANALYSIS_ACCESS_TOKEN','secret-test-only');
 expect(()=>authorize(new NextRequest('https://example.com',{headers:{origin:'https://example.com'}}))).toThrow();
});
it('accepts only bounded, original provider snapshots and preserves source dates',()=>{
 const dates=[2,1].map(n=>new Date(Date.now()-n*86400000).toISOString().slice(0,10));
 const m={symbol:'TEST',name:'TEST',currency:'USD',exchange:'TEST',kind:'equity',provider:'Twelve Data',sourceUrl:'https://twelvedata.com',fetchedAt:new Date().toISOString(),asOf:dates[1],bars:dates.map(date=>({date,open:10,high:12,low:9,close:11,volume:100}))};
 expect(validateSnapshot(m,'TEST')?.asOf).toBe(dates[1]);
 expect(validateSnapshot({...m,fetchedAt:'2000-01-01T00:00:00Z'},'TEST')).toBeNull();
 expect(validateSnapshot({...m,provider:'invented'},'TEST')).toBeNull();
 expect(validateSnapshot(m,'OTHER')).toBeNull();
});

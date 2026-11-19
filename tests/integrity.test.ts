import { describe,it,expect } from 'vitest';
import { canonical,reportHash } from '../src/lib/canonical';
import { opinionSchema,validateCitations } from '../src/lib/ai';
describe('report integrity',()=>{
 it('is stable across object key order but not array order',()=>{expect(reportHash({z:1,a:{y:2,x:3}})).toBe(reportHash({a:{x:3,y:2},z:1}));expect(reportHash([1,2])).not.toBe(reportHash([2,1]));});
 it('changes after tampering',()=>expect(reportHash({verdict:'mixed'})).not.toBe(reportHash({verdict:'bullish'})));
 it('rejects unsupported values',()=>{expect(()=>canonical({bad:undefined})).toThrow();expect(()=>canonical(NaN)).toThrow();});
 it('rejects hallucinated evidence IDs',()=>{const opinion=opinionSchema.parse({thesis:'Test-only analyst output',claims:[{text:'Test-only claim',evidenceIds:['FAKE']}],limitations:['Test-only limitation'],confidence:10});expect(()=>validateCitations(opinion,[{id:'E1',title:'Test fixture',value:'1',sourceUrl:'https://example.com',asOf:'2025-01-01'}])).toThrow('unknown');});
 it('rejects malformed or excessive confidence',()=>expect(()=>opinionSchema.parse({thesis:'x',claims:[],confidence:101,limitations:[]})).toThrow());
});

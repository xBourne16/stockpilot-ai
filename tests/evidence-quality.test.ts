import { describe,expect,it } from 'vitest';
import { evidenceQualityIssues,priceFacts } from '../src/lib/evidence-quality';
import type { Market } from '../src/lib/types';
const closes=[470.925,404.605,463.73];
const market:Market={symbol:'FIXTURE',name:'FIXTURE',currency:'USD',exchange:'TEST',kind:'equity',provider:'TEST ONLY',sourceUrl:'https://example.com',fetchedAt:'2026-01-01T00:00:00Z',asOf:'2025-12-31',bars:closes.map((close,i)=>({date:'2025-12-'+(29+i),open:close,high:close,low:close,close,volume:100}))};
const facts=priceFacts(market);
const opinion=(thesis:string,claim='A test claim.')=>({thesis,claims:[{text:claim}],limitations:['Test only']});

describe('deterministic preview evidence quality guard',()=>{
 it('calculates facts and catches the exact observed relation error',()=>{
  expect(facts.reference.mean).toBeCloseTo(446.42);
  expect(facts.relations).toEqual({first:'below',mean:'above',minimum:'above',maximum:'below'});
  expect(evidenceQualityIssues(opinion('The price sits below the 446.42 mean close after reaching a minimum.'),facts)).toContain('latest_close_relation_mean');
 });
 it('accepts correct price relationships',()=>{
  expect(evidenceQualityIssues(opinion('The latest close of $463.73 is above the 12-month mean close of $446.42. The current close sits below the window maximum close.'),facts)).toEqual([]);
 });
 it('catches contradictions in claims too',()=>{
  expect(evidenceQualityIssues(opinion('Test thesis.','The current close sits above the 470.925 first close.'),facts)).toContain('latest_close_relation_first');
 });
 it('does not treat conditional or past statements as present comparisons',()=>{
  expect(evidenceQualityIssues(opinion('If the price sits below the mean close, the risk might change. The earlier close was below the mean close.'),facts)).toEqual([]);
 });
 it('rejects labelled field duplication and long exact claim copies',()=>{
  expect(evidenceQualityIssues(opinion('My thesis. Claims: repeated text. Verdict: mixed.'),facts)).toContain('thesis_contains_other_fields');
  const repeated='The observed closing price alone cannot establish the direction of future market movements over the next several sessions.';
  expect(evidenceQualityIssues(opinion(repeated,repeated),facts)).toContain('thesis_repeats_claim');
 });
 it('does not reject rounded equality',()=>{
  const eq=priceFacts({...market,bars:market.bars.map(b=>({...b,close:12.001}))});
  expect(evidenceQualityIssues(opinion('The current close sits above the mean close.'),eq)).toEqual([]);
 });
});

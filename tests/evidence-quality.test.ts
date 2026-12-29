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

describe('compound current-close comparisons',()=>{
 const msftCloses=[472.48213,351.49059,554.73045,...Array(255).fill((446.3272435675676*259-472.48213-351.49059-554.73045-463.73001)/255),463.73001];
 const msftFacts=priceFacts({...market,bars:msftCloses.map((close,i)=>({date:new Date(Date.UTC(2025,11,16+i)).toISOString().slice(0,10),open:close,high:close,low:close,close,volume:100}))});
 it('rejects the live MSFT Bull compound contradiction',()=>{
  expect(msftFacts.reference.mean).toBeCloseTo(446.33,2);
  expect(evidenceQualityIssues(opinion("MSFT's latest close of 463.73 is above both the 259-session average of 446.33 and the initial close of 472.48, placing it in the upper half of the observed window despite remaining below the all-period peak of 554.73, which indicates the price has not yet tested upside extremes."),msftFacts)).toEqual(['latest_close_relation_first']);
 });
 it('accepts the correct mixed directions and separate clauses',()=>{
  expect(evidenceQualityIssues(opinion("MSFT's latest close of 463.73 sits above the 259-session mean of 446.33 but below the initial close of 472.48, resulting in mixed price positioning."),msftFacts)).toEqual([]);
  expect(evidenceQualityIssues(opinion('The latest close of 463.73 is above the mean close of 446.33 and above the minimum close of 351.49.'),msftFacts)).toEqual([]);
 });
 it('checks each explicitly coordinated direction',()=>{
  expect(evidenceQualityIssues(opinion('The latest close 463.73 is below the mean close and above the initial close.'),msftFacts)).toEqual(['latest_close_relation_mean','latest_close_relation_first']);
 });
 it('does not propagate across an unrelated subject or hypothetical',()=>{
  expect(evidenceQualityIssues(opinion('The latest close is above the mean close and the first close was higher.'),msftFacts)).toEqual([]);
  expect(evidenceQualityIssues(opinion('If the latest close is above both the mean close and first close, the assessment may change.'),msftFacts)).toEqual([]);
  expect(evidenceQualityIssues(opinion('The latest close is below the mean close or first close.'),msftFacts)).toEqual([]);
 });
});

import { afterEach,it,expect,vi } from 'vitest';
import { debate } from '../src/lib/ai';
import type { Market } from '../src/lib/types';
const market:Market={symbol:'TEST',name:'TEST',currency:'USD',exchange:'TEST FIXTURE',kind:'equity',provider:'TEST ONLY',sourceUrl:'https://example.com',fetchedAt:'2026-01-01T00:00:00Z',asOf:'2025-12-31',bars:[{date:'2025-12-30',open:10,high:11,low:9,close:10,volume:100},{date:'2025-12-31',open:10,high:12,low:9,close:11,volume:100}]};
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();});
it('requires provider-side schema support on OpenRouter and keeps local validation',async()=>{
 for(const k of ['AI_API_KEY','AI_MODEL_BULL','AI_MODEL_BEAR','AI_MODEL_JUDGE'])vi.stubEnv(k,'test-only');
 vi.stubEnv('AI_BASE_URL','https://openrouter.ai/api/v1');
 vi.stubGlobal('fetch',vi.fn(async(_url,init)=>{
  const body=JSON.parse(init.body);expect(body.provider).toEqual({require_parameters:true});
  expect(body.response_format.type).toBe('json_schema');expect(body.response_format.json_schema.strict).toBe(true);
  const schema=body.response_format.json_schema.schema;expect(schema.required).toEqual(expect.arrayContaining(['thesis','claims','limitations','confidence']));expect(schema.additionalProperties).toBe(false);
  if(body.response_format.json_schema.name==='stockpilot_judge')expect(schema.required).toContain('verdict');
  return Response.json({choices:[{finish_reason:'stop',message:{content:'{}'}}]});
 }));
 await expect(debate(market)).rejects.toThrow('schema rejected');
});
it('orchestrates separate bull/bear calls before judge with grounded outputs (mock transport)',async()=>{
 for(const k of ['AI_API_KEY','AI_MODEL_BULL','AI_MODEL_BEAR','AI_MODEL_JUDGE'])vi.stubEnv(k,'test-only');
 const calls:Record<string,unknown>[]=[];
 vi.stubGlobal('fetch',vi.fn(async(_url,init)=>{const body=JSON.parse(init.body);calls.push(body);const judge=body.messages[0].content.includes("judge analyst");return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify({thesis:'This is test-only output.',claims:[{text:'This is a test fixture.',evidenceIds:['E1']}],limitations:['No real AI call in this test.'],confidence:10,...(judge?{verdict:'insufficient-evidence'}:{})})}}]});}));
 const report=await debate(market);expect(calls).toHaveLength(3);expect(report.judge.verdict).toBe('insufficient-evidence');const third=calls[2] as {messages:{content:string}[]};expect(JSON.parse(third.messages[1].content).debates).toHaveProperty('bull');expect(JSON.parse(third.messages[1].content).debates).toHaveProperty('bear');
});
it('fails closed without AI configuration',async()=>{vi.stubEnv('AI_API_KEY','');await expect(debate(market)).rejects.toThrow('SETUP');});
it('retries a schema-rejected agent once using explicit constraints without substituting scripted content',async()=>{
 for(const k of ['AI_API_KEY','AI_MODEL_BULL','AI_MODEL_BEAR','AI_MODEL_JUDGE'])vi.stubEnv(k,'test-only');
 const counts:Record<string,number>={};
 vi.stubGlobal('fetch',vi.fn(async(_url,init)=>{const body=JSON.parse(init.body),system=body.messages[0].content;expect(system).toContain('maxItems');const role=system.includes('bull analyst')?'bull':system.includes('bear analyst')?'bear':'judge';counts[role]=(counts[role]||0)+1;
 return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify({thesis:'Test transport thesis.',claims:[{text:'Test-only claim.',evidenceIds:['E1']}],limitations:['Test-only limitation'],confidence:role==='bull'&&counts[role]===1?'low':10,...(role==='judge'?{verdict:'mixed'}:{})})}}]});}));
 const result=await debate(market);expect(counts).toEqual({bull:2,bear:1,judge:1});expect(result.bull.confidence).toBe(10);
});
it.each(['http','truncated','malformed','citation','schema'])('rejects %s provider output without proceeding to Judge',async(mode)=>{
 for(const k of ['AI_API_KEY','AI_MODEL_BULL','AI_MODEL_BEAR','AI_MODEL_JUDGE'])vi.stubEnv(k,'test-only');
 const output={thesis:'Test-only thesis.',claims:[{text:'Test-only claim.',evidenceIds:[mode==='citation'?'INVENTED':'E1']}],limitations:['Test only.'],confidence:mode==='schema'?101:10};
 const transport=vi.fn(async()=>mode==='http'?new Response('{}',{status:429}):Response.json({choices:[{finish_reason:mode==='truncated'?'length':'stop',message:{content:mode==='malformed'?'not JSON':JSON.stringify(output)}}]}));
 vi.stubGlobal('fetch',transport);await expect(debate(market)).rejects.toThrow();expect(transport).toHaveBeenCalledTimes(mode==='schema'||mode==='truncated'?4:2);
});

it('requests concise evidence-based responses, logs per-agent duration and retains complete validated reports',async()=>{
 for(const k of ['AI_API_KEY','AI_MODEL_BULL','AI_MODEL_BEAR','AI_MODEL_JUDGE'])vi.stubEnv(k,'test-only');
 const logs=vi.spyOn(console,'info').mockImplementation(()=>{});
 try{
  vi.stubGlobal('fetch',vi.fn(async(_url,init)=>{
   const body=JSON.parse(init.body);const system=body.messages[0].content;
   expect(system).toContain('distinct cited claims');expect(system).toContain('contradictory evidence');expect(system).toContain('Every claim must cite existing evidence IDs');
   expect(body.max_tokens).toBe(4096);
   const judge=system.includes('judge analyst');
   return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify({thesis:'Test-only thesis.',claims:[{text:'Test fixture claim.',evidenceIds:['E1']}],limitations:['Test only.'],confidence:10,...(judge?{verdict:'mixed'}:{})})}}]});
  }));
  const report=await debate(market);
  expect(report.judge.verdict).toBe('mixed');
  const entries=logs.mock.calls.map(c=>JSON.parse(String(c[0]))).filter(l=>l.event==='ai_agent_timing');
  expect(entries).toHaveLength(3);
  expect(entries.map(l=>l.role)).toEqual(expect.arrayContaining(['bull','bear','judge']));
  expect(entries.every(l=>l.outcome==='completed'&&l.durationMs>=0)).toBe(true);
 }finally{logs.mockRestore();}
});
it('classifies provider transport failure without exposing its raw error or producing a report',async()=>{
 for(const k of ['AI_API_KEY','AI_MODEL_BULL','AI_MODEL_BEAR','AI_MODEL_JUDGE'])vi.stubEnv(k,'test-only');
 const failures=vi.spyOn(console,'error').mockImplementation(()=>{});
 try{
  vi.stubGlobal('fetch',vi.fn(async()=>{throw new Error('private-provider-detail');}));
  await expect(debate(market)).rejects.toThrow('AI provider connection failed');
  expect(JSON.stringify(failures.mock.calls)).not.toContain('private-provider-detail');
  expect(JSON.stringify(failures.mock.calls)).toContain('ai_transport_failed');
 }finally{failures.mockRestore();}
});

it.each([
 {environment:'preview',model:'nvidia/nemotron-3.5-super-vl:free',fast:true,reject:false},
 {environment:'preview',model:'nvidia/nemotron-3.5-super-vl:free',fast:true,reject:true},
 {environment:'production',model:'nvidia/nemotron-3.5-super-vl:free',fast:false,reject:false},
 {environment:'preview',model:'openrouter/free',fast:false,reject:false},
])('limits experimental reasoning change to the fixed preview Judge ($environment, $model, retry=$reject)',async({environment,model,fast,reject})=>{
 vi.stubEnv('AI_API_KEY','test-only');
 vi.stubEnv('AI_BASE_URL','https://openrouter.ai/api/v1');
 vi.stubEnv('VERCEL_ENV',environment);
 vi.stubEnv('AI_MODEL_BULL','openrouter/free');
 vi.stubEnv('AI_MODEL_BEAR','test/explicit-bear');
 vi.stubEnv('AI_MODEL_JUDGE',model);
 const modes:unknown[]=[];
 const usageLogs=vi.spyOn(console,'info').mockImplementation(()=>{});
 try{
  vi.stubGlobal('fetch',vi.fn(async(_url,init)=>{
   const body=JSON.parse(init.body);
   const judge=body.response_format.json_schema.name==='stockpilot_judge';
   expect(body.provider.require_parameters).toBe(true);
   expect(body.response_format.json_schema.strict).toBe(true);
   if(judge){
    modes.push(body.reasoning);
    expect(JSON.parse(body.messages[1].content).debates).toHaveProperty('bear');
    if(reject&&modes.length===1)return new Response('{}',{status:400});
   }else expect(body.reasoning).toEqual(fast&&body.response_format.json_schema.name==='stockpilot_bull'?{enabled:false,exclude:true}:{effort:'low',exclude:true});
   const output={thesis:'Test transport thesis.',claims:[{text:'Test-only claim.',evidenceIds:['E1']}],limitations:['Test only'],confidence:10,...(judge?{verdict:'insufficient-evidence'}:{})};
   return Response.json({model:body.response_format.json_schema.name==='stockpilot_bull'&&fast?body.model:'test/resolved-model',usage:{prompt_tokens:200,completion_tokens:100,completion_tokens_details:{reasoning_tokens:20}},choices:[{finish_reason:'stop',message:{content:JSON.stringify(output)}}]});
  }));
  const report=await debate(market);
  expect(report.judge.verdict).toBe('insufficient-evidence');
  expect(modes).toEqual([fast?{enabled:false,exclude:true}:{effort:'low',exclude:true},...(reject?[{effort:'low',exclude:true}]:[])]);
  expect(usageLogs.mock.calls.map(c=>JSON.parse(String(c[0])))).toContainEqual(expect.objectContaining({event:'ai_provider_response',role:'judge',status:200,resolvedModel:'test/resolved-model',promptTokens:200,completionTokens:100,reasoningTokens:20,reasoningMode:fast&&!reject?'disabled-preview':'low'}));
 }finally{usageLogs.mockRestore();}
});

it.each([
 {environment:'preview',bear:'openrouter/free',judge:'nvidia/nemotron-3.5-super-vl:free',pin:true,reject:false},
 {environment:'preview',bear:'openrouter/free',judge:'nvidia/nemotron-3.5-super-vl:free',pin:true,reject:true},
 {environment:'production',bear:'openrouter/free',judge:'nvidia/nemotron-3.5-super-vl:free',pin:false,reject:false},
 {environment:'preview',bear:'test/explicit-bear',judge:'nvidia/nemotron-3.5-super-vl:free',pin:false,reject:false},
 {environment:'preview',bear:'openrouter/free',judge:'openrouter/free',pin:false,reject:false},
])('limits Bear pinning and fast reasoning to the selected preview experiment ($environment, $bear, $judge, retry=$reject)',async({environment,bear,judge,pin,reject})=>{
 vi.stubEnv('AI_API_KEY','test-only');
 vi.stubEnv('AI_BASE_URL','https://openrouter.ai/api/v1');
 vi.stubEnv('VERCEL_ENV',environment);
 vi.stubEnv('AI_MODEL_BULL','openrouter/free');
 vi.stubEnv('AI_MODEL_BEAR',bear);
 vi.stubEnv('AI_MODEL_JUDGE',judge);
 const expectedBear=pin?'nvidia/nemotron-3.5-super-vl:free':bear;
 const calls:string[]=[];
 let bearAttempts=0;
 vi.stubGlobal('fetch',vi.fn(async(_url,init)=>{
  const body=JSON.parse(init.body);
  const role=body.response_format.json_schema.name.replace('stockpilot_','');
  calls.push(role);
  expect(body.provider.require_parameters).toBe(true);
  expect(body.response_format.json_schema.strict).toBe(true);
  if(role==='bull'){
   if(environment==='preview'&&judge==='nvidia/nemotron-3.5-super-vl:free'){
    expect(body.model).toBe('nvidia/nemotron-3.5-super-vl:free');
    expect(body.models).toBeUndefined();
   }else{expect(body.model).toBe('openrouter/free');expect(body.models).toBeUndefined();}
   expect(body.reasoning).toEqual(environment==='preview'&&judge==='nvidia/nemotron-3.5-super-vl:free'?{enabled:false,exclude:true}:{effort:'low',exclude:true});
  }
  if(role==='bear'){
   bearAttempts++;
   expect(body.model).toBe(expectedBear);
   expect(body.reasoning).toEqual(pin&&bearAttempts===1?{enabled:false,exclude:true}:{effort:'low',exclude:true});
   if(reject&&bearAttempts===1)return new Response('{}',{status:422});
  }
  if(role==='judge'){
   expect(calls).toContain('bull');
   expect(calls).toContain('bear');
   expect(body.model).toBe(judge);
   expect(JSON.parse(body.messages[1].content).debates).toHaveProperty('bear');
  }
  const output={thesis:'Test transport thesis.',claims:[{text:'Test-only claim.',evidenceIds:['E1']}],limitations:['Test only'],confidence:10,...(role==='judge'?{verdict:'insufficient-evidence'}:{})};
  return Response.json({model:body.models?.[0]??body.model,choices:[{finish_reason:'stop',message:{content:JSON.stringify(output)}}]});
 }));
 const report=await debate(market);
 expect(report.models.bear).toBe(expectedBear);
 expect(report.models.bull).toBe(environment==='preview'&&judge==='nvidia/nemotron-3.5-super-vl:free'?'nvidia/nemotron-3.5-super-vl:free':'openrouter/free');
 expect(report.models.judge).toBe(judge);
 expect(bearAttempts).toBe(reject?2:1);
 expect(calls.at(-1)).toBe('judge');
});

it.each([false,true])('retries a factual contradiction and never saves persistent invalid output (persistent=$0)',async(persistent)=>{
 vi.stubEnv('AI_API_KEY','test-only');
 vi.stubEnv('AI_BASE_URL','https://openrouter.ai/api/v1');
 vi.stubEnv('VERCEL_ENV','preview');
 vi.stubEnv('AI_MODEL_BULL','openrouter/free');
 vi.stubEnv('AI_MODEL_BEAR','openrouter/free');
 vi.stubEnv('AI_MODEL_JUDGE','nvidia/nemotron-3.5-super-vl:free');
 let bearAttempts=0;
 let judgeCalls=0;
 vi.stubGlobal('fetch',vi.fn(async(_url,init)=>{
  const body=JSON.parse(init.body);
  const role=body.response_format.json_schema.name.replace('stockpilot_','');
  const input=JSON.parse(body.messages[1].content);
  expect(input.computedPriceFacts.relations.mean).toBe('above');
  if(role==='bear')bearAttempts++;
  if(role==='judge')judgeCalls++;
  const contradiction=role==='bear'&&(bearAttempts===1||persistent);
  if(role==='bear'&&bearAttempts===2){
   expect(body.reasoning).toEqual({effort:'low',exclude:true});
   expect(body.messages[0].content).toContain('latest_close_relation_mean');
  }
  const output={thesis:contradiction?'The price sits below the 10.50 mean close.':'The latest close is above the 10.50 mean close.',claims:[{text:'Test-only claim.',evidenceIds:['E1']}],limitations:['Test only'],confidence:10,...(role==='judge'?{verdict:'mixed'}:{})};
  return Response.json({model:body.models?.[0]??body.model,choices:[{finish_reason:'stop',message:{content:JSON.stringify(output)}}]});
 }));
 if(persistent){
  await expect(debate(market)).rejects.toThrow('evidence quality check failed');
  expect(judgeCalls).toBe(0);
 }else{
  const report=await debate(market);
  expect(report.bear.thesis).toContain('above');
  expect(judgeCalls).toBe(1);
 }
 expect(bearAttempts).toBe(2);
});

it.each(['preview','production'].flatMap(environment=>['primary','fallback','retry-nvidia','429','retry-429','missing','unexpected','invalid-fallback','persistent-fact','parameter-retry'].map(mode=>({environment,mode}))))('uses direct fast Bull and bounded free validation retry ($environment, $mode)',async({environment,mode})=>{
 vi.stubEnv('AI_API_KEY','test-only');
 vi.stubEnv('AI_BASE_URL','https://openrouter.ai/api/v1');
 vi.stubEnv('VERCEL_ENV',environment);
 vi.stubEnv('AI_FAST_ANALYSIS_ENABLED','true');
 vi.stubEnv('AI_MODEL_BULL','openrouter/free');
 vi.stubEnv('AI_MODEL_BEAR','openrouter/free');
 vi.stubEnv('AI_MODEL_JUDGE','nvidia/nemotron-3.5-super-vl:free');
 const liquid='liquid/lfm-3-1.7b:free',nvidia='nvidia/nemotron-3.5-super-vl:free';
 const calls:string[]=[];
 const logs=vi.spyOn(console,'info').mockImplementation(()=>{});
 const needsRetry=['fallback','retry-nvidia','retry-429','invalid-fallback','persistent-fact','parameter-retry'].includes(mode);
 let bullAttempts=0;
 try{
  vi.stubGlobal('fetch',vi.fn(async(_url,init)=>{
   const body=JSON.parse(init.body),role=body.response_format.json_schema.name.replace('stockpilot_','');
   calls.push(role);
   if(role==='bull'){
    bullAttempts++;
    expect(body.provider.require_parameters).toBe(true);
    if(bullAttempts===1){
     expect(body.model).toBe(nvidia);
     expect(body.models).toBeUndefined();
     expect(body.reasoning).toEqual({enabled:false,exclude:true});
     if(mode==='429')return Response.json({error:{message:'Account quota exhausted'}},{status:429,headers:{'Retry-After':'60'}});
     if(mode==='parameter-retry')return new Response('{}',{status:400});
    }else{
     expect(body.models).toEqual([nvidia,liquid]);
     expect(body.model).toBeUndefined();
     expect(body.reasoning).toEqual({effort:'low',exclude:true});
     if(mode==='retry-429')return new Response('{}',{status:429});
    }
   }else expect(body.models).toBeUndefined();
   const model=role!=='bull'?nvidia:mode==='missing'?undefined:mode==='unexpected'?'paid/model':bullAttempts===2&&['fallback','invalid-fallback'].includes(mode)?liquid:nvidia;
   const contradiction=role==='bull'&&needsRetry&&(bullAttempts===1||mode==='persistent-fact');
   const output={thesis:contradiction?'The price sits below the 10.50 mean close.':'The latest close is above the 10.50 mean close.',claims:[{text:'Test fixture claim.',evidenceIds:[role==='bull'&&bullAttempts===2&&mode==='invalid-fallback'?'BAD':'E1']}],limitations:['Test fixture only.'],confidence:10,...(role==='judge'?{verdict:'mixed'}:{})};
   return Response.json({model,choices:[{finish_reason:'stop',message:{content:JSON.stringify(output)}}]});
  }));
  if(['primary','fallback','retry-nvidia','parameter-retry'].includes(mode)){
   const report=await debate(market);
   expect(report.models.bull).toBe(mode==='fallback'?liquid:nvidia);
   expect(report.models.bear).toBe(nvidia);
   expect(report.models.judge).toBe(nvidia);
   expect(calls).toEqual(['bull','bear',...(needsRetry?['bull']:[]),'judge']);
   expect(logs.mock.calls.map(c=>JSON.parse(String(c[0])))).toContainEqual(expect.objectContaining({event:'ai_provider_response',role:'bull',requestedModel:nvidia,resolvedModel:report.models.bull,reasoningMode:needsRetry?'low':environment==='production'?'disabled-production':'disabled-preview',fallbackEnabled:needsRetry,...(needsRetry?{usedFallback:mode==='fallback'}:{})}));
  }else{
   await expect(debate(market)).rejects.toThrow(mode.includes('429')?'rate limit (429)':mode==='invalid-fallback'?'unknown evidence ID':mode==='persistent-fact'?'evidence quality check failed':'unverified Bull model');
   expect(calls).toEqual(['bull','bear',...(needsRetry?['bull']:[])]);
  }
 }finally{logs.mockRestore();}
});

it('preserves explicit non-router Bull configuration in preview',async()=>{
 vi.stubEnv('AI_API_KEY','test-only');
 vi.stubEnv('AI_BASE_URL','https://openrouter.ai/api/v1');
 vi.stubEnv('VERCEL_ENV','preview');
 vi.stubEnv('AI_MODEL_BULL','liquid/lfm-3-1.7b:free');
 vi.stubEnv('AI_MODEL_BEAR','openrouter/free');
 vi.stubEnv('AI_MODEL_JUDGE','nvidia/nemotron-3.5-super-vl:free');
 vi.stubGlobal('fetch',vi.fn(async(_url,init)=>{
  const body=JSON.parse(init.body),role=body.response_format.json_schema.name.replace('stockpilot_','');
  if(role==='bull'){
   expect(body.model).toBe('liquid/lfm-3-1.7b:free');
   expect(body.models).toBeUndefined();
   expect(body.reasoning).toEqual({effort:'low',exclude:true});
  }
  return Response.json({model:body.model,choices:[{finish_reason:'stop',message:{content:JSON.stringify({thesis:'Test fixture thesis.',claims:[{text:'Test fixture claim.',evidenceIds:['E1']}],limitations:['Test fixture only.'],confidence:10,...(role==='judge'?{verdict:'mixed'}:{})})}}]});
 }));
 expect((await debate(market)).models.bull).toBe('liquid/lfm-3-1.7b:free');
});

it.each(['preview','production'].flatMap(environment=>[
 {role:'bull',persistent:false,token:false},
 {role:'bull',persistent:true,token:false},
 {role:'bear',persistent:false,token:false},
 {role:'judge',persistent:false,token:false},
 {role:'judge',persistent:true,token:false},
 {role:'bull',persistent:false,token:true},
].map(test=>({...test,environment}))))('constrains evidence IDs and retries only the rejected agent ($environment, $role, persistent=$persistent, token=$token)',async({role:target,persistent,token,environment})=>{
 vi.stubEnv('AI_API_KEY','test-only');
 vi.stubEnv('AI_BASE_URL','https://openrouter.ai/api/v1');
 vi.stubEnv('VERCEL_ENV',environment);
 vi.stubEnv('AI_FAST_ANALYSIS_ENABLED','true');
 vi.stubEnv('AI_MODEL_BULL','openrouter/free');
 vi.stubEnv('AI_MODEL_BEAR','openrouter/free');
 vi.stubEnv('AI_MODEL_JUDGE','nvidia/nemotron-3.5-super-vl:free');
 const calls:Record<string,number>={};
 const errors=vi.spyOn(console,'error').mockImplementation(()=>{});
 try{
  vi.stubGlobal('fetch',vi.fn(async(_url,init)=>{
   const body=JSON.parse(init.body),role=body.response_format.json_schema.name.replace('stockpilot_','');
   calls[role]=(calls[role]??0)+1;
   const allowed=token?['E1','E2','E3','E4','E5']:['E1','E2','E3','E4'];
   const citationSchema=body.response_format.json_schema.schema.properties.claims.items.properties.evidenceIds;
   expect(citationSchema.items.enum).toEqual(allowed);
   expect(citationSchema.minItems).toBe(1);
   expect(citationSchema.maxItems).toBe(6);
   expect(body.messages[0].content).toContain('complete allowed evidence IDs are '+allowed.join(', '));
   if(role===target&&calls[role]===2){
    expect(body.reasoning).toEqual({effort:'low',exclude:true});
    expect(body.messages[0].content).toContain('Previous response cited an unknown evidence ID');
    expect(body.messages[0].content).not.toContain('PRIVATE_INVENTED');
   }
   if(role==='judge'){
    const debates=JSON.parse(body.messages[1].content).debates;
    expect(debates.bull.claims[0].evidenceIds).not.toContain('PRIVATE_INVENTED');
    expect(debates.bear.claims[0].evidenceIds).not.toContain('PRIVATE_INVENTED');
   }
   const invalid=role===target&&(calls[role]===1||persistent);
   const content={thesis:'Test fixture thesis.',claims:[{text:'Test fixture claim.',evidenceIds:[invalid?'PRIVATE_INVENTED':token?'E5':'E1']}],limitations:['Test only.'],confidence:10,...(role==='judge'?{verdict:'mixed'}:{})};
   return Response.json({model:body.models?.[0]??body.model,choices:[{finish_reason:'stop',message:{content:JSON.stringify(content)}}]});
  }));
  const record=token?{contract_address:'0x0000000000000000000000000000000000000001',symbol:'TESTc',name:'Fixture only'}:undefined;
  if(persistent){
   await expect(debate(market,record)).rejects.toThrow('unknown evidence ID');
   if(target!=='judge')expect(calls.judge).toBeUndefined();
  }else{
   const report=await debate(market,record);
   expect(report[target as 'bull'|'bear'|'judge'].claims[0].evidenceIds).toEqual([token?'E5':'E1']);
   expect(calls.judge).toBe(target==='judge'?2:1);
  }
  expect(calls[target]).toBe(2);
  if(target!=='bull')expect(calls.bull).toBe(1);
  if(target!=='bear')expect(calls.bear).toBe(1);
  expect(errors.mock.calls.map(c=>JSON.parse(String(c[0])))).toContainEqual({event:'ai_citations_rejected',role:target,attempt:1});
  expect(JSON.stringify(errors.mock.calls)).not.toContain('PRIVATE_INVENTED');
 }finally{errors.mockRestore();}
});

it('keeps production citation rejection and schema unchanged',async()=>{
 vi.stubEnv('AI_API_KEY','test-only');
 vi.stubEnv('AI_BASE_URL','https://openrouter.ai/api/v1');
 vi.stubEnv('VERCEL_ENV','production');
 vi.stubEnv('AI_MODEL_BULL','openrouter/free');
 vi.stubEnv('AI_MODEL_BEAR','openrouter/free');
 vi.stubEnv('AI_MODEL_JUDGE','nvidia/nemotron-3.5-super-vl:free');
 const transport=vi.fn(async(_url,init)=>{
  const body=JSON.parse(init.body);
  expect(body.response_format.json_schema.schema.properties.claims.items.properties.evidenceIds.items.enum).toBeUndefined();
  return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify({thesis:'Test fixture thesis.',claims:[{text:'Test fixture claim.',evidenceIds:['INVALID']}],limitations:['Test only.'],confidence:10})}}]});
 });
 vi.stubGlobal('fetch',transport);
 await expect(debate(market)).rejects.toThrow('unknown evidence ID');
 expect(transport).toHaveBeenCalledTimes(2);
});

it('retries the live-style compound contradiction before Judge sees the Bull opinion',async()=>{
 vi.stubEnv('AI_API_KEY','test-only');
 vi.stubEnv('AI_BASE_URL','https://openrouter.ai/api/v1');
 vi.stubEnv('VERCEL_ENV','preview');
 vi.stubEnv('AI_MODEL_BULL','openrouter/free');
 vi.stubEnv('AI_MODEL_BEAR','openrouter/free');
 vi.stubEnv('AI_MODEL_JUDGE','nvidia/nemotron-3.5-super-vl:free');
 // Synthetic prices reproduce a latest close above the mean but below the initial close.
 const values=[12,8,11];
 const fixture={...market,bars:values.map((close,i)=>({date:'2025-12-'+(29+i),open:close,high:close,low:close,close,volume:100}))};
 let bullAttempts=0;
 const wrong='The latest close of 11 is above both the 3-session average of 10.33 and the initial close of 12.';
 const right='The latest close of 11 is above the mean close of 10.33 but below the initial close of 12.';
 vi.stubGlobal('fetch',vi.fn(async(_url,init)=>{
  const body=JSON.parse(init.body),role=body.response_format.json_schema.name.replace('stockpilot_','');
  if(role==='bull'){
   bullAttempts++;
   if(bullAttempts===2){
    expect(body.reasoning).toEqual({effort:'low',exclude:true});
    expect(body.messages[0].content).toContain('latest_close_relation_first');
   }
  }
  if(role==='judge')expect(JSON.parse(body.messages[1].content).debates.bull.thesis).toBe(right);
  const thesis=role==='bull'&&bullAttempts===1?wrong:right;
  const output={thesis,claims:[{text:'Test fixture claim.',evidenceIds:['E1']}],limitations:['Test only.'],confidence:10,...(role==='judge'?{verdict:'mixed'}:{})};
  return Response.json({model:body.models?.[0]??body.model,choices:[{finish_reason:'stop',message:{content:JSON.stringify(output)}}]});
 }));
 expect((await debate(fixture)).bull.thesis).toBe(right);
 expect(bullAttempts).toBe(2);
});

const fastModel='nvidia/nemotron-3.5-super-vl:free';
function productionPreset(flag:string|undefined='true'){
 vi.stubEnv('AI_API_KEY','test-only');
 vi.stubEnv('AI_BASE_URL','https://openrouter.ai/api/v1');
 vi.stubEnv('VERCEL_ENV','production');
 vi.stubEnv('AI_FAST_ANALYSIS_ENABLED',flag);
 for(const role of ['BULL','BEAR','JUDGE'])vi.stubEnv('AI_MODEL_'+role,'openrouter/free');
}
function presetResponse(role:string,model?:string){
 return Response.json({model,choices:[{finish_reason:'stop',message:{content:JSON.stringify({thesis:'Test fixture thesis.',claims:[{text:'Test fixture claim.',evidenceIds:['E1']}],limitations:['Test only.'],confidence:10,...(role==='judge'?{verdict:'mixed'}:{})})}}]});
}
it.each(['false','TRUE','1',''])('does not opt production into the preset for flag %s',async flag=>{
 productionPreset(flag);
 const transport=vi.fn(async(_url,init)=>{
  const body=JSON.parse(init.body),role=body.response_format.json_schema.name.replace('stockpilot_','');
  expect(body.model).toBe('openrouter/free');
  expect(body.reasoning).toEqual({effort:'low',exclude:true});
  expect(JSON.parse(body.messages[1].content).computedPriceFacts).toBeUndefined();
  return presetResponse(role);
 });
 vi.stubGlobal('fetch',transport);
 expect((await debate(market)).models).toEqual({bull:'openrouter/free',bear:'openrouter/free',judge:'openrouter/free'});
 expect(transport).toHaveBeenCalledTimes(3);
});
it('enables the production preset with three independent free calls',async()=>{
 productionPreset();
 const calls:string[]=[];
 vi.stubGlobal('fetch',vi.fn(async(_url,init)=>{
  const body=JSON.parse(init.body),role=body.response_format.json_schema.name.replace('stockpilot_','');
  calls.push(role);
  expect(body.model).toBe(fastModel);
  expect(body.models).toBeUndefined();
  expect(body.reasoning).toEqual({enabled:false,exclude:true});
  expect(body.provider.require_parameters).toBe(true);
  expect(body.response_format.json_schema.schema.properties.claims.items.properties.evidenceIds.items.enum).toEqual(['E1','E2','E3','E4']);
  const input=JSON.parse(body.messages[1].content);
  expect(input.computedPriceFacts.relations.mean).toBe('above');
  if(role==='judge')expect(input.debates).toHaveProperty('bull');
  else expect(input.debates).toBeNull();
  return presetResponse(role,fastModel);
 }));
 expect((await debate(market)).models).toEqual({bull:fastModel,bear:fastModel,judge:fastModel});
 expect(calls).toEqual(['bull','bear','judge']);
});
it.each([
 ['AI_BASE_URL','https://api.openai.com/v1'],
 ['AI_BASE_URL','http://openrouter.ai/api/v1'],
 ['AI_BASE_URL','https://openrouter.ai/api/v1/other'],
 ['AI_MODEL_BULL','paid/model'],
 ['AI_MODEL_BEAR','paid/model'],
 ['AI_MODEL_JUDGE','paid/model'],
])('rejects incompatible preset configuration %s before requests',async(key,value)=>{
 productionPreset();
 vi.stubEnv(key,value);
 const transport=vi.fn();
 vi.stubGlobal('fetch',transport);
 await expect(debate(market)).rejects.toThrow('SETUP: Fast analysis');
 expect(transport).not.toHaveBeenCalled();
});
it.each(['bear','judge'].flatMap(role=>[undefined,'paid/model'].map(model=>({role,model}))))('rejects unverified production model for $role ($model)',async({role:target,model})=>{
 productionPreset();
 const calls:string[]=[];
 vi.stubGlobal('fetch',vi.fn(async(_url,init)=>{
  const body=JSON.parse(init.body),role=body.response_format.json_schema.name.replace('stockpilot_','');
  calls.push(role);
  return presetResponse(role,role===target?model:fastModel);
 }));
 await expect(debate(market)).rejects.toThrow('unverified '+(target==='bear'?'Bear':'Judge')+' model');
 expect(calls).toEqual(target==='bear'?['bull','bear']:['bull','bear','judge']);
});

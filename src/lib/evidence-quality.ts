import type { Market } from './types';

type Relation = 'above' | 'below' | 'equal';
type Opinion = {thesis:string;claims:{text:string}[];limitations:string[]};
const relation=(a:number,b:number):Relation => {
 // Compare at the same two-decimal precision as the supplied mean.
 const delta=Math.round(a*100)-Math.round(b*100);
 return delta>0?'above':delta<0?'below':'equal';
};

export function priceFacts(market:Market) {
 const closes=market.bars.map(b=>b.close);
 const latest=closes.at(-1)!;
 const reference={first:closes[0],mean:closes.reduce((a,b)=>a+b,0)/closes.length,minimum:Math.min(...closes),maximum:Math.max(...closes)};
 return {latest,reference,relations:{
  first:relation(latest,reference.first),mean:relation(latest,reference.mean),
  minimum:relation(latest,reference.minimum),maximum:relation(latest,reference.maximum)
 }};
}
type Facts=ReturnType<typeof priceFacts>;

// Narrow English-language guard for explicit comparisons of the current close to
// the supplied window statistics. Not a general semantic or financial fact checker.
// Match an explicit current-close subject, then parse each coordinated price
// reference separately. Do not propagate a relation across unrelated clauses.
const money=String.raw`\$?\d+(?:,\d{3})*(?:\.\d+)?(?:\s+USD)?`;
const subject=String.raw`\b(?:(?:latest|last|current|most recent)\s+(?:daily\s+)?(?:close|closing price|price)|the price)`;
const qualifier=String.raw`(?:(?:well|far|slightly|comfortably|significantly|roughly)\s+)?`;
const comparisonHead=new RegExp(subject+String.raw`\s*(?:(?:of|at)?\s*`+money+String.raw`)?\s*(?:(?:is|sits|stands|lies|remains|stays|finished|ended)\s+)?`+qualifier+String.raw`(above|below)\s+(?:both\s+)?`,'gi');
const referencePattern=new RegExp(String.raw`(?:(?:the|its)\s+)?(?:(?:observed|window(?:'s)?|period(?:'s)?|\d+-(?:session|day|month|year)|historical)\s+)*(?:`+money+String.raw`\s+)?(mean|average|first|initial|minimum|lowest|maximum|highest)\b(?:\s+(?:daily\s+)?(?:close|closing price|price|level)\b(?:\s+(?:(?:of|at)\s+)?`+money+String.raw`)?|\s+of\s+`+money+String.raw`)(?!\s+(?:shares|volume|percent)\b)`,'iy');
const continuation=new RegExp(String.raw`\s*,?\s*(?:(and|but)\s+)(?:`+qualifier+String.raw`(above|below)\s+)?`,'iy');
const disjunction=/^\s*,?\s+or\b/i;
const referenceKey=(label:string):keyof Facts['relations']=>label==='average'?'mean':label==='initial'?'first':label==='lowest'?'minimum':label==='highest'?'maximum':label as keyof Facts['relations'];

export function evidenceQualityIssues(opinion:Opinion,facts:Facts):string[] {
 const issues=new Set<string>();
 if(/\b(?:claims|limitations|confidence|verdict)\s*:/i.test(opinion.thesis))issues.add('thesis_contains_other_fields');
 for(const claim of opinion.claims){
  const normalize=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const text=normalize(claim.text);
  if(text.length>=70&&normalize(opinion.thesis).includes(text))issues.add('thesis_repeats_claim');
 }
 for(const text of [opinion.thesis,...opinion.claims.map(c=>c.text)]){
  for(const match of text.matchAll(comparisonHead)){
   // Avoid mistaking nearby explicit hypothetical framing for an observed fact.
   const prefix=text.slice(Math.max(0,(match.index??0)-100),match.index);
   if(/\b(?:if|assuming|suppose|whether|provided that|neither)\b[^,;.!?]*$/i.test(prefix))continue;
   let direction=match[1].toLowerCase();
   let offset=match.index!+match[0].length;
   const relations:{key:keyof Facts['relations'];direction:string}[]=[];
   for(let i=0;i<4;i++){
    referencePattern.lastIndex=offset;
    const reference=referencePattern.exec(text);
    if(!reference)break;
    // A coordinated reference followed by a finite verb is a new clause.
    if(i>0&&/^\s+(?:is|was|were|are|has|had|have|rose|fell|remains|remained|stood|stands|closed|sits|lies|ended|finished|stayed|stays)\b/i.test(text.slice(referencePattern.lastIndex)))break;
    const key=referenceKey(reference[1].toLowerCase());
    relations.push({key,direction});
    offset=referencePattern.lastIndex;
    // Disjunction does not assert every listed comparator.
    if(disjunction.test(text.slice(offset))){relations.length=0;break;}
    continuation.lastIndex=offset;
    const link=continuation.exec(text);
    if(!link||(!link[2]&&link[1].toLowerCase()==='but'))break;
    direction=link[2]?.toLowerCase()??direction;
    offset=continuation.lastIndex;
   }
   for(const {key,direction} of relations){
    // Rounding equality is ambiguous in prose; don't reject small real differences.
    if(facts.relations[key]!=='equal'&&facts.relations[key]!==direction)issues.add('latest_close_relation_'+key);
   }
  }
 }
 return [...issues];
}

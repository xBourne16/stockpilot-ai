import type { Bar } from './types';
export type Trade = { id: string; symbol: string; side: 'buy'|'sell'; quantity: number; priceCents: number; at: string; sourceAsOf: string };
export type Account = { cashCents: number; realizedCents: number; positions: Record<string,{quantity:number;costCents:number}> };
export function ledger(trades: Trade[]): Account {
  const result: Account = { cashCents: 10_000_000, realizedCents: 0, positions: {} };
  for (const t of trades) {
    if (!/^[A-Z][A-Z0-9.-]{0,14}$/.test(t.symbol) || !['buy','sell'].includes(t.side) || !Number.isSafeInteger(t.quantity) || t.quantity <= 0 || !Number.isSafeInteger(t.priceCents) || t.priceCents <= 0 || !Number.isSafeInteger(t.quantity*t.priceCents)) throw new Error('Invalid trade');
    const p = result.positions[t.symbol] ?? {quantity:0,costCents:0};
    const amount = t.quantity*t.priceCents;
    if(t.side === 'buy') {
      if(amount > result.cashCents) throw new Error('Insufficient virtual cash');
      result.cashCents -= amount; p.quantity += t.quantity; p.costCents += amount;
    } else {
      if(t.quantity > p.quantity) throw new Error('Insufficient shares; short selling is disabled');
      const basis = t.quantity === p.quantity ? p.costCents : Math.round(p.costCents * t.quantity / p.quantity);
      result.cashCents += amount; result.realizedCents += amount-basis; p.quantity -= t.quantity; p.costCents -= basis;
    }
    result.positions[t.symbol] = p;
  }
  return result;
}
export function backtest(bars: Bar[], fast=10, slow=30, feeBps=10, strategy: 'sma'|'hold'='sma') {
  if(!Number.isInteger(fast)||!Number.isInteger(slow)||fast<2||slow<=fast||slow>200||bars.length<slow+2||!Number.isFinite(feeBps)||feeBps<0||feeBps>100||!['sma','hold'].includes(strategy)) throw new Error('Use at least slow-window + 2 bars; 2 ≤ fast < slow ≤ 200');
  for(let i=0;i<bars.length;i++) if(!Number.isFinite(bars[i].close)||bars[i].close<=0||!Number.isFinite(bars[i].open)||bars[i].open<=0||(i>0&&bars[i].date<=bars[i-1].date)) throw new Error('Invalid or unordered price history');
  let cash=10000, shares=0, peak=10000, maxDrawdown=0, trades=0;
  const curve: {date:string;value:number}[]=[]; const returns:number[]=[];
  for(let i=slow;i<bars.length;i++) {
    // Signal uses completed sessions only; execution is next session's open.
    const avg=(n:number)=>bars.slice(i-n,i).reduce((s,b)=>s+b.close,0)/n;
    const long=strategy==='hold'||avg(fast)>avg(slow);
    if(long&&shares===0) {shares=cash/(bars[i].open*(1+feeBps/10000));cash=0;trades++;}
    else if(!long&&shares>0) {cash=shares*bars[i].open*(1-feeBps/10000);shares=0;trades++;}
    const value=cash+shares*bars[i].close;
    const previous=curve.at(-1)?.value??10000;
    returns.push(value/previous-1);peak=Math.max(peak,value);maxDrawdown=Math.max(maxDrawdown,1-value/peak);curve.push({date:bars[i].date,value});
  }
  const mean=returns.reduce((s,r)=>s+r,0)/returns.length;
  const sd=Math.sqrt(returns.reduce((s,r)=>s+(r-mean)**2,0)/Math.max(1,returns.length-1));
  return {curve,totalReturn:curve.at(-1)!.value/10000-1,maxDrawdown,annualVolatility:sd*Math.sqrt(252),sharpe:sd?mean/sd*Math.sqrt(252):null,trades};
}

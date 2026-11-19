import { describe,it,expect } from 'vitest';
import { ledger,backtest,type Trade } from '../src/lib/finance';
import { parseCsv } from '../src/lib/csv';
import type { Bar } from '../src/lib/types';
const trade=(side:'buy'|'sell',quantity:number,priceCents:number):Trade=>({id:'test',symbol:'TEST',side,quantity,priceCents,at:'2026-01-01',sourceAsOf:'2025-12-31'});
describe('paper accounting',()=>{
 it('calculates realized average-cost P&L and releases exact remaining basis',()=>{const a=ledger([trade('buy',3,10001),trade('buy',2,12002),trade('sell',2,13000),trade('sell',3,13000)]);expect(a.positions.TEST).toEqual({quantity:0,costCents:0});expect(a.realizedCents).toBe(10993);expect(a.cashCents).toBe(10010993);});
 it('rejects overspending and short selling',()=>{expect(()=>ledger([trade('buy',100000,10000)])).toThrow('cash');expect(()=>ledger([trade('sell',1,10000)])).toThrow('shares');});
 it.each([NaN,Infinity,-1,0,0.5])('rejects invalid quantity %s',q=>expect(()=>ledger([trade('buy',q,100)])).toThrow());
 it('rejects unsafe arithmetic',()=>expect(()=>ledger([trade('buy',Number.MAX_SAFE_INTEGER,100)])).toThrow());
});
const bars:Bar[]=Array.from({length:90},(_,i)=>({date:new Date(Date.UTC(2025,0,i+1)).toISOString().slice(0,10),open:100+i,close:101+i,high:102+i,low:99+i,volume:100}));
describe('backtest',()=>{
 it('rejects non-finite transaction costs',()=>{expect(()=>backtest(bars,5,20,NaN)).toThrow();expect(()=>backtest(bars,5,20,Infinity)).toThrow();});
 it('starts both strategies at the same next-open after warmup',()=>{const a=backtest(bars,5,20,0);const b=backtest(bars,5,20,0,'hold');expect(a.curve[0].date).toBe(bars[20].date);expect(a.curve[0].value).toBeCloseTo(10000/120*121);expect(a).toEqual(b);});
 it('does not let future bars alter past equity',()=>{const a=backtest(bars,5,20);const modified=bars.map((b,i)=>i>60?{...b,open:b.open*2,close:b.close*2}:b);expect(backtest(modified,5,20).curve.slice(0,41)).toEqual(a.curve.slice(0,41));});
 it('fees reduce performance',()=>expect(backtest(bars,5,20,50).totalReturn).toBeLessThan(backtest(bars,5,20,0).totalReturn));
 it('measures drawdown from starting capital',()=>{const falling=bars.map((b,i)=>({...b,open:200-i,close:199-i}));expect(backtest(falling,5,20,0,'hold').maxDrawdown).toBeGreaterThan(.3);});
 it('rejects invalid parameters and chronology',()=>{expect(()=>backtest(bars,20,10)).toThrow();expect(()=>backtest([...bars].reverse())).toThrow();expect(()=>backtest(bars.slice(0,5))).toThrow();});
});
describe('CSV import',()=>{
 it('rejects empty volume instead of converting it to zero',()=>expect(()=>parseCsv('date,open,high,low,close,volume\n2025-01-01,10,12,9,11,\n2025-01-02,10,12,9,11,50')).toThrow());
 it('rejects duplicate column names',()=>expect(()=>parseCsv('date,open,high,low,close,volume,volume\n2025-01-01,10,12,9,11,1,2\n2025-01-02,10,12,9,11,1,2')).toThrow());
 it('parses and sorts valid user data',()=>expect(parseCsv('date,open,high,low,close,volume\n2025-01-02,10,12,9,11,50\n2025-01-01,9,11,8,10,40')[0].date).toBe('2025-01-01'));
 it('rejects impossible dates, duplicate sessions and invalid OHLC',()=>{expect(()=>parseCsv('date,open,high,low,close,volume\n2025-02-30,10,12,9,11,50\n2025-01-01,9,11,8,10,40')).toThrow();expect(()=>parseCsv('date,open,high,low,close,volume\n2025-01-01,10,8,9,11,50\n2025-01-02,9,11,8,10,40')).toThrow();});
});

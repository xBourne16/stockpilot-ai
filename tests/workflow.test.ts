import { expect, it } from 'vitest';
import { parseCsv } from '../src/lib/csv';
import { backtest, ledger, type Trade } from '../src/lib/finance';

it('connects CSV parsing to paper buy/sell accounting and strategy comparison (synthetic QA only)', () => {
  const csv = 'date,open,high,low,close,volume\n' + Array.from({length:90}, (_,i) => `${new Date(Date.UTC(2025,0,i+1)).toISOString().slice(0,10)},${100+i},${102+i},${99+i},${101+i},100`).join('\n');
  const bars = parseCsv(csv);
  const buy: Trade = {id:'qa-buy',symbol:'TEST',side:'buy',quantity:10,priceCents:bars[0].close*100,at:'2025-01-01T12:00:00Z',sourceAsOf:bars[0].date};
  const sell: Trade = {...buy,id:'qa-sell',side:'sell',priceCents:bars.at(-1)!.close*100,sourceAsOf:bars.at(-1)!.date};
  const result = ledger([buy,sell]);
  expect(result.cashCents).toBe(10_089_000);
  expect(result.realizedCents).toBe(89_000);
  expect(result.positions.TEST.quantity).toBe(0);
  const sma = backtest(bars,10,30,10);
  const hold = backtest(bars,10,30,10,'hold');
  expect(sma.curve.length).toBe(60);
  expect(sma.curve[0].date).toBe(bars[30].date);
  expect(sma).toEqual(hold);
  expect(Number.isFinite(sma.totalReturn)).toBe(true);
});

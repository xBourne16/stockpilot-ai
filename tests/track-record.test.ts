import { describe, expect, it } from 'vitest';
import { evaluateVerdict, summarizeOutcomes } from '../src/lib/track-record';
import { reportHash } from '../src/lib/canonical';
import type { Bar, Market, Report, SavedReport } from '../src/lib/types';

function bar(date: string, open = 100, close = 100): Bar {
  return { date, open, close, high: Math.max(open, close), low: Math.min(open, close), volume: 1 };
}
function fixtureMarket(bars: Bar[]): Market {
  return { symbol: 'AAPL', name: 'Apple', currency: 'USD', exchange: 'NASDAQ', kind: 'equity',
    provider: 'Twelve Data', sourceUrl: 'https://twelvedata.com', fetchedAt: '2026-02-20T12:00:00Z',
    asOf: bars.at(-1)!.date, bars };
}
const history = fixtureMarket([bar('2026-01-02', 100, 100), bar('2026-01-05', 500, 500),
  bar('2026-01-06', 100, 105), bar('2026-01-07', 105, 106), bar('2026-01-08', 106, 107),
  bar('2026-01-09', 107, 108), bar('2026-01-12', 108, 110), bar('2026-01-13', 110, 10)]);
function fixtureReport(verdict: Report['judge']['verdict'] = 'bullish'): SavedReport {
  const opinion = { thesis: 'Test fixture only', claims: [], limitations: [], confidence: 30 };
  const report: Report = { version: 1, id: 'fixture', symbol: 'AAPL', createdAt: '2026-01-06T01:00:00Z',
    scope: 'test', models: { bull: 'test', bear: 'test', judge: 'test' }, evidence: [],
    market: fixtureMarket([bar('2026-01-02')]), bull: opinion, bear: opinion, judge: { ...opinion, verdict } };
  return { report, hash: reportHash(report), persistence: 'local-file' };
}
describe('retrospective judge track record', () => {
  it('uses the first session strictly after the New York report date and exactly the fifth observed session', () => {
    const result = evaluateVerdict(fixtureReport(), history, 5);
    expect(result).toMatchObject({ outcome: 'aligned', startDate: '2026-01-06', endDate: '2026-01-12', startPrice: 100, endPrice: 110 });
    expect(result.change).toBeCloseTo(0.1);
  });
  it('scores the opposite verdict as opposed and leaves non-directional verdicts unscored', () => {
    expect(evaluateVerdict(fixtureReport('bearish'), history, 5).outcome).toBe('opposed');
    expect(evaluateVerdict(fixtureReport('mixed'), history, 5).outcome).toBe('not-directional');
    expect(evaluateVerdict(fixtureReport('insufficient-evidence'), history, 5).outcome).toBe('not-directional');
  });
  it('waits for the requested horizon without substituting a shorter one', () => {
    expect(evaluateVerdict(fixtureReport(), history, 20)).toMatchObject({ outcome: 'pending', observedSessions: 6 });
  });
  it('does not evaluate missing coverage, unmatched sources, imported prices, unordered bars or tampered reports', () => {
    const saved = fixtureReport();
    expect(evaluateVerdict(saved, fixtureMarket(history.bars.slice(2)), 5).outcome).toBe('unavailable');
    expect(evaluateVerdict(saved, { ...history, symbol: 'NVDA' }, 5).outcome).toBe('unavailable');
    expect(evaluateVerdict(saved, { ...history, provider: 'User-imported CSV · unverified' }, 5).outcome).toBe('unavailable');
    expect(evaluateVerdict(saved, { ...history, bars: [...history.bars].reverse() }, 5).outcome).toBe('unavailable');
    const tampered = { ...saved, report: { ...saved.report, scope: 'tampered' } };
    expect(evaluateVerdict(tampered, history, 5).outcome).toBe('unavailable');
  });
  it('does not count ties or missing values in the directional denominator', () => {
    const flat = fixtureMarket(history.bars.map(b => b.date === '2026-01-12' ? bar(b.date) : b));
    expect(evaluateVerdict(fixtureReport(), flat, 5).outcome).toBe('flat');
    const evaluations = [evaluateVerdict(fixtureReport(), history, 5), evaluateVerdict(fixtureReport('bearish'), history, 5),
      evaluateVerdict(fixtureReport(), flat, 5), evaluateVerdict(fixtureReport(), history, 20), evaluateVerdict(fixtureReport('mixed'), history, 5)];
    expect(summarizeOutcomes(evaluations)).toMatchObject({ scored: 2, alignment: 0.5, flat: 1, pending: 1, 'not-directional': 1 });
    expect(summarizeOutcomes([]).alignment).toBeNull();
  });
});

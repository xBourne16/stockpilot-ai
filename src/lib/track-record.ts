import { reportHash } from './canonical';
import type { Market, SavedReport } from './types';

export type Horizon = 5 | 20;
export type Outcome = 'aligned' | 'opposed' | 'flat' | 'pending' | 'not-directional' | 'unavailable';
export type Evaluation = {
  outcome: Outcome;
  reason: string;
  startDate?: string;
  endDate?: string;
  startPrice?: number;
  endPrice?: number;
  change?: number;
  observedSessions?: number;
};

function nyDate(value: string): string | null {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(date);
  const part = (type: string) => parts.find(p => p.type === type)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

function validDay(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value;
}

// Retrospective directional alignment, not a timed forecast or a trading return.
// Always use a single adjusted series, and never use a bar from the report's NY date.
export function evaluateVerdict(saved: SavedReport, market: Market | null, horizon: Horizon): Evaluation {
  const unavailable = (reason: string): Evaluation => ({ outcome: 'unavailable', reason });
  const { report } = saved;
  try {
    if (reportHash(report).toLowerCase() !== saved.hash.toLowerCase()) return unavailable('Report hash mismatch');
  } catch { return unavailable('Report integrity could not be checked'); }
  const verdict = report.judge.verdict;
  if (verdict !== 'bullish' && verdict !== 'bearish') return { outcome: 'not-directional', reason: 'Mixed or insufficient evidence; not scored' };
  const date = nyDate(report.createdAt);
  if (!date || report.market.symbol !== report.symbol || report.market.provider !== 'Twelve Data' ||
    !validDay(report.market.asOf) || report.market.asOf >= date) return unavailable('Original report has invalid or unsupported source dates');
  if (!market || market.symbol !== report.symbol || market.currency !== 'USD' ||
    market.provider !== 'Twelve Data' || market.exchange !== report.market.exchange ||
    market.sourceUrl !== report.market.sourceUrl) return unavailable('Load matching provider history');
  const fetchedDay = nyDate(market.fetchedAt);
  const bars = market.bars;
  if (!fetchedDay || !bars.length || market.asOf !== bars.at(-1)?.date ||
    bars.some((b, i) => !validDay(b.date) || b.date >= fetchedDay ||
      !Number.isFinite(b.open) || b.open <= 0 || !Number.isFinite(b.close) || b.close <= 0 ||
      (i > 0 && b.date <= bars[i - 1].date))) return unavailable('Invalid completed-session history');
  if (bars[0].date > date) return unavailable('History does not cover the report date');
  const future = bars.filter(b => b.date > date);
  if (future.length < horizon) return { outcome: 'pending', reason: 'Waiting for observed daily sessions', observedSessions: future.length };
  const first = future[0], last = future[horizon - 1];
  const change = last.close / first.open - 1;
  if (!Number.isFinite(change)) return unavailable('Invalid price change');
  const outcome = change === 0 ? 'flat' : (change > 0) === (verdict === 'bullish') ? 'aligned' : 'opposed';
  return { outcome, reason: 'Compared with subsequent adjusted equity prices', startDate: first.date, endDate: last.date,
    startPrice: first.open, endPrice: last.close, change, observedSessions: horizon };
}

export function summarizeOutcomes(evaluations: Evaluation[]) {
  const counts: Record<Outcome, number> = { aligned: 0, opposed: 0, flat: 0, pending: 0, 'not-directional': 0, unavailable: 0 };
  for (const evaluation of evaluations) counts[evaluation.outcome]++;
  const scored = counts.aligned + counts.opposed;
  return { ...counts, scored, alignment: scored ? counts.aligned / scored : null };
}

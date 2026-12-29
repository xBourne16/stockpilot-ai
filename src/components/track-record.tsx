'use client';

import { useState, useMemo } from 'react';
import { Activity, ArrowRight, Download, Loader2 } from 'lucide-react';
import { Button } from './ui/button';
import { evaluateVerdict, summarizeOutcomes, type Horizon, type Outcome } from '@/lib/track-record';
import type { Market, SavedReport } from '@/lib/types';

const labels: Record<Outcome, string> = {
  aligned: 'Aligned', opposed: 'Opposed', flat: 'Flat', pending: 'Pending',
  'not-directional': 'Not directional', unavailable: 'Unavailable'
};
const price = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const percent = (n: number) => `${n > 0 ? '+' : ''}${(n * 100).toFixed(2)}%`;

export function TrackRecord({ reports, onAnalyze }: { reports: SavedReport[]; onAnalyze: () => void }) {
  const symbols = [...new Set(reports.map(r => r.report.symbol))].sort();
  const [choice, setChoice] = useState('');
  const symbol = symbols.includes(choice) ? choice : symbols[0] ?? '';
  const [horizon, setHorizon] = useState<Horizon>(5);
  const [market, setMarket] = useState<Market | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const matching = market?.symbol === symbol ? market : null;
  const rows = useMemo(() => reports.filter(r => r.report.symbol === symbol).map(saved => ({
    saved, evaluation: evaluateVerdict(saved, matching, horizon)
  })), [reports, symbol, matching, horizon]);
  const stats = summarizeOutcomes(rows.map(r => r.evaluation));

  async function load() {
    if (!symbol || busy) return;
    setBusy(true); setError(''); setMarket(null);
    try {
      const response = await fetch(`/api/market?symbol=${encodeURIComponent(symbol)}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Market history unavailable');
      if (data.symbol !== symbol) throw new Error('Market symbol mismatch');
      setMarket(data);
    } catch (e) { setError(e instanceof Error ? e.message : 'Market history unavailable'); }
    finally { setBusy(false); }
  }

  function exportResults() {
    const output = { version: 1, methodology: 'retrospective-directional-alignment', symbol, horizon,
      source: matching ? { provider: matching.provider, sourceUrl: matching.sourceUrl, asOf: matching.asOf,
        fetchedAt: matching.fetchedAt, availability: matching.availability ?? 'provider' } : null,
      summary: stats, results: rows.map(({ saved, evaluation }) => ({
        reportId: saved.report.id, reportHash: saved.hash, createdAt: saved.report.createdAt,
        judgeModel: saved.report.models.judge, verdict: saved.report.judge.verdict, evaluation
      })) };
    const url = URL.createObjectURL(new Blob([JSON.stringify(output, null, 2)], { type: 'application/json' }));
    const anchor = document.createElement('a');
    anchor.href = url; anchor.download = `stockpilot-track-record-${symbol}-${horizon}d.json`; anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <>
    <section className="panel lab-controls">
      <div className="section-title"><span><Activity size={17}/> Judge directional track record</span><span className="tag blue">POST-REPORT EVALUATION</span></div>
      <p className="muted">Compare saved directional verdicts with subsequent underlying equity prices. Results stay in your private report session; no wallet or new AI call is needed.</p>
      {!symbols.length ? <div className="empty"><span><Activity/></span><h3>No saved reports yet</h3><p>Generate an evidence-linked report first. No example results or fabricated accuracy are included.</p><Button onClick={onAnalyze}>Open debate arena <ArrowRight size={14}/></Button></div> :
      <div className="lab-inputs">
        <label>Research symbol<select aria-label="Research symbol" value={symbol} disabled={busy} onChange={e => {setChoice(e.target.value); setMarket(null); setError('');}}>{symbols.map(s => <option key={s}>{s}</option>)}</select></label>
        <label>Evaluation window<select aria-label="Evaluation window" value={horizon} onChange={e => setHorizon(Number(e.target.value) as Horizon)}><option value={5}>5 sessions</option><option value={20}>20 sessions</option></select></label>
        <Button onClick={load} disabled={busy}>{busy ? <Loader2 size={15} className="spin"/> : <Activity size={15}/>} {busy ? 'Loading history…' : 'Evaluate from market history'}</Button>
        <Button variant="outline" onClick={exportResults} disabled={!matching || busy}><Download size={14}/> Export outcomes</Button>
      </div>}
      {error && <p className="notice" role="status">{error}</p>}
      {matching && <p className="muted" role="status">{matching.provider} · {matching.asOf} · {matching.bars.length} daily observations{matching.availability === 'cached-fallback' ? ' · cached history' : ''}</p>}
    </section>
    <div className="stats-strip">
      <div className="metric"><div className="metric-label">DIRECTIONAL ALIGNMENT</div><strong>{stats.alignment === null ? '—' : (stats.alignment * 100).toFixed(1) + '%'}</strong><small>{stats.scored} scored verdicts · not forecast accuracy</small></div>
      <div className="metric"><div className="metric-label">ALIGNED / OPPOSED</div><strong>{stats.aligned} / {stats.opposed}</strong><small>Observed directional outcomes</small></div>
      <div className="metric"><div className="metric-label">PENDING</div><strong>{stats.pending}</strong><small>Awaiting later market sessions</small></div>
      <div className="metric"><div className="metric-label">NOT SCORED</div><strong>{stats.flat + stats['not-directional'] + stats.unavailable}</strong><small>Flat, non-directional or unavailable</small></div>
    </div>
    {rows.length > 0 && <section className="panel"><div className="section-title"><span>Outcome history</span><span className="tag">{rows.length} REPORTS · {horizon} SESSIONS</span></div><div className="table-wrap"><table><thead><tr><th>Report / hash</th><th>Judge verdict</th><th>Observed window</th><th>Price change</th><th>Outcome</th></tr></thead><tbody>{rows.map(({saved, evaluation: e}) => <tr key={saved.report.id}>
      <td>{new Date(saved.report.createdAt).toLocaleString()}<br/><small title={saved.hash}>{saved.hash.slice(0, 14)}…</small></td>
      <td>{saved.report.judge.verdict.replaceAll('-', ' ')}<br/><small>{saved.report.models.judge}</small></td>
      <td>{e.startDate && e.endDate ? <>{e.startDate} → {e.endDate}<br/><small>{price(e.startPrice!)} open → {price(e.endPrice!)} close</small></> : e.observedSessions !== undefined ? `${e.observedSessions} / ${horizon} sessions` : '—'}</td>
      <td className={e.change === undefined ? '' : e.change > 0 ? 'green' : e.change < 0 ? 'red' : ''}>{e.change === undefined ? '—' : percent(e.change)}</td>
      <td><strong className={e.outcome === 'aligned' ? 'green' : e.outcome === 'opposed' ? 'red' : ''}>{labels[e.outcome]}</strong><br/><small>{e.reason}</small></td>
    </tr>)}</tbody></table></div></section>}
    <section className="panel prose"><h2>What this measures</h2><p>The Judge is the only role with an explicit directional verdict. Bull and Bear are opposing research perspectives, not independent forecasts. No directional score is assigned to mixed or insufficient-evidence verdicts, flat returns, or incomplete histories.</p><p>The first observed session strictly after the report’s New York calendar date supplies its opening price; the selected 5th or 20th session supplies the closing price, both from the same adjusted data series. The report's content hash is checked locally; this does not establish onchain registration.</p><p>The view covers up to 30 recent private reports from the existing report history; repeated reports count separately. Provider adjustments and missing sessions can affect results. Tokenized reports refer to underlying equity prices only. The original verdicts had no fixed forecast horizon, so this is retrospective alignment, not forecast accuracy, simulated investment performance or a guarantee of future outcomes.</p></section>
  </>;
}

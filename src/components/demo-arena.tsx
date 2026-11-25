'use client';
import { useState } from 'react';
import { Button } from './ui/button';

const steps = [
  { role: 'Bull', text: 'In this fictional scenario, rising sales could support growth. Evidence D1 is an assumption, not a company disclosure.' },
  { role: 'Bear', text: 'Sales growth alone cannot establish value. Margins, valuation, debt and cash flow are missing from D1.' },
  { role: 'Judge', text: 'Insufficient evidence. Both perspectives identify useful questions, but one hypothetical assumption cannot support an investment conclusion.' },
] as const;

export function DemoArena() {
  const [step, setStep] = useState(0);
  return <section className="panel demo-arena" aria-label="Scripted debate demonstration">
    <div className="section-title"><h2>Explore the debate workflow</h2><span className="tag">DEMO · SCRIPTED</span></div>
    <p>No API calls. No live prices. These are prewritten educational examples, not AI-generated research.</p>
    <p className="muted">D1 — Fictional assumption: an imaginary company reports rising sales. No real security is being analyzed.</p>
    <div className="agent-grid">{steps.map((item, index) => <article className={`agent-card ${item.role.toLowerCase()}`} key={item.role}>
      <h3>{item.role} · demo</h3><p>{index < step ? item.text : 'Advance the walkthrough to reveal this perspective.'}</p>
    </article>)}</div>
    <div className="arena-footer"><span role="status">{step === 3 ? 'Demo complete · no report saved or onchain proof created.' : `Step ${step} of 3`}</span>
      <Button variant="outline" onClick={() => setStep(step === 3 ? 0 : step + 1)}>{step === 3 ? 'Reset demo' : `Show ${steps[step].role} perspective`}</Button>
    </div>
  </section>;
}

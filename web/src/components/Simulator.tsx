import { useEffect, useState } from 'preact/hooks';
import type { SourceResult } from '../../../sources/_types.ts';
import type { Weights } from '../../../index/model.ts';
import { applyChanges, type MetricChange } from '../../../index/scenarios.ts';
import { quarterOf } from '../../../index/model.ts';
import { fmtNumber, scoreColor } from '../lib/format.ts';
import { decodeValues, encodeValues, fromPosition, rangeFor, simulate, snap, stepFor, toPosition, transformOf, STEPS, type Values } from '../lib/sim.ts';
import SourceCite from './SourceCite.tsx';

/**
 * Move any input and the index is rescored in the browser with the same code
 * the daily run uses. Data arrives as props from the build, so nothing is
 * fetched. The server render shows today's numbers.
 */
export interface SimulatorProps {
  metrics: SourceResult[];
  weights: Weights;
  coveragePct: number;
  date: string;
  events: { id: string; event: string; changes: MetricChange[] }[];
  explain: Record<string, string>;
}

export default function Simulator({ metrics, weights, coveragePct, date, events, explain }: SimulatorProps) {
  const [values, setValues] = useState<Values>({});
  const [copied, setCopied] = useState(false);
  const scored = metrics.filter((m) => weights.metrics[m.metricId]);
  const known = new Map(scored.map((m) => [m.metricId, { current: m.value, unit: m.unit }]));
  // Controls stay disabled in the server render, so nothing looks live without JavaScript.
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    const read = () => setValues(decodeValues(window.location.hash, known));
    read();
    setReady(true);
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);

  const update = (next: Values) => {
    setValues(next);
    setCopied(false);
    const hash = encodeValues(next);
    window.history.replaceState(null, '', hash ? `#${hash}` : window.location.pathname);
  };

  const now = simulate(metrics, {}, weights, coveragePct, date);
  const sim = simulate(metrics, values, weights, coveragePct, date);
  const delta = sim.readiness - now.readiness;
  const changedCount = Object.keys(values).length;

  // Announce once the slider settles, not on every step.
  useEffect(() => {
    if (!ready) return;
    const id = setTimeout(() => setStatus(`Readiness ${sim.readiness.toFixed(1)}, first check ${quarterOf(sim.projectedDate)}`), 600);
    return () => clearTimeout(id);
  }, [sim.readiness, sim.projectedDate]);

  const applyEvent = (changes: MetricChange[]) => {
    const current = metrics.map((m) => ({ ...m, value: values[m.metricId] ?? m.value }));
    const after = applyChanges(current, changes);
    const next = { ...values };
    for (const c of changes) {
      const m = after.find((x) => x.metricId === c.metricId);
      if (m && known.has(m.metricId)) next[m.metricId] = m.value;
    }
    update(next);
  };

  const share = () => {
    void navigator.clipboard?.writeText(window.location.href).then(() => setCopied(true));
  };

  return (
    <div class="sim">
      <p class="sr-only" role="status">{status}</p>
      <div class="sim-side">
      <div class="sim-readout panel">
        <div>
          <div class="lbl">Readiness</div>
          <div class="sim-big num" style={{ color: scoreColor(sim.readiness) }}>{sim.readiness.toFixed(1)}</div>
          <div class="small muted">{delta === 0 ? 'today' : `${delta > 0 ? '+' : '−'}${Math.abs(delta).toFixed(1)} from today`}</div>
        </div>
        <div>
          <div class="lbl">First check</div>
          <div class="sim-big num">{quarterOf(sim.projectedDate)}</div>
          <div class="small muted">±{sim.bandMonths} months, today {quarterOf(now.projectedDate)}</div>
        </div>
        <div>
          <div class="lbl">Confidence</div>
          <div class="sim-big num">{Math.round(sim.confidence * 100)}%</div>
          <div class="small muted">from readiness and source coverage</div>
        </div>
        <div class="sim-actions">
          <button type="button" class="btn" disabled={changedCount === 0} onClick={() => update({})}>Reset to today</button>
          <button type="button" class="btn" disabled={changedCount === 0} onClick={share}>{copied ? 'Link copied' : 'Copy link'}</button>
        </div>
      </div>

      <div class="panel">
        <div class="lbl">Start with an event</div>
        <div class="chips">
          {events.map((e) => (
            <button type="button" class="chip" disabled={!ready} key={e.id} onClick={() => applyEvent(e.changes)}>{e.event}</button>
          ))}
        </div>
      </div>
      </div>

      <div class="sim-main">
      {Object.entries(weights.subIndices).map(([key, def]) => {
        const rows = scored.filter((m) => weights.metrics[m.metricId] === key);
        if (rows.length === 0) return null;
        const value = sim.subIndices[key] ?? null;
        return (
          <fieldset class="panel sim-group" key={key}>
            <legend class="sr-only">{def.label}</legend>
            <div class="subindex-head">
              <span class="subindex-label">{def.label}</span>
              <span class="subindex-weight num">w {def.weight.toFixed(2)}</span>
              <span class="subindex-value num" style={{ color: value === null ? 'var(--dim)' : scoreColor(value) }}>{value === null ? 'no data' : value.toFixed(1)}</span>
            </div>
            <div class="bar"><div class="bar-fill" style={{ width: `${value ?? 0}%`, background: scoreColor(value ?? 0) }} /></div>
            {rows.map((m) => {
              const r = rangeFor(m.metricId, m.value);
              const v = values[m.metricId] ?? m.value;
              const t = transformOf(m.metricId);
              const id = `s-${m.metricId}`;
              return (
                <div class="sim-row" key={m.metricId}>
                  <div class="sim-row-head">
                    <label for={id}>{m.label ?? m.metricId}</label>
                    <span class={`num${v !== m.value ? ' accent' : ''}`}>{fmtNumber(v, m.unit)}</span>
                  </div>
                  <input
                    id={id}
                    type="range"
                    disabled={!ready}
                    min={r.log ? 0 : r.min}
                    max={r.log ? STEPS : r.max}
                    step={r.log ? 1 : stepFor(m.unit)}
                    value={r.log ? toPosition(r, v) : v}
                    aria-valuetext={fmtNumber(v, m.unit)}
                    onInput={(ev) => {
                      const raw = Number((ev.currentTarget as HTMLInputElement).value);
                      const picked = snap(r, m.unit, r.log ? fromPosition(r, raw) : raw);
                      const rest = Object.fromEntries(Object.entries(values).filter(([k]) => k !== m.metricId));
                      // Back on today's value means unchanged.
                      const same = r.log ? toPosition(r, picked) === toPosition(r, m.value) : picked === snap(r, m.unit, m.value);
                      update(same ? rest : { ...rest, [m.metricId]: picked });
                    }}
                  />
                  <p class="small muted">
                    {explain[m.metricId]} Scores 0 at {fmtNumber(t.kind === 'log' ? 0 : t.at0, m.unit)} and 100 at {fmtNumber(t.at100, m.unit)}. Today {fmtNumber(m.value, m.unit)}.{' '}
                    <SourceCite href={m.sourceUrl} name={m.sourceName} asOf={m.asOf} stale={m.stale} />
                  </p>
                </div>
              );
            })}
          </fieldset>
        );
      })}
      </div>
    </div>
  );
}

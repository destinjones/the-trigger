/**
 * The "Try it" page: slider ranges, preset application and shareable links.
 * Pure. Scores come from index/model.ts, the same code as the daily run.
 */
import { TRANSFORMS, type Transform } from '../../../index/normalize.ts';
import { computeComposite, project, round, type Projection, type Weights } from '../../../index/model.ts';
import type { SourceResult } from '../../../sources/_types.ts';

export type Values = Record<string, number>;

/** Slider positions run 0..STEPS. */
export const STEPS = 1000;

export interface Range { min: number; max: number; log: boolean }

export function transformOf(metricId: string): Transform {
  const t = TRANSFORMS[metricId];
  if (!t) throw new Error(`sim: no transform for "${metricId}"`);
  return t;
}

/** Spans both anchors and today's value, so the slider can always show today. */
export function rangeFor(metricId: string, current: number): Range {
  const t = transformOf(metricId);
  if (t.kind === 'log') return { min: 0, max: Math.max(t.at100, current), log: true };
  return { min: Math.min(t.at0, t.at100, current), max: Math.max(t.at0, t.at100, current), log: false };
}

/** Slider step in the metric's own unit. Arrow keys move by exactly this much. */
export function stepFor(unit: string): number {
  if (unit === 'USD') return 100_000_000;
  if (unit === 'jobs') return 1000;
  if (unit.includes('%') || unit === 'pp') return 0.1;
  return 1;
}

/** Keep a value on the step grid and inside the slider range. */
export function snap(r: Range, unit: string, value: number): number {
  const step = r.log ? 1 : stepFor(unit);
  const v = Math.round(value / step) * step;
  return Math.min(r.max, Math.max(r.min, Math.round(v * 10) / 10));
}

export function toPosition(r: Range, value: number): number {
  const f = r.log
    ? Math.log10(1 + Math.max(0, value)) / Math.log10(1 + r.max)
    : (value - r.min) / (r.max - r.min);
  return Math.round(Math.min(1, Math.max(0, f)) * STEPS);
}

export function fromPosition(r: Range, pos: number): number {
  const f = Math.min(1, Math.max(0, pos / STEPS));
  if (r.log) return Math.round(10 ** (f * Math.log10(1 + r.max)) - 1);
  const v = r.min + f * (r.max - r.min);
  return Math.abs(r.max - r.min) >= 1000 ? Math.round(v) : Math.round(v * 10) / 10;
}

export interface Result extends Projection {
  readiness: number;
  subIndices: Record<string, number | null>;
}

/** Same rounding order as buildSnapshot, so no changes gives today's published numbers. */
export function simulate(metrics: readonly SourceResult[], values: Values, weights: Weights, coveragePct: number, today: string): Result {
  const changed = metrics.map((m) => ({ ...m, value: values[m.metricId] ?? m.value }));
  const comp = computeComposite(changed, weights);
  const readiness = round(comp.readiness, 1);
  return { ...project(readiness, coveragePct, today), readiness, subIndices: comp.subIndices };
}

export function encodeValues(values: Values): string {
  return Object.entries(values).map(([k, v]) => `${k}:${v}`).join(',');
}

/** Ignores unknown metrics and non-numbers, and clamps the rest to the slider. */
export function decodeValues(hash: string, known: ReadonlyMap<string, { current: number; unit: string }>): Values {
  const out: Values = {};
  for (const part of hash.replace(/^#/, '').split(',')) {
    const [id, raw] = part.split(':');
    const v = Number(raw);
    const m = id ? known.get(id) : undefined;
    if (id && raw && m && Number.isFinite(v)) out[id] = snap(rangeFor(id, m.current), m.unit, v);
  }
  return out;
}

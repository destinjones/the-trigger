/**
 * The "pull the trigger" game on the home page: every combination of a few
 * checkable events, scored at build time. Pure. Uses the same composite and
 * projection as the daily run, so the game cannot drift from the index.
 */
import type { SourceResult } from '../../../sources/_types.ts';
import { computeComposite, project, round, type Weights } from '../../../index/model.ts';
import { applyChanges, type MetricChange } from '../../../index/scenarios.ts';

export interface GameEvent { id: string; event: string; changes: MetricChange[]; watch: string }

/** The cards, in play order. Events that overlap another card are left out. */
export const CARD_IDS = [
  'payrolls-negative', 'unemployment-55', 'ai-cuts-300k', 's4825-out-of-committee',
  'house-majority-cosponsors', 'polls-50', 'openai-signs', 'three-more-permanent',
] as const;

export function pickCards(events: readonly GameEvent[], metrics: readonly SourceResult[]): GameEvent[] {
  const have = new Set(metrics.map((m) => m.metricId));
  return CARD_IDS.flatMap((id) => events.filter((e) => e.id === id && e.changes.every((c) => have.has(c.metricId))));
}

export interface Outcome { r: number; d: string; band: number }

/** Index of the result is a bit mask: bit i set means card i is played. */
export function outcomes(
  metrics: readonly SourceResult[],
  weights: Weights,
  cards: readonly GameEvent[],
  coveragePct: number,
  today: string,
): Outcome[] {
  return Array.from({ length: 2 ** cards.length }, (_, mask) => {
    // Card order fixes the order changes apply in.
    const changes = cards.flatMap((c, i) => (mask & (1 << i) ? c.changes : []));
    const r = round(computeComposite(applyChanges(metrics, changes), weights).readiness, 1);
    const p = project(r, coveragePct, today);
    return { r, d: p.projectedDate, band: p.bandMonths };
  });
}

export function cardsIn(mask: number): number {
  let n = 0;
  for (let m = mask; m; m >>= 1) n += m & 1;
  return n;
}

export interface Goal { year: number; fewest: number; readiness: number }

/**
 * "Date the check before year Y." Only goals that today does not already meet
 * and that some hand of cards can reach.
 */
export function goals(all: readonly Outcome[], years: readonly number[]): Goal[] {
  return years.flatMap((year) => {
    const hits = all.map((o, mask) => ({ o, n: cardsIn(mask) })).filter(({ o }) => o.d < `${year}-01-01`);
    if (hits.length === 0 || hits.some((h) => h.n === 0)) return [];
    return [{ year, fewest: Math.min(...hits.map((h) => h.n)), readiness: Math.min(...hits.map((h) => h.o.r)) }];
  });
}

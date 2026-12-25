import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { parseWeights } from '../../../index/model.ts';
import { cardsIn, goals, outcomes, pickCards, type GameEvent } from './pull.ts';

const read = (p: string) => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8');
const newest = readdirSync(new URL('../../../data/', import.meta.url)).filter((f) => f.endsWith('.json')).sort().at(-1) ?? '';
const snap = JSON.parse(read(`data/${newest}`));
const weights = parseWeights(read(`index/weights.${snap.weightsVersion}.yaml`));
const cards = pickCards((parse(read('index/events.yaml')) as { events: GameEvent[] }).events, snap.metrics);
const all = outcomes(snap.metrics, weights, cards, snap.sourceCoveragePct, snap.date);

describe('pull game', () => {
  it('scores every hand of cards', () => {
    expect(all).toHaveLength(2 ** cards.length);
  });

  it('with no cards played, shows the published numbers', () => {
    expect(all[0]).toEqual({ r: snap.readiness, d: snap.projectedDate, band: snap.bandMonths });
  });

  it('counts cards in a hand', () => {
    expect(cardsIn(0)).toBe(0);
    expect(cardsIn(0b1011)).toBe(3);
  });

  it('only offers goals that need at least one card and can be reached', () => {
    const fake = [{ r: 10, d: '2031-01-01', band: 9 }, { r: 50, d: '2028-06-01', band: 5 }];
    expect(goals(fake, [2032, 2029, 2027])).toEqual([{ year: 2029, fewest: 1, readiness: 50 }]);
  });
});

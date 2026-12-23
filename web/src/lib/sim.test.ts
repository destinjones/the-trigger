import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseWeights } from '../../../index/model.ts';
import { decodeValues, encodeValues, fromPosition, rangeFor, simulate, toPosition } from './sim.ts';

const dir = new URL('../../../data/', import.meta.url);
const newest = readdirSync(dir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().at(-1) as string;
const snap = JSON.parse(readFileSync(new URL(newest, dir), 'utf8'));
const weights = parseWeights(readFileSync(new URL(`../../../index/weights.${snap.weightsVersion}.yaml`, import.meta.url), 'utf8'));

describe('simulator', () => {
  it('reproduces the published snapshot when nothing is changed', () => {
    const r = simulate(snap.metrics, {}, weights, snap.sourceCoveragePct, snap.date);
    expect(r.readiness).toBe(snap.readiness);
    expect(r.projectedDate).toBe(snap.projectedDate);
    expect(r.confidence).toBe(snap.confidence);
    expect(r.bandMonths).toBe(snap.bandMonths);
  });

  it('keeps today inside the slider range and round-trips anchors', () => {
    const r = rangeFor('labor.white_collar_openings_yoy', 13.6);
    expect(r).toMatchObject({ min: -40, max: 13.6 });
    expect(fromPosition(r, toPosition(r, -40))).toBe(-40);
    const log = rangeFor('precedent.recipients', 30_000);
    expect(fromPosition(log, toPosition(log, 1_000_000))).toBe(1_000_000);
    expect(fromPosition(log, 0)).toBe(0);
  });

  it('round-trips a shared link and drops unknown ids', () => {
    const values = { 'labor.unemployment_rate': 6.5 };
    const known = new Map([['labor.unemployment_rate', { current: 4, unit: '%' }]]);
    expect(decodeValues(`#${encodeValues(values)}`, known)).toEqual(values);
    expect(decodeValues('#nope:1,labor.unemployment_rate:abc', known)).toEqual({});
    expect(decodeValues('#labor.unemployment_rate:1e308', known)).toEqual({ 'labor.unemployment_rate': 9 });
  });
});

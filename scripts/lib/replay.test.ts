import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseWeights } from '../../index/model.ts';
import { replayDiffs, rescoreDiffs } from './replay.ts';
import type { Snapshot } from './run.ts';

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const snap = JSON.parse(read('data/2026-10-14.json')) as Snapshot;
const weights = parseWeights(read(`index/weights.${snap.weightsVersion}.yaml`));

describe('rescoreDiffs', () => {
  it('reproduces a committed snapshot', () => {
    expect(rescoreDiffs(snap, weights)).toEqual([]);
  });
  it('names the field that moved', () => {
    const d = rescoreDiffs({ ...snap, readiness: snap.readiness + 1 }, weights);
    expect(d).toHaveLength(1);
    expect(d[0]).toContain('readiness');
  });
});

describe('replayDiffs', () => {
  const pinned = { sources: { bls: { metrics: { a: 1 } } } };
  it('passes on identical output', () => {
    expect(replayDiffs('d', pinned, structuredClone(pinned))).toEqual([]);
  });
  it('flags a moved value, a new failure and a missing source', () => {
    expect(replayDiffs('d', pinned, { sources: { bls: { metrics: { a: 2 } } } })).toHaveLength(1);
    expect(replayDiffs('d', pinned, { sources: { bls: { error: 'x' } } })[0]).toContain('error');
    expect(replayDiffs('d', pinned, { sources: {} })[0]).toContain('nothing');
  });
});

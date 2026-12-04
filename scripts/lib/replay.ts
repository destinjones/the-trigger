/**
 * Reproducibility checks. Pure; scripts/replay-check.ts does the I/O.
 *
 * 1. Rescore: every committed snapshot, rescored from its own inputs with the
 *    weights version it names, must reproduce its published numbers. A change
 *    to index/ that moves a past day is a model change and needs a new weights
 *    version, not a silent edit.
 * 2. Replay: each recorded cassette, replayed through the network sources,
 *    must produce the values pinned next to it. A change to a parser that moves
 *    a recorded value must update the pinned file in the same pull request.
 */
import { buildSnapshot, type Weights } from '../../index/model.ts';
import type { Snapshot } from './run.ts';

export const RESCORED_FIELDS = ['readiness', 'projectedDate', 'confidence', 'bandMonths', 'sourceCoveragePct', 'weightCovered', 'subIndices'] as const;

/** Differences between a committed snapshot and the same inputs rescored now; empty means reproducible. */
export function rescoreDiffs(s: Snapshot, weights: Weights): string[] {
  const r = buildSnapshot({
    date: s.date,
    revision: s.revision,
    weights,
    metrics: s.metrics,
    sourcesOk: s.sourcesOk,
    sourcesFailed: s.sourcesFailed,
    sourcesSkipped: s.sourcesSkipped,
  });
  const out: string[] = [];
  for (const k of RESCORED_FIELDS) {
    const was = JSON.stringify(s[k]);
    const now = JSON.stringify(r[k]);
    if (was !== now) out.push(`${s.date} ${k}: published ${was}, rescored ${now}`);
  }
  return out;
}

/** What a replay of one cassette produced, per network source. */
export interface ReplayResult {
  /** Source id -> metric id -> value, or the error the source failed with. */
  sources: Record<string, { metrics: Record<string, number> } | { error: string }>;
}

export function replayDiffs(date: string, expected: ReplayResult, actual: ReplayResult): string[] {
  const out: string[] = [];
  const ids = new Set([...Object.keys(expected.sources), ...Object.keys(actual.sources)]);
  for (const id of [...ids].sort()) {
    const e = expected.sources[id];
    const a = actual.sources[id];
    if (JSON.stringify(e) !== JSON.stringify(a)) out.push(`${date} ${id}: pinned ${JSON.stringify(e) ?? 'nothing'}, replay gave ${JSON.stringify(a) ?? 'nothing'}`);
  }
  return out;
}

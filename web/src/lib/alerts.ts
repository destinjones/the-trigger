/**
 * Alerts: only the days something worth an email happened, which is a bill
 * changing, the score or projected date moving, or the model changing. Built
 * from the same diff as /log, without its daily input and source noise.
 */
import type { Snapshot } from '../../../scripts/lib/run.ts';
import { diffSnapshots, type Change } from './log.ts';

export interface Alert {
  date: string;
  title: string;
  changes: Change[];
}

/** Newest first. `snapshots` sorted oldest first. */
export function alerts(snapshots: readonly Snapshot[]): Alert[] {
  const out: Alert[] = [];
  for (let i = 1; i < snapshots.length; i++) {
    const prev = snapshots[i - 1];
    const cur = snapshots[i];
    if (!prev || !cur) continue;
    const changes = diffSnapshots(prev, cur).filter((c) => c.kind === 'bill' || c.kind === 'score' || c.kind === 'model');
    const lead = changes.find((c) => c.kind === 'bill') ?? changes.find((c) => c.kind === 'score') ?? changes[0];
    if (lead) out.push({ date: cur.date, title: lead.text, changes });
  }
  return out.reverse();
}

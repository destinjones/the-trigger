import { describe, expect, it } from 'vitest';
import { alerts } from './alerts.ts';
import type { Snapshot } from '../../../scripts/lib/run.ts';

const snap = (date: string, readiness: number, cosponsors: number, value: number) => ({
  date, readiness, weightsVersion: 'v3', projectedDate: '2031-01-01', sourcesFailed: [], sourcesOk: [],
  metrics: [{ metricId: 'm', value, unit: '%', label: 'M', sourceUrl: 'https://example.org' }],
  bills: [{ id: 's1-120', title: 'S. 1', status: 'in committee', cosponsors, latestAction: 'Referred', sourceUrl: 'https://example.org/s1' }],
}) as unknown as Snapshot;

describe('alerts', () => {
  it('skips days where only an input moved and leads with the bill change', () => {
    const out = alerts([snap('2027-01-01', 20, 0, 1), snap('2027-01-02', 20, 0, 2), snap('2027-01-03', 21, 3, 2)]);
    expect(out.map((a) => a.date)).toEqual(['2027-01-03']);
    expect(out[0]?.title).toContain('co-sponsors 0');
  });
});

import { describe, expect, it } from 'vitest';
import { projectionMoves, projectionSeries, readinessSeries, type HistoryRow } from './history.ts';

const box = { width: 600, height: 200, padX: 40, padY: 16 };
const rows: HistoryRow[] = [
  { date: '2026-10-14', readiness: 25.7, projectedDate: '2031-03-12', bandMonths: 22, weightsVersion: 'v1', stale: false },
  { date: '2026-10-15', readiness: 25.8, projectedDate: '2031-01-01', bandMonths: 22, weightsVersion: 'v2', stale: true },
  { date: '2026-10-17', readiness: 25.2, projectedDate: '2031-01-11', bandMonths: 22, weightsVersion: 'v2', stale: false },
];

describe('history charts', () => {
  it('places dates by time, not by index', () => {
    const s = readinessSeries(rows, box);
    expect(s.points[0]?.x).toBe(40);
    expect(s.points[2]?.x).toBe(560);
    expect(s.points[1]?.x).toBeCloseTo(40 + 520 / 3, 5);
  });
  it('marks weights changes and stale days', () => {
    const s = readinessSeries(rows, box);
    expect(s.weightChanges).toEqual([{ x: s.points[1]?.x, version: 'v2' }]);
    expect(s.staleXs).toEqual([s.points[1]?.x]);
  });
  it('keeps every point inside the box', () => {
    for (const s of [readinessSeries(rows, box), projectionSeries(rows, box)]) {
      for (const p of s.points) {
        expect(p.y).toBeGreaterThanOrEqual(box.padY);
        expect(p.y).toBeLessThanOrEqual(box.height - box.padY);
      }
    }
  });
  it('draws a closed band for the projection', () => {
    expect(projectionSeries(rows, box).band).toMatch(/^M.* Z$/);
  });
  it('reports how far the projection moved each day', () => {
    expect(projectionMoves(rows).map((m) => m.days)).toEqual([null, -70, 10]);
  });
  it('handles a single day', () => {
    const s = readinessSeries(rows.slice(0, 1), box);
    expect(s.points).toHaveLength(1);
    expect(Number.isFinite(s.points[0]?.y)).toBe(true);
  });
});

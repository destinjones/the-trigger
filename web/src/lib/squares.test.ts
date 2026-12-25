import { describe, expect, it } from 'vitest';
import { jobSquares } from './squares.ts';

const m = (month: string, ytd: number) => ({ month, ytd, aiCuts: null, url: 'https://example.com' });

describe('jobSquares', () => {
  it('uses only the latest year and adds up to its total', () => {
    const r = jobSquares([m('2026-02', 1400), m('2025-12', 9000), m('2026-01', 700)]);
    expect(r.year).toBe('2026');
    expect(r.months.map((x) => x.cuts)).toEqual([700, 700]);
    expect(r.months.reduce((a, x) => a + x.squares, 0)).toBe(Math.round(1400 / 500));
  });
});

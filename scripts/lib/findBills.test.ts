import { describe, expect, it } from 'vitest';
import { candidates } from './findBills.ts';

const bill = (number: number, title: string, type = 'S') => ({ congress: 120, type, number: String(number), title });

describe('new bill candidates', () => {
  it('keeps titles about cash dividends and drops the rest and the already watched', () => {
    const found = candidates(
      [bill(1, 'American A.I. Sovereign Wealth Fund Act'), bill(2, 'Guaranteed Income Pilot Program Act', 'HR'), bill(3, 'Highway Funding Act'), bill(4, 'Basic Income Study Resolution', 'SRES')],
      [{ congress: 120, type: 'hr', number: 2, short: 'x', summary: 'x' }],
    );
    expect(found.map((b) => b.label)).toEqual(['S. 1 (120th Congress)']);
  });
});

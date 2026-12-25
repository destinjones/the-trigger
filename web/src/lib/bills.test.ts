import { describe, expect, it } from 'vitest';
import { billStates, congressEnds } from './bills.ts';
import type { WatchedBill } from '../../../sources/_watchlist.ts';

const old: WatchedBill = { congress: 119, type: 's', number: 4825, short: 'Fund Act', summary: 'x' };

describe('bill states', () => {
  it('ends a Congress on January 3', () => {
    expect(congressEnds(119)).toBe('2027-01-03');
  });

  it('lapses a bill when its Congress ends and links the bill that brings it back', () => {
    const again: WatchedBill = { ...old, congress: 120, number: 12, reintroduces: 's4825-119' };
    expect(billStates([old], [], '2027-01-02')[0]?.lapsed).toBe(false);
    const [first] = billStates([old, again], [], '2027-01-03');
    expect(first?.lapsed).toBe(true);
    expect(first?.successor?.number).toBe(12);
  });
});

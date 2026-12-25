import { describe, expect, it } from 'vitest';
import { cardLines, householdQuery, parseHousehold } from './shareCard.ts';

describe('share card', () => {
  it('reads a household from the link and keeps it in range', () => {
    expect(parseHousehold('')).toEqual({ adults: 2, children: 0 });
    expect(parseHousehold('?adults=99&children=-1')).toEqual({ adults: 8, children: 0 });
    expect(parseHousehold(householdQuery({ adults: 1, children: 3 }))).toEqual({ adults: 1, children: 3 });
  });
  it('says the plan is not law', () => {
    const lines = cardLines({ adults: 1, children: 1 }, '$90', 'S. 4825');
    expect(lines.who).toBe('My household of 1 adult and 1 child');
    expect(lines.caveat).toContain('not law');
  });
});

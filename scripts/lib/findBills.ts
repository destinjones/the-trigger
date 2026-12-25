/**
 * Spot newly introduced bills that may belong on the watchlist. Titles only:
 * a person reads the bill and decides, so nothing here changes the score.
 */
import { billKey, billLabel, type WatchedBill } from '../../sources/_watchlist.ts';

export interface ListedBill {
  congress: number;
  type: string;
  number: string | number;
  title: string;
}

const TITLE = /guaranteed income|basic income|sovereign wealth fund|(\bAI\b|A\.I\.|artificial intelligence).*dividend|dividend.*(\bAI\b|A\.I\.|artificial intelligence)/i;
const TYPES = ['hr', 's', 'hjres', 'sjres'] as const;

export function candidates(bills: readonly ListedBill[], watch: readonly WatchedBill[]): (WatchedBill & { label: string })[] {
  const known = new Set(watch.map(billKey));
  const out = new Map<string, WatchedBill & { label: string }>();
  for (const b of bills) {
    const type = TYPES.find((t) => t === b.type.toLowerCase());
    if (!type || !TITLE.test(b.title)) continue;
    const bill = { congress: b.congress, type, number: Number(b.number), short: b.title, summary: '' };
    const key = billKey(bill);
    if (!known.has(key)) out.set(key, { ...bill, label: `${billLabel(bill)} (${b.congress}th Congress)` });
  }
  return [...out.values()];
}

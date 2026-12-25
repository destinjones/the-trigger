/**
 * The /bills page: what each watched bill's Congress deadline is and whether it
 * has been brought back. Pure: records in, rows out.
 */
import type { BillRecord } from '../../../sources/_types.ts';
import { billKey, type WatchedBill } from '../../../sources/_watchlist.ts';

/** Unpassed bills die with their Congress, on January 3 of the following odd year. */
export function congressEnds(congress: number): string {
  return `${1789 + 2 * congress}-01-03`;
}

export interface BillState {
  watched: WatchedBill;
  record: BillRecord | undefined;
  ends: string;
  lapsed: boolean;
  /** The watched bill that reintroduces this one, when there is one. */
  successor: WatchedBill | undefined;
}

export function billStates(watch: readonly WatchedBill[], records: readonly BillRecord[], date: string): BillState[] {
  return watch.map((watched) => {
    const id = billKey(watched);
    const record = records.find((r) => r.id === id);
    const ends = congressEnds(watched.congress);
    return {
      watched,
      record,
      ends,
      lapsed: record?.status !== 'passed' && (record?.status === 'expired' || date >= ends),
      successor: watch.find((w) => w.reintroduces === id),
    };
  });
}

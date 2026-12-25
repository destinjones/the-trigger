/**
 * pnpm find-bills [-- --days N --out FILE]
 *
 * Reads bills Congress.gov updated in the last N days and writes the ones whose
 * title looks like a dividend bill to FILE as JSON. The snapshot workflow opens
 * one issue per bill. Needs no key beyond CONGRESS_API_KEY's DEMO_KEY fallback,
 * but the free key avoids its rate limit.
 */
import { writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { congressFor, loadWatchlist } from '../sources/_watchlist.ts';
import { candidates, type ListedBill } from './lib/findBills.ts';

const { values: args } = parseArgs({ args: process.argv.slice(2).filter((a) => a !== '--'), options: { days: { type: 'string', default: '4' }, out: { type: 'string' } } });

const PAGE = 250;
const MAX_PAGES = 20;
const now = new Date();
const stamp = (d: Date) => d.toISOString().replace(/\.\d+Z$/, 'Z');
const from = new Date(now.getTime() - Number(args.days) * 86_400_000);
const key = process.env.CONGRESS_API_KEY || 'DEMO_KEY';

const bills: ListedBill[] = [];
for (let page = 0; page < MAX_PAGES; page++) {
  const url = `https://api.congress.gov/v3/bill/${congressFor(now.toISOString().slice(0, 10))}?format=json&limit=${PAGE}&offset=${page * PAGE}`
    + `&fromDateTime=${stamp(from)}&sort=updateDate+desc&api_key=${encodeURIComponent(key)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`find-bills: Congress.gov HTTP ${res.status}`);
  const body = (await res.json()) as { bills?: ListedBill[] };
  bills.push(...(body.bills ?? []));
  if ((body.bills?.length ?? 0) < PAGE) break;
  if (page === MAX_PAGES - 1) console.warn('find-bills: hit the page limit; older updates were not read');
}

const found = candidates(bills, loadWatchlist());
console.log(`find-bills: ${bills.length} updated bills read, ${found.length} candidate(s)`);
if (args.out) writeFileSync(args.out, JSON.stringify(found, null, 2));

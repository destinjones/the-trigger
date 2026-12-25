/** Squares for the job-cuts picture: the latest year's monthly Challenger figures. Pure. */
import type { MonthlyCuts } from './gap.ts';

export const PER_SQUARE = 500;
const NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function jobSquares(monthly: readonly MonthlyCuts[]) {
  const sorted = [...monthly].sort((a, b) => a.month.localeCompare(b.month));
  const last = sorted.at(-1);
  if (!last) throw new Error('jobSquares: no monthly figures');
  const year = last.month.slice(0, 4);
  let before = 0;
  const months = sorted.filter((m) => m.month.startsWith(year)).map((m) => {
    // Differences of year-to-date totals, so the months always add up to the total.
    const cuts = m.ytd - before;
    // Rounding the running total keeps the square count true to the total.
    const squares = Math.max(0, Math.round(m.ytd / PER_SQUARE) - Math.round(before / PER_SQUARE));
    before = m.ytd;
    return { name: NAMES[Number(m.month.slice(5)) - 1] as string, cuts, squares };
  });
  return { year, total: last.ytd, months, url: last.url, through: last.month };
}

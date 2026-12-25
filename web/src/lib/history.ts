/**
 * Geometry for the /history charts: plain SVG paths computed at build time.
 * Pure; the page passes in the rows it loaded from data/.
 */
export interface HistoryRow {
  date: string;
  readiness: number;
  projectedDate: string;
  bandMonths: number;
  weightsVersion: string;
  /** Any metric carried forward from an earlier day. */
  stale: boolean;
}

export interface ChartBox { width: number; height: number; padX: number; padY: number }

export interface Series {
  line: string;
  /** Closed path for a band around the line, when the series has one. */
  band: string | null;
  points: { x: number; y: number; date: string; label: string }[];
  /** x positions where the weights version changed from the previous day. */
  weightChanges: { x: number; version: string }[];
  staleXs: number[];
  yTicks: { y: number; label: string }[];
}

const DAY = 86_400_000;
const t = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

function addMonths(iso: string, months: number): string {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1 + months, d)).toISOString().slice(0, 10);
}

function xScale(rows: readonly HistoryRow[], box: ChartBox): (iso: string) => number {
  const a = t(rows[0]?.date ?? '1970-01-01');
  const b = t(rows[rows.length - 1]?.date ?? '1970-01-01');
  const span = Math.max(b - a, DAY);
  return (iso) => box.padX + ((t(iso) - a) / span) * (box.width - 2 * box.padX);
}

function niceRange(lo: number, hi: number, step: number): [number, number] {
  const l = Math.floor(lo / step) * step;
  const h = Math.ceil(hi / step) * step;
  return h === l ? [l - step, h + step] : [l, h];
}

const fx = (n: number) => n.toFixed(1);

function common(rows: readonly HistoryRow[], x: (iso: string) => number) {
  const weightChanges = rows.flatMap((r, i) => (i > 0 && rows[i - 1]?.weightsVersion !== r.weightsVersion ? [{ x: x(r.date), version: r.weightsVersion }] : []));
  const staleXs = rows.filter((r) => r.stale).map((r) => x(r.date));
  return { weightChanges, staleXs };
}

export function readinessSeries(rows: readonly HistoryRow[], box: ChartBox): Series {
  const x = xScale(rows, box);
  const vals = rows.map((r) => r.readiness);
  const [lo, hi] = niceRange(Math.min(...vals), Math.max(...vals), 5);
  const y = (v: number) => box.height - box.padY - ((v - lo) / (hi - lo)) * (box.height - 2 * box.padY);
  const points = rows.map((r) => ({ x: x(r.date), y: y(r.readiness), date: r.date, label: r.readiness.toFixed(1) }));
  const ticks = [lo, (lo + hi) / 2, hi].map((v) => ({ y: y(v), label: Number.isInteger(v) ? String(v) : v.toFixed(1) }));
  return { line: points.map((p, i) => `${i ? 'L' : 'M'}${fx(p.x)} ${fx(p.y)}`).join(' '), band: null, points, ...common(rows, x), yTicks: ticks };
}

export function projectionSeries(rows: readonly HistoryRow[], box: ChartBox): Series {
  const x = xScale(rows, box);
  const lows = rows.map((r) => t(addMonths(r.projectedDate, -r.bandMonths)));
  const highs = rows.map((r) => t(addMonths(r.projectedDate, r.bandMonths)));
  const yLo = Date.UTC(new Date(Math.min(...lows)).getUTCFullYear(), 0, 1);
  const yHi = Date.UTC(new Date(Math.max(...highs)).getUTCFullYear() + 1, 0, 1);
  const y = (ms: number) => box.height - box.padY - ((ms - yLo) / (yHi - yLo)) * (box.height - 2 * box.padY);
  const points = rows.map((r) => ({ x: x(r.date), y: y(t(r.projectedDate)), date: r.date, label: r.projectedDate }));
  const top = rows.map((r, i) => `${i ? 'L' : 'M'}${fx(x(r.date))} ${fx(y(highs[i] as number))}`);
  const bottom = rows.map((r, i) => `L${fx(x(r.date))} ${fx(y(lows[i] as number))}`).reverse();
  const yTicks: { y: number; label: string }[] = [];
  const y0 = new Date(yLo).getUTCFullYear();
  const y1 = new Date(yHi).getUTCFullYear();
  const step = Math.max(1, Math.ceil((y1 - y0) / 4));
  for (let yr = y0; yr <= y1; yr += step) yTicks.push({ y: y(Date.UTC(yr, 0, 1)), label: String(yr) });
  return {
    line: points.map((p, i) => `${i ? 'L' : 'M'}${fx(p.x)} ${fx(p.y)}`).join(' '),
    band: rows.length ? `${top.join(' ')} ${bottom.join(' ')} Z` : null,
    points,
    ...common(rows, x),
    yTicks,
  };
}

/** Days the projected date moved since the previous snapshot; positive means later. */
export function projectionMoves(rows: readonly HistoryRow[]): { date: string; days: number | null }[] {
  return rows.map((r, i) => {
    const p = rows[i - 1];
    return { date: r.date, days: p ? Math.round((t(r.projectedDate) - t(p.projectedDate)) / DAY) : null };
  });
}

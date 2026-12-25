/**
 * Post-build guard: every page must render the same snapshot. Base.astro writes
 * <meta name="trigger:snapshot" content="DATE rREV READINESS"> on each page;
 * this compares them against each other and against the newest data file.
 */
export interface PageStamp { page: string; stamp: string | null }

export function readStamp(html: string): string | null {
  const m = /<meta name="trigger:snapshot" content="([^"]+)"/.exec(html);
  return m?.[1] ?? null;
}

export function expectedStamp(s: { date: string; revision: number; readiness: number }): string {
  return `${s.date} r${s.revision} ${s.readiness}`;
}

/** Problems, one line each; empty means the site is consistent. */
export function checkStamps(pages: PageStamp[], expected: string): string[] {
  const out: string[] = [];
  if (pages.length === 0) out.push('no HTML pages found');
  for (const p of pages) {
    if (p.stamp === null) out.push(`${p.page}: no trigger:snapshot meta`);
    else if (p.stamp !== expected) out.push(`${p.page}: renders "${p.stamp}", newest data file is "${expected}"`);
  }
  return out;
}

/** The snapshot an archive page (/snapshot/<date>) states it renders. */
export function readArchiveStamp(html: string): string | null {
  const m = /<meta name="trigger:archive" content="([^"]+)"/.exec(html);
  return m?.[1] ?? null;
}

/**
 * Each archive page must render its own day's file, and every day must have a
 * page. `pages` maps a date to the page's archive stamp; `files` maps a date
 * to the stamp expected from data/<date>.json.
 */
export function checkArchive(pages: ReadonlyMap<string, string | null>, files: ReadonlyMap<string, string>): string[] {
  const out: string[] = [];
  for (const [date, want] of files) {
    if (!pages.has(date)) out.push(`snapshot/${date}: no archive page`);
    else if (pages.get(date) !== want) out.push(`snapshot/${date}: renders "${pages.get(date)}", data/${date}.json is "${want}"`);
  }
  for (const date of pages.keys()) if (!files.has(date)) out.push(`snapshot/${date}: no data/${date}.json`);
  return out;
}

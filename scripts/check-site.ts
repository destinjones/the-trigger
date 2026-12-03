/**
 * Fails the build when any page in web/dist renders a different snapshot from
 * the newest file in data/. Run after `pnpm build`.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { checkArchive, checkStamps, expectedStamp, readArchiveStamp, readStamp, type PageStamp } from './lib/checkSite.ts';
import { projectionMismatch, type Ledger } from './lib/scorecard.ts';

const dist = join(process.cwd(), 'web', 'dist');
const dataDir = join(process.cwd(), 'data');

function htmlFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return htmlFiles(p);
    return f.endsWith('.html') ? [p] : [];
  });
}

const newest = readdirSync(dataDir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().at(-1);
if (!newest) throw new Error('check-site: no snapshots in data/');
const snap = JSON.parse(readFileSync(join(dataDir, newest), 'utf8'));
const expected = expectedStamp(snap);
const pages: PageStamp[] = htmlFiles(dist).map((p) => ({ page: relative(dist, p), stamp: readStamp(readFileSync(p, 'utf8')) }));
const problems = checkStamps(pages, expected);
// Each /snapshot/<date> page renders its own day's file, not the newest one.
const dataFiles = readdirSync(dataDir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f));
const want = new Map(dataFiles.map((f) => [f.slice(0, 10), expectedStamp(JSON.parse(readFileSync(join(dataDir, f), 'utf8')))]));
const archiveDir = join(dist, 'snapshot');
const archive = new Map(
  readdirSync(archiveDir).map((d) => [d, readArchiveStamp(readFileSync(join(archiveDir, d, 'index.html'), 'utf8'))] as const),
);
problems.push(...checkArchive(archive, want));
// The dial and the ledger state the same claim; they must agree.
const ledger = JSON.parse(readFileSync(join(process.cwd(), 'predictions', 'ledger.json'), 'utf8')) as Ledger;
const ledgerProblem = projectionMismatch(ledger, snap);
if (ledgerProblem) problems.push(`predictions/ledger.json: ${ledgerProblem} (run pnpm scorecard)`);
if (problems.length) {
  console.error(`check-site: ${problems.length} page(s) out of step with ${newest}:\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(`check-site: ${pages.length} pages all render ${expected}; ${archive.size} archive pages match their files; ledger agrees`);

/**
 * pnpm replay-check [-- --update]
 *
 * Rescores every committed snapshot from its own inputs and checks it
 * reproduces, then replays every cassette in fixtures/cassettes/ through the
 * network sources and checks the values against <date>.expected.json.
 * --update rewrites the pinned replay values (commit them with the parser
 * change that moved them). See scripts/lib/replay.ts.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { parseWeights } from '../index/model.ts';
import { replayHttp } from '../sources/_http.ts';
import { SOURCES } from '../sources/index.ts';
import type { Http } from '../sources/_types.ts';
import { replayDiffs, rescoreDiffs, type ReplayResult } from './lib/replay.ts';
import type { Snapshot } from './lib/run.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const { values: args } = parseArgs({ args: process.argv.slice(2).filter((a) => a !== '--'), options: { update: { type: 'boolean', default: false } } });

const problems: string[] = [];

// 1. Rescore every committed day.
const dataFiles = readdirSync(join(ROOT, 'data')).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
const weightsCache = new Map<string, ReturnType<typeof parseWeights>>();
for (const f of dataFiles) {
  const s = JSON.parse(readFileSync(join(ROOT, 'data', f), 'utf8')) as Snapshot;
  let w = weightsCache.get(s.weightsVersion);
  if (!w) {
    w = parseWeights(readFileSync(join(ROOT, 'index', `weights.${s.weightsVersion}.yaml`), 'utf8'));
    weightsCache.set(s.weightsVersion, w);
  }
  problems.push(...rescoreDiffs(s, w));
}

// 2. Replay every cassette through the sources that call the network.
function counting(http: Http): { http: Http; calls: () => number } {
  let n = 0;
  return {
    calls: () => n,
    http: {
      getJson: (u, i) => (n++, http.getJson(u, i)),
      getText: (u, i) => (n++, http.getText(u, i)),
      postJson: (u, b, i) => (n++, http.postJson(u, b, i)),
    },
  };
}

const cassetteDir = join(ROOT, 'fixtures', 'cassettes');
const cassettes = readdirSync(cassetteDir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
for (const f of cassettes) {
  const date = f.slice(0, 10);
  const since = `${Number(date.slice(0, 4)) - 1}${date.slice(4)}`;
  const result: ReplayResult = { sources: {} };
  for (const source of SOURCES) {
    // No keys: the replay takes each source's keyless path, the same on every machine.
    if (source.requiresEnv) continue;
    const c = counting(replayHttp(join(cassetteDir, f)));
    try {
      const out = await source.fetch({ since, today: date, http: c.http, env: {} });
      const metrics = Array.isArray(out) ? out : (out as { metrics: { metricId: string; value: number }[] }).metrics;
      if (c.calls() === 0) continue; // curated: reads files in the repository, not the network
      result.sources[source.id] = { metrics: Object.fromEntries(metrics.map((m) => [m.metricId, m.value]).sort()) };
    } catch (e) {
      if (c.calls() === 0) continue;
      result.sources[source.id] = { error: (e instanceof Error ? e.message : String(e)).slice(0, 200) };
    }
  }
  const pinnedPath = join(cassetteDir, `${date}.expected.json`);
  if (args.update || !existsSync(pinnedPath)) {
    writeFileSync(pinnedPath, JSON.stringify(result, null, 2) + '\n');
    console.log(`replay-check: wrote ${pinnedPath}`);
    if (!args.update) problems.push(`${date}: no pinned replay values; wrote ${date}.expected.json, review and commit it`);
    continue;
  }
  problems.push(...replayDiffs(date, JSON.parse(readFileSync(pinnedPath, 'utf8')) as ReplayResult, result));
}

if (problems.length) {
  console.error(`replay-check: ${problems.length} difference(s):\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(`replay-check: ${dataFiles.length} snapshots rescore to their published numbers; ${cassettes.length} cassette(s) replay to their pinned values`);

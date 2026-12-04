/**
 * Definitions for every snapshot field and the terms the site uses. The
 * glossary page renders this list, and glossary.test.ts fails when a field in
 * schema/snapshot.schema.json has no entry, so the two cannot drift.
 */
export interface GlossaryEntry {
  /** Anchor id on /glossary. */
  id: string;
  term: string;
  /** JSON path in a snapshot file, when the term is a field. */
  field?: string;
  definition: string;
  /** Repository path of the code that computes it. */
  code?: string;
}

export const GLOSSARY: GlossaryEntry[] = [
  { id: 'snapshot', term: 'Snapshot', definition: 'One JSON file in data/, written once a day by the snapshot job: every input value with its source, the sub-indices, the composite and the projection. Past snapshots are never rewritten.', code: 'scripts/snapshot.ts' },
  { id: 'schema-version', term: 'Schema version', field: 'schemaVersion', definition: 'Version of the file format. Absent in files written before version 1; those are version 0 and have the same fields.', code: 'schema/snapshot.schema.json' },
  { id: 'date', term: 'Date', field: 'date', definition: 'The day the snapshot describes. Always equals the file name.', code: 'scripts/snapshot.ts' },
  { id: 'revision', term: 'Revision', field: 'revision', definition: '0 for the first write of a day. A correction or same-day rescore writes the same file with revision + 1; git keeps every earlier revision.', code: 'scripts/lib/run.ts' },
  { id: 'weights-version', term: 'Weights version', field: 'weightsVersion', definition: 'The index/weights.<version>.yaml file the day was scored with. Published versions are never edited; a change is a new version.', code: 'index/model.ts' },
  { id: 'readiness', term: 'Readiness', field: 'readiness', definition: 'The composite score, 0 to 100: the weighted mean of the sub-indices that have data.', code: 'index/model.ts' },
  { id: 'projected-date', term: 'Projected date', field: 'projectedDate', definition: 'The formula\'s point estimate for the first federal AI dividend payment. A mechanical function of readiness, not a forecast by a person.', code: 'index/model.ts' },
  { id: 'confidence', term: 'Confidence', field: 'confidence', definition: 'Half readiness plus half source coverage, clamped to 35% to 80%, as a fraction. A formula output, not a calibrated probability; the scoreboard grades it.', code: 'index/model.ts' },
  { id: 'band', term: 'Band', field: 'bandMonths', definition: 'Half-width of the uncertainty window around the projected date, in months: (100 − readiness) / 100 × 30.', code: 'index/model.ts' },
  { id: 'coverage', term: 'Source coverage', field: 'sourceCoveragePct', definition: 'Share of sources that returned live data on the day, as a percentage. Failed sources and, from weights v3, skipped sources count against it.', code: 'index/model.ts' },
  { id: 'weight-covered', term: 'Weight covered', field: 'weightCovered', definition: 'Share of the index weight that had at least one value feeding it, from 0 to 1. Below 1 means some sub-index had no data and readiness is the mean of the rest.', code: 'index/model.ts' },
  { id: 'sub-index', term: 'Sub-index', field: 'subIndices', definition: 'One of six scored areas (labor dislocation, political momentum, public opinion, corporate equity, precedent, fiscal pressure), 0 to 100, or null when no input fed it.', code: 'index/model.ts' },
  { id: 'metrics', term: 'Metrics', field: 'metrics', definition: 'Every input value of the day, each with its unit, observation date and a deep link to the upstream record.', code: 'sources/_types.ts' },
  { id: 'metric-id', term: 'Metric id', field: 'metrics[].metricId', definition: 'Stable key for an input, unique within a snapshot, used to match the same input across days.' },
  { id: 'value', term: 'Value', field: 'metrics[].value', definition: 'The raw value in the publisher\'s own units. Normalization to a 0 to 100 score happens in the model, not in the file.', code: 'index/normalize.ts' },
  { id: 'unit', term: 'Unit', field: 'metrics[].unit', definition: 'Unit of the raw value as the publisher states it, for example percent, USD or count.' },
  { id: 'as-of', term: 'As of', field: 'metrics[].asOf', definition: 'Date of the underlying observation (the month a rate describes, the day a bill moved), not the day it was fetched.' },
  { id: 'fetched-at', term: 'Fetched at', field: 'metrics[].fetchedAt', definition: 'When the snapshot job retrieved the value.' },
  { id: 'source-name', term: 'Source name', field: 'metrics[].sourceName', definition: 'The publisher, as shown on every source link.' },
  { id: 'source-url', term: 'Source URL', field: 'metrics[].sourceUrl', definition: 'An https deep link to the record the value came from. A value without one is rejected.', code: 'scripts/lib/run.ts' },
  { id: 'source-id', term: 'Source id', field: 'metrics[].sourceId', definition: 'Which source module produced the value; matches sourcesOk, sourcesFailed and sourcesSkipped.', code: 'sources/index.ts' },
  { id: 'stale', term: 'Stale', field: 'metrics[].stale', definition: 'The source failed on this day, so its last value was carried forward unchanged and marked. The chain audit checks that a stale value equals the day before.', code: 'scripts/lib/chain.ts' },
  { id: 'label', term: 'Label', field: 'metrics[].label', definition: 'Human-readable name of the input, as shown on the site.' },
  { id: 'note', term: 'Note', field: 'metrics[].note', definition: 'Context the source module attaches to a value, such as a caveat about what it measures.' },
  { id: 'metric-revision', term: 'Upstream revision', field: 'metrics[].revision', definition: 'The publisher\'s own revision counter, for data the publisher revises after release.' },
  { id: 'sources-ok', term: 'Sources ok', field: 'sourcesOk', definition: 'Sources that returned live data on the day.' },
  { id: 'sources-failed', term: 'Sources failed', field: 'sourcesFailed', definition: 'Sources that errored or timed out. Their metrics are carried forward as stale; the failure does not stop the rest of the run.', code: 'scripts/lib/run.ts' },
  { id: 'sources-skipped', term: 'Sources skipped', field: 'sourcesSkipped', definition: 'Sources not attempted because a required key or setting was not configured.', code: 'scripts/lib/run.ts' },
  { id: 'source-errors', term: 'Source errors', field: 'sourceErrors', definition: 'Why each failed source failed, by source id.' },
  { id: 'bills', term: 'Bills', field: 'bills', definition: 'Federal and state bills the sources track, with status, cosponsors and latest action.', code: 'sources/congress.ts' },
  { id: 'actors', term: 'Actors', field: 'actors', definition: 'Who is moving: the curated list of officials, agencies and companies with a recent relevant act.', code: 'sources/curated/actors.yaml' },
  { id: 'filings', term: 'Filings', field: 'filings', definition: 'SEC filings matched by the EDGAR source (capital spending against headcount).', code: 'sources/edgar.ts' },
  { id: 'dead', term: 'Dead (bill)', definition: 'A bill with no recorded action for 180 days is shown as dead. It is not removed from the data.', code: 'web/src/lib/format.ts' },
  { id: 'gap', term: 'Gap', definition: 'On the tracker, the distance between cumulative AI-attributed job cuts and the number of bills moving in committee. It is a picture of the two series, not a scored input.', code: 'web/src/lib/gap.ts' },
  { id: 'pipeline', term: 'Pipeline (equity)', definition: 'Corporate equity proposals that are not yet binding. They count toward the corporate equity sub-index at a discount by status.', code: 'sources/curated/corporate.yaml' },
  { id: 'discounted', term: 'Discounted', definition: 'A pipeline proposal counted at a fraction of its size because it is not binding. The fractions by status are listed on the method page.', code: 'index/normalize.ts' },
  { id: 'curated', term: 'Curated source', definition: 'A hand-maintained YAML file with deep links, used where no API exists. It fails, and is reported, when its reviewedOn date is older than its maxAgeDays.', code: 'sources/_curated.ts' },
];

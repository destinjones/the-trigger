import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GLOSSARY } from './glossary.ts';

const schema = JSON.parse(readFileSync(new URL('../../../schema/snapshot.schema.json', import.meta.url), 'utf8')) as {
  properties: Record<string, unknown>;
  $defs: { metric: { properties: Record<string, unknown> } };
};

describe('glossary', () => {
  it('has an entry for every snapshot field in the schema', () => {
    const fields = new Set(GLOSSARY.map((g) => g.field).filter(Boolean));
    const want = [...Object.keys(schema.properties), ...Object.keys(schema.$defs.metric.properties).map((k) => `metrics[].${k}`)];
    expect(want.filter((f) => !fields.has(f))).toEqual([]);
  });
  it('has unique anchors', () => {
    const ids = GLOSSARY.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('points only at files that exist', () => {
    for (const g of GLOSSARY) {
      if (g.code) expect(() => readFileSync(new URL(`../../../${g.code}`, import.meta.url))).not.toThrow();
    }
  });
});

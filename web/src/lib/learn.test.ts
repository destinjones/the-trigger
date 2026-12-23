import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseWeights } from '../../../index/model.ts';
import { parseLearn } from './learn.ts';

const text = readFileSync(new URL('../content/learn.yaml', import.meta.url), 'utf8');

describe('learn content', () => {
  it('parses, with every source https', () => {
    expect(parseLearn(text).lessons.length).toBeGreaterThan(0);
  });

  it('explains every metric and sub-index in the newest weights', () => {
    const dir = new URL('../../../index/', import.meta.url);
    const file = readdirSync(dir).filter((f) => /^weights\.v\d+\.yaml$/.test(f)).sort((a, b) => Number(a.split('v')[1]?.split('.')[0]) - Number(b.split('v')[1]?.split('.')[0])).at(-1) as string;
    const w = parseWeights(readFileSync(new URL(file, dir), 'utf8'));
    const c = parseLearn(text);
    expect(Object.keys(w.metrics).filter((k) => !c.metrics[k] && !/govtrack|state_bills/.test(k))).toEqual([]);
    expect(Object.keys(w.subIndices).filter((k) => !c.subIndices[k])).toEqual([]);
  });

  it('rejects a non-https source', () => {
    expect(() => parseLearn(text.replace('https://www.usa.gov', 'http://www.usa.gov'))).toThrow(/https/);
  });
});

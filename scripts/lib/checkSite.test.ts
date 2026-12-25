import { describe, expect, it } from 'vitest';
import { checkArchive, readArchiveStamp, checkStamps, expectedStamp, readStamp } from './checkSite.ts';

describe('checkSite', () => {
  const exp = expectedStamp({ date: '2026-10-14', revision: 5, readiness: 28.1 });
  it('reads the stamp from a page', () => {
    expect(readStamp('<head><meta name="trigger:snapshot" content="2026-10-14 r5 28.1"></head>')).toBe(exp);
    expect(readStamp('<head></head>')).toBeNull();
  });
  it('passes when every page matches the newest snapshot', () => {
    expect(checkStamps([{ page: 'index.html', stamp: exp }, { page: 'log/index.html', stamp: exp }], exp)).toEqual([]);
  });
  it('flags a page serving an older revision or missing the stamp', () => {
    const p = checkStamps([{ page: 'index.html', stamp: '2026-10-14 r2 25.7' }, { page: 'log/index.html', stamp: null }], exp);
    expect(p).toHaveLength(2);
    expect(p[0]).toContain('r2 25.7');
  });
  it('checks each archive page against its own file', () => {
    expect(readArchiveStamp('<meta name="trigger:archive" content="2026-10-14 r7 25.7" />')).toBe('2026-10-14 r7 25.7');
    const files = new Map([['2026-10-14', '2026-10-14 r7 25.7'], ['2026-10-15', '2026-10-15 r0 25.8']]);
    expect(checkArchive(new Map([['2026-10-14', '2026-10-14 r7 25.7'], ['2026-10-15', '2026-10-15 r0 25.8']]), files)).toEqual([]);
    const bad = checkArchive(new Map([['2026-10-14', '2026-10-14 r6 25.7']]), files);
    expect(bad).toHaveLength(2);
    expect(bad[0]).toContain('r6');
    expect(bad[1]).toContain('no archive page');
  });
});

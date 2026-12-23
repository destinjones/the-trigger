/** Parse and check the teaching content in src/content/learn.yaml. Pure. */
import { parse } from 'yaml';

export interface Source { name: string; url: string }
export interface Lesson {
  id: string;
  title: string;
  summary: string;
  body: string[];
  sources?: Source[];
  try?: { href: string; text: string };
}
export interface TimelineEntry { year: number; title: string; text: string; source: Source }
export interface LearnContent {
  lessons: Lesson[];
  timeline: TimelineEntry[];
  glossary: { term: string; def: string }[];
  metrics: Record<string, string>;
  subIndices: Record<string, string>;
}

export function parseLearn(text: string): LearnContent {
  const c = parse(text) as LearnContent;
  const sources = [...c.lessons.flatMap((l) => l.sources ?? []), ...c.timeline.map((t) => t.source)];
  for (const s of sources) {
    if (!s?.name || !s.url?.startsWith('https://')) throw new Error(`learn: source needs a name and an https url: ${JSON.stringify(s)}`);
  }
  const ids = c.lessons.map((l) => l.id);
  if (new Set(ids).size !== ids.length) throw new Error('learn: duplicate lesson id');
  if (c.timeline.some((t, i) => i > 0 && t.year < (c.timeline[i - 1] as TimelineEntry).year)) throw new Error('learn: timeline must be oldest first');
  return c;
}

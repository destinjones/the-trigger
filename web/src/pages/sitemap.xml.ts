/**
 * sitemap.xml for every HTML page. Pages that render the newest snapshot change
 * daily; reference pages change when the weights version does; each archive
 * page describes one fixed day and never changes after it is published.
 */
import { latest, snapshots } from '../lib/data.ts';

const DAILY = ['', 'play', 'calculator', 'what-would-move-it', 'log', 'bills', 'history'];
const REFERENCE = ['learn', 'method', 'data', 'glossary'];

/** First snapshot scored with the current weights version: when the reference pages last changed meaning. */
const weightsSince = snapshots.find((s) => s.weightsVersion === latest.weightsVersion)?.date ?? latest.date;

export function GET({ site }: { site?: URL }): Response {
  const root = `${(site?.toString() ?? '').replace(/\/$/, '')}${import.meta.env.BASE_URL.replace(/\/$/, '')}`;
  const url = (path: string, lastmod: string, changefreq: string) =>
    `<url><loc>${root}/${path}</loc><lastmod>${lastmod}</lastmod><changefreq>${changefreq}</changefreq></url>`;
  const urls = [
    ...DAILY.map((p) => url(p, latest.date, 'daily')),
    ...REFERENCE.map((p) => url(p, weightsSince, 'monthly')),
    ...snapshots.map((s) => url(`snapshot/${s.date}`, s.date, 'never')),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`;
  return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
}

/** RSS 2.0 feed with one item per day a bill, the score or the model changed. */
import { snapshots } from '../lib/data.ts';
import { alerts } from '../lib/alerts.ts';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function GET({ site }: { site?: URL }): Response {
  const root = `${(site?.toString() ?? '').replace(/\/$/, '')}${import.meta.env.BASE_URL.replace(/\/$/, '')}`;
  const items = alerts(snapshots).slice(0, 30).map((a) => {
    const body = `<ul>${a.changes.map((c) => `<li>${esc(c.text)}${c.href ? ` <a href="${esc(c.href)}">source</a>` : ''}</li>`).join('')}</ul>`;
    return `<item><title>${esc(a.title)}</title><link>${esc(`${root}/snapshot/${a.date}`)}</link><guid isPermaLink="false">the-trigger-alert-${a.date}</guid>`
      + `<pubDate>${new Date(`${a.date}T15:00:00Z`).toUTCString()}</pubDate><description>${esc(body)}</description></item>`;
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>The Trigger: alerts</title>
<link>${esc(`${root}/bills`)}</link>
<description>Sent only when an AI dividend bill, the readiness score or the projected date changes.</description>
<language>en-us</language>
${items.join('\n')}
</channel></rss>
`;
  return new Response(xml, { headers: { 'content-type': 'application/rss+xml; charset=utf-8' } });
}

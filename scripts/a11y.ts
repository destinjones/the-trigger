/**
 * pnpm a11y (after pnpm build)
 *
 * Serves web/dist locally and runs axe over every HTML page, failing on any
 * serious or critical WCAG 2 A/AA violation. Archive pages share one template,
 * so only the newest is checked.
 */
import { createServer } from 'node:http';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { chromium } from 'playwright';

const dist = join(process.cwd(), 'web', 'dist');
const TYPES: Record<string, string> = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.woff': 'font/woff', '.xml': 'application/xml', '.txt': 'text/plain' };

function htmlFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return htmlFiles(p);
    return f.endsWith('.html') ? [p] : [];
  });
}

const all = htmlFiles(dist).map((p) => '/' + relative(dist, p).replace(/index\.html$/, '').replace(/\\/g, '/'));
const archive = all.filter((p) => p.startsWith('/snapshot/')).sort();
const pages = [...all.filter((p) => !p.startsWith('/snapshot/')), ...archive.slice(-1)].sort();

const server = createServer((req, res) => {
  let path = decodeURIComponent((req.url ?? '/').split('?')[0] ?? '/');
  if (path.endsWith('/')) path += 'index.html';
  const file = join(dist, path);
  try {
    const body = readFileSync(statSync(file).isDirectory() ? join(file, 'index.html') : file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(404).end('not found');
  }
});
await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
const port = (server.address() as { port: number }).port;

const browser = await chromium.launch();
const problems: string[] = [];
for (const page of pages) {
  const ctx = await browser.newContext();
  const p = await ctx.newPage();
  await p.goto(`http://127.0.0.1:${port}${page}`);
  const r = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  for (const v of r.violations.filter((x) => x.impact === 'serious' || x.impact === 'critical')) {
    problems.push(`${page}: ${v.id} (${v.impact}) ${v.help}; ${v.nodes.length} node(s), e.g. ${v.nodes[0]?.target.join(' ')}`);
  }
  await ctx.close();
}
await browser.close();
server.close();

if (problems.length) {
  console.error(`a11y: ${problems.length} serious or critical violation(s):\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(`a11y: ${pages.length} pages, no serious or critical WCAG A/AA violations`);

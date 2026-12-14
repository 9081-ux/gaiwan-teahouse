import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { homedir } from 'node:os';

const root = new URL('..', import.meta.url).pathname;
const outDir = join(root, 'test-results');
await mkdir(outDir, { recursive: true });

let chromium;
try {
  ({ chromium } = await import('playwright-core'));
} catch {
  const fallback = process.env.PLAYWRIGHT_CORE_PATH || join(homedir(), 'workspace/autonomous-income/makefun/gta6/shots-tools/node_modules/playwright-core/lib/server/registry/index.js');
  // The package entrypoint is ESM-compatible through its index.mjs in current releases.
  const pkg = process.env.PLAYWRIGHT_CORE_PATH || join(homedir(), 'workspace/autonomous-income/makefun/gta6/shots-tools/node_modules/playwright-core/index.mjs');
  ({ chromium } = await import(pkg));
  void fallback;
}

const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.md': 'text/markdown' };
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://127.0.0.1');
    const rel = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
    const file = normalize(join(root, rel));
    if (!file.startsWith(root)) throw new Error('bad path');
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': mime[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404); res.end('not found');
  }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const base = `http://127.0.0.1:${port}`;
const executablePath = process.env.CHROMIUM_PATH || join(homedir(), '.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const results = { base, sizes: [], interactions: {}, errors: [] };

async function newPage(viewport) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  page.on('console', msg => { if (msg.type() === 'error') results.errors.push(`console: ${msg.text()}`); });
  page.on('pageerror', err => results.errors.push(`pageerror: ${err.message}`));
  return { context, page };
}

for (const [width, height] of [[1920,1080],[1366,768],[1024,768],[800,600],[390,844]]) {
  const { context, page } = await newPage({ width, height });
  const started = Date.now();
  await page.goto(`${base}/?demo=1&fresh=1`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(650);
  const metrics = await page.evaluate(() => {
    const canvas = document.querySelector('#scene');
    const ctx = canvas.getContext('2d');
    const sample = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let varied = 0; let previous = -1;
    for (let i = 0; i < sample.length; i += 4096) {
      const value = sample[i] + sample[i + 1] + sample[i + 2];
      if (previous >= 0 && Math.abs(value - previous) > 24) varied++;
      previous = value;
    }
    return {
      title: document.title,
      phase: window.__gaiwan.state.phase,
      parties: window.__gaiwan.state.parties.length,
      horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      canvasVariety: varied,
      canvasSize: [canvas.width, canvas.height]
    };
  });
  await page.screenshot({ path: join(outDir, `${width}x${height}-demo.png`), fullPage: false });
  results.sizes.push({ width, height, loadMs: Date.now() - started, ...metrics });
  await context.close();
}

{
  const { context, page } = await newPage({ width: 1366, height: 768 });
  await page.goto(`${base}/?fresh=1`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: join(outDir, '1366x768-welcome.png') });
  await page.click('#welcome-start');
  await page.click('#open-doors');
  await page.waitForFunction(() => window.__gaiwan.state.parties.some(p => p.status === 'waiting'), null, { timeout: 8000 });
  await page.evaluate(() => window.__gaiwan.tick(35));
  await page.waitForSelector('[data-party]');
  await page.click('[data-party]');
  const seatBest = page.locator('#seat-best');
  if (await seatBest.count()) await seatBest.click();
  await page.waitForFunction(() => window.__gaiwan.state.parties.some(p => p.status === 'seated'), null, { timeout: 5000 });
  await page.click('#brew-btn');
  await page.waitForTimeout(430);
  await page.click('#brew-btn');
  await page.waitForFunction(() => window.__gaiwan.state.parties.some(p => p.status === 'drinking'), null, { timeout: 5000 });
  await page.click('[data-tab="manage"]');
  const stockBefore = await page.evaluate(() => window.__gaiwan.state.stock.jasmine);
  await page.click('[data-stock="jasmine"]');
  const stockAfter = await page.evaluate(() => window.__gaiwan.state.stock.jasmine);
  await page.keyboard.press('KeyL');
  const langAfter = await page.evaluate(() => document.documentElement.lang);
  await page.keyboard.press('KeyS');
  const saved = await page.evaluate(() => Boolean(localStorage.getItem('gaiwan-teahouse-save-v1')));
  await page.reload({ waitUntil: 'networkidle' });
  const continueVisible = await page.locator('#welcome-start').isVisible();
  await page.click('#welcome-start');
  const fps = await page.evaluate(() => new Promise(resolve => {
    let frames = 0; const start = performance.now();
    function frame(now) {
      frames++;
      if (now - start < 2000) requestAnimationFrame(frame);
      else resolve(Math.round(frames / ((now - start) / 1000)));
    }
    requestAnimationFrame(frame);
  }));
  results.interactions = {
    seatedAndServed: true,
    stockBefore, stockAfter, langAfter, saved, continueVisible, fps,
    phase: await page.evaluate(() => window.__gaiwan.state.phase),
    day: await page.evaluate(() => window.__gaiwan.state.day)
  };
  await page.screenshot({ path: join(outDir, '1366x768-interaction.png') });
  await context.close();
}

{
  const { context, page } = await newPage({ width: 1280, height: 800 });
  await page.goto(`${base}/?bench=1&fresh=1`, { waitUntil: 'networkidle' });
  results.bench = await page.evaluate(() => JSON.parse(document.body.dataset.bench || '{}'));
  await context.close();
}

await browser.close();
await new Promise(resolve => server.close(resolve));
await writeFile(join(outDir, 'browser-check.json'), JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
if (results.errors.length) process.exitCode = 1;
if (results.sizes.some(s => s.horizontalOverflow || s.canvasVariety < 8 || s.parties < 1)) process.exitCode = 1;
if (!results.interactions.seatedAndServed || results.interactions.stockAfter <= results.interactions.stockBefore) process.exitCode = 1;

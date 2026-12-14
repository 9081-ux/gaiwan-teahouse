// Capture a full-house golden-hour scene for the submission cover.
// Run: npm run cover   (then scripts/compose-cover.py adds the title band)
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { homedir } from 'node:os';

const root = new URL('..', import.meta.url).pathname;
await mkdir(join(root, 'test-results'), { recursive: true });

let chromium;
try {
  ({ chromium } = await import('playwright-core'));
} catch {
  const pkg = process.env.PLAYWRIGHT_CORE_PATH || join(homedir(), 'workspace/autonomous-income/makefun/gta6/shots-tools/node_modules/playwright-core/index.mjs');
  ({ chromium } = await import(pkg));
}

const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://127.0.0.1');
    const rel = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
    const file = normalize(join(root, rel));
    if (!file.startsWith(root)) throw new Error('bad path');
    res.writeHead(200, { 'content-type': mime[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(await readFile(file));
  } catch {
    res.writeHead(404); res.end('not found');
  }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const executablePath = process.env.CHROMIUM_PATH || join(homedir(), '.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
await page.goto(`${base}/?demo=1&fresh=1`, { waitUntil: 'networkidle' });
await page.waitForTimeout(500);

// Stage a full house at golden hour: every table occupied, a queue at the
// door, lanterns/calligraphy/plants/stage in place. This only mutates the
// throwaway demo game; the real save is never touched.
await page.evaluate(() => {
  const s = window.__gaiwan.state;
  s.day = 14;
  s.minute = 16 * 60 + 35;
  s.weather = { id: 'sun', name: { en: 'Clear and mild', zh: '晴和' }, demand: 1, patience: 1 };
  s.upgrades = ['bambooTable', 'galleryTable', 'kettle', 'calligraphy', 'plants', 'stage', 'lanterns', 'cellar', 'awning', 'bambooChairs'];
  s.flags = { teacherShelf: true, farmerNamed: true, xiaomanExhibit: true, barberCorner: true, riderDrawing: true, singerFinale: true, teahouseCat: true };
  s.staff = { server: { count: 2, level: 2 }, brewer: { count: 1, level: 2 }, host: { count: 1, level: 1 } };
  const extraTables = [
    { id: 't7', name: { en: 'Bamboo 7', zh: '竹影七' }, zone: 'quiet', capacity: 2, x: 86, y: 62, upgrade: 'bambooTable', partyId: null },
    { id: 't8', name: { en: 'Gallery 8', zh: '回廊八' }, zone: 'window', capacity: 6, x: 45, y: 84, upgrade: 'galleryTable', partyId: null }
  ];
  for (const t of extraTables) if (!s.tables.some(x => x.id === t.id)) s.tables.push(t);
  const cast = [
    ['students', '书', '#52796f', 2], ['merchants', '商', '#355070', 2],
    ['families', '家', '#bc6c25', 4], ['musicians', '戏', '#b23a48', 4],
    ['poets', '诗', '#6d597a', 2], ['elders', '棋', '#8c5a3c', 5],
    ['tourists', '游', '#9d4edd', 2], ['workers', '驿', '#277da1', 4]
  ];
  s.parties = s.tables.map((table, i) => {
    const [archetype, icon, color, size] = cast[i % cast.length];
    const party = {
      id: `cover${i}`, archetype, icon, color,
      size: Math.min(size, table.capacity), zone: table.zone,
      status: i === 2 ? 'seated' : 'drinking', tableId: table.id,
      teaId: 'jasmine', snackId: 'seeds',
      patience: 60, maxPatience: 80, satisfaction: 88, quality: 95,
      bill: 80, tip: 10, lingerLeft: 60, refillIn: 30,
      refillRequested: i === 5, refillPatience: 20, refilled: false,
      waitMinutes: 3, arrivedAt: s.minute - 40, seatScore: 80
    };
    table.partyId = party.id;
    return party;
  });
  for (let i = 0; i < 3; i++) {
    const [archetype, icon, color] = cast[(i + 3) % cast.length];
    s.parties.push({
      id: `coverq${i}`, archetype, icon, color, size: 2, zone: 'courtyard',
      status: 'waiting', tableId: null, teaId: 'maofeng', snackId: null,
      patience: 50 - i * 9, maxPatience: 70, satisfaction: 60, quality: null,
      bill: 0, tip: 0, lingerLeft: 0, refillIn: 0, refillRequested: false,
      refillPatience: 0, refilled: false, waitMinutes: 6 + i * 4,
      arrivedAt: s.minute - 10, seatScore: 52
    });
  }
  for (const id of ['phase-banner', 'objective-card', 'toast']) {
    document.getElementById(id).style.display = 'none';
  }
});
await page.waitForTimeout(900); // let steam/lanterns settle into the frame
const clip = await page.evaluate(() => {
  const canvas = document.querySelector('#scene');
  const r = canvas.getBoundingClientRect();
  const v = canvas._view;
  return {
    x: r.left + v.offsetX, y: r.top + v.offsetY,
    width: 1000 * v.scale, height: 650 * v.scale
  };
});
await page.screenshot({ path: join(root, 'test-results/cover-scene.png'), clip });
console.log('cover scene captured', clip);
await browser.close();
await new Promise(resolve => server.close(resolve));

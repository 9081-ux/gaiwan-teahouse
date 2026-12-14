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
  const pkg = process.env.PLAYWRIGHT_CORE_PATH || join(homedir(), 'workspace/autonomous-income/makefun/gta6/shots-tools/node_modules/playwright-core/index.mjs');
  ({ chromium } = await import(pkg));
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
const results = { base, sizes: [], interactions: {}, p0: {}, errors: [] };

async function newPage(viewport) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  page.on('console', msg => { if (msg.type() === 'error') results.errors.push(`console: ${msg.text()}`); });
  page.on('pageerror', err => results.errors.push(`pageerror: ${err.message}`));
  return { context, page };
}

// --- Five viewports: overflow, canvas, layout boxes, letterboxing ----------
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
    const rect = el => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height }; };
    const banner = rect(document.querySelector('#phase-banner'));
    const objectiveEl = document.querySelector('#objective-card');
    const objective = getComputedStyle(objectiveEl).display === 'none' ? null : rect(objectiveEl);
    const brew = rect(document.querySelector('#brew-station'));
    const view = canvas._view || {};
    const overlap = objective
      ? Math.max(0, Math.min(banner.right, objective.right) - Math.max(banner.left, objective.left))
        * Math.max(0, Math.min(banner.bottom, objective.bottom) - Math.max(banner.top, objective.top))
      : 0;
    return {
      title: document.title,
      phase: window.__gaiwan.state.phase,
      parties: window.__gaiwan.state.parties.length,
      horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      canvasVariety: varied,
      canvasSize: [canvas.width, canvas.height],
      bannerObjectiveOverlap: Math.round(overlap),
      brewBottom: Math.round(brew.bottom),
      brewWithinViewport: brew.bottom <= innerHeight + 1,
      letterbox: {
        scale: view.scale, offsetX: Math.round(view.offsetX || 0), offsetY: Math.round(view.offsetY || 0),
        uniform: Math.abs(view.scale - Math.min(view.width / 1000, view.height / 650)) < 0.001
      }
    };
  });
  await page.screenshot({ path: join(outDir, `${width}x${height}-demo.png`), fullPage: false });
  results.sizes.push({ width, height, loadMs: Date.now() - started, ...metrics });
  await context.close();
}

// --- Full UI day: welcome -> open -> seat -> brew -> serve -> settle -------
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
  // Reload without ?fresh so the save is actually loaded (?seed only keeps
  // the test hook available; the saved game takes precedence).
  await page.goto(`${base}/?seed=1`, { waitUntil: 'networkidle' });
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
  // Drive the rest of the day through the real modals to settlement -> Day 2.
  await page.evaluate(() => { window.__gaiwan.seatBest(); window.__gaiwan.serveAll(); window.__gaiwan.tick(700); });
  let modalSteps = 0;
  while (modalSteps++ < 12) {
    const phase = await page.evaluate(() => window.__gaiwan.state.phase);
    if (phase === 'setup') break;
    const choice = page.locator('[data-choice]').first();
    const cont = page.locator('#event-continue');
    const next = page.locator('#settlement-next');
    if (await choice.count()) await choice.click();
    else if (await cont.count()) await cont.click();
    else if (await next.count()) await next.click();
    else await page.waitForTimeout(300);
    await page.waitForTimeout(150);
  }
  const endOfDay = await page.evaluate(() => ({
    phase: window.__gaiwan.state.phase,
    day: window.__gaiwan.state.day,
    served: window.__gaiwan.state.stats.served
  }));
  results.interactions = {
    seatedAndServed: true,
    stockBefore, stockAfter, langAfter, saved, continueVisible, fps,
    fullDayToNextDay: endOfDay.phase === 'setup' && endOfDay.day === 2,
    endOfDay
  };
  await page.screenshot({ path: join(outDir, '1366x768-interaction.png') });
  await context.close();
}

// --- P0 regressions: selection, focus, Shift+digit, modal, debug isolation -
{
  const { context, page } = await newPage({ width: 1366, height: 768 });
  await page.goto(`${base}/?fresh=1`, { waitUntil: 'networkidle' });
  await page.click('#welcome-start');
  await page.click('#open-doors');
  // Advance until at least 2 parties are waiting, seat one (order pending),
  // leaving at least 1 waiting to select. Small ticks: patience is real.
  await page.evaluate(() => window.__gaiwan.tick(50));
  await page.waitForFunction(() => window.__gaiwan.state.parties.filter(p => p.status === 'waiting').length >= 2, null, { timeout: 8000 });
  await page.evaluate(() => {
    const g = window.__gaiwan;
    const waiting = g.state.parties.filter(p => p.status === 'waiting');
    // Seat exactly one party via the UI path helper seatBest would seat all;
    // instead click its card then Seat best.
    return waiting.map(p => p.id);
  });
  const firstWaiting = page.locator('[data-party]').first();
  await firstWaiting.click();
  await page.click('#seat-best');
  await page.waitForFunction(() => window.__gaiwan.state.parties.some(p => p.status === 'seated'), null, { timeout: 5000 });
  await page.waitForFunction(() => window.__gaiwan.state.parties.some(p => p.status === 'waiting')
    && window.__gaiwan.state.parties.some(p => p.status === 'seated'), null, { timeout: 8000 });

  // 1) Selecting a waiting party while an order is pending must stick.
  const waitingId = await page.evaluate(() => window.__gaiwan.state.parties.find(p => p.status === 'waiting').id);
  await page.click(`[data-party="${waitingId}"]`);
  await page.waitForTimeout(900); // several timed re-renders
  const selectionStuck = await page.evaluate(id => window.__gaiwan.selectedPartyId === id, waitingId);
  const seatBestVisible = await page.locator('#seat-best').isVisible().catch(() => false);
  const brewStillShowsOrder = await page.evaluate(() => Boolean(document.querySelector('#brew-btn')));
  // And seating that party works while the first order is still pending.
  const seatedBefore = await page.evaluate(() => window.__gaiwan.state.parties.filter(p => p.status === 'seated').length);
  if (seatBestVisible) await page.click('#seat-best');
  await page.waitForTimeout(300);
  const seatedAfter = await page.evaluate(() => window.__gaiwan.state.parties.filter(p => p.status === 'seated').length);

  // 2) Keyboard focus survives timed panel rebuilds.
  await page.focus('[data-tab="service"]');
  await page.keyboard.press('Tab');
  const focusBefore = await page.evaluate(() => {
    const a = document.activeElement;
    return a?.dataset?.party || a?.dataset?.table || a?.dataset?.tab || a?.id || a?.tagName;
  });
  await page.waitForTimeout(1400);
  const focusAfter = await page.evaluate(() => {
    const a = document.activeElement;
    return a?.dataset?.party || a?.dataset?.table || a?.dataset?.tab || a?.id || a?.tagName;
  });
  // Focus a party card directly too (it is rebuilt every 500ms).
  const anyParty = page.locator('[data-party]').first();
  const anyPartyId = await anyParty.getAttribute('data-party');
  await anyParty.focus();
  await page.waitForTimeout(1400);
  const cardFocusKept = await page.evaluate(id => document.activeElement?.dataset?.party === id, anyPartyId);

  // 3) Shift+Digit selects the table; plain digit selects the numbered card.
  await page.keyboard.press('Shift+Digit2');
  await page.waitForTimeout(200);
  const shiftTable = await page.evaluate(() => ({
    selected: window.__gaiwan.selectedTableId,
    expected: window.__gaiwan.state.tables[1].id
  }));
  await page.keyboard.press('Digit1');
  await page.waitForTimeout(200);
  const digitParty = await page.evaluate(() => {
    const card = document.querySelector('[data-party]');
    return { selected: window.__gaiwan.selectedPartyId, firstCard: card?.dataset?.party };
  });

  // 4) Help modal: Tab is trapped inside, Esc closes and restores focus.
  await page.focus('#help-btn');
  await page.click('#help-btn');
  await page.waitForSelector('.modal');
  const modalLabelled = await page.evaluate(() => {
    const m = document.querySelector('.modal');
    return m?.getAttribute('aria-labelledby') === 'modal-title' && Boolean(document.querySelector('#modal-title'));
  });
  let trapHeld = true;
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab');
    const inside = await page.evaluate(() => document.querySelector('.modal')?.contains(document.activeElement));
    if (!inside) trapHeld = false;
  }
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  const escClosed = await page.evaluate(() => !document.querySelector('.modal'));
  const focusRestored = await page.evaluate(() => document.activeElement?.id === 'help-btn');

  // 5) Difficulty cancel does not change the current game.
  const difficultyBefore = await page.evaluate(() => window.__gaiwan.state.difficulty);
  await page.click('#help-btn');
  await page.click('#help-new');
  await page.click('[data-new-difficulty="hard"]');
  await page.click('#cancel-new');
  await page.waitForTimeout(200);
  const difficultyAfterCancel = await page.evaluate(() => window.__gaiwan.state.difficulty);
  const backToHelp = await page.evaluate(() => Boolean(document.querySelector('#help-close')));
  if (backToHelp) await page.keyboard.press('Escape');

  results.p0 = {
    selectionStuck, seatBestVisible, brewStillShowsOrder,
    parallelSeating: seatedAfter > seatedBefore, seatedBefore, seatedAfter,
    focusBefore, focusAfter, focusKept: focusBefore === focusAfter && focusAfter !== 'BODY',
    cardFocusKept,
    shiftDigitTable: shiftTable.selected === shiftTable.expected,
    digitSelectsFirstCard: digitParty.selected === digitParty.firstCard,
    modalLabelled, trapHeld, escClosed, focusRestored,
    difficultyUnchangedOnCancel: difficultyBefore === difficultyAfterCancel,
    backToHelp
  };
  await page.screenshot({ path: join(outDir, '1366x768-p0.png') });
  await context.close();
}

// --- ?demo / ?bench must not load or overwrite the real save ---------------
{
  const { context, page } = await newPage({ width: 1280, height: 800 });
  // Set the sentinel while already on the debug page, then reload it: the
  // debug page must neither load the sentinel as a game nor overwrite it
  // (including via its beforeunload autosave).
  await page.goto(`${base}/?demo=1`, { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.setItem('gaiwan-teahouse-save-v1', 'SENTINEL-SAVE'));
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  const afterDemo = await page.evaluate(() => localStorage.getItem('gaiwan-teahouse-save-v1'));
  await page.goto(`${base}/?bench=1`, { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.setItem('gaiwan-teahouse-save-v1', 'SENTINEL-SAVE'));
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  const afterBench = await page.evaluate(() => localStorage.getItem('gaiwan-teahouse-save-v1'));
  results.bench = await page.evaluate(() => JSON.parse(document.body.dataset.bench || '{}'));
  results.p0.demoKeepsSave = afterDemo === 'SENTINEL-SAVE';
  results.p0.benchKeepsSave = afterBench === 'SENTINEL-SAVE';
  // Normal play exposes no debug hook.
  await page.goto(`${base}/`, { waitUntil: 'networkidle' });
  results.p0.noHookInNormalPlay = await page.evaluate(() => !window.__gaiwan);
  await context.close();
}

await browser.close();
await new Promise(resolve => server.close(resolve));
await writeFile(join(outDir, 'browser-check.json'), JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));

const sizeFail = results.sizes.some(s => s.horizontalOverflow || s.canvasVariety < 8 || s.parties < 1
  || s.bannerObjectiveOverlap > 0 || !s.letterbox.uniform);
const desktopBrewFail = results.sizes
  .filter(s => (s.width === 1366 && s.height === 768) || (s.width === 1024 && s.height === 768))
  .some(s => !s.brewWithinViewport);
const p0Fail = !results.p0.selectionStuck || !results.p0.parallelSeating || !results.p0.focusKept
  || !results.p0.cardFocusKept || !results.p0.shiftDigitTable || !results.p0.digitSelectsFirstCard
  || !results.p0.modalLabelled || !results.p0.trapHeld || !results.p0.escClosed
  || !results.p0.focusRestored || !results.p0.difficultyUnchangedOnCancel
  || !results.p0.demoKeepsSave || !results.p0.benchKeepsSave || !results.p0.noHookInNormalPlay;
if (results.errors.length) process.exitCode = 1;
if (sizeFail || desktopBrewFail || p0Fail) process.exitCode = 1;
if (!results.interactions.seatedAndServed || results.interactions.stockAfter <= results.interactions.stockBefore
  || !results.interactions.fullDayToNextDay) process.exitCode = 1;

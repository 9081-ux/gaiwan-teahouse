import {
  createGame, openDoors, tick, seatParty, bestTableFor, serveParty, brewWindow,
  buyStock, setPrice, hireStaff, trainStaff, buyUpgrade, chooseEvent, currentEvent,
  nextDay, closeService, refillParty, serialize, deserialize, clockLabel, partyById, tableById,
  teaById, snackById, compatibility, storyProgress, finalScore
} from './engine.js';
import { TEAS, SNACKS, STAFF, UPGRADES, ARCHETYPES, STORIES } from './data.js';
import { TEXT, t, local } from './i18n.js';
import { drawScene, tableAtPoint, archetypeName } from './render.js';
import { TeaAudio } from './audio.js';

const SAVE_KEY = 'gaiwan-teahouse-save-v1';
const PREF_KEY = 'gaiwan-teahouse-prefs-v1';
const params = new URLSearchParams(location.search);
// Debug entries (?demo / ?bench) run on a throwaway game: they never load,
// overwrite or autosave the player's real save, and the test hook below is
// only exposed when a debug parameter is present.
const debugMode = params.has('demo') || params.has('bench');
const testHook = debugMode || params.has('fresh') || params.has('seed');
const audio = new TeaAudio();
let prefs = { lang: 'en', sound: true, seenHelp: false };
try { prefs = { ...prefs, ...JSON.parse(localStorage.getItem(PREF_KEY) || '{}') }; } catch {}
let lang = prefs.lang === 'zh' ? 'zh' : 'en';
audio.enabled = prefs.sound !== false;

let state;
let hadSave = false;
try {
  const saved = localStorage.getItem(SAVE_KEY);
  if (saved && !params.has('fresh') && !debugMode) { state = deserialize(saved); hadSave = true; }
} catch { hadSave = false; }
if (!state) state = createGame(params.has('seed') ? Number(params.get('seed')) : 20261214);

let activeTab = 'service';
// Player selection and the brew-station target are separate: a pending order
// must never steal the player's selection while they seat another party.
let selectedPartyId = null;
let selectedTableId = null;
let brewTargetId = null; // party locked in while the needle runs
let pendingDifficulty = state.difficulty || 'standard';
let brewTemp = 'warm';
let needleRunning = false;
let needleStarted = 0;
let needlePausedAt = 0;
let needleValue = 50;
let modal = null;
let modalReturnFocus = null;
let confirmOrigin = null;
let lastPhase = state.phase;
let tickCount = 0;
let prevWaiting = 0;
let prevLost = state.stats.lost;
let toastTimer = null;
let pointerDownInUI = false;
let brewSignature = '';
let headerSignature = '';
let bannerSignature = '';
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const $ = selector => document.querySelector(selector);
const els = {
  title: $('#game-title'), subtitle: $('#game-subtitle'), day: $('#day-label'), clock: $('#clock-label'),
  weather: $('#weather-label'), stats: $('#stats'), banner: $('#phase-banner'), objective: $('#objective-card'),
  brew: $('#brew-station'), panel: $('#panel-content'), modal: $('#modal-root'), toast: $('#toast'),
  canvas: $('#scene'), pause: $('#pause-btn'), speed: $('#speed-btn'), sound: $('#sound-btn'),
  lang: $('#lang-btn'), saveStatus: $('#save-status'), footer: $('#footer-controls')
};

function savePrefs() {
  if (debugMode) return;
  localStorage.setItem(PREF_KEY, JSON.stringify({ lang, sound: audio.enabled, seenHelp: prefs.seenHelp }));
}
function saveGame(manual = false) {
  if (debugMode) return; // demo/bench must never touch the real save
  try {
    localStorage.setItem(SAVE_KEY, serialize(state));
    els.saveStatus.textContent = `${manual ? t(lang, 'saved') : t(lang, 'autosaved')} · ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    if (manual) toast(t(lang, 'saved'));
  } catch {
    els.saveStatus.textContent = lang === 'zh' ? '浏览器无法保存' : 'Browser save unavailable';
  }
}
function toast(message) {
  els.toast.textContent = message;
  els.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove('show'), 2600);
}
function money(v) { return `¥${Math.round(v).toLocaleString()}`; }
function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function selectedParty() { return selectedPartyId ? partyById(state, selectedPartyId) : null; }
function seatedParties() { return state.parties.filter(p => p.status === 'seated'); }
function refillParties() { return state.parties.filter(p => p.status === 'drinking' && p.refillRequested); }
function waitingParties() { return state.parties.filter(p => p.status === 'waiting'); }
// One canonical ordering shared by the cards, their numbers and the number
// keys, so "3" always means the card labelled 3.
function waitingSorted() { return waitingParties().sort((a, b) => a.patience - b.patience); }
function ordersSorted() {
  return [...refillParties(), ...seatedParties()]
    .sort((a, b) => (a.refillRequested ? a.refillPatience : a.patience) - (b.refillRequested ? b.refillPatience : b.patience));
}
function ensureSelection() {
  const party = selectedParty();
  if (party && ['waiting', 'seated', 'drinking'].includes(party.status)) return;
  const next = waitingSorted()[0] || seatedParties()[0] || refillParties()[0]
    || state.parties.find(p => p.status === 'drinking');
  selectedPartyId = next?.id || null;
  if (next?.tableId) selectedTableId = next.tableId;
}
// The brew station follows the player's selection when they pick an order,
// otherwise it queues the most urgent seated order — without moving the
// player's selection. While the needle runs the target is locked.
function brewTarget() {
  if (needleRunning && brewTargetId) {
    const locked = partyById(state, brewTargetId);
    if (locked?.status === 'seated') return locked;
  }
  const party = selectedParty();
  if (party?.status === 'seated') return party;
  return seatedParties().sort((a, b) => a.patience - b.patience)[0] || null;
}
function refillTarget() {
  const party = selectedParty();
  if (party?.status === 'drinking' && party.refillRequested) return party;
  if (brewTarget()) return null; // brewing takes the station first
  return refillParties().sort((a, b) => a.refillPatience - b.refillPatience)[0] || null;
}

// --- Focus preservation across DOM rebuilds ---------------------------------
// The service panel and brew station re-render on a timer; without this the
// focused element is destroyed and keyboard focus falls back to <body>.
const FOCUS_ATTRS = ['data-party', 'data-table', 'data-temp', 'data-tab', 'data-stock',
  'data-hire', 'data-train', 'data-upgrade', 'data-choice', 'data-difficulty', 'data-new-difficulty'];
function focusKey(el) {
  if (!el || el === document.body) return null;
  if (el.id) return `#${CSS.escape(el.id)}`;
  if (el.hasAttribute?.('data-price')) {
    return `[data-price="${CSS.escape(el.getAttribute('data-price'))}"][data-delta="${CSS.escape(el.getAttribute('data-delta'))}"]`;
  }
  for (const attr of FOCUS_ATTRS) {
    if (el.hasAttribute?.(attr)) return `[${attr}="${CSS.escape(el.getAttribute(attr))}"]`;
  }
  return null;
}
function withFocusPreserved(render) {
  const key = focusKey(document.activeElement);
  render();
  if (!key) return;
  if (document.activeElement && document.activeElement !== document.body) return;
  const el = document.querySelector(key);
  if (el && !el.disabled) el.focus({ preventScroll: true });
}
function phaseText() {
  if (state.phase === 'setup') return [t(lang, 'setupTitle'), t(lang, 'setupBody')];
  if (state.phase === 'service') return [t(lang, 'serviceTitle'), t(lang, 'serviceBody')];
  if (state.phase === 'event') return [t(lang, 'eventTitle'), lang === 'zh' ? '茶馆记得每一次选择。' : 'The teahouse remembers every choice.'];
  if (state.phase === 'settlement') return [t(lang, 'settlementTitle'), lang === 'zh' ? '数一数今天，也想一想明天。' : 'Count the day, then think about tomorrow.'];
  return [t(lang, 'finishedTitle'), lang === 'zh' ? '二十八天，汇成这一晚。' : 'Twenty-eight days gather into one evening.'];
}

function renderHeader() {
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  els.subtitle.textContent = t(lang, 'subtitle');
  els.day.textContent = lang === 'zh' ? `第 ${state.day} / 28 天` : `Day ${state.day} / 28`;
  els.clock.textContent = clockLabel(state.minute);
  els.weather.textContent = local(lang, state.weather?.name);
  // Rebuilding the stat meters and tab labels every 250ms tick costs frames;
  // only rebuild when a displayed value actually changes.
  const signature = [lang, activeTab, Math.round(state.money), Math.round(state.reputation),
    Math.round(state.culture), Math.round(state.harmony)].join('|');
  if (signature !== headerSignature) {
    headerSignature = signature;
    const stats = [
      [t(lang, 'money'), money(state.money), Math.max(0, Math.min(100, state.money / 90))],
      [t(lang, 'reputation'), Math.round(state.reputation), state.reputation],
      [t(lang, 'culture'), Math.round(state.culture), state.culture],
      [t(lang, 'harmony'), Math.round(state.harmony), state.harmony]
    ];
    els.stats.innerHTML = stats.map(([label, value, pct]) => `
      <div class="stat"><label>${esc(label)}</label><strong>${esc(value)}</strong>
      <div class="meter"><i style="width:${Math.max(0, Math.min(100, pct))}%"></i></div></div>`).join('');
    document.querySelectorAll('.tab').forEach(tab => {
      tab.textContent = t(lang, tab.dataset.tab);
      tab.classList.toggle('active', tab.dataset.tab === activeTab);
      tab.setAttribute('aria-selected', String(tab.dataset.tab === activeTab));
    });
    els.footer.textContent = t(lang, 'controls');
  }
  els.pause.textContent = state.paused ? '▶' : 'Ⅱ';
  els.pause.title = state.paused ? t(lang, 'resumed') : t(lang, 'paused');
  els.speed.textContent = `${state.speed}×`;
  els.sound.textContent = audio.enabled ? '♪' : '∅';
  els.lang.textContent = lang === 'en' ? '中文' : 'EN';
}

function nextStepText() {
  const party = selectedParty();
  if (state.phase === 'setup') return t(lang, 'tutorialManage');
  if (state.phase === 'event') return t(lang, 'tutorialEvent');
  if (state.phase === 'settlement') return t(lang, 'tutorialSettle');
  if (state.phase !== 'service') return t(lang, 'dayGoal');
  if (party?.status === 'waiting') {
    const best = bestTableFor(state, party);
    return best
      ? `${t(lang, 'tutorialTable')}: ${local(lang, best.name)} (${t(lang, 'seatScore')} ${compatibility(state, party, best)})`
      : t(lang, 'noFittingTable');
  }
  const refill = refillTarget();
  if (refill) return `${t(lang, 'tutorialRefill')}: ${archetypeName(lang, refill.archetype)}`;
  const order = brewTarget();
  if (order) {
    const tea = teaById(order.teaId);
    return `${t(lang, 'tutorialBrew')}: ${local(lang, tea.name)} · ${t(lang, 'bestWith')} ${t(lang, tea.temp)}`;
  }
  if (waitingParties().length) return t(lang, 'tutorialSeat');
  return t(lang, 'dayGoal');
}

function renderBanner() {
  const [title, body] = phaseText();
  const waiting = waitingParties().length;
  const orders = seatedParties().length + refillParties().length;
  const goal = state.day === 28 ? t(lang, 'finalDay') : [7, 14, 21].includes(state.day) ? t(lang, 'festival') : t(lang, 'dayGoal');
  const next = nextStepText();
  const signature = [lang, state.phase, state.day, title, body, goal, next, waiting, orders].join('|');
  if (signature === bannerSignature) return;
  bannerSignature = signature;
  els.banner.innerHTML = `<strong>${esc(title)}</strong><span>${esc(body)}</span>`;
  els.objective.innerHTML = `
    <h3>${esc(t(lang, 'objective'))}</h3>
    <ul>
      <li class="next-step"><b>${esc(t(lang, 'nextStep'))}</b> ${esc(next)}</li>
      ${next === goal ? '' : `<li>${esc(goal)}</li>`}
      <li>${esc(t(lang, 'waiting'))}: <b>${waiting}</b> · ${esc(t(lang, 'orders'))}: <b>${orders}</b></li>
    </ul>`;
}

function renderBrew() {
  ensureSelection();
  const order = brewTarget();
  const refill = refillTarget();
  // Rebuilding this station every tick would destroy keyboard focus and can
  // eat clicks; only rebuild when what it shows actually changes, and patch
  // the patience readout in place otherwise.
  const signature = [state.phase, order?.id, refill?.id, brewTemp, needleRunning,
    lang, state.paused, seatedParties().length, refillParties().length, selectedPartyId].join('|');
  if (signature === brewSignature && els.brew.firstElementChild) {
    const target = refill || order;
    const readout = els.brew.querySelector('[data-brew-patience]');
    if (readout && target) {
      const left = refill ? refill.refillPatience : order.patience;
      readout.textContent = `${t(lang, 'patience')}: ${Math.max(0, Math.ceil(left))} ${t(lang, 'minutes')}`;
    }
    const bar = els.brew.querySelector('[data-refill-bar]');
    if (bar && refill) bar.style.width = `${Math.max(0, Math.min(100, refill.refillPatience / 28 * 100))}%`;
    return;
  }
  brewSignature = signature;

  if (state.phase === 'setup') {
    els.brew.innerHTML = `
      <div class="brew-info"><h2>${esc(t(lang, 'setupTitle'))}</h2><p>${esc(t(lang, 'setupBody'))}</p></div>
      <div class="needle-wrap"><div class="needle-labels"><span>${esc(local(lang, state.weather.name))}</span><span>${esc(t(lang, 'dayGoal'))}</span></div>
      <div class="needle-track"><div class="needle-zone" style="left:38%;width:28%"></div><div class="needle" style="left:52%"></div></div></div>
      <div class="brew-actions"><button class="btn primary" id="open-doors" type="button">${esc(t(lang, 'openDoors'))}</button>
      <div class="quality-readout">${esc(t(lang, 'tutorialManage'))}</div></div>`;
    $('#open-doors').addEventListener('click', () => {
      audio.ensure(); audio.startAmbient(); audio.pour();
      openDoors(state); saveGame(); renderAll();
    });
    return;
  }
  if (refill) {
    const pct = Math.max(0, Math.min(100, refill.refillPatience / 28 * 100));
    els.brew.innerHTML = `
      <div class="brew-info"><h2>${esc(t(lang, 'refillWaiting'))}</h2><p>${esc(archetypeName(lang, refill.archetype))} · ${refill.size} ${esc(t(lang, 'guests'))}<br>${lang === 'zh' ? '续水免费，记得添水的人会被记住。' : 'Refills are free. The hand that remembers is remembered.'}</p></div>
      <div class="needle-wrap"><div class="needle-labels"><span>${esc(t(lang, 'patience'))}</span><span data-brew-patience>${esc(t(lang, 'patience'))}: ${Math.max(0, Math.ceil(refill.refillPatience))} ${esc(t(lang, 'minutes'))}</span></div>
      <div class="needle-track"><div class="needle-zone" data-refill-bar style="left:0;width:${pct}%"></div><div class="needle" style="left:${pct}%"></div></div></div>
      <div class="brew-actions"><button class="btn primary" id="refill-btn" type="button">${esc(t(lang, 'refill'))} · ${esc(t(lang, 'spaceHint'))}</button>
      <div class="quality-readout">${esc(t(lang, 'quality'))}: ${refill.quality ?? '—'}</div></div>`;
    $('#refill-btn').addEventListener('click', doRefill);
    return;
  }
  if (!order) {
    els.brew.innerHTML = `
      <div class="brew-info"><h2>${esc(t(lang, 'brewTitle'))}</h2><p>${esc(t(lang, 'brewIdle'))}</p></div>
      <div class="needle-wrap"><div class="needle-labels"><span>${esc(t(lang, 'weak'))}</span><span>${esc(t(lang, 'balanced'))}</span><span>${esc(t(lang, 'bitter'))}</span></div>
      <div class="needle-track"><div class="needle-zone" style="left:42%;width:26%"></div><div class="needle" style="left:50%"></div></div></div>
      <div class="brew-actions"><button class="btn" disabled>${esc(t(lang, 'startNeedle'))}</button><div class="quality-readout">${esc(t(lang, 'noOrders'))}</div></div>`;
    return;
  }
  const tea = teaById(order.teaId);
  const snack = order.snackId ? snackById(order.snackId) : null;
  const [lo, hi] = brewWindow(state, tea.id);
  const queue = seatedParties().filter(p => p.id !== order.id)
    .sort((a, b) => a.patience - b.patience).slice(0, 3);
  const tempHint = brewTemp === tea.temp
    ? `<span class="temp-hint ok">✓ ${esc(t(lang, 'rightWater'))}</span>`
    : `<span class="temp-hint">${esc(t(lang, 'bestWith'))} ${esc(t(lang, tea.temp))} · ${esc(t(lang, 'wrongWater'))}</span>`;
  els.brew.innerHTML = `
    <div class="brew-info">
      <h2>${esc(local(lang, tea.name))}</h2>
      <p>${esc(t(lang, 'brewFor'))} ${esc(archetypeName(lang, order.archetype))} · ${order.size} ${esc(t(lang, 'guests'))}${snack ? ` · ${esc(t(lang, 'withSnack'))} ${esc(local(lang, snack.name))}` : ''}<br>${esc(local(lang, tea.note))}</p>
      <div class="temp-row" role="group" aria-label="${esc(t(lang, 'waterTemp'))}">
        ${['cool', 'warm', 'boiling'].map(temp => `<button type="button" class="chip-btn ${brewTemp === temp ? 'active' : ''}" data-temp="${temp}" aria-pressed="${brewTemp === temp}">${temp === tea.temp ? '● ' : ''}${esc(t(lang, temp))}</button>`).join('')}
        ${tempHint}
      </div>
      ${queue.length ? `<div class="brew-queue"><span>${esc(t(lang, 'upNext'))}</span>${queue.map(p => `<button type="button" class="chip-btn queue-chip" data-queue-party="${p.id}">${esc(p.icon)} ${esc(local(lang, teaById(p.teaId).name))}</button>`).join('')}</div>` : ''}
    </div>
    <div class="needle-wrap">
      <div class="needle-labels"><span>${esc(t(lang, 'weak'))}</span><span>${esc(t(lang, 'balanced'))}</span><span>${esc(t(lang, 'bitter'))}</span></div>
      <div class="needle-track" role="img" aria-label="${esc(t(lang, 'brewZone'))} ${lo}–${hi}"><div class="needle-zone" style="left:${lo}%;width:${hi - lo}%"></div><div class="needle" id="brew-needle" style="left:${needleValue}%"></div></div>
      <div class="quality-readout" id="brew-readout">${state.paused ? esc(t(lang, 'pausedLocked')) : needleRunning ? esc(t(lang, 'balanced')) : esc(t(lang, 'spaceHint'))}</div>
    </div>
    <div class="brew-actions">
      <button class="btn primary" id="brew-btn" type="button">${esc(needleRunning ? t(lang, 'stopServe') : t(lang, 'startNeedle'))} · ${esc(t(lang, 'spaceHint'))}</button>
      <div class="quality-readout" data-brew-patience>${esc(t(lang, 'patience'))}: ${Math.max(0, Math.ceil(order.patience))} ${esc(t(lang, 'minutes'))}</div>
    </div>`;
  els.brew.querySelectorAll('[data-temp]').forEach(btn => btn.addEventListener('click', () => {
    brewTemp = btn.dataset.temp; audio.click(); renderBrew();
  }));
  els.brew.querySelectorAll('[data-queue-party]').forEach(btn => btn.addEventListener('click', () => {
    if (needleRunning) { toast(t(lang, 'needleLocked')); return; }
    selectedPartyId = btn.dataset.queueParty;
    const p = selectedParty(); if (p?.tableId) selectedTableId = p.tableId;
    audio.click(); renderAll();
  }));
  $('#brew-btn').addEventListener('click', toggleBrew);
}

function toggleBrew() {
  if (state.paused) { toast(t(lang, 'pausedLocked')); return; }
  ensureSelection();
  if (!needleRunning) {
    const party = brewTarget();
    if (!party) return;
    audio.ensure(); audio.startAmbient();
    brewTargetId = party.id; // lock the target for this pour
    needleRunning = true;
    needleStarted = performance.now() - (needleValue / 100) * 750;
    audio.pour();
    renderBrew();
    return;
  }
  needleRunning = false;
  const party = partyById(state, brewTargetId) || brewTarget();
  brewTargetId = null;
  if (!party) { renderAll(); return; }
  const result = serveParty(state, party.id, needleValue, brewTemp);
  if (!result.ok) {
    audio.bad(); toast(result.reason === 'out-of-tea' ? (lang === 'zh' ? '这种茶没库存了' : 'Out of that tea') : t(lang, 'noOrders'));
  } else {
    audio.clink(result.quality);
    const label = result.quality >= 92 ? t(lang, 'perfect') : result.quality >= 70 ? t(lang, 'goodCup') : t(lang, 'roughCup');
    toast(`${label} · ${t(lang, 'quality')} ${result.quality} · ${money(result.bill + result.tip)}`);
    // Only move the player's selection if they were watching this order;
    // a waiting party they had selected stays selected for seating.
    if (selectedPartyId === party.id) {
      selectedPartyId = waitingSorted()[0]?.id || seatedParties()[0]?.id || party.id;
    }
  }
  saveGame();
  renderAll();
}

function doRefill() {
  if (state.paused) { toast(t(lang, 'pausedLocked')); return; }
  const party = refillTarget()
    || refillParties().sort((a, b) => a.refillPatience - b.refillPatience)[0];
  if (!party) return;
  const result = refillParty(state, party.id);
  if (result.ok) { audio.pour(); toast(t(lang, 'refill')); }
  saveGame(); renderAll();
}

function partyCard(party, index) {
  const tea = teaById(party.teaId);
  const snack = party.snackId ? snackById(party.snackId) : null;
  const pct = Math.max(0, Math.min(100, party.patience / Math.max(1, party.maxPatience) * 100));
  return `<button type="button" class="party-card ${selectedPartyId === party.id ? 'selected' : ''}" data-party="${party.id}" aria-pressed="${selectedPartyId === party.id}" aria-label="${index + 1}. ${esc(archetypeName(lang, party.archetype))}, ${party.size} ${esc(t(lang, 'guests'))}, ${esc(t(lang, party.status === 'waiting' ? 'waitingStatus' : party.status))}, ${esc(t(lang, 'patience'))} ${Math.max(0, Math.ceil(party.patience))} ${esc(t(lang, 'minutes'))}">
    <div class="card-top"><span class="card-title">${index + 1}. ${esc(party.icon)} ${esc(archetypeName(lang, party.archetype))}</span>
    <span class="badge ${pct < 28 ? 'bad' : pct < 55 ? 'warn' : ''}">${party.size} ${esc(t(lang, 'guests'))}</span></div>
    <div class="muted small">${esc(t(lang, 'prefers'))} ${esc(t(lang, party.zone))} · ${esc(t(lang, 'orderTea'))} ${esc(local(lang, tea.name))}${snack ? ` + ${esc(local(lang, snack.name))}` : ''}</div>
    <div class="patience"><i style="width:${pct}%"></i></div>
    <div class="stock-line"><span>${esc(t(lang, 'patience'))} ${Math.max(0, Math.ceil(party.patience))} ${esc(t(lang, 'minutes'))}</span><span>${esc(t(lang, 'waitingFor'))} ${party.waitMinutes} ${esc(t(lang, 'minutes'))}</span></div>
  </button>`;
}

function renderService() {
  ensureSelection();
  const waiting = waitingSorted();
  const orders = ordersSorted();
  const party = selectedParty();
  const action = state.phase === 'setup'
    ? `<button class="btn primary" id="panel-open" type="button" style="width:100%">${esc(t(lang, 'openDoors'))}</button>`
    : state.phase === 'service' && state.minute >= 12 * 60
      ? `<button class="btn" id="panel-close" type="button" style="width:100%">${esc(t(lang, 'closeEarly'))}</button>` : '';
  els.panel.innerHTML = `
    ${action ? `<section class="panel-section">${action}</section>` : ''}
    <section class="panel-section"><h2>${esc(t(lang, 'waiting'))}<small>${waiting.length}</small></h2>
      <div class="card-list">${waiting.length ? waiting.map(partyCard).join('') : `<div class="empty">${esc(t(lang, 'noWaiting'))}</div>`}</div>
      ${party?.status === 'waiting' ? `<button class="btn gold" id="seat-best" type="button" style="width:100%;margin-top:9px">${esc(t(lang, 'seatBest'))}</button>` : ''}
    </section>
    <section class="panel-section"><h2>${esc(t(lang, 'orders'))}<small>${orders.length}</small></h2>
      <div class="card-list">${orders.length ? orders.map((p, i) => partyCard(p, waiting.length + i)).join('') : `<div class="empty">${esc(t(lang, 'noOrders'))}</div>`}</div>
    </section>
    <section class="panel-section"><h2>${esc(t(lang, 'tables'))}<small>${esc(t(lang, 'selectParty'))}</small></h2>
      <div class="table-grid">${state.tables.map((table, i) => {
        const occupant = table.partyId ? partyById(state, table.partyId) : null;
        const fit = party?.status === 'waiting' ? compatibility(state, party, table) : null;
        return `<button type="button" class="table-card ${selectedTableId === table.id ? 'selected' : ''}" data-table="${table.id}" aria-pressed="${selectedTableId === table.id}" aria-label="${esc(local(lang, table.name))}, ${esc(t(lang, table.zone))}, ${table.capacity} ${esc(t(lang, 'guests'))}, ${occupant ? esc(archetypeName(lang, occupant.archetype)) : esc(t(lang, 'free'))}${Number.isFinite(fit) ? `, ${esc(t(lang, 'seatScore'))} ${fit}` : ''}, Shift+${i + 1}">
          <div class="card-top"><span class="card-title">${esc(local(lang, table.name))}</span><span class="badge">${table.capacity}</span></div>
          <div class="muted small">${esc(t(lang, table.zone))} · ${occupant ? `${esc(occupant.icon)} ${esc(archetypeName(lang, occupant.archetype))}` : esc(t(lang, 'free'))}</div>
          ${Number.isFinite(fit) ? `<div class="stock-line"><span>${esc(t(lang, 'seatScore'))}</span><b>${fit}</b></div>` : ''}
          <div class="muted small">Shift+${i + 1}</div>
        </button>`;
      }).join('')}</div>
    </section>`;
  els.panel.querySelectorAll('[data-party]').forEach(card => card.addEventListener('click', () => {
    selectedPartyId = card.dataset.party;
    const p = selectedParty(); selectedTableId = p?.tableId || selectedTableId;
    audio.click(); renderAll();
  }));
  els.panel.querySelectorAll('[data-table]').forEach(card => card.addEventListener('click', () => chooseTable(card.dataset.table)));
  $('#seat-best')?.addEventListener('click', () => {
    const p = selectedParty(); const table = p && bestTableFor(state, p);
    if (table) chooseTable(table.id); else { audio.bad(); toast(t(lang, 'noFittingTable')); }
  });
  $('#panel-open')?.addEventListener('click', () => { audio.ensure(); audio.startAmbient(); openDoors(state); saveGame(); renderAll(); });
  $('#panel-close')?.addEventListener('click', () => { closeService(state); afterPhaseChange(); saveGame(); renderAll(); });
}

function chooseTable(tableId) {
  selectedTableId = tableId;
  const party = selectedParty();
  const table = tableById(state, tableId);
  if (party?.status === 'waiting' && table && !table.partyId) {
    const result = seatParty(state, party.id, tableId);
    if (result.ok) {
      audio.seat();
      toast(`${local(lang, table.name)} · ${t(lang, 'seatScore')} ${result.score}`);
      selectedPartyId = party.id;
    } else {
      audio.bad();
      toast(result.reason === 'paused' ? t(lang, 'pausedLocked')
        : lang === 'zh' ? '这桌坐不下' : 'That table is too small');
    }
  } else if (table?.partyId) {
    selectedPartyId = table.partyId;
    audio.click();
  }
  saveGame();
  renderAll();
}

function itemCard(item, kind) {
  const locked = state.day < item.unlock;
  const packCost = Math.round(item.cost * 12 * 0.92);
  return `<article class="shop-card">
    <div><h3>${esc(local(lang, item.name))} ${locked ? `<span class="badge warn">${esc(t(lang, 'unlockDay'))} ${item.unlock}</span>` : ''}</h3>
    ${item.note ? `<p>${esc(local(lang, item.note))}</p>` : ''}
    <div class="stock-line"><span>${esc(t(lang, 'stock'))}: <b>${state.stock[item.id]}</b></span><span>${esc(t(lang, 'price'))}: <b>${money(state.prices[item.id])}</b></span></div>
    <div class="price-controls" style="margin-top:7px"><button type="button" data-price="${item.id}" data-delta="-2" aria-label="Lower price">−</button>
    <button type="button" data-price="${item.id}" data-delta="2" aria-label="Raise price">+</button>
    <span class="muted small">${kind === 'tea' ? '🍵' : '🥜'}</span></div></div>
    <button class="btn" type="button" data-stock="${item.id}" ${locked || state.money < packCost ? 'disabled' : ''}>${esc(t(lang, 'buyPack'))}<br><small>${money(packCost)}</small></button>
  </article>`;
}

function renderManage() {
  els.panel.innerHTML = `
    <section class="panel-section"><h2>${esc(t(lang, 'menuStock'))}<small>${money(state.money)}</small></h2>
      <div class="card-list">${TEAS.map(item => itemCard(item, 'tea')).join('')}${SNACKS.map(item => itemCard(item, 'snack')).join('')}</div>
    </section>
    <section class="panel-section"><h2>${esc(t(lang, 'staff'))}</h2><div class="card-list">
      ${STAFF.map(def => {
        const current = state.staff[def.id];
        const trainCost = 520 + current.level * 320;
        return `<article class="shop-card"><div><h3>${esc(local(lang, def.name))} <span class="badge">×${current.count} · ${esc(t(lang, 'level'))} ${current.level}</span></h3>
        <p>${esc(local(lang, def.desc))}</p><div class="stock-line"><span>${esc(t(lang, 'wage'))}: ${money(def.wage + Math.max(0, current.level - 1) * 18)}</span><span>max ${def.max}</span></div></div>
        <div style="display:grid;gap:6px"><button class="btn" type="button" data-hire="${def.id}" ${current.count >= def.max || state.money < def.hire ? 'disabled' : ''}>${esc(t(lang, 'hire'))} ${money(def.hire)}</button>
        <button class="btn" type="button" data-train="${def.id}" ${current.count < 1 || current.level >= 3 || state.money < trainCost ? 'disabled' : ''}>${esc(t(lang, 'train'))} ${money(trainCost)}</button></div></article>`;
      }).join('')}
    </div></section>
    <section class="panel-section"><h2>${esc(t(lang, 'upgrades'))}</h2><div class="card-list">
      ${UPGRADES.map(def => {
        const owned = state.upgrades.includes(def.id);
        return `<article class="shop-card"><div><h3>${esc(local(lang, def.name))}</h3><p>${esc(local(lang, def.desc))}</p></div>
        <button class="btn ${owned ? '' : 'gold'}" type="button" data-upgrade="${def.id}" ${owned || state.money < def.cost ? 'disabled' : ''}>${owned ? esc(t(lang, 'owned')) : `${esc(t(lang, 'buy'))} ${money(def.cost)}`}</button></article>`;
      }).join('')}
    </div></section>`;
  els.panel.querySelectorAll('[data-stock]').forEach(btn => btn.addEventListener('click', () => {
    const r = buyStock(state, btn.dataset.stock); audio.coin(); toast(r.ok ? t(lang, 'bought') : t(lang, 'notEnoughMoney')); saveGame(); renderAll();
  }));
  els.panel.querySelectorAll('[data-price]').forEach(btn => btn.addEventListener('click', () => {
    setPrice(state, btn.dataset.price, Number(btn.dataset.delta)); audio.click(); saveGame(); renderAll();
  }));
  els.panel.querySelectorAll('[data-hire]').forEach(btn => btn.addEventListener('click', () => {
    const r = hireStaff(state, btn.dataset.hire); toast(r.ok ? t(lang, 'hired') : t(lang, 'notEnoughMoney')); if (r.ok) audio.coin(); saveGame(); renderAll();
  }));
  els.panel.querySelectorAll('[data-train]').forEach(btn => btn.addEventListener('click', () => {
    const r = trainStaff(state, btn.dataset.train); toast(r.ok ? t(lang, 'trained') : t(lang, 'notEnoughMoney')); if (r.ok) audio.event(); saveGame(); renderAll();
  }));
  els.panel.querySelectorAll('[data-upgrade]').forEach(btn => btn.addEventListener('click', () => {
    const r = buyUpgrade(state, btn.dataset.upgrade); toast(r.ok ? t(lang, 'upgraded') : t(lang, 'notEnoughMoney')); if (r.ok) audio.event(); saveGame(); renderAll();
  }));
}

const ARC_INFO = {
  singer: { en: ['Auntie Luo', 'A retired Sichuan-opera singer who has not sung in public for nine years.'], zh: ['罗姨', '退休川剧演员，九年没在人前唱过。'] },
  teacher: { en: ['Teacher Shen', 'A retired teacher grading essays nobody assigned, writing to a student from forty years ago.'], zh: ['沈老师', '退休教师，批改没人布置的作文，给四十年前的学生写信。'] },
  rider: { en: ['Ma Jun', 'A delivery rider with twenty minutes between orders and a daughter who draws suns in corners.'], zh: ['马骏', '骑手，两单之间有二十分钟，女儿总把太阳画在角落。'] },
  farmer: { en: ['He Qiang', 'A Mengding tea grower who wants the menu to remember whose hands picked the leaf.'], zh: ['何强', '蒙顶茶农，希望菜单记得采茶人的手。'] },
  barber: { en: ['Zhou the Barber', 'Forty-one years under the banyan tree, one razor, and a son in Shenzhen who wants him to retire.'], zh: ['剃头匠老周', '黄葛树下四十一年，一把剃刀，还有个想让他退休的深圳儿子。'] },
  xiaoman: { en: ['Lin Xiaoman', 'Twenty-eight, home from Shanghai with a recorder, catching the lane’s sounds before they change.'], zh: ['林小满', '二十八岁，从上海回来，带着录音笔，想在巷子变样前留住它的声音。'] }
};

const ACHIEVEMENTS = [
  { id:'firstPerfect', name:{en:'First Perfect Cup',zh:'第一杯完美茶'}, desc:{en:'Brew a near-perfect gaiwan.',zh:'冲出一杯近乎完美的盖碗茶。'} },
  { id:'teaHand', name:{en:'A Steady Tea Hand',zh:'稳手茶人'}, desc:{en:'Brew 25 near-perfect cups.',zh:'冲出 25 杯近乎完美的茶。'} },
  { id:'hundredTables', name:{en:'One Hundred Tables',zh:'百桌迎客'}, desc:{en:'Serve 100 parties.',zh:'接待 100 桌客人。'} },
  { id:'culture50', name:{en:'Culture Takes Root',zh:'文化生根'}, desc:{en:'Reach 50 culture.',zh:'文化达到 50。'} },
  { id:'harmony75', name:{en:'A Kind Room',zh:'和气满屋'}, desc:{en:'Reach 75 harmony.',zh:'和气达到 75。'} },
  { id:'fullTill', name:{en:'Full Till',zh:'柜台充盈'}, desc:{en:'Hold ¥6,000 in cash.',zh:'现金达到 6000 元。'} },
  { id:'storyArc', name:{en:'A Story Completed',zh:'故事圆满'}, desc:{en:'Complete any neighbour’s full arc.',zh:'完成任意一位邻里的完整故事线。'} },
  { id:'threeHundredTables', name:{en:'Three Hundred Tables',zh:'三百桌迎客'}, desc:{en:'Serve 300 parties.',zh:'接待 300 桌客人。'} },
  { id:'allArcs', name:{en:'The Whole Lane',zh:'整条巷子'}, desc:{en:'Complete all six neighbours’ arcs.',zh:'完成六位邻里的全部故事线。'} }
];

function renderStories() {
  const progress = storyProgress(state);
  els.panel.innerHTML = `
    <section class="panel-section"><h2>${esc(t(lang, 'storyArcs'))}</h2><p class="muted">${esc(t(lang, 'storyBody'))}</p>
    <div class="card-list">${progress.map(item => {
      const [name, desc] = ARC_INFO[item.arc][lang];
      return `<article class="story-card"><div class="card-top"><span class="card-title">${esc(name)}</span><span class="badge">${item.done} / ${item.total}</span></div>
      <p class="muted small">${esc(desc)}</p><div class="progress-line"><i style="width:${item.done / item.total * 100}%"></i></div></article>`;
    }).join('')}</div></section>
    <section class="panel-section"><h2>${esc(t(lang, 'goals'))}</h2><div class="card-list">
      ${[
        [t(lang, 'goalMoney'), money(state.money), Math.max(0, Math.min(100, state.money / 90))],
        [t(lang, 'goalRep'), Math.round(state.reputation), state.reputation],
        [t(lang, 'goalCulture'), Math.round(state.culture), state.culture],
        [t(lang, 'goalHarmony'), Math.round(state.harmony), state.harmony]
      ].map(([label, value, pct]) => `<article class="story-card"><div class="card-top"><span>${esc(label)}</span><b>${esc(value)}</b></div><div class="progress-line"><i style="width:${pct}%"></i></div></article>`).join('')}
    </div></section>
    <section class="panel-section"><h2>${esc(t(lang, 'achievements'))}<small>${state.achievements.length} / ${ACHIEVEMENTS.length}</small></h2><div class="card-list">
      ${ACHIEVEMENTS.map(a => `<article class="story-card"><div class="card-top"><span class="card-title">${state.achievements.includes(a.id) ? '◆' : '◇'} ${esc(local(lang, a.name))}</span><span class="badge">${state.achievements.includes(a.id) ? '✓' : '—'}</span></div><p class="muted small">${esc(local(lang, a.desc))}</p></article>`).join('')}
    </div></section>`;
}

function renderJournal() {
  els.panel.innerHTML = `<section class="panel-section"><h2>${esc(t(lang, 'journalTitle'))}</h2>
    ${state.journal.length ? state.journal.map(item => `<article class="journal-item"><time>${lang === 'zh' ? `第 ${item.day} 天` : `Day ${item.day}`} · ${clockLabel(item.minute)}</time>${esc(local(lang, item.text))}</article>`).join('') : `<div class="empty">${esc(t(lang, 'noJournal'))}</div>`}
  </section>`;
}

function renderPanel() {
  const scroll = els.panel.scrollTop;
  if (activeTab === 'service') renderService();
  else if (activeTab === 'manage') renderManage();
  else if (activeTab === 'stories') renderStories();
  else renderJournal();
  els.panel.scrollTop = scroll;
}

const DISMISSIBLE_MODALS = new Set(['help', 'confirm']);
function modalFocusables() {
  return [...els.modal.querySelectorAll('button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
    .filter(el => el.offsetParent !== null || el === document.activeElement);
}
function showModal(html, type) {
  if (!modal) modalReturnFocus = document.activeElement;
  modal = type;
  els.modal.innerHTML = `<div class="modal-backdrop"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">${html}</section></div>`;
  const heading = els.modal.querySelector('h2');
  if (heading) heading.id = 'modal-title';
  const first = els.modal.querySelector('.modal-actions .btn.primary, .choice-btn, button:not([disabled])');
  (first || els.modal.querySelector('.modal'))?.focus?.({ preventScroll: true });
}
function closeModal() {
  modal = null;
  els.modal.innerHTML = '';
  if (modalReturnFocus && document.contains(modalReturnFocus)) {
    modalReturnFocus.focus({ preventScroll: true });
  }
  modalReturnFocus = null;
}
function handleModalKeydown(event) {
  if (!modal) return false;
  if (event.key === 'Escape') {
    if (DISMISSIBLE_MODALS.has(modal)) {
      event.preventDefault();
      if (modal === 'confirm' && confirmOrigin === 'help') { confirmOrigin = null; showHelp(); }
      else closeModal();
    }
    return true; // game-flow modals (welcome/event/settlement/ending) need a choice
  }
  if (event.key === 'Tab') {
    const items = modalFocusables();
    if (!items.length) { event.preventDefault(); return true; }
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && (document.activeElement === first || !els.modal.contains(document.activeElement))) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !els.modal.contains(document.activeElement))) {
      event.preventDefault(); first.focus();
    }
    return true;
  }
  return false;
}

function showWelcome() {
  showModal(`
    <div class="eyebrow">OpenGame Game Jam #1 · Simulation & Management</div>
    <h2>${esc(t(lang, 'welcomeTitle'))}</h2>
    <p class="lede">${esc(t(lang, 'welcomeLede'))}</p>
    <div class="how-grid">
      <article class="how-card"><b>${esc(t(lang, 'howSeat'))}</b><span>${esc(t(lang, 'howSeatBody'))}</span></article>
      <article class="how-card"><b>${esc(t(lang, 'howBrew'))}</b><span>${esc(t(lang, 'howBrewBody'))}</span></article>
      <article class="how-card"><b>${esc(t(lang, 'howManage'))}</b><span>${esc(t(lang, 'howManageBody'))}</span></article>
      <article class="how-card"><b>${esc(t(lang, 'howDay'))}</b><span>${esc(t(lang, 'howDayBody'))}</span></article>
    </div>
    <p class="muted">${esc(t(lang, 'controls'))}</p>
    ${!hadSave ? `<div class="temp-row" role="group" aria-label="${esc(t(lang, 'difficulty'))}"><span class="muted" style="align-self:center">${esc(t(lang, 'difficulty'))}</span>${['relaxed','standard','hard'].map(d => `<button type="button" class="chip-btn ${pendingDifficulty === d ? 'active' : ''}" data-difficulty="${d}" aria-pressed="${pendingDifficulty === d}">${esc(t(lang, d))}</button>`).join('')}</div>` : ''}
    <div class="modal-actions">
      <button class="btn primary" id="welcome-start" type="button">${esc(hadSave ? t(lang, 'continueGame') : t(lang, 'startNew'))}</button>
      ${hadSave ? `<button class="btn" id="welcome-new" type="button">${esc(t(lang, 'newGame'))}</button>` : ''}
      <button class="btn" id="welcome-lang" type="button">${lang === 'en' ? '中文' : 'English'}</button>
    </div>`, 'welcome');
  $('#welcome-start').addEventListener('click', () => {
    // Difficulty is only applied when the game actually starts; browsing the
    // chips (or leaving) never rewrites the current game or its save.
    if (!hadSave && pendingDifficulty !== state.difficulty) {
      state = createGame(state.seed, pendingDifficulty);
      selectedPartyId = null; selectedTableId = null; brewTargetId = null; brewSignature = '';
    }
    audio.ensure(); audio.startAmbient(); prefs.seenHelp = true; savePrefs(); closeModal(); renderAll();
    if (state.phase === 'event') showEvent();
    if (state.phase === 'settlement') showSettlement();
    if (state.phase === 'finished') showEnding();
  });
  $('#welcome-new')?.addEventListener('click', () => { confirmOrigin = 'welcome'; showConfirmNew(); });
  els.modal.querySelectorAll('[data-difficulty]').forEach(btn => btn.addEventListener('click', () => {
    pendingDifficulty = btn.dataset.difficulty;
    els.modal.querySelectorAll('[data-difficulty]').forEach(chip => {
      chip.classList.toggle('active', chip.dataset.difficulty === pendingDifficulty);
      chip.setAttribute('aria-pressed', String(chip.dataset.difficulty === pendingDifficulty));
    });
  }));
  $('#welcome-lang').addEventListener('click', () => { toggleLang(); showWelcome(); });
}

function showHelp() {
  showModal(`
    <div class="eyebrow">${esc(t(lang, 'help'))}</div>
    <h2>${esc(t(lang, 'welcomeTitle'))}</h2>
    <p class="lede">${esc(t(lang, 'welcomeLede'))}</p>
    <div class="how-grid">
      <article class="how-card"><b>${esc(t(lang, 'howSeat'))}</b><span>${esc(t(lang, 'howSeatBody'))}</span></article>
      <article class="how-card"><b>${esc(t(lang, 'howBrew'))}</b><span>${esc(t(lang, 'howBrewBody'))}</span></article>
      <article class="how-card"><b>${esc(t(lang, 'howManage'))}</b><span>${esc(t(lang, 'howManageBody'))}</span></article>
      <article class="how-card"><b>${esc(t(lang, 'howDay'))}</b><span>${esc(t(lang, 'howDayBody'))}</span></article>
    </div>
    <p>${esc(t(lang, 'controls'))}</p>
    <div class="modal-actions"><button class="btn primary" id="help-close" type="button">${esc(t(lang, 'close'))}</button>
    <button class="btn danger" id="help-new" type="button">${esc(t(lang, 'newGame'))}</button></div>`, 'help');
  $('#help-close').addEventListener('click', closeModal);
  $('#help-new').addEventListener('click', () => { confirmOrigin = 'help'; showConfirmNew(); });
}

function showConfirmNew() {
  // Difficulty chips only set a pending choice; cancelling (button or Esc)
  // leaves the current game and its difficulty untouched.
  pendingDifficulty = state.difficulty || 'standard';
  showModal(`
    <div class="eyebrow">${esc(t(lang, 'newGame'))}</div>
    <h2>${esc(t(lang, 'confirm'))}</h2>
    <p class="lede">${esc(t(lang, 'confirmNew'))}</p>
    <div class="temp-row" role="group" aria-label="${esc(t(lang, 'difficulty'))}"><span class="muted" style="align-self:center">${esc(t(lang, 'difficulty'))}</span>${['relaxed','standard','hard'].map(d => `<button type="button" class="chip-btn ${pendingDifficulty === d ? 'active' : ''}" data-new-difficulty="${d}" aria-pressed="${pendingDifficulty === d}">${esc(t(lang, d))}</button>`).join('')}</div>
    <div class="modal-actions"><button class="btn danger" id="confirm-new" type="button">${esc(t(lang, 'confirm'))}</button>
    <button class="btn" id="cancel-new" type="button">${esc(t(lang, 'cancel'))}</button></div>`, 'confirm');
  $('#confirm-new').addEventListener('click', () => {
    state = createGame(Date.now() % 2147483647, pendingDifficulty);
    selectedPartyId = null; selectedTableId = null; brewTargetId = null;
    needleRunning = false; hadSave = false; brewSignature = ''; confirmOrigin = null;
    saveGame(); closeModal(); renderAll(); toast(t(lang, 'startNew'));
  });
  $('#cancel-new').addEventListener('click', () => {
    if (confirmOrigin === 'help') { confirmOrigin = null; showHelp(); }
    else if (confirmOrigin === 'welcome') { confirmOrigin = null; showWelcome(); }
    else closeModal();
  });
  els.modal.querySelectorAll('[data-new-difficulty]').forEach(btn => btn.addEventListener('click', () => {
    pendingDifficulty = btn.dataset.newDifficulty;
    els.modal.querySelectorAll('[data-new-difficulty]').forEach(chip => {
      chip.classList.toggle('active', chip.dataset.newDifficulty === pendingDifficulty);
      chip.setAttribute('aria-pressed', String(chip.dataset.newDifficulty === pendingDifficulty));
    });
  }));
}
function showEvent() {
  const event = currentEvent(state);
  if (!event) return;
  if (event.kind === 'story') audio.story(); else audio.event();
  showModal(`
    <div class="eyebrow">${esc(event.kind === 'story' ? t(lang, 'story') : t(lang, 'event'))} · ${lang === 'zh' ? `第 ${state.day} 天` : `Day ${state.day}`}</div>
    <h2>${esc(local(lang, event.title))}</h2>
    <p class="lede">${esc(local(lang, event.body))}</p>
    <div class="choice-list">${event.choices.map((choice, i) => `<button class="choice-btn" type="button" data-choice="${i}">${esc(local(lang, choice.text))}</button>`).join('')}</div>`, 'event');
  els.modal.querySelectorAll('[data-choice]').forEach(btn => btn.addEventListener('click', () => {
    const result = chooseEvent(state, Number(btn.dataset.choice));
    saveGame();
    if (result.ok) showEventResult(result.result);
    renderAll();
  }));
}

function showEventResult(result) {
  showModal(`
    <div class="eyebrow">${esc(t(lang, 'result'))}</div>
    <h2>${esc(local(lang, result))}</h2>
    <div class="modal-actions"><button class="btn primary" id="event-continue" type="button">${esc(t(lang, 'continue'))}</button></div>`, 'event-result');
  $('#event-continue').addEventListener('click', () => {
    closeModal();
    if (state.phase === 'event') showEvent();
    else if (state.phase === 'settlement') showSettlement();
    else if (state.phase === 'finished') showEnding();
    renderAll();
  });
}

function reportItem(label, value) {
  return `<div class="report-item"><label>${esc(label)}</label><strong>${esc(value)}</strong></div>`;
}
function showSettlement() {
  const today = state.today;
  audio.settle(today.cashFlow >= 0);
  // Net values stock used; cash flow is what the till actually did. Early
  // days often grow cash while net is red (starting stock is already paid
  // for), so the headline must not call that a losing day.
  const lede = today.net >= 0
    ? (lang === 'zh' ? '壶还热着，账也站得住。' : 'The kettle is still warm, and the ledger stands.')
    : today.cashFlow >= 0
      ? (lang === 'zh' ? '今天柜台是涨的。账本算的是还没补回来的库存。' : 'The till grew today. The ledger is counting stock you have yet to replace.')
      : (lang === 'zh' ? '今天亏了，但茶馆还在。看看哪一处漏了气。' : 'A losing day, but the room remains. Find where it leaked.');
  showModal(`
    <div class="eyebrow">${lang === 'zh' ? `第 ${state.day} 天` : `Day ${state.day}`}</div>
    <h2>${esc(t(lang, 'settlementTitle'))}</h2>
    <p class="lede">${lede}</p>
    <div class="report-grid">
      ${reportItem(t(lang, 'revenue'), money(today.revenue))}
      ${reportItem(t(lang, 'tips'), money(today.tips))}
      ${reportItem(t(lang, 'ingredientCost'), `−${money(today.ingredientCost)}`)}
      ${reportItem(t(lang, 'wages'), `−${money(today.wages)}`)}
      ${reportItem(t(lang, 'rent'), `−${money(today.rent)}`)}
      ${reportItem(t(lang, 'spoilage'), `−${money(today.spoilage)}`)}
      ${reportItem(t(lang, 'served'), today.served)}
      ${reportItem(t(lang, 'lost'), today.lost)}
      ${reportItem(t(lang, 'avgSatisfaction'), today.avgSatisfaction)}
      ${reportItem(t(lang, 'perfectCups'), today.perfect)}
      ${reportItem(t(lang, 'net'), money(today.net))}
      ${reportItem(t(lang, 'cashFlow'), money(today.cashFlow))}
      ${reportItem(t(lang, 'money'), money(state.money))}
    </div>
    <p class="report-note">${esc(t(lang, 'ingredientNote'))}</p>
    <h3>${esc(t(lang, 'dailyReview'))}</h3><div class="choice-list">${(today.review || []).map(line => `<div class="choice-btn">${esc(local(lang, line))}</div>`).join('')}</div>
    <div class="modal-actions"><button class="btn primary" id="settlement-next" type="button">${esc(t(lang, 'nextDay'))}</button></div>`, 'settlement');
  $('#settlement-next').addEventListener('click', () => {
    nextDay(state); selectedPartyId = null; selectedTableId = null; closeModal(); saveGame(); renderAll();
  });
}

function showEnding() {
  const ending = state.ending;
  audio.ending();
  showModal(`
    <div class="eyebrow">${esc(t(lang, 'finishedTitle'))}</div>
    <h2>${esc(local(lang, ending.title))}</h2>
    <p class="lede">${esc(local(lang, ending.body))}</p>
    <div class="report-grid">
      ${reportItem(t(lang, 'finalScore'), `${ending.score} / 100`)}
      ${reportItem(t(lang, 'money'), money(state.money))}
      ${reportItem(t(lang, 'reputation'), Math.round(state.reputation))}
      ${reportItem(t(lang, 'culture'), Math.round(state.culture))}
      ${reportItem(t(lang, 'harmony'), Math.round(state.harmony))}
      ${reportItem(t(lang, 'served'), state.stats.served)}
      ${reportItem(t(lang, 'perfectCups'), state.stats.perfect)}
      ${reportItem(t(lang, 'storyArcs'), `${state.storyDone.length} / ${Object.keys(STORIES).length}`)}
    </div>
    <div class="modal-actions"><button class="btn primary" id="ending-again" type="button">${esc(t(lang, 'playAgain'))}</button>
    <button class="btn" id="ending-look" type="button">${esc(t(lang, 'keepLooking'))}</button></div>`, 'ending');
  $('#ending-again').addEventListener('click', () => { confirmOrigin = null; showConfirmNew(); });
  $('#ending-look').addEventListener('click', closeModal);
}

function afterPhaseChange() {
  if (state.phase === lastPhase) return;
  lastPhase = state.phase;
  if (state.phase === 'event') showEvent();
  else if (state.phase === 'settlement') showSettlement();
  else if (state.phase === 'finished') showEnding();
}

function renderAll() {
  ensureSelection();
  withFocusPreserved(() => {
    renderHeader();
    renderBanner();
    renderBrew();
    renderPanel();
  });
}

function toggleLang() {
  lang = lang === 'en' ? 'zh' : 'en';
  savePrefs();
  renderAll();
  if (modal === 'welcome') showWelcome();
  else if (modal === 'help') showHelp();
  else if (modal === 'confirm') showConfirmNew();
  else if (modal === 'event') showEvent();
  else if (modal === 'settlement') showSettlement();
  else if (modal === 'ending') showEnding();
}

document.querySelectorAll('.tab').forEach(tab => tab.addEventListener('click', () => {
  activeTab = tab.dataset.tab; audio.click(); renderHeader(); renderPanel();
}));
els.pause.addEventListener('click', () => {
  state.paused = !state.paused;
  // Freeze the brew needle while paused; resume from the same position.
  if (needleRunning) {
    if (state.paused) needlePausedAt = performance.now();
    else if (needlePausedAt) { needleStarted += performance.now() - needlePausedAt; needlePausedAt = 0; }
  }
  toast(state.paused ? t(lang, 'paused') : t(lang, 'resumed'));
  renderHeader(); renderBrew();
});
els.speed.addEventListener('click', () => {
  state.speed = state.speed === 1 ? 2 : state.speed === 2 ? 4 : 1;
  toast(`${t(lang, 'speed')} ${state.speed}×`); renderHeader();
});
els.sound.addEventListener('click', () => {
  audio.setEnabled(!audio.enabled);
  if (audio.enabled) { audio.ensure(); audio.startAmbient(); }
  savePrefs(); toast(audio.enabled ? t(lang, 'soundOn') : t(lang, 'soundOff')); renderHeader();
});
els.lang.addEventListener('click', toggleLang);
$('#save-btn').addEventListener('click', () => saveGame(true));
$('#help-btn').addEventListener('click', showHelp);
els.canvas.addEventListener('click', event => {
  const tableId = tableAtPoint(els.canvas, event.clientX, event.clientY);
  if (tableId) chooseTable(tableId);
});

function brewAction() {
  if (modal || state.phase !== 'service') return;
  const party = selectedParty();
  if (party?.status === 'drinking' && party.refillRequested) doRefill();
  else if (brewTarget() || needleRunning) toggleBrew();
  else if (refillParties().length) doRefill();
}

window.addEventListener('keydown', event => {
  if (handleModalKeydown(event)) return;
  if (modal) return; // no background shortcuts behind a dialog
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const target = event.target;
  if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
  if (event.repeat && event.code !== 'Space') return;

  if (event.code === 'Space') {
    // Space activates a focused button natively; only use it as the brew
    // shortcut when focus is not on a control.
    if (document.activeElement?.closest?.('button')) return;
    event.preventDefault();
    brewAction();
    return;
  }
  // Digit shortcuts use event.code: with Shift held, event.key is '!' etc.,
  // which previously broke Shift+1–8 table selection entirely.
  const digit = /^(?:Digit|Numpad)([1-8])$/.exec(event.code);
  if (digit) {
    const index = Number(digit[1]) - 1;
    if (event.shiftKey) {
      const table = state.tables[index];
      if (table) chooseTable(table.id);
    } else {
      const party = [...waitingSorted(), ...ordersSorted()][index];
      if (party) {
        selectedPartyId = party.id;
        if (party.tableId) selectedTableId = party.tableId;
        audio.click(); renderAll();
      }
    }
    return;
  }
  switch (event.code) {
    case 'KeyB': brewAction(); break;
    case 'KeyP': els.pause.click(); break;
    case 'KeyF': els.speed.click(); break;
    case 'KeyS': saveGame(true); break;
    case 'KeyL': toggleLang(); break;
    default: break;
  }
});

// While the pointer is down inside the UI, defer panel/brew rebuilds so a
// timed re-render cannot replace the element between mousedown and mouseup
// and swallow the click.
document.addEventListener('pointerdown', () => { pointerDownInUI = true; }, true);
document.addEventListener('pointerup', () => { pointerDownInUI = false; }, true);
document.addEventListener('pointercancel', () => { pointerDownInUI = false; }, true);

function animationLoop(now) {
  const time = reducedMotion ? 0 : now;
  drawScene(els.canvas, state, time, selectedPartyId, selectedTableId);
  if (needleRunning && !state.paused) {
    const elapsed = (now - needleStarted) / 1500;
    const cycle = elapsed % 2;
    needleValue = cycle <= 1 ? cycle * 100 : (2 - cycle) * 100;
    const needle = $('#brew-needle');
    if (needle) needle.style.left = `${needleValue}%`;
  }
  requestAnimationFrame(animationLoop);
}

setInterval(() => {
  if (state.phase === 'service' && !state.paused && !modal) {
    tick(state, state.speed);
    tickCount++;
    ensureSelection();
    // Ambient feedback, only once the player has enabled audio by acting.
    if (audio.ctx && audio.enabled) {
      const waitingNow = waitingParties().length;
      if (prevWaiting === 0 && waitingNow > 0) audio.doorBell();
      prevWaiting = waitingNow;
      if (state.stats.lost > prevLost) audio.lostGuest();
      prevLost = state.stats.lost;
    }
    // If the locked brew target walked out mid-pour, cancel the needle.
    if (needleRunning && partyById(state, brewTargetId)?.status !== 'seated') {
      needleRunning = false; brewTargetId = null; brewSignature = '';
      toast(t(lang, 'noOrders'));
    }
    renderHeader();
    renderBanner();
    if (!pointerDownInUI) {
      withFocusPreserved(() => {
        // Panel rebuilds are the priciest DOM work; once a second is plenty
        // for patience bars, while header/banner/brew stay on the fast tick.
        if (tickCount % 4 === 0) renderPanel();
        if (!needleRunning) renderBrew();
      });
    }
    if (tickCount % 20 === 0) saveGame();
    if (state.newAchievements.length) {
      const id = state.newAchievements.shift();
      const achievement = ACHIEVEMENTS.find(a => a.id === id);
      if (achievement) { audio.achievement(); toast(`${t(lang, 'achievementUnlocked')}: ${local(lang, achievement.name)}`); }
    }
    afterPhaseChange();
  }
}, 250);

window.addEventListener('beforeunload', () => saveGame());
window.addEventListener('resize', () => drawScene(els.canvas, state, performance.now(), selectedPartyId, selectedTableId));

renderAll();
requestAnimationFrame(animationLoop);
if (params.has('bench')) {
  const started = performance.now();
  openDoors(state);
  let guard = 0;
  while (state.phase === 'service' && guard++ < 900) {
    waitingParties().forEach(p => { const table = bestTableFor(state, p); if (table) seatParty(state, p.id, table.id); });
    seatedParties().forEach(p => { const tea = teaById(p.teaId); serveParty(state, p.id, (tea.ideal[0] + tea.ideal[1]) / 2, tea.temp); });
    tick(state, 1);
  }
  document.body.dataset.bench = JSON.stringify({ ms: Math.round(performance.now() - started), phase: state.phase, served: state.today?.served || 0, revenue: state.today?.revenue || 0 });
  renderAll();
} else if (params.has('demo')) {
  openDoors(state);
  for (let i = 0; i < 95; i++) {
    waitingParties().forEach(p => { const table = bestTableFor(state, p); if (table) seatParty(state, p.id, table.id); });
    seatedParties().slice(0, 2).forEach(p => { const tea = teaById(p.teaId); serveParty(state, p.id, (tea.ideal[0] + tea.ideal[1]) / 2, tea.temp); });
    tick(state, 1);
  }
  renderAll();
} else {
  showWelcome();
}

// Test/debug hook: only present when a debug parameter is in the URL, so the
// published game exposes no cheat surface.
if (testHook) {
  window.__gaiwan = {
    get state() { return state; },
    get selectedPartyId() { return selectedPartyId; },
    get selectedTableId() { return selectedTableId; },
    get brewPartyId() { return brewTarget()?.id || null; },
    openDoors: () => { openDoors(state); renderAll(); },
    tick: minutes => { tick(state, minutes); ensureSelection(); renderAll(); afterPhaseChange(); },
    seatBest: () => {
      waitingParties().forEach(p => { const table = bestTableFor(state, p); if (table) seatParty(state, p.id, table.id); });
      renderAll();
    },
    serveAll: () => {
      seatedParties().forEach(p => { const tea = teaById(p.teaId); serveParty(state, p.id, (tea.ideal[0] + tea.ideal[1]) / 2, tea.temp); });
      renderAll();
    },
    score: () => finalScore(state)
  };
}

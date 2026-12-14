#!/usr/bin/env node
// Balance simulation: 20 seeds x strategy matrix over full 28-day runs.
// Not shipped in the submission zip (package.py only includes src/*.js).
// Usage: node scripts/balance-sim.mjs [seeds]
import {
  createGame, openDoors, tick, seatParty, bestTableFor, serveParty, refillParty,
  buyStock, hireStaff, trainStaff, buyUpgrade, chooseEvent, currentEvent,
  nextDay, finalScore
} from '../src/engine.js';
import { TEAS, SNACKS } from '../src/data.js';

// Deterministic per-run jitter so needle error is reproducible.
function jitter(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STRATEGIES = {
  perfect:   { needleErr: 0,  wrongTemp: 0,    seat: 'best' },
  normal:    { needleErr: 18, wrongTemp: 0,    seat: 'best' },
  beginner:  { needleErr: 26, wrongTemp: 0.3, seat: 'first' },
  upgrade:   { needleErr: 18, wrongTemp: 0,    seat: 'best', upgrades: ['kettle', 'plants', 'calligraphy', 'lanterns', 'cellar', 'awning', 'bambooChairs', 'stage'] },
  addTable:  { needleErr: 18, wrongTemp: 0,    seat: 'best', upgrades: ['bambooTable', 'galleryTable'], hire: ['server', 'host'] },
  priceUp15: { needleErr: 18, wrongTemp: 0,    seat: 'best', priceScale: 1.15 },
  lowPrice:  { needleErr: 18, wrongTemp: 0,    seat: 'best', priceScale: 0.8 },
  singleSku: { needleErr: 18, wrongTemp: 0,    seat: 'best', singleSku: true },
  badBrew:   { needleErr: 45, wrongTemp: 0.6,  seat: 'best' },
  maxPrice:  { needleErr: 18, wrongTemp: 0,    seat: 'best', priceScale: 1.75 }
};

function restock(state, strat) {
  for (const item of [...TEAS, ...SNACKS]) {
    if (state.day < item.unlock) continue;
    if (strat.singleSku && !['jasmine', 'seeds'].includes(item.id)) continue;
    while (state.stock[item.id] < 30 && state.money > 700) {
      if (!buyStock(state, item.id, 1).ok) break;
    }
  }
}

function manage(state, strat) {
  if (strat.priceScale && state.day === 1) {
    for (const item of [...TEAS, ...SNACKS]) {
      const cap = Math.ceil(item.price * 1.75);
      const floor = Math.ceil(item.price * 0.65);
      state.prices[item.id] = Math.max(floor, Math.min(cap, Math.round(item.price * strat.priceScale)));
    }
  }
  restock(state, strat);
  const RESERVE = 1600;
  for (const id of strat.upgrades || []) {
    if (!state.upgrades.includes(id) && state.money > RESERVE + 900) buyUpgrade(state, id);
  }
  for (const id of strat.hire || []) {
    if (state.money > RESERVE + 700) hireStaff(state, id);
  }
  if (strat.upgrades && state.day >= 10 && state.money > RESERVE + 1200) {
    hireStaff(state, 'brewer');
    trainStaff(state, 'server');
  }
}

function chooseSensible(state) {
  const event = currentEvent(state);
  if (!event) return;
  let best = 0, bestValue = -Infinity;
  event.choices.forEach((choice, i) => {
    const e = choice.effects || {};
    const value = (e.money || 0) / 90 + (e.reputation || 0) + (e.culture || 0) + (e.harmony || 0);
    if (value > bestValue) { bestValue = value; best = i; }
  });
  chooseEvent(state, best);
}

function runGame(seed, strat) {
  const rand = jitter(seed * 7919 + 13);
  const state = createGame(seed);
  for (let day = 1; day <= 28; day++) {
    manage(state, strat);
    openDoors(state);
    let guard = 0;
    while (state.phase === 'service' && guard++ < 1200) {
      for (const party of state.parties.filter(p => p.status === 'waiting')) {
        const table = strat.seat === 'first'
          ? state.tables.find(t => !t.partyId && t.capacity >= party.size)
          : bestTableFor(state, party);
        if (table) seatParty(state, party.id, table.id);
      }
      for (const party of state.parties.filter(p => p.status === 'drinking' && p.refillRequested)) {
        refillParty(state, party.id);
      }
      for (const party of state.parties.filter(p => p.status === 'seated')) {
        const tea = TEAS.find(t => t.id === party.teaId);
        const centre = (tea.ideal[0] + tea.ideal[1]) / 2;
        const needle = centre + (rand() * 2 - 1) * strat.needleErr;
        const temps = ['cool', 'warm', 'boiling'].filter(t => t !== tea.temp);
        const temp = rand() < strat.wrongTemp ? temps[Math.floor(rand() * temps.length)] : tea.temp;
        serveParty(state, party.id, needle, temp);
      }
      tick(state, 1);
    }
    let eventGuard = 0;
    while (state.phase === 'event' && eventGuard++ < 10) chooseSensible(state);
    if (state.phase === 'finished') break;
    if (day < 28) nextDay(state);
  }
  return {
    score: finalScore(state),
    money: Math.round(state.money),
    reputation: Math.round(state.reputation),
    culture: Math.round(state.culture),
    harmony: Math.round(state.harmony),
    served: state.stats.served,
    lost: state.stats.lost,
    ending: state.ending?.id || state.phase
  };
}

const seedCount = Number(process.argv[2] || 20);
const seeds = Array.from({ length: seedCount }, (_, i) => 1000 + i * 137);
console.log(`Balance sim: ${seedCount} seeds x ${Object.keys(STRATEGIES).length} strategies (28-day runs)`);
console.log('strategy    score  money   rep  cul  har  served lost  endings');
for (const [name, strat] of Object.entries(STRATEGIES)) {
  const runs = seeds.map(seed => runGame(seed, strat));
  const mean = key => runs.reduce((sum, r) => sum + r[key], 0) / runs.length;
  const endings = {};
  runs.forEach(r => { endings[r.ending] = (endings[r.ending] || 0) + 1; });
  console.log(
    `${name.padEnd(11)} ${mean('score').toFixed(1).padStart(5)} ${String(Math.round(mean('money'))).padStart(6)} ` +
    `${mean('reputation').toFixed(0).padStart(4)} ${mean('culture').toFixed(0).padStart(4)} ${mean('harmony').toFixed(0).padStart(4)} ` +
    `${mean('served').toFixed(0).padStart(6)} ${mean('lost').toFixed(0).padStart(4)}  ` +
    Object.entries(endings).map(([k, v]) => `${k}:${v}`).join(' ')
  );
}

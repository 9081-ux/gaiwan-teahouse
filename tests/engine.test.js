import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createGame, openDoors, tick, seatParty, bestTableFor, serveParty, scoreBrew,
  buyStock, setPrice, hireStaff, trainStaff, buyUpgrade, chooseEvent,
  currentEvent, nextDay, refillParty, serialize, deserialize, finalScore, storyProgress
} from '../src/engine.js';
import { TEAS, SNACKS } from '../src/data.js';

function restock(state) {
  for (const item of [...TEAS, ...SNACKS]) {
    if (state.day >= item.unlock && state.stock[item.id] < 24 && state.money > 260) buyStock(state, item.id, 2);
  }
}

function playDay(state, qualityNeedle = 58) {
  assert.equal(state.phase, 'setup');
  restock(state);
  assert.equal(openDoors(state).ok, true);
  let guard = 0;
  while (state.phase === 'service' && guard++ < 900) {
    for (const party of state.parties.filter(p => p.status === 'waiting')) {
      const table = bestTableFor(state, party);
      if (table) seatParty(state, party.id, table.id);
    }
    for (const party of state.parties.filter(p => p.status === 'drinking' && p.refillRequested)) refillParty(state, party.id);
    for (const party of state.parties.filter(p => p.status === 'seated')) {
      const tea = TEAS.find(t => t.id === party.teaId);
      const centre = (tea.ideal[0] + tea.ideal[1]) / 2;
      serveParty(state, party.id, centre, tea.temp);
    }
    tick(state, 1);
  }
  assert.ok(guard < 900, 'day should finish');
  let eventGuard = 0;
  while (state.phase === 'event' && eventGuard++ < 10) {
    assert.ok(currentEvent(state));
    assert.equal(chooseEvent(state, 0).ok, true);
  }
  assert.ok(['settlement', 'finished'].includes(state.phase));
  return state.today;
}

test('new game starts in setup with a complete teahouse state', () => {
  const s = createGame(42);
  assert.equal(s.day, 1);
  assert.equal(s.phase, 'setup');
  assert.equal(s.tables.length, 6);
  assert.ok(s.money > 0);
  assert.ok(s.weather);
});

test('brew scoring rewards the ideal window and correct temperature', () => {
  const s = createGame(42);
  const tea = TEAS.find(t => t.id === 'biluochun');
  const centre = (tea.ideal[0] + tea.ideal[1]) / 2;
  assert.ok(scoreBrew(s, tea.id, centre, 'cool') >= 92);
  assert.ok(scoreBrew(s, tea.id, centre, 'boiling') < scoreBrew(s, tea.id, centre, 'cool') - 15);
  assert.ok(scoreBrew(s, tea.id, 0, 'cool') < 55);
});

test('a full operating day can be seated, served and settled', () => {
  const s = createGame(20261214);
  const today = playDay(s);
  assert.ok(today.served > 0, `expected served guests, got ${today.served}`);
  assert.ok(today.revenue > 0);
  assert.equal(s.stats.days.length, 1);
  assert.equal(nextDay(s).ok, true);
  assert.equal(s.day, 2);
  assert.equal(s.phase, 'setup');
});

test('management systems enforce money, locks and caps', () => {
  const s = createGame(7);
  assert.equal(buyStock(s, 'reserve').ok, false); // locked on day 1
  const before = s.stock.jasmine;
  assert.equal(buyStock(s, 'jasmine').ok, true);
  assert.equal(s.stock.jasmine, before + 12);
  assert.ok(setPrice(s, 'jasmine', 100).price <= Math.ceil(16 * 1.75));
  assert.equal(hireStaff(s, 'brewer').ok, true);
  assert.equal(trainStaff(s, 'brewer').ok, true);
  s.money = 5000;
  assert.equal(buyUpgrade(s, 'bambooTable').ok, true);
  assert.equal(s.tables.length, 7);
  assert.equal(buyUpgrade(s, 'bambooTable').ok, false);
});

test('save round-trip preserves progress and rejects corrupt saves', () => {
  const s = createGame(99);
  playDay(s);
  nextDay(s);
  s.money = 1234;
  const restored = deserialize(serialize(s));
  assert.equal(restored.day, 2);
  assert.equal(restored.money, 1234);
  assert.equal(restored.stats.served, s.stats.served);
  assert.throws(() => deserialize('{"version":999}'));
});

test('a competent 28-day run reaches an ending without soft-locking', () => {
  const s = createGame(20261214);
  s.money = 2600;
  for (let day = 1; day <= 28; day++) {
    if (day === 3 && s.money > 1900) buyUpgrade(s, 'plants');
    if (day === 6 && s.money > 2300) hireStaff(s, 'brewer');
    if (day === 9 && s.money > 2800) buyUpgrade(s, 'bambooTable');
    if (day === 13 && s.money > 2400) hireStaff(s, 'host');
    if (day === 17 && s.money > 3200) buyUpgrade(s, 'calligraphy');
    const today = playDay(s);
    assert.ok(today.served > 0, `day ${day} served nobody`);
    if (day < 28) assert.equal(nextDay(s).ok, true);
  }
  assert.equal(s.phase, 'finished');
  assert.ok(s.ending);
  assert.ok(finalScore(s) > 0);
  assert.equal(storyProgress(s).reduce((n, x) => n + x.done, 0), 16);
  console.log(JSON.stringify({
    money: s.money, reputation: Math.round(s.reputation), culture: Math.round(s.culture),
    harmony: Math.round(s.harmony), served: s.stats.served, lost: s.stats.lost,
    perfect: s.stats.perfect, score: finalScore(s), ending: s.ending.id
  }));
});

test('different seeds create different but valid opening days', () => {
  const results = [1, 2, 3, 4, 5].map(seed => {
    const s = createGame(seed);
    const today = playDay(s);
    return { seed, served: today.served, revenue: today.revenue, net: today.net };
  });
  assert.ok(results.every(r => r.served > 0 && r.revenue > 0));
  assert.ok(new Set(results.map(r => r.revenue)).size > 1);
  console.log(results);
});


test('refills, difficulty, daily review and achievements are wired into the loop', () => {
  const relaxed = createGame(123, 'relaxed');
  const hard = createGame(123, 'hard');
  assert.ok(relaxed.money > hard.money);
  assert.ok(relaxed.today.rent < hard.today.rent);
  const s = createGame(20261214);
  const today = playDay(s);
  assert.ok(Array.isArray(today.review) && today.review.length > 0);
  assert.ok(s.achievements.includes('firstPerfect'));
});

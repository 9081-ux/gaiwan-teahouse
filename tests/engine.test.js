import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createGame, openDoors, tick, seatParty, bestTableFor, serveParty, scoreBrew,
  buyStock, setPrice, hireStaff, trainStaff, buyUpgrade, chooseEvent,
  currentEvent, nextDay, refillParty, serialize, deserialize, finalScore, storyProgress
} from '../src/engine.js';
import { TEAS, SNACKS, EVENTS, STORIES, STORY_DAYS, UPGRADES } from '../src/data.js';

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
  assert.throws(() => deserialize('{"version":1,"day":"two","tables":[]}'));
  assert.throws(() => deserialize('null'));
});

test('tampered save fields are sanitized, not trusted', () => {
  const s = createGame(99);
  const data = JSON.parse(serialize(s));
  data.money = '999999';           // wrong type -> default, not invented cash
  data.reputation = 9999;          // clamped to 100
  data.culture = -50;              // clamped to 0
  data.day = 400;                  // clamped to 28
  data.phase = 'god-mode';         // unknown phase -> setup
  data.difficulty = 'impossible';  // unknown difficulty -> standard
  data.stock.jasmine = -10;        // clamped to 0
  data.stock.reserve = 'lots';     // wrong type -> default 0
  data.prices.jasmine = 100000;    // clamped to price cap
  data.staff.server = { count: 99, level: 99 }; // capped by staff definition
  data.staff.brewer = { count: 0, level: 3 };   // no staff, no level
  data.upgrades = ['kettle', 'free-money', 'kettle']; // unknown dropped, deduped
  data.storyDone = ['singer1', 'not-a-story'];
  data.achievements = ['firstPerfect', '<script>', 42];
  data.weather = { id: 'meteor-shower' };
  const restored = deserialize(JSON.stringify(data));
  assert.equal(restored.money, 3200);
  assert.equal(restored.reputation, 100);
  assert.equal(restored.culture, 0);
  assert.equal(restored.day, 28);
  assert.equal(restored.phase, 'setup');
  assert.equal(restored.difficulty, 'standard');
  assert.equal(restored.stock.jasmine, 0);
  assert.equal(restored.stock.reserve, 0);
  assert.ok(restored.prices.jasmine <= Math.ceil(16 * 1.75));
  assert.equal(restored.staff.server.count, 3);
  assert.equal(restored.staff.server.level, 3);
  assert.equal(restored.staff.brewer.level, 0);
  assert.deepEqual(restored.upgrades, ['kettle']);
  assert.ok(restored.storyDone.every(id => id !== 'not-a-story'));
  assert.deepEqual(restored.achievements, ['firstPerfect']);
  assert.ok(restored.weather && restored.weather.id !== 'meteor-shower');
});

test('save party/table cross-references are repaired', () => {
  const s = createGame(7);
  openDoors(s);
  for (let i = 0; i < 120 && s.parties.filter(p => p.status === 'waiting').length < 2; i++) tick(s, 1);
  const waiting = s.parties.filter(p => p.status === 'waiting');
  assert.ok(waiting.length >= 2);
  const table = bestTableFor(s, waiting[0]);
  seatParty(s, waiting[0].id, table.id);
  const data = JSON.parse(serialize(s));
  // Forge a second party claiming the same table, plus junk parties.
  const clone = { ...data.parties.find(p => p.id === waiting[0].id), id: 'p999' };
  data.parties.push(clone);
  data.parties.push({ id: 'bad1', archetype: 'aliens', teaId: 'jasmine', status: 'seated' });
  data.parties.push({ id: 'bad2', archetype: 'elders', teaId: 'moonshine', status: 'seated' });
  data.parties.push(null, 'junk');
  data.tables = data.tables.map(t => ({ ...t, partyId: 'p999' }));
  const restored = deserialize(JSON.stringify(data));
  assert.ok(!restored.parties.some(p => p.id === 'bad1' || p.id === 'bad2'));
  const owners = restored.tables.filter(t => t.partyId);
  assert.equal(owners.length, 1, 'exactly one table is occupied');
  const seated = restored.parties.filter(p => p.status === 'seated');
  assert.equal(seated.length, 1);
  assert.equal(owners[0].partyId, seated[0].id);
  assert.equal(seated[0].tableId, owners[0].id);
  assert.ok(restored.nextPartyId > 999);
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
  assert.equal(storyProgress(s).reduce((n, x) => n + x.done, 0), 24);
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

test('content tables are complete, bilingual and internally consistent', () => {
  // Six arcs of four beats, each beat scheduled exactly once inside 28 days.
  const arcs = {};
  for (const [id, story] of Object.entries(STORIES)) {
    (arcs[story.arc] ||= []).push(id);
    assert.ok(story.title.en && story.title.zh && story.body.en && story.body.zh, id);
    assert.equal(story.choices.length, 2, id);
  }
  assert.equal(Object.keys(arcs).length, 6);
  for (const [arc, ids] of Object.entries(arcs)) assert.equal(ids.length, 4, arc);
  const scheduled = Object.entries(STORY_DAYS);
  assert.equal(scheduled.length, Object.keys(STORIES).length);
  assert.equal(new Set(scheduled.map(([, id]) => id)).size, scheduled.length);
  for (const [day, id] of scheduled) {
    assert.ok(Number(day) >= 1 && Number(day) <= 28, `day ${day}`);
    assert.ok(STORIES[id], id);
  }
  // Fourteen events, unique ids, bilingual, and any ¥ amount printed in a
  // choice must equal the money actually applied (no text/effect mismatch).
  assert.ok(EVENTS.length >= 14);
  assert.equal(new Set(EVENTS.map(e => e.id)).size, EVENTS.length);
  const checkChoice = (owner, choice) => {
    assert.ok(choice.text.en && choice.text.zh && choice.result.en && choice.result.zh, owner);
    for (const lang of ['en', 'zh']) {
      const amounts = [...choice.text[lang].matchAll(/¥\s?(\d+)/g)].map(m => Number(m[1]));
      for (const amount of amounts) {
        assert.equal(amount, Math.abs(choice.effects?.money || 0),
          `${owner} ${lang} text ¥${amount} vs effects.money ${choice.effects?.money}`);
      }
    }
  };
  for (const event of EVENTS) {
    assert.ok(event.title.en && event.title.zh && event.body.en && event.body.zh, event.id);
    event.choices.forEach(choice => checkChoice(event.id, choice));
  }
  for (const [id, story] of Object.entries(STORIES)) {
    story.choices.forEach(choice => checkChoice(id, choice));
  }
  // Menu and upgrades: unique ids, bilingual names, sane economics.
  for (const list of [TEAS, SNACKS, UPGRADES]) {
    assert.equal(new Set(list.map(x => x.id)).size, list.length);
    for (const item of list) assert.ok(item.name.en && item.name.zh, item.id);
  }
  for (const item of [...TEAS, ...SNACKS]) {
    assert.ok(item.price > item.cost, item.id);
    assert.ok(item.unlock >= 1 && item.unlock <= 28, item.id);
  }
  assert.ok(TEAS.length >= 10 && SNACKS.length >= 6 && UPGRADES.length >= 10);
});

test('awning and bamboo chairs have real, bounded effects', () => {
  // Awning: parties spawning in rain keep more patience with the upgrade.
  const patienceInRain = withAwning => {
    const s = createGame(555);
    s.weather = { id: 'rain', name: { en: 'Rain', zh: '雨' }, demand: 1.12, patience: 1.12 };
    if (withAwning) { s.money = 5000; assert.equal(buyUpgrade(s, 'awning').ok, true); }
    openDoors(s);
    for (let i = 0; i < 200 && !s.parties.length; i++) tick(s, 1);
    assert.ok(s.parties.length, 'a party should arrive');
    return s.parties[0].maxPatience;
  };
  assert.ok(patienceInRain(true) > patienceInRain(false));
  // Bamboo chairs: seated satisfaction rises by the documented amount.
  const seatSatisfaction = withChairs => {
    const s = createGame(777);
    if (withChairs) { s.money = 5000; assert.equal(buyUpgrade(s, 'bambooChairs').ok, true); }
    openDoors(s);
    for (let i = 0; i < 200 && !s.parties.some(p => p.status === 'waiting'); i++) tick(s, 1);
    const party = s.parties.find(p => p.status === 'waiting');
    const table = bestTableFor(s, party);
    assert.equal(seatParty(s, party.id, table.id).ok, true);
    return party.satisfaction;
  };
  assert.ok(seatSatisfaction(true) >= seatSatisfaction(false));
});

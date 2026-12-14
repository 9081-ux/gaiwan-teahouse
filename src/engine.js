import { TEAS, SNACKS, TABLE_LAYOUT, ARCHETYPES, STAFF, UPGRADES, WEATHERS, EVENTS, STORIES, STORY_DAYS, ENDINGS } from './data.js';

export const SAVE_VERSION = 1;
export const DAY_START = 9 * 60;
export const LAST_ARRIVAL = 16 * 60 + 30;
export const DAY_END = 18 * 60;
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const round2 = v => Math.round(v * 100) / 100;

function nextRandom(state) {
  state.rng = (state.rng + 0x6D2B79F5) >>> 0;
  let t = state.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const rand = (state, min, max) => min + nextRandom(state) * (max - min);
const randInt = (state, min, max) => Math.floor(rand(state, min, max + 1));
const pick = (state, arr) => arr[Math.floor(nextRandom(state) * arr.length) % arr.length];

export function teaById(id) { return TEAS.find(t => t.id === id); }
export function snackById(id) { return SNACKS.find(s => s.id === id); }
export function tableById(state, id) { return state.tables.find(t => t.id === id); }
export function partyById(state, id) { return state.parties.find(p => p.id === id); }
export function unlockedTeas(state) { return TEAS.filter(t => state.day >= t.unlock); }
export function unlockedSnacks(state) { return SNACKS.filter(s => state.day >= s.unlock); }
export function staffCount(state, id) { return state.staff[id]?.count || 0; }
export function staffLevel(state, id) { return state.staff[id]?.level || 0; }

function log(state, en, zh, kind = 'info') {
  state.journal.unshift({ day: state.day, minute: state.minute, kind, text: { en, zh } });
  state.journal = state.journal.slice(0, 80);
}

function dailyWeather(state) {
  if ([7, 14, 21, 28].includes(state.day)) return WEATHERS.find(w => w.id === 'festival');
  return pick(state, WEATHERS.slice(0, 4));
}

export function createGame(seed = 20261214, difficulty = 'standard') {
  const state = {
    version: SAVE_VERSION,
    seed,
    difficulty,
    rng: seed >>> 0,
    day: 1,
    phase: 'setup', // setup | service | event | settlement | finished
    minute: DAY_START,
    speed: 1,
    paused: false,
    money: difficulty === 'relaxed' ? 4000 : difficulty === 'hard' ? 2400 : 3200,
    reputation: difficulty === 'hard' ? 36 : 42,
    culture: 18,
    harmony: 55,
    prices: Object.fromEntries([...TEAS, ...SNACKS].map(x => [x.id, x.price])),
    stock: {
      jasmine: 42, maofeng: 30, biluochun: 22, puer: 26, oolong: 0, white: 0, darktea: 0, red: 0, reserve: 0, zhuyeqing: 0,
      seeds: 36, peanuts: 28, cake: 0, lianggao: 0, dumpling: 0, dohua: 0
    },
    staff: {
      server: { count: 1, level: 1 },
      brewer: { count: 0, level: 0 },
      host: { count: 0, level: 0 }
    },
    upgrades: [],
    tables: TABLE_LAYOUT.filter(t => !t.upgrade).map(t => ({ ...t, partyId: null })),
    parties: [],
    nextPartyId: 1,
    nextArrival: DAY_START + 4,
    weather: null,
    pendingEvent: null,
    eventQueue: [],
    flags: {},
    storyDone: [],
    stats: { served: 0, lost: 0, perfect: 0, revenue: 0, tips: 0, days: [] },
    today: null,
    journal: [],
    ending: null,
    achievements: [],
    newAchievements: [],
    tutorialStep: 0,
    lastEventId: null,
    lastAutoRefill: 0
  };
  beginDay(state, true);
  log(state, 'You unlock the old teahouse. Dust, bamboo, and somebody’s forgotten chess piece.', '你打开旧茶馆的门。灰尘、竹椅，还有一枚被人遗忘的棋子。', 'story');
  return state;
}

function freshToday(state) {
  return {
    revenue: 0, tips: 0, ingredientCost: 0, served: 0, lost: 0, perfect: 0,
    satisfactionTotal: 0, satisfactionCount: 0, wages: 0, rent: state.difficulty === 'hard' ? 680 : state.difficulty === 'relaxed' ? 440 : 520, spoilage: 0,
    eventEffects: []
  };
}

export function beginDay(state, first = false) {
  state.phase = 'setup';
  state.minute = DAY_START;
  state.parties = [];
  state.tables.forEach(t => { t.partyId = null; });
  state.weather = dailyWeather(state);
  state.today = freshToday(state);
  state.nextArrival = DAY_START + 3;
  state.pendingEvent = null;
  state.eventQueue = [];
  const storyId = STORY_DAYS[state.day];
  if (storyId && !state.storyDone.includes(storyId)) state.eventQueue.push({ kind: 'story', id: storyId });
  if (!first && state.day > 1 && nextRandom(state) < 0.72) {
    const pool = EVENTS.filter(e => e.id !== state.lastEventId);
    const event = pick(state, pool.length ? pool : EVENTS);
    state.lastEventId = event.id;
    state.eventQueue.push({ kind: 'event', id: event.id });
  }
  return state;
}

export function openDoors(state) {
  if (state.phase !== 'setup') return { ok: false, reason: 'not-setup' };
  state.phase = 'service';
  state.paused = false;
  log(state, `Day ${state.day}: the kettle is on. ${state.weather.name.en}.`, `第 ${state.day} 天：水烧上了。${state.weather.name.zh}。`);
  return { ok: true };
}

export function stockedTeaKinds(state) {
  return unlockedTeas(state).filter(t => state.stock[t.id] >= 2).length;
}
export function averagePriceRatio(state) {
  const items = [...unlockedTeas(state), ...unlockedSnacks(state)];
  return items.reduce((sum, item) => sum + state.prices[item.id] / item.price, 0) / Math.max(1, items.length);
}
function demandMultiplier(state) {
  const rep = 0.68 + state.reputation / 95;
  const lantern = state.upgrades.includes('lanterns') && state.minute > 15 * 60 ? 1.22 : 1;
  const difficultyDemand = state.difficulty === 'relaxed' ? 0.92 : state.difficulty === 'hard' ? 1.12 : 1;
  const variety = clamp(0.55 + stockedTeaKinds(state) * 0.08, 0.55, 1.16);
  const priceDemand = clamp(1.02 - (averagePriceRatio(state) - 1) * 0.9, 0.48, 1.22);
  const host = 1 + staffCount(state, 'host') * 0.07;
  const stage = state.upgrades.includes('stage') ? 1.05 : 1;
  const culturePull = 1 + Math.max(0, state.culture - 45) * 0.0015;
  return clamp(rep * state.weather.demand * lantern * difficultyDemand * variety * priceDemand * host * culturePull * stage, 0.38, 2.1);
}

function spawnParty(state) {
  const archetype = pick(state, ARCHETYPES);
  const size = randInt(state, archetype.size[0], archetype.size[1]);
  const teas = unlockedTeas(state).filter(t => state.stock[t.id] >= size);
  if (!teas.length) return null;
  // Premium teas are chosen less often unless reputation is high.
  const weighted = [];
  teas.forEach(t => {
    const w = Math.max(1, Math.round(10 - t.cost * 0.32 + state.reputation / 18));
    for (let i = 0; i < w; i++) weighted.push(t);
  });
  const tea = pick(state, weighted);
  const snacks = unlockedSnacks(state).filter(s => state.stock[s.id] >= Math.ceil(size / 2));
  const snack = snacks.length && nextRandom(state) < 0.58 ? pick(state, snacks) : null;
  const hostBonus = staffCount(state, 'host') * (7 + staffLevel(state, 'host') * 2);
  const plantsBonus = state.upgrades.includes('plants') ? 6 : 0;
  const awningBonus = state.upgrades.includes('awning') && ['rain', 'heat', 'cold'].includes(state.weather.id) ? 1.12 : 1;
  const party = {
    id: `p${state.nextPartyId++}`,
    archetype: archetype.id,
    size,
    zone: archetype.zone,
    status: 'waiting', // waiting | seated | drinking | done | lost
    tableId: null,
    teaId: tea.id,
    snackId: snack?.id || null,
    patience: Math.round(archetype.patience * 0.84 * state.weather.patience * awningBonus + hostBonus + plantsBonus),
    maxPatience: 0,
    satisfaction: 55,
    quality: null,
    bill: 0,
    tip: 0,
    lingerLeft: 0,
    refillIn: 0,
    refillRequested: false,
    refillPatience: 0,
    refilled: false,
    waitMinutes: 0,
    arrivedAt: state.minute,
    color: archetype.color,
    icon: archetype.icon
  };
  party.maxPatience = party.patience;
  state.parties.push(party);
  return party;
}

export function compatibility(state, party, table) {
  if (!party || !table || table.partyId || party.size > table.capacity) return -Infinity;
  let score = 52;
  if (party.zone === table.zone) score += 24;
  if (table.capacity === party.size) score += 10;
  else if (table.capacity - party.size === 1) score += 6;
  else if (table.capacity - party.size >= 3) score -= 8;
  const arch = ARCHETYPES.find(a => a.id === party.archetype);
  const neighbours = state.tables.filter(t => t.id !== table.id && t.partyId && Math.hypot(t.x - table.x, t.y - table.y) < 34);
  const noise = neighbours.reduce((sum, t) => {
    const p = partyById(state, t.partyId);
    const a = ARCHETYPES.find(x => x.id === p?.archetype);
    return sum + (a?.noise || 0);
  }, 0);
  if (arch.noise <= 1) score -= noise * 3;
  if (arch.id === 'musicians' && neighbours.some(t => partyById(state, t.partyId)?.archetype === 'elders')) score += 10;
  if (arch.id === 'poets' && state.upgrades.includes('calligraphy')) score += 8;
  if (arch.id === 'elders' && state.upgrades.includes('plants')) score += 5;
  return Math.round(score);
}

export function bestTableFor(state, party) {
  return state.tables
    .filter(t => !t.partyId)
    .map(t => ({ table: t, score: compatibility(state, party, t) }))
    .filter(x => Number.isFinite(x.score))
    .sort((a, b) => b.score - a.score)[0]?.table || null;
}

export function seatParty(state, partyId, tableId) {
  if (state.paused) return { ok: false, reason: 'paused' };
  const party = partyById(state, partyId);
  const table = tableById(state, tableId);
  if (!party || party.status !== 'waiting' || !table || table.partyId) return { ok: false, reason: 'unavailable' };
  const score = compatibility(state, party, table);
  if (!Number.isFinite(score)) return { ok: false, reason: 'too-small' };
  party.status = 'seated';
  party.tableId = table.id;
  party.seatScore = score;
  party.satisfaction = clamp(42 + (score - 52) * 0.82 + (state.upgrades.includes('bambooChairs') ? 4 : 0), 18, 94);
  party.patience = Math.max(party.patience, 34 + staffCount(state, 'server') * 6);
  table.partyId = party.id;
  const arch = ARCHETYPES.find(a => a.id === party.archetype);
  log(state, `${arch.name.en} settle at ${table.name.en}.`, `${arch.name.zh}在${table.name.zh}坐下了。`);
  return { ok: true, score };
}

export function brewWindow(state, teaId) {
  const tea = teaById(teaId);
  const brewer = staffCount(state, 'brewer');
  const widen = brewer * (3 + staffLevel(state, 'brewer'));
  return [Math.max(0, tea.ideal[0] - widen), Math.min(100, tea.ideal[1] + widen)];
}

export function scoreBrew(state, teaId, needle, temp) {
  const tea = teaById(teaId);
  const brewer = staffCount(state, 'brewer');
  const [lo, hi] = brewWindow(state, teaId);
  const centre = (lo + hi) / 2;
  const half = Math.max(1, (hi - lo) / 2);
  const distance = Math.abs(clamp(needle, 0, 100) - centre);
  let quality = distance <= half
    ? 100 - (distance / half) * 18
    : 82 - (distance - half) * 1.65;
  if (temp !== tea.temp) quality -= temp === 'boiling' && tea.temp === 'cool' ? 26 : 15;
  if (state.upgrades.includes('kettle')) quality += 8;
  quality += staffCount(state, 'brewer') * (2 + staffLevel(state, 'brewer'));
  if (brewer > 0) quality = Math.max(quality, 36 + brewer * 9 + staffLevel(state, 'brewer') * 4);
  return Math.round(clamp(quality, 5, 100));
}

export function serveParty(state, partyId, needle, temp) {
  if (state.paused) return { ok: false, reason: 'paused' };
  const party = partyById(state, partyId);
  if (!party || party.status !== 'seated') return { ok: false, reason: 'not-seated' };
  const tea = teaById(party.teaId);
  const snack = party.snackId ? snackById(party.snackId) : null;
  if (state.stock[tea.id] < party.size) return { ok: false, reason: 'out-of-tea' };
  const snackQty = snack ? Math.ceil(party.size / 2) : 0;
  if (snack && state.stock[snack.id] < snackQty) party.snackId = null;

  const quality = scoreBrew(state, tea.id, needle, temp);
  state.stock[tea.id] -= party.size;
  if (party.snackId) state.stock[party.snackId] -= snackQty;
  const ingredientCost = tea.cost * party.size + (party.snackId ? snack.cost * snackQty : 0);
  state.today.ingredientCost += ingredientCost;

  const arch = ARCHETYPES.find(a => a.id === party.archetype);
  const teaRatio = state.prices[tea.id] / tea.price;
  const snackRatio = snack ? state.prices[snack.id] / snack.price : 1;
  const priceFactor = clamp(1.02 - (teaRatio - 1) * 0.9, 0.42, 1.2);
  const snackFactor = clamp(1.02 - (snackRatio - 1) * 0.9, 0.45, 1.2);
  const qualityFactor = 0.7 + quality * 0.003;
  const budgetMood = -Math.max(0, tea.price - (18 * arch.spend + 8)) * 1.15;
  const varietyMood = stockedTeaKinds(state) <= 1 ? -15 : stockedTeaKinds(state) === 2 ? -8 : stockedTeaKinds(state) === 3 ? -4 : 0;
  const priceMood = -Math.max(0, teaRatio - 1.12) * 30 - Math.max(0, snackRatio - 1.12) * 12 + Math.min(4, Math.max(0, 1 - teaRatio) * 10);
  party.quality = quality;
  party.satisfaction = clamp(
    party.satisfaction * 0.34 + quality * 0.58 + (party.seatScore - 52) * 0.22 - party.waitMinutes * 0.1 + priceMood + varietyMood + budgetMood,
    5, 100
  );
  const baseBill = (state.prices[tea.id] * party.size * priceFactor + (party.snackId ? state.prices[party.snackId] * snackQty * snackFactor : 0)) * arch.spend * qualityFactor;
  const serverTip = 1 + staffCount(state, 'server') * 0.06 + staffLevel(state, 'server') * 0.02;
  party.bill = round2(baseBill);
  party.tip = round2(baseBill * clamp((party.satisfaction - 48) / 260, 0, 0.24) * serverTip);
  party.status = 'drinking';
  party.lingerLeft = Math.round(rand(state, arch.linger[0], arch.linger[1]) * (party.satisfaction > 82 ? 1.14 : party.satisfaction < 45 ? 0.72 : 1) * (state.upgrades.includes('calligraphy') && (arch.id === 'poets' || arch.id === 'musicians') ? 1.18 : 1) * (state.upgrades.includes('bambooChairs') ? 1.08 : 1));
  party.refillIn = Math.max(12, Math.round(party.lingerLeft * 0.45));
  if (quality >= 92) {
    state.today.perfect += 1;
    state.stats.perfect += 1;
    log(state, `A near-perfect gaiwan: the lid sings softly against the bowl.`, `一杯近乎完美的盖碗茶：碗盖轻响，像在唱歌。`, 'good');
  }
  return { ok: true, quality, bill: party.bill, tip: party.tip };
}

export function unlockAchievement(state, id) {
  if (state.achievements.includes(id)) return false;
  state.achievements.push(id);
  state.newAchievements.push(id);
  return true;
}

function checkAchievements(state) {
  if (state.stats.perfect >= 1) unlockAchievement(state, 'firstPerfect');
  if (state.stats.perfect >= 25) unlockAchievement(state, 'teaHand');
  if (state.stats.served >= 100) unlockAchievement(state, 'hundredTables');
  if (state.culture >= 50) unlockAchievement(state, 'culture50');
  if (state.harmony >= 75) unlockAchievement(state, 'harmony75');
  if (state.money >= 6000) unlockAchievement(state, 'fullTill');
  if (state.stats.served >= 300) unlockAchievement(state, 'threeHundredTables');
  const progress = storyProgress(state);
  if (progress.some(x => x.done === x.total)) unlockAchievement(state, 'storyArc');
  if (progress.every(x => x.done === x.total)) unlockAchievement(state, 'allArcs');
}

export function refillParty(state, partyId) {
  if (state.paused) return { ok: false, reason: 'paused' };
  const party = partyById(state, partyId);
  if (!party || party.status !== 'drinking' || !party.refillRequested) return { ok: false };
  party.refillRequested = false;
  party.refilled = true;
  party.satisfaction = clamp(party.satisfaction + 7, 0, 100);
  party.tip = round2(party.tip + party.bill * 0.035);
  party.lingerLeft += 12;
  state.harmony = clamp(state.harmony + 0.03, 0, 100);
  log(state, 'Hot water, before the cup goes cold. Small mercies are remembered.', '茶还没凉，热水就到了。小小体贴，最容易被记住。', 'good');
  return { ok: true };
}

function finishParty(state, party, lost = false) {
  const table = party.tableId ? tableById(state, party.tableId) : null;
  if (table) table.partyId = null;
  if (lost) {
    const wasWaiting = party.status === 'waiting';
    party.status = 'lost';
    state.today.lost += 1;
    state.stats.lost += 1;
    state.reputation = clamp(state.reputation - (wasWaiting ? 0.7 : 1.15), 0, 100);
    state.harmony = clamp(state.harmony - 0.35, 0, 100);
    const arch = ARCHETYPES.find(a => a.id === party.archetype);
    log(state, `${arch.name.en} leave without tea. The room notices.`, `${arch.name.zh}没喝上茶就走了，屋里的人都看见了。`, 'bad');
    return;
  }
  party.status = 'done';
  state.today.served += 1;
  state.stats.served += 1;
  state.today.revenue = round2(state.today.revenue + party.bill);
  state.today.tips = round2(state.today.tips + party.tip);
  state.stats.revenue = round2(state.stats.revenue + party.bill);
  state.stats.tips = round2(state.stats.tips + party.tip);
  state.today.satisfactionTotal += party.satisfaction;
  state.today.satisfactionCount += 1;
  const repDelta = (party.satisfaction - 64) / 95 * (party.satisfaction > 64 ? Math.max(0.12, (100 - state.reputation) / 58) : 1);
  state.reputation = clamp(state.reputation + repDelta, 0, 100);
  if (party.archetype === 'poets' || party.archetype === 'musicians') {
    state.culture = clamp(state.culture + (party.satisfaction > 72 ? 0.11 : 0.035) * (state.upgrades.includes('calligraphy') ? 1.5 : 1) * Math.max(0.15, (100 - state.culture) / 70), 0, 100);
  }
  if (party.archetype === 'elders' || party.archetype === 'workers') {
    state.harmony = clamp(state.harmony + (party.satisfaction > 68 ? 0.09 : 0.02) * Math.max(0.15, (100 - state.harmony) / 60), 0, 100);
  }
}

export function tick(state, minutes = 1) {
  if (state.phase !== 'service' || state.paused) return state;
  const steps = Math.max(0, Math.floor(minutes));
  for (let i = 0; i < steps; i++) {
    state.minute += 1;
    if (state.minute <= LAST_ARRIVAL && state.minute >= state.nextArrival) {
      const waiting = state.parties.filter(p => p.status === 'waiting').length;
      if (waiting < 8) spawnParty(state);
      const baseGap = rand(state, 21, 36) / demandMultiplier(state);
      state.nextArrival = state.minute + Math.max(9, Math.round(baseGap));
    }
    for (const party of [...state.parties]) {
      if (party.status === 'waiting' || party.status === 'seated') {
        party.waitMinutes += 1;
        const patienceLoss = party.status === 'waiting' ? 1 : 0.72;
        party.patience -= patienceLoss;
        if (party.patience <= 0) finishParty(state, party, true);
      } else if (party.status === 'drinking') {
        party.lingerLeft -= 1;
        if (!party.refilled && !party.refillRequested) {
          party.refillIn -= 1;
          if (party.refillIn <= 0) {
            party.refillRequested = true;
            party.refillPatience = 28;
          }
        } else if (party.refillRequested) {
          party.refillPatience -= 1;
          if (party.refillPatience <= 0) {
            party.refillRequested = false;
            party.refilled = true;
            party.satisfaction = clamp(party.satisfaction - 8, 0, 100);
            log(state, 'A cup sits empty too long. The guest stops expecting.', '一只杯子空了太久，客人不再期待了。', 'bad');
          }
        }
        if (party.lingerLeft <= 0) finishParty(state, party, false);
      }
    }
    if (staffCount(state, 'server') >= 2 && state.minute - (state.lastAutoRefill || 0) >= 18) {
      const thirsty = state.parties.find(p => p.status === 'drinking' && p.refillRequested && p.refillPatience < 20);
      if (thirsty) { refillParty(state, thirsty.id); state.lastAutoRefill = state.minute; }
    }
    const active = state.parties.some(p => ['waiting', 'seated', 'drinking'].includes(p.status));
    if (state.minute >= DAY_END || (state.minute > LAST_ARRIVAL && !active)) {
      closeService(state);
      break;
    }
  }
  return state;
}

export function closeService(state) {
  if (state.phase !== 'service') return { ok: false };
  for (const party of [...state.parties]) {
    if (party.status === 'drinking') finishParty(state, party, false);
    else if (party.status === 'waiting' || party.status === 'seated') finishParty(state, party, true);
  }
  if (state.eventQueue.length) {
    state.phase = 'event';
    state.pendingEvent = state.eventQueue.shift();
  } else {
    settleDay(state);
  }
  return { ok: true, phase: state.phase };
}

export function currentEvent(state) {
  if (!state.pendingEvent) return null;
  const source = state.pendingEvent.kind === 'story' ? STORIES[state.pendingEvent.id] : EVENTS.find(e => e.id === state.pendingEvent.id);
  return source ? { ...source, kind: state.pendingEvent.kind, id: state.pendingEvent.id } : null;
}

function applyEffects(state, effects = {}) {
  const stageBoost = state.upgrades.includes('stage') ? 1.18 : 1;
  // Diminishing returns: the fuller a metric, the harder it is to raise, so
  // story/event kindness alone cannot pin reputation, culture or harmony
  // near 100 — the room still has to be run well every day.
  const headroom = current => clamp((100 - current) / 75, 0.12, 1);
  const scaled = (value, factor, current) => value > 0 ? value * factor * stageBoost * headroom(current) : value;
  if (effects.money) state.money = round2(state.money + effects.money);
  if (effects.reputation) state.reputation = clamp(state.reputation + scaled(effects.reputation, 0.62, state.reputation), 0, 100);
  if (effects.culture) state.culture = clamp(state.culture + scaled(effects.culture, 0.55, state.culture), 0, 100);
  if (effects.harmony) state.harmony = clamp(state.harmony + scaled(effects.harmony, 0.45, state.harmony), 0, 100);
}

export function chooseEvent(state, choiceIndex) {
  const event = currentEvent(state);
  if (!event || !event.choices[choiceIndex]) return { ok: false };
  const choice = event.choices[choiceIndex];
  applyEffects(state, choice.effects);
  if (choice.flag) state.flags[choice.flag] = true;
  if (event.kind === 'story') state.storyDone.push(event.id);
  checkAchievements(state);
  state.today.eventEffects.push({ id: event.id, choice: choiceIndex, result: choice.result });
  log(state, choice.result.en, choice.result.zh, 'story');
  state.pendingEvent = null;
  if (state.eventQueue.length) {
    state.pendingEvent = state.eventQueue.shift();
    state.phase = 'event';
  } else {
    settleDay(state);
  }
  return { ok: true, result: choice.result, phase: state.phase };
}

export function wagesDue(state) {
  return STAFF.reduce((sum, s) => sum + staffCount(state, s.id) * (s.wage + Math.max(0, staffLevel(state, s.id) - 1) * 18), 0);
}

export function dailyReview(state) {
  const today = state.today;
  const lines = [];
  if (today.avgSatisfaction >= 82) lines.push({ en: '“The tea was right, and nobody rushed us.”', zh: '“茶对了，也没人催我们。”' });
  else if (today.avgSatisfaction >= 66) lines.push({ en: '“A good room. We will bring friends next time.”', zh: '“屋子不错，下次带朋友来。”' });
  else if (today.served > 0) lines.push({ en: '“Kind people, but the wait showed.”', zh: '“人很好，就是等得有点久。”' });
  if (today.perfect >= 5) lines.push({ en: 'Regulars are naming the best cups after the weather.', zh: '熟客开始用天气给最好喝的茶起名。' });
  if (today.lost >= 4) lines.push({ en: 'Several parties left at the door; the lane noticed.', zh: '好几桌在门口转身离开，巷子都看见了。' });
  if (today.cashFlow < 0) lines.push({ en: 'The ledger is red, but the room was not empty.', zh: '账本是红的，屋子却不空。' });
  if (state.culture >= 55) lines.push({ en: 'Someone left a poem under a gaiwan lid.', zh: '有人在碗盖下留了一首诗。' });
  if (!lines.length) lines.push({ en: 'An ordinary day, which is its own kind of victory.', zh: '平常的一天，本身就是一种胜利。' });
  return lines.slice(0, 3);
}

export function settleDay(state) {
  if (state.phase === 'settlement' || state.phase === 'finished') return state.today;
  const wages = Math.round(wagesDue(state) * (state.difficulty === 'hard' ? 1.12 : state.difficulty === 'relaxed' ? 0.9 : 1));
  const spoilageRate = state.upgrades.includes('cellar') ? 0.025 : 0.05;
  let spoilage = 0;
  for (const item of [...TEAS, ...SNACKS]) {
    const lost = Math.floor(state.stock[item.id] * spoilageRate);
    if (lost > 0) {
      state.stock[item.id] -= lost;
      spoilage += lost * item.cost;
    }
  }
  state.today.wages = wages;
  state.today.spoilage = round2(spoilage);
  state.today.net = round2(state.today.revenue + state.today.tips - state.today.ingredientCost - wages - state.today.rent - spoilage);
  state.today.avgSatisfaction = state.today.satisfactionCount
    ? Math.round(state.today.satisfactionTotal / state.today.satisfactionCount)
    : 0;
  state.today.cashFlow = round2(state.today.revenue + state.today.tips - wages - state.today.rent);
  state.money = round2(state.money + state.today.cashFlow);
  if (staffCount(state, 'host') > 0) state.harmony = clamp(state.harmony + staffCount(state, 'host') * 0.3, 0, 100);
  for (const key of ['reputation', 'culture', 'harmony']) {
    if (state[key] > 55) state[key] = clamp(state[key] - (state[key] - 55) * (key === 'harmony' ? 0.038 : 0.02) - 0.25, 0, 100);
  }
  const teaStock = TEAS.reduce((sum, tea) => sum + state.stock[tea.id], 0);
  if (state.money < 250 && teaStock < 12 && !state.flags.loan) {
    state.flags.loan = true;
    state.money = round2(state.money + 800);
    state.reputation = clamp(state.reputation - 8, 0, 100);
    state.today.eventEffects.push({ id: 'loan', choice: 0, result: { en: 'A neighbour lends ¥800 against the old signboard. The lane hears about it.', zh: '邻居拿旧招牌作保借了 800 元，巷子里都听说了。' } });
    log(state, 'A neighbour lends ¥800 against the old signboard.', '邻居拿旧招牌作保，借了 800 元。', 'bad');
  }
  state.today.review = dailyReview(state);
  state.stats.days.push({ day: state.day, ...state.today });
  checkAchievements(state);
  state.phase = state.day >= 28 || state.money < -500 ? 'finished' : 'settlement';
  if (state.phase === 'finished') state.ending = evaluateEnding(state);
  log(state, `Day ${state.day} settled: net ¥${state.today.net}.`, `第 ${state.day} 天结算：净收益 ¥${state.today.net}。`, state.today.net >= 0 ? 'good' : 'bad');
  return state.today;
}

export function nextDay(state) {
  if (state.phase !== 'settlement' || state.day >= 28) return { ok: false };
  state.day += 1;
  beginDay(state);
  return { ok: true, day: state.day };
}

export function buyStock(state, itemId, packs = 1) {
  if (!['setup', 'service', 'settlement'].includes(state.phase)) return { ok: false, reason: 'phase' };
  const item = [...TEAS, ...SNACKS].find(x => x.id === itemId);
  if (!item || state.day < item.unlock) return { ok: false, reason: 'locked' };
  const qty = 12 * packs;
  const cost = Math.round(item.cost * qty * 0.92);
  if (state.money < cost) return { ok: false, reason: 'money' };
  state.money = round2(state.money - cost);
  state.stock[itemId] += qty;
  return { ok: true, qty, cost };
}

export function setPrice(state, itemId, delta) {
  const item = [...TEAS, ...SNACKS].find(x => x.id === itemId);
  if (!item) return { ok: false };
  const min = Math.ceil(item.price * 0.65);
  const max = Math.ceil(item.price * 1.75);
  state.prices[itemId] = clamp(state.prices[itemId] + delta, min, max);
  return { ok: true, price: state.prices[itemId] };
}

export function hireStaff(state, staffId) {
  if (!['setup', 'settlement'].includes(state.phase)) return { ok: false, reason: 'phase' };
  const def = STAFF.find(s => s.id === staffId);
  const current = state.staff[staffId];
  if (!def || !current || current.count >= def.max) return { ok: false, reason: 'max' };
  if (state.money < def.hire) return { ok: false, reason: 'money' };
  state.money = round2(state.money - def.hire);
  current.count += 1;
  current.level = Math.max(1, current.level);
  return { ok: true, count: current.count };
}

export function trainStaff(state, staffId) {
  if (!['setup', 'settlement'].includes(state.phase)) return { ok: false, reason: 'phase' };
  const current = state.staff[staffId];
  if (!current || current.count < 1 || current.level >= 3) return { ok: false, reason: 'max' };
  const cost = 360 + current.level * 220;
  if (state.money < cost) return { ok: false, reason: 'money' };
  state.money = round2(state.money - cost);
  current.level += 1;
  return { ok: true, level: current.level, cost };
}

export function buyUpgrade(state, upgradeId) {
  if (!['setup', 'settlement'].includes(state.phase)) return { ok: false, reason: 'phase' };
  const def = UPGRADES.find(u => u.id === upgradeId);
  if (!def || state.upgrades.includes(upgradeId)) return { ok: false, reason: 'owned' };
  if (state.money < def.cost) return { ok: false, reason: 'money' };
  state.money = round2(state.money - def.cost);
  state.upgrades.push(upgradeId);
  const layout = TABLE_LAYOUT.find(t => t.upgrade === upgradeId);
  if (layout && !state.tables.some(t => t.id === layout.id)) state.tables.push({ ...layout, partyId: null });
  if (upgradeId === 'calligraphy') state.culture = clamp(state.culture + 4, 0, 100);
  if (upgradeId === 'plants') state.harmony = clamp(state.harmony + 4, 0, 100);
  if (upgradeId === 'lanterns') state.reputation = clamp(state.reputation + 3, 0, 100);
  if (upgradeId === 'awning') state.reputation = clamp(state.reputation + 2, 0, 100);
  if (upgradeId === 'bambooChairs') state.harmony = clamp(state.harmony + 2, 0, 100);
  return { ok: true };
}

export function storyProgress(state) {
  const arcs = ['singer', 'teacher', 'rider', 'farmer', 'barber', 'xiaoman'];
  return arcs.map(arc => ({
    arc,
    done: state.storyDone.filter(id => STORIES[id]?.arc === arc).length,
    total: Object.values(STORIES).filter(s => s.arc === arc).length
  }));
}

export function finalScore(state) {
  const story = storyProgress(state).reduce((sum, x) => sum + x.done, 0) / Object.keys(STORIES).length * 100;
  const moneyScore = clamp((state.money + 500) / 105, 0, 100);
  return Math.round(
    moneyScore * 0.22 + state.reputation * 0.24 + state.culture * 0.22 + state.harmony * 0.2 + story * 0.12
  );
}

export function evaluateEnding(state) {
  const score = finalScore(state);
  let id = 'fragile';
  if (state.money < -250 || state.reputation < 18) id = 'closed';
  else {
    const candidates = [];
    if (state.culture >= 68 && state.harmony >= 55) candidates.push(['culturalHouse', state.culture + state.harmony * 0.4]);
    if (state.harmony >= 70 && state.reputation >= 58) candidates.push(['livingRoom', state.harmony + state.reputation * 0.45]);
    if (state.money >= 6500 && state.reputation >= 50) candidates.push(['prosperous', state.money / 110 + state.reputation * 0.4]);
    candidates.sort((a, b) => b[1] - a[1]);
    if (candidates.length) id = candidates[0][0];
  }
  const ending = ENDINGS.find(e => e.id === id);
  return { ...ending, score };
}

export function serialize(state) {
  return JSON.stringify({ ...state, savedAt: new Date().toISOString() });
}

// --- Save validation --------------------------------------------------------
// A save is untrusted input (hand-edited, truncated, from an older build).
// Fundamentally corrupt saves throw; everything else is sanitized field by
// field against the known data tables so a tampered value can never crash
// the game or invent money, stock, staff, upgrades or story progress.
const PHASES = ['setup', 'service', 'event', 'settlement', 'finished'];
const PARTY_STATUSES = ['waiting', 'seated', 'drinking', 'done', 'lost'];
const ZONES = ['window', 'courtyard', 'quiet'];
const DIFFICULTIES = ['relaxed', 'standard', 'hard'];
const finite = (v, fallback) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const intIn = (v, min, max, fallback) => {
  const n = finite(v, NaN);
  return Number.isNaN(n) ? fallback : clamp(Math.floor(n), min, max);
};
const numIn = (v, min, max, fallback) => clamp(finite(v, fallback), min, max);
const bool = v => v === true;
const textPair = v => (v && typeof v.en === 'string' && typeof v.zh === 'string'
  ? { en: v.en.slice(0, 500), zh: v.zh.slice(0, 500) } : null);

function sanitizeParty(raw, tableIds) {
  if (!raw || typeof raw !== 'object') return null;
  const arch = ARCHETYPES.find(a => a.id === raw.archetype);
  const tea = teaById(raw.teaId);
  if (!arch || !tea || typeof raw.id !== 'string' || !raw.id) return null;
  const status = PARTY_STATUSES.includes(raw.status) ? raw.status : 'waiting';
  return {
    id: raw.id.slice(0, 32),
    archetype: arch.id,
    size: intIn(raw.size, 1, 8, 2),
    zone: ZONES.includes(raw.zone) ? raw.zone : arch.zone,
    status,
    tableId: typeof raw.tableId === 'string' && tableIds.has(raw.tableId) ? raw.tableId : null,
    teaId: tea.id,
    snackId: snackById(raw.snackId) ? raw.snackId : null,
    patience: numIn(raw.patience, 0, 600, 40),
    maxPatience: numIn(raw.maxPatience, 1, 600, 60),
    satisfaction: numIn(raw.satisfaction, 0, 100, 55),
    quality: raw.quality == null ? null : numIn(raw.quality, 0, 100, null),
    bill: numIn(raw.bill, 0, 100000, 0),
    tip: numIn(raw.tip, 0, 100000, 0),
    lingerLeft: numIn(raw.lingerLeft, 0, 600, 0),
    refillIn: numIn(raw.refillIn, 0, 600, 0),
    refillRequested: bool(raw.refillRequested),
    refillPatience: numIn(raw.refillPatience, 0, 600, 0),
    refilled: bool(raw.refilled),
    waitMinutes: numIn(raw.waitMinutes, 0, 1440, 0),
    arrivedAt: numIn(raw.arrivedAt, 0, 1440, DAY_START),
    seatScore: numIn(raw.seatScore, -100, 200, 52),
    color: typeof raw.color === 'string' && /^#[0-9a-f]{6}$/i.test(raw.color) ? raw.color : arch.color,
    icon: typeof raw.icon === 'string' && raw.icon.length <= 4 ? raw.icon : arch.icon
  };
}

function sanitizeEventRef(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (raw.kind === 'story' && STORIES[raw.id]) return { kind: 'story', id: raw.id };
  if (raw.kind === 'event' && EVENTS.some(e => e.id === raw.id)) return { kind: 'event', id: raw.id };
  return null;
}

export function deserialize(json) {
  const data = typeof json === 'string' ? JSON.parse(json) : json;
  if (!data || typeof data !== 'object' || data.version !== SAVE_VERSION
      || typeof data.day !== 'number' || !Number.isFinite(data.day)
      || !Array.isArray(data.tables)) {
    throw new Error('Unsupported or corrupt save');
  }
  const difficulty = DIFFICULTIES.includes(data.difficulty) ? data.difficulty : 'standard';
  const seed = finite(data.seed, 20261214);
  const base = createGame(seed, difficulty);
  const state = { ...base };

  state.seed = seed;
  state.difficulty = difficulty;
  state.rng = (finite(data.rng, seed) >>> 0);
  state.day = intIn(data.day, 1, 28, 1);
  state.phase = PHASES.includes(data.phase) ? data.phase : 'setup';
  state.minute = numIn(data.minute, 0, 1440, DAY_START);
  state.speed = [1, 2, 4].includes(data.speed) ? data.speed : 1;
  state.paused = bool(data.paused);
  state.money = numIn(data.money, -10000, 1000000, base.money);
  state.reputation = numIn(data.reputation, 0, 100, base.reputation);
  state.culture = numIn(data.culture, 0, 100, base.culture);
  state.harmony = numIn(data.harmony, 0, 100, base.harmony);

  for (const item of [...TEAS, ...SNACKS]) {
    state.stock[item.id] = intIn(data.stock?.[item.id], 0, 100000, base.stock[item.id]);
    state.prices[item.id] = numIn(
      data.prices?.[item.id],
      Math.ceil(item.price * 0.65), Math.ceil(item.price * 1.75), item.price
    );
  }
  for (const def of STAFF) {
    const raw = data.staff?.[def.id] || {};
    const count = intIn(raw.count, 0, def.max, base.staff[def.id].count);
    state.staff[def.id] = {
      count,
      level: count > 0 ? intIn(raw.level, 1, 3, 1) : 0
    };
  }
  state.upgrades = Array.isArray(data.upgrades)
    ? [...new Set(data.upgrades.filter(id => UPGRADES.some(u => u.id === id)))]
    : [];

  // Tables are rebuilt from the known layout; only occupancy is carried over.
  state.tables = TABLE_LAYOUT
    .filter(t => !t.upgrade || state.upgrades.includes(t.upgrade))
    .map(t => ({ ...t, partyId: null }));
  const tableIds = new Set(state.tables.map(t => t.id));

  const seenPartyIds = new Set();
  state.parties = (Array.isArray(data.parties) ? data.parties : [])
    .map(raw => sanitizeParty(raw, tableIds))
    .filter(p => p && !seenPartyIds.has(p.id) && seenPartyIds.add(p.id));
  // Cross-check occupancy: a seated/drinking party owns its table; conflicts
  // or missing tables send the party back to the waiting queue.
  for (const party of state.parties) {
    if (party.status === 'seated' || party.status === 'drinking') {
      const table = state.tables.find(t => t.id === party.tableId);
      if (table && !table.partyId) table.partyId = party.id;
      else { party.status = 'waiting'; party.tableId = null; }
    } else {
      party.tableId = null;
    }
  }
  const maxPartyNum = state.parties.reduce((m, p) => {
    const n = /^p(\d+)$/.exec(p.id);
    return n ? Math.max(m, Number(n[1])) : m;
  }, 0);
  state.nextPartyId = Math.max(intIn(data.nextPartyId, 1, 1000000, 1), maxPartyNum + 1);
  state.nextArrival = numIn(data.nextArrival, 0, 1440, DAY_START + 3);

  const weather = WEATHERS.find(w => w.id === data.weather?.id);
  state.weather = weather || base.weather;
  state.pendingEvent = sanitizeEventRef(data.pendingEvent);
  state.eventQueue = (Array.isArray(data.eventQueue) ? data.eventQueue : [])
    .map(sanitizeEventRef).filter(Boolean).slice(0, 4);
  if (state.phase === 'event' && !state.pendingEvent) {
    state.pendingEvent = state.eventQueue.shift() || null;
    if (!state.pendingEvent) state.phase = 'settlement';
  }
  state.flags = {};
  if (data.flags && typeof data.flags === 'object') {
    for (const [key, value] of Object.entries(data.flags).slice(0, 64)) {
      if (/^[a-zA-Z][a-zA-Z0-9_]{0,40}$/.test(key)) state.flags[key] = bool(value);
    }
  }
  state.storyDone = Array.isArray(data.storyDone)
    ? [...new Set(data.storyDone.filter(id => STORIES[id]))]
    : [];
  state.lastEventId = EVENTS.some(e => e.id === data.lastEventId) ? data.lastEventId : null;
  state.lastAutoRefill = numIn(data.lastAutoRefill, 0, 1440, 0);
  state.tutorialStep = intIn(data.tutorialStep, 0, 99, 0);

  const rawStats = data.stats || {};
  state.stats = {
    served: intIn(rawStats.served, 0, 1000000, 0),
    lost: intIn(rawStats.lost, 0, 1000000, 0),
    perfect: intIn(rawStats.perfect, 0, 1000000, 0),
    revenue: numIn(rawStats.revenue, 0, 10000000, 0),
    tips: numIn(rawStats.tips, 0, 10000000, 0),
    days: (Array.isArray(rawStats.days) ? rawStats.days : [])
      .filter(d => d && typeof d === 'object' && Number.isFinite(d.day)).slice(0, 28)
  };
  const rawToday = data.today || {};
  state.today = {
    ...base.today,
    revenue: numIn(rawToday.revenue, 0, 1000000, 0),
    tips: numIn(rawToday.tips, 0, 1000000, 0),
    ingredientCost: numIn(rawToday.ingredientCost, 0, 1000000, 0),
    served: intIn(rawToday.served, 0, 100000, 0),
    lost: intIn(rawToday.lost, 0, 100000, 0),
    perfect: intIn(rawToday.perfect, 0, 100000, 0),
    satisfactionTotal: numIn(rawToday.satisfactionTotal, 0, 10000000, 0),
    satisfactionCount: intIn(rawToday.satisfactionCount, 0, 100000, 0),
    wages: numIn(rawToday.wages, 0, 1000000, 0),
    rent: numIn(rawToday.rent, 0, 1000000, base.today.rent),
    spoilage: numIn(rawToday.spoilage, 0, 1000000, 0),
    net: numIn(rawToday.net, -1000000, 1000000, 0),
    cashFlow: numIn(rawToday.cashFlow, -1000000, 1000000, 0),
    avgSatisfaction: numIn(rawToday.avgSatisfaction, 0, 100, 0),
    review: (Array.isArray(rawToday.review) ? rawToday.review : []).map(textPair).filter(Boolean).slice(0, 3),
    eventEffects: (Array.isArray(rawToday.eventEffects) ? rawToday.eventEffects : [])
      .filter(e => e && typeof e === 'object').slice(0, 8)
      .map(e => ({ id: String(e.id || '').slice(0, 40), choice: intIn(e.choice, 0, 9, 0), result: textPair(e.result) }))
  };
  state.journal = (Array.isArray(data.journal) ? data.journal : [])
    .map(item => {
      const text = textPair(item?.text);
      return text ? {
        day: intIn(item.day, 1, 28, state.day),
        minute: numIn(item.minute, 0, 1440, DAY_START),
        kind: ['info', 'good', 'bad', 'story'].includes(item.kind) ? item.kind : 'info',
        text
      } : null;
    })
    .filter(Boolean).slice(0, 80);
  state.achievements = Array.isArray(data.achievements)
    ? [...new Set(data.achievements.filter(id => typeof id === 'string' && /^[a-zA-Z]{1,40}$/.test(id)))].slice(0, 32)
    : [];
  state.newAchievements = [];
  if (state.phase === 'finished') {
    const ending = ENDINGS.find(e => e.id === data.ending?.id);
    state.ending = ending
      ? { ...ending, score: intIn(data.ending.score, 0, 100, finalScore(state)) }
      : evaluateEnding(state);
  } else {
    state.ending = null;
  }
  return state;
}

export function clockLabel(minute) {
  const h = Math.floor(minute / 60);
  const m = Math.floor(minute % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

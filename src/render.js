import { ARCHETYPES, TEAS } from './data.js';

const W = 1000;
const H = 650;
const SKIN = ['#f2c9a4', '#e8b48c', '#d99a6c', '#c9855a', '#f6d7b8'];
const HAIR = ['#2b211c', '#4a3428', '#6b4a35', '#222', '#7a7a72'];

function rr(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}
function ellipse(ctx, x, y, rx, ry, fill, stroke) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}
function hashCode(str) { let h = 0; for (const c of String(str)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }

function drawRoom(ctx, state, time) {
  const dayProgress = Math.max(0, Math.min(1, (state.minute - 540) / 540));
  const sky = ctx.createLinearGradient(0, 0, 0, 300);
  if (state.weather?.id === 'rain') { sky.addColorStop(0, '#7d929b'); sky.addColorStop(1, '#c4c8b8'); }
  else if (dayProgress > 0.78) { sky.addColorStop(0, '#7b5a78'); sky.addColorStop(0.55, '#d99a62'); sky.addColorStop(1, '#f2cf9a'); }
  else { sky.addColorStop(0, '#9fc5bb'); sky.addColorStop(0.6, '#d9e6c8'); sky.addColorStop(1, '#f4dfae'); }
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

  // distant roofs and trees through the open front
  ctx.fillStyle = 'rgba(49,92,82,.32)';
  for (let i = 0; i < 9; i++) {
    const x = i * 122 - 30, y = 118 + (i % 3) * 13;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 62, y - 34); ctx.lineTo(x + 132, y); ctx.lineTo(x + 112, y + 18); ctx.lineTo(x + 18, y + 18); ctx.closePath(); ctx.fill();
  }
  for (let i = 0; i < 18; i++) {
    const x = (i * 67 + 24) % W, y = 126 + (i % 4) * 16;
    ellipse(ctx, x, y, 42, 28, i % 2 ? 'rgba(82,121,111,.42)' : 'rgba(49,92,82,.38)');
  }

  // back wall and window frames
  const wall = ctx.createLinearGradient(0, 90, 0, 430);
  wall.addColorStop(0, '#f0ddba'); wall.addColorStop(1, '#dcc096');
  ctx.fillStyle = wall; ctx.fillRect(0, 104, W, 330);
  ctx.fillStyle = 'rgba(255,248,232,.32)'; ctx.fillRect(0, 104, W, 12);
  for (let i = 0; i < 5; i++) {
    const x = 42 + i * 192;
    ctx.fillStyle = 'rgba(159,197,187,.42)'; rr(ctx, x, 132, 150, 176, 8); ctx.fill();
    ctx.strokeStyle = '#6b4630'; ctx.lineWidth = 7; rr(ctx, x, 132, 150, 176, 8); ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + 50, 132); ctx.lineTo(x + 50, 308); ctx.moveTo(x + 100, 132); ctx.lineTo(x + 100, 308); ctx.moveTo(x, 220); ctx.lineTo(x + 150, 220); ctx.stroke();
  }
  // weather
  if (state.weather?.id === 'rain') {
    ctx.strokeStyle = 'rgba(240,250,255,.55)'; ctx.lineWidth = 2;
    for (let i = 0; i < 90; i++) {
      const x = (i * 83 + (time * 0.08) % 83) % W;
      const y = (i * 47 + (time * 0.28) % 360) % 360;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 24); ctx.stroke();
    }
  } else if (state.weather?.id === 'sun') {
    ctx.fillStyle = 'rgba(255,236,170,.2)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(90 + i * 220, 120); ctx.lineTo(260 + i * 220, 430); ctx.lineTo(390 + i * 220, 430); ctx.lineTo(210 + i * 220, 120); ctx.closePath(); ctx.fill();
    }
  }

  // floor
  const floor = ctx.createLinearGradient(0, 360, 0, H);
  floor.addColorStop(0, '#9a6a45'); floor.addColorStop(1, '#65422c');
  ctx.fillStyle = floor;
  ctx.beginPath(); ctx.moveTo(0, 410); ctx.lineTo(W, 390); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(47,33,24,.22)'; ctx.lineWidth = 2;
  for (let i = 0; i < 13; i++) {
    const y = 420 + i * 20;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y - 18); ctx.stroke();
  }
  for (let i = -5; i < 15; i++) {
    ctx.beginPath(); ctx.moveTo(i * 86, H); ctx.lineTo(500 + (i - 5) * 48, 398); ctx.stroke();
  }
  // woven rug
  ctx.fillStyle = 'rgba(166,61,64,.28)';
  ctx.beginPath(); ctx.moveTo(210, 470); ctx.lineTo(810, 450); ctx.lineTo(900, 620); ctx.lineTo(130, 632); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,.45)'; ctx.lineWidth = 3; ctx.stroke();

  // beams, sign and lanterns
  ctx.fillStyle = '#4a3122'; ctx.fillRect(0, 82, W, 28);
  for (let i = 0; i < 7; i++) ctx.fillRect(38 + i * 154, 82, 18, 356);
  const signGrad = ctx.createLinearGradient(0, 18, 0, 86);
  signGrad.addColorStop(0, '#5b3a26'); signGrad.addColorStop(1, '#38251a');
  ctx.fillStyle = signGrad; rr(ctx, 354, 14, 292, 70, 12); ctx.fill();
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 3; rr(ctx, 362, 21, 276, 56, 9); ctx.stroke();
  ctx.fillStyle = '#f6ead2'; ctx.font = '700 39px "Songti SC", "STSong", Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('盖 碗 茶 馆', 500, 51);
  const lanternCount = state.upgrades.includes('lanterns') ? 9 : 5;
  for (let i = 0; i < lanternCount; i++) {
    const x = 70 + i * (860 / Math.max(1, lanternCount - 1));
    const sway = Math.sin(time / 900 + i) * 4;
    ctx.strokeStyle = 'rgba(47,33,24,.65)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, 108); ctx.lineTo(x + sway, 132); ctx.stroke();
    const glow = ctx.createRadialGradient(x + sway, 151, 2, x + sway, 151, 42);
    glow.addColorStop(0, 'rgba(255,214,120,.75)'); glow.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x + sway, 151, 42, 0, Math.PI * 2); ctx.fill();
    ellipse(ctx, x + sway, 151, 21, 25, i % 2 ? '#c75146' : '#d98a3d', '#7a3329');
    ctx.fillStyle = '#ffe8ad'; ctx.font = '700 17px "Songti SC", serif'; ctx.fillText('茶', x + sway, 152);
  }

  if (state.upgrades.includes('calligraphy')) {
    for (let i = 0; i < 3; i++) {
      const x = 790 + i * 58;
      ctx.fillStyle = '#fff4d6'; rr(ctx, x, 142, 44, 142, 4); ctx.fill();
      ctx.strokeStyle = '#6b4630'; ctx.stroke();
      ctx.fillStyle = '#2f2118'; ctx.font = '700 25px "Songti SC", serif';
      ['茶', '香', '人'][i].split('').forEach((c, j) => ctx.fillText(c, x + 22, 178 + j * 36));
      ctx.fillText(['静', '和', '远'][i], x + 22, 252);
    }
  }
  if (state.flags.teacherShelf || state.flags.teacherBasket) {
    ctx.fillStyle = '#6b4630'; rr(ctx, 24, 326, 128, 82, 8); ctx.fill();
    const cols = ['#a63d40', '#52796f', '#d9a441', '#355070', '#bc6c25', '#6d597a'];
    cols.forEach((c, i) => { ctx.fillStyle = c; rr(ctx, 38 + i * 17, 342 + (i % 2) * 5, 12, 48, 2); ctx.fill(); });
  }
  if (state.upgrades.includes('stage')) {
    ctx.fillStyle = '#7a4a2b'; rr(ctx, 742, 336, 220, 54, 10); ctx.fill();
    ctx.fillStyle = '#a63d40'; ctx.fillRect(742, 336, 220, 10);
    ctx.fillStyle = '#ffe8ad'; ctx.font = '700 18px "Songti SC", serif'; ctx.fillText('小 书 场', 852, 366);
  }
  if (state.upgrades.includes('plants')) {
    [[54, 430], [936, 438], [884, 560], [96, 570]].forEach(([x, y], idx) => {
      ctx.fillStyle = '#8c5a3c'; ctx.beginPath(); ctx.moveTo(x - 24, y + 28); ctx.lineTo(x + 24, y + 28); ctx.lineTo(x + 16, y + 62); ctx.lineTo(x - 16, y + 62); ctx.closePath(); ctx.fill();
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI / 2 + (i - 4) * 0.28 + Math.sin(time / 1200 + idx + i) * 0.025;
        ctx.strokeStyle = i % 2 ? '#52796f' : '#315c52'; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, y + 30); ctx.quadraticCurveTo(x + Math.cos(a) * 34, y + Math.sin(a) * 38, x + Math.cos(a) * 58, y + Math.sin(a) * 66); ctx.stroke();
      }
    });
  }

  // counter and kettle
  ctx.fillStyle = '#5b3a26'; rr(ctx, 812, 492, 168, 92, 14); ctx.fill();
  ctx.fillStyle = '#7a4a2b'; rr(ctx, 800, 478, 188, 28, 12); ctx.fill();
  ellipse(ctx, 895, 468, 34, 24, '#b7791f', '#6b4630');
  ctx.strokeStyle = '#6b4630'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(895, 448, 24, Math.PI, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(926, 462); ctx.quadraticCurveTo(958, 448, 966, 430); ctx.stroke();
  drawSteam(ctx, 895, 428, time, 0.8);
  ctx.fillStyle = '#ffe8ad'; ctx.font = '700 15px "Songti SC", serif'; ctx.fillText('柜台', 895, 540);

  // evening dimming
  if (dayProgress > 0.72) {
    ctx.fillStyle = `rgba(43,32,62,${(dayProgress - 0.72) * 0.42})`;
    ctx.fillRect(0, 0, W, H);
  }
}

function drawSteam(ctx, x, y, time, scale = 1) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,.68)';
  ctx.lineWidth = 3 * scale;
  ctx.lineCap = 'round';
  for (let i = -1; i <= 1; i++) {
    const phase = time / 650 + i * 1.7;
    ctx.beginPath();
    ctx.moveTo(x + i * 10 * scale, y);
    ctx.bezierCurveTo(
      x + i * 10 * scale + Math.sin(phase) * 7 * scale, y - 16 * scale,
      x + i * 10 * scale - Math.sin(phase) * 7 * scale, y - 30 * scale,
      x + i * 10 * scale + Math.sin(phase + 1) * 5 * scale, y - 46 * scale
    );
    ctx.stroke();
  }
  ctx.restore();
}

function drawPerson(ctx, x, y, scale, color, seed, icon, mood = 60) {
  const h = hashCode(seed);
  const skin = SKIN[h % SKIN.length];
  const hair = HAIR[h % HAIR.length];
  ellipse(ctx, x, y + 34 * scale, 24 * scale, 8 * scale, 'rgba(47,33,24,.22)');
  // body
  ctx.fillStyle = color;
  rr(ctx, x - 17 * scale, y + 2 * scale, 34 * scale, 38 * scale, 14 * scale); ctx.fill();
  ctx.fillStyle = 'rgba(255,248,232,.28)';
  rr(ctx, x - 5 * scale, y + 8 * scale, 10 * scale, 28 * scale, 5 * scale); ctx.fill();
  // arms
  ctx.strokeStyle = color; ctx.lineWidth = 8 * scale; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 15 * scale, y + 14 * scale); ctx.quadraticCurveTo(x - 28 * scale, y + 28 * scale, x - 18 * scale, y + 38 * scale); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 15 * scale, y + 14 * scale); ctx.quadraticCurveTo(x + 28 * scale, y + 28 * scale, x + 18 * scale, y + 38 * scale); ctx.stroke();
  // head and hair
  ellipse(ctx, x, y - 14 * scale, 16 * scale, 18 * scale, skin);
  ctx.fillStyle = hair;
  ctx.beginPath(); ctx.arc(x, y - 20 * scale, 16 * scale, Math.PI, 0); ctx.fill();
  if (h % 3 === 0) ellipse(ctx, x + 13 * scale, y - 31 * scale, 7 * scale, 7 * scale, hair);
  if (h % 4 === 0) { ctx.fillRect(x - 20 * scale, y - 29 * scale, 40 * scale, 5 * scale); }
  // face
  ctx.fillStyle = '#2f2118';
  ellipse(ctx, x - 6 * scale, y - 14 * scale, 1.8 * scale, 2.4 * scale, '#2f2118');
  ellipse(ctx, x + 6 * scale, y - 14 * scale, 1.8 * scale, 2.4 * scale, '#2f2118');
  ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 2 * scale;
  ctx.beginPath();
  if (mood >= 62) ctx.arc(x, y - 7 * scale, 6 * scale, 0.15 * Math.PI, 0.85 * Math.PI);
  else if (mood < 42) ctx.arc(x, y + 1 * scale, 6 * scale, 1.15 * Math.PI, 1.85 * Math.PI);
  else { ctx.moveTo(x - 5 * scale, y - 5 * scale); ctx.lineTo(x + 5 * scale, y - 5 * scale); }
  ctx.stroke();
  if (icon) {
    ellipse(ctx, x + 22 * scale, y - 30 * scale, 12 * scale, 12 * scale, '#fff8e8', 'rgba(91,70,54,.35)');
    ctx.fillStyle = '#5b4636'; ctx.font = `700 ${13 * scale}px "Songti SC", serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(icon, x + 22 * scale, y - 29 * scale);
  }
}

function drawTable(ctx, state, table, time, selected) {
  const x = table.x / 100 * W;
  const y = 150 + table.y / 100 * 470;
  const party = state.parties.find(p => p.id === table.partyId);
  const radius = table.capacity >= 6 ? 74 : table.capacity === 4 ? 62 : 50;
  ellipse(ctx, x, y + 34, radius + 18, 24, 'rgba(47,33,24,.24)');
  if (selected) {
    ctx.save();
    ctx.strokeStyle = '#fff0b3'; ctx.lineWidth = 5; ctx.setLineDash([10, 7]); ctx.lineDashOffset = -time / 45;
    ctx.beginPath(); ctx.ellipse(x, y + 8, radius + 22, radius * 0.58 + 18, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  // chairs behind table
  for (let i = 0; i < table.capacity; i++) {
    const a = (i / table.capacity) * Math.PI * 2 + 0.35;
    const cx = x + Math.cos(a) * (radius + 8);
    const cy = y + Math.sin(a) * (radius * 0.52 + 8);
    ctx.fillStyle = '#7a5a3a'; rr(ctx, cx - 17, cy - 8, 34, 28, 8); ctx.fill();
    ctx.fillStyle = '#5b3a26'; rr(ctx, cx - 17, cy - 20, 34, 15, 6); ctx.fill();
  }
  // bamboo tabletop
  const grad = ctx.createRadialGradient(x - 18, y - 18, 8, x, y, radius);
  grad.addColorStop(0, '#e8c98f'); grad.addColorStop(0.65, '#c99a5b'); grad.addColorStop(1, '#96683d');
  ellipse(ctx, x, y, radius, radius * 0.55, grad, '#6b4630');
  ctx.strokeStyle = 'rgba(91,70,54,.28)'; ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.ellipse(x, y, radius - Math.abs(i) * 10, (radius - Math.abs(i) * 10) * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // gaiwan cups
  const cups = party ? party.size : Math.min(3, table.capacity);
  for (let i = 0; i < cups; i++) {
    const a = (i / Math.max(1, cups)) * Math.PI * 2 + 0.5;
    const cx = x + Math.cos(a) * radius * 0.48;
    const cy = y + Math.sin(a) * radius * 0.27;
    ellipse(ctx, cx, cy + 5, 13, 5, 'rgba(47,33,24,.2)');
    ellipse(ctx, cx, cy, 12, 7, '#fff8e8', '#9a6a45');
    ellipse(ctx, cx, cy - 2, 9, 4, party?.status === 'drinking' ? '#b7791f' : '#e8dcc2');
    if (party?.status === 'drinking') drawSteam(ctx, cx, cy - 8, time + i * 170, 0.48);
  }
  if (party) {
    for (let i = 0; i < party.size; i++) {
      const a = (i / party.size) * Math.PI * 2 + 0.35;
      const px = x + Math.cos(a) * (radius + 10);
      const py = y + Math.sin(a) * (radius * 0.52 + 12) - 18;
      const bob = Math.sin(time / 700 + i * 1.3 + hashCode(party.id) % 10) * 1.6;
      drawPerson(ctx, px, py + bob, table.capacity >= 6 ? 0.78 : 0.88, party.color, `${party.id}-${i}`, i === 0 ? party.icon : '', party.satisfaction);
    }
    // status bubble
    const tea = TEAS.find(t => t.id === party.teaId);
    const label = party.refillRequested ? '水' : party.status === 'seated' ? '☕' : party.satisfaction >= 80 ? '♥' : '茶';
    ellipse(ctx, x + radius * 0.72, y - radius * 0.72, 19, 19, party.status === 'seated' ? '#fff3c4' : '#e7f2e9', 'rgba(91,70,54,.4)');
    ctx.fillStyle = '#5b4636'; ctx.font = '700 18px "Songti SC", serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, x + radius * 0.72, y - radius * 0.72 + 1);
    if (party.status === 'seated') {
      const pct = Math.max(0, Math.min(1, party.patience / Math.max(1, party.maxPatience)));
      ctx.fillStyle = 'rgba(47,33,24,.25)'; rr(ctx, x - 42, y + radius * 0.62 + 12, 84, 7, 99); ctx.fill();
      ctx.fillStyle = pct < 0.28 ? '#a63d40' : '#d9a441'; rr(ctx, x - 42, y + radius * 0.62 + 12, 84 * pct, 7, 99); ctx.fill();
    }
    void tea;
  } else {
    ctx.fillStyle = 'rgba(255,248,232,.72)';
    ctx.font = '700 13px Inter, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`${table.capacity}`, x, y + 4);
  }
  return { x, y, radius };
}

function drawQueue(ctx, state, time) {
  const waiting = state.parties.filter(p => p.status === 'waiting');
  ctx.fillStyle = 'rgba(47,33,24,.48)'; rr(ctx, 22, 520, 250, 104, 18); ctx.fill();
  ctx.fillStyle = '#ffe8ad'; ctx.font = '700 14px "Songti SC", serif'; ctx.textAlign = 'left';
  ctx.fillText('候座 · WAITING', 40, 546);
  waiting.slice(0, 5).forEach((party, idx) => {
    const x = 58 + idx * 44;
    const y = 584 + Math.sin(time / 650 + idx) * 2;
    drawPerson(ctx, x, y - 28, 0.72, party.color, party.id, idx === 0 ? party.icon : '', 52);
    const pct = Math.max(0, Math.min(1, party.patience / Math.max(1, party.maxPatience)));
    ctx.fillStyle = 'rgba(255,255,255,.25)'; rr(ctx, x - 17, y + 18, 34, 5, 99); ctx.fill();
    ctx.fillStyle = pct < 0.28 ? '#e07a5f' : '#d9a441'; rr(ctx, x - 17, y + 18, 34 * pct, 5, 99); ctx.fill();
  });
  if (!waiting.length) {
    ctx.fillStyle = 'rgba(255,248,232,.72)'; ctx.font = '13px Inter, sans-serif';
    ctx.fillText('The doorway is quiet.', 40, 584);
  }
}

function drawStaff(ctx, state, time) {
  const roles = [
    ['server', '#315c52', '堂'], ['brewer', '#7a4a2b', '茶'], ['host', '#a63d40', '迎']
  ];
  let idx = 0;
  roles.forEach(([id, color, icon]) => {
    const count = state.staff[id]?.count || 0;
    for (let i = 0; i < count; i++) {
      const path = (time / 9000 + idx * 0.23) % 1;
      const x = 180 + Math.sin(path * Math.PI * 2) * 260 + idx * 90;
      const y = 470 + Math.cos(path * Math.PI * 2) * 54 + idx * 18;
      drawPerson(ctx, x, y, 0.82, color, `staff-${id}-${i}`, icon, 78);
      idx++;
    }
  });
}

export function drawScene(canvas, state, time, selectedPartyId, selectedTableId) {
  const ctx = canvas.getContext('2d');
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const pixelW = Math.max(320, Math.round(rect.width * dpr));
  const pixelH = Math.max(240, Math.round(rect.height * dpr));
  if (canvas.width !== pixelW || canvas.height !== pixelH) {
    canvas.width = pixelW; canvas.height = pixelH;
  }
  // Letterbox the 1000x650 scene into whatever box CSS gives us, so the
  // teahouse is never stretched or squashed on narrow/tall windows.
  const scale = Math.min(rect.width / W, rect.height / H);
  const offsetX = (rect.width - W * scale) / 2;
  const offsetY = (rect.height - H * scale) / 2;
  canvas._view = { scale, offsetX, offsetY, width: rect.width, height: rect.height };
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const backdrop = ctx.createLinearGradient(0, 0, 0, rect.height);
  backdrop.addColorStop(0, '#3a2a1e');
  backdrop.addColorStop(1, '#241811');
  ctx.fillStyle = backdrop;
  ctx.fillRect(0, 0, rect.width, rect.height);
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offsetX, dpr * offsetY);
  ctx.clearRect(0, 0, W, H);
  drawRoom(ctx, state, time);
  const sorted = [...state.tables].sort((a, b) => a.y - b.y);
  const hit = [];
  sorted.forEach(table => {
    const selected = table.id === selectedTableId || table.partyId === selectedPartyId;
    const pos = drawTable(ctx, state, table, time, selected);
    hit.push({ id: table.id, ...pos });
  });
  drawStaff(ctx, state, time);
  drawQueue(ctx, state, time);
  // drifting dust / tea motes
  ctx.fillStyle = 'rgba(255,240,190,.5)';
  for (let i = 0; i < 36; i++) {
    const x = (i * 97 + time * 0.012) % W;
    const y = 150 + ((i * 53 + Math.sin(time / 900 + i) * 18) % 430);
    ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2); ctx.fill();
  }
  canvas._tableHits = hit;
  return hit;
}

export function tableAtPoint(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const view = canvas._view || { scale: rect.width / W, offsetX: 0, offsetY: 0 };
  const x = (clientX - rect.left - view.offsetX) / view.scale;
  const y = (clientY - rect.top - view.offsetY) / view.scale;
  const hits = canvas._tableHits || [];
  return [...hits].reverse().find(h => Math.hypot(x - h.x, (y - h.y) * 1.45) <= h.radius + 24)?.id || null;
}

export function archetypeName(lang, id) {
  const arch = ARCHETYPES.find(a => a.id === id);
  return arch ? (arch.name[lang] || arch.name.en) : id;
}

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

// Gradient and sprite caches: the scene redraws every animation frame, and
// recreating gradients (or rasterizing full-scene ones) is the main cost in
// software-rendered canvas. Static gradients are built once; soft glows are
// pre-rendered sprites blitted with drawImage.
const gradientCache = new Map();
function cachedGradient(ctx, key, make) {
  let grad = gradientCache.get(key);
  if (!grad) { grad = make(ctx); gradientCache.set(key, grad); }
  return grad;
}
let glowSprite = null;
function lanternGlow(ctx, x, y, radius) {
  if (!glowSprite && typeof document !== 'undefined') {
    glowSprite = document.createElement('canvas');
    glowSprite.width = glowSprite.height = 96;
    const g = glowSprite.getContext('2d');
    const grad = g.createRadialGradient(48, 48, 2, 48, 48, 48);
    grad.addColorStop(0, 'rgba(255,214,120,.75)');
    grad.addColorStop(1, 'rgba(255,214,120,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 96, 96);
  }
  if (glowSprite) ctx.drawImage(glowSprite, x - radius, y - radius, radius * 2, radius * 2);
}
let vignetteSprite = null;
function drawVignette(ctx) {
  if (!vignetteSprite && typeof document !== 'undefined') {
    vignetteSprite = document.createElement('canvas');
    vignetteSprite.width = 500; vignetteSprite.height = 325;
    const g = vignetteSprite.getContext('2d');
    const grad = g.createRadialGradient(250, 162, 136, 250, 162, 308);
    grad.addColorStop(0, 'rgba(30,18,10,0)');
    grad.addColorStop(1, 'rgba(30,18,10,.3)');
    g.fillStyle = grad; g.fillRect(0, 0, 500, 325);
  }
  if (vignetteSprite) ctx.drawImage(vignetteSprite, 0, 0, W, H);
}

// The room is split into a cached static layer (sky, wall, windows, floor,
// beams, sign, fixed decor) blitted each frame, and a dynamic layer
// (weather, lanterns, fans, the cat, steam, evening light). Redrawing the
// static room every animation frame was the main rendering cost.
let staticLayer = null;
let staticLayerKey = '';

function drawStaticRoom(ctx, state, dayProgress) {
  const skyKey = state.weather?.id === 'rain' ? 'sky-rain' : dayProgress > 0.78 ? 'sky-dusk' : 'sky-day';
  const sky = cachedGradient(ctx, skyKey, c => {
    const g = c.createLinearGradient(0, 0, 0, 300);
    if (skyKey === 'sky-rain') { g.addColorStop(0, '#7d929b'); g.addColorStop(1, '#c4c8b8'); }
    else if (skyKey === 'sky-dusk') { g.addColorStop(0, '#7b5a78'); g.addColorStop(0.55, '#d99a62'); g.addColorStop(1, '#f2cf9a'); }
    else { g.addColorStop(0, '#9fc5bb'); g.addColorStop(0.6, '#d9e6c8'); g.addColorStop(1, '#f4dfae'); }
    return g;
  });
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
  const wall = cachedGradient(ctx, 'wall', c => {
    const g = c.createLinearGradient(0, 90, 0, 430);
    g.addColorStop(0, '#f0ddba'); g.addColorStop(1, '#dcc096');
    return g;
  });
  ctx.fillStyle = wall; ctx.fillRect(0, 104, W, 330);
  ctx.fillStyle = 'rgba(255,248,232,.32)'; ctx.fillRect(0, 104, W, 12);
  for (let i = 0; i < 5; i++) {
    const x = 42 + i * 192;
    ctx.fillStyle = 'rgba(159,197,187,.42)'; rr(ctx, x, 132, 150, 176, 8); ctx.fill();
    ctx.strokeStyle = '#6b4630'; ctx.lineWidth = 7; rr(ctx, x, 132, 150, 176, 8); ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + 50, 132); ctx.lineTo(x + 50, 308); ctx.moveTo(x + 100, 132); ctx.lineTo(x + 100, 308); ctx.moveTo(x, 220); ctx.lineTo(x + 150, 220); ctx.stroke();
  }
  // canvas awning outside the windows, once bought
  if (state.upgrades.includes('awning')) {
    for (let x = 30; x < W - 30; x += 46) {
      ctx.fillStyle = ((x / 46) | 0) % 2 ? '#e8dcc2' : '#52796f';
      ctx.fillRect(x, 118, 46, 30);
      ctx.beginPath(); ctx.arc(x + 23, 148, 23, 0, Math.PI); ctx.fill();
    }
    ctx.fillStyle = 'rgba(47,33,24,.25)'; ctx.fillRect(30, 118, W - 60, 5);
  }
  // frost creeping over the pane corners on cold days
  if (state.weather?.id === 'cold') {
    ctx.fillStyle = 'rgba(232,246,255,.4)';
    for (let i = 0; i < 5; i++) {
      const x = 42 + i * 192;
      [[x, 132], [x + 150, 132], [x, 308], [x + 150, 308]].forEach(([cx, cy]) => {
        ctx.beginPath(); ctx.moveTo(cx, cy);
        ctx.lineTo(cx + (cx === x ? 44 : -44), cy);
        ctx.lineTo(cx, cy + (cy === 132 ? 40 : -40));
        ctx.closePath(); ctx.fill();
      });
    }
  }
  // floor
  const floor = cachedGradient(ctx, 'floor', c => {
    const g = c.createLinearGradient(0, 360, 0, H);
    g.addColorStop(0, '#9a6a45'); g.addColorStop(1, '#65422c');
    return g;
  });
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
  const signGrad = cachedGradient(ctx, 'sign', c => {
    const g = c.createLinearGradient(0, 18, 0, 86);
    g.addColorStop(0, '#5b3a26'); g.addColorStop(1, '#38251a');
    return g;
  });
  ctx.fillStyle = signGrad; rr(ctx, 354, 14, 292, 70, 12); ctx.fill();
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 3; rr(ctx, 362, 21, 276, 56, 9); ctx.stroke();
  ctx.fillStyle = '#f6ead2'; ctx.font = '700 39px "Songti SC", "STSong", Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('盖 碗 茶 馆', 500, 51);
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
        const a = -Math.PI / 2 + (i - 4) * 0.28 + Math.sin(idx + i) * 0.025;
        ctx.strokeStyle = i % 2 ? '#52796f' : '#315c52'; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, y + 30); ctx.quadraticCurveTo(x + Math.cos(a) * 34, y + Math.sin(a) * 38, x + Math.cos(a) * 58, y + Math.sin(a) * 66); ctx.stroke();
      }
    });
  }

  if (state.flags.farmerNamed) {
    // menu board on the pillar, the grower's name printed on it
    ctx.fillStyle = '#4a3122'; rr(ctx, 606, 196, 96, 122, 8); ctx.fill();
    ctx.fillStyle = '#fff4d6'; rr(ctx, 614, 204, 80, 106, 5); ctx.fill();
    ctx.fillStyle = '#2f2118'; ctx.font = '700 19px "Songti SC", serif'; ctx.textAlign = 'center';
    ctx.fillText('菜单', 654, 228);
    ctx.strokeStyle = 'rgba(91,70,54,.55)'; ctx.lineWidth = 2;
    [246, 262, 278].forEach(y => { ctx.beginPath(); ctx.moveTo(626, y); ctx.lineTo(682, y); ctx.stroke(); });
    ctx.fillStyle = '#a63d40'; ctx.font = '700 15px "Songti SC", serif';
    ctx.fillText('何强 · 蒙顶', 654, 300);
  }
  if (state.flags.xiaomanExhibit) {
    // Xiaoman's photo string across the left windows
    ctx.strokeStyle = 'rgba(47,33,24,.6)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(52, 168); ctx.quadraticCurveTo(240, 206, 428, 168); ctx.stroke();
    const photoCols = ['#d9a441', '#52796f', '#c75146', '#355070', '#bc6c25', '#6d597a'];
    for (let i = 0; i < 6; i++) {
      const t = (i + 0.5) / 6;
      const x = 52 + t * 376;
      const y = 168 + 2 * 38 * t * (1 - t);
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(i * 2.3) * 0.09);
      ctx.fillStyle = '#fff8e8'; rr(ctx, -17, 0, 34, 42, 2); ctx.fill();
      ctx.fillStyle = photoCols[i]; rr(ctx, -13, 4, 26, 26, 2); ctx.fill();
      ctx.restore();
    }
  }
  if (state.flags.riderDrawing) {
    // Ma Jun's daughter's drawing, pinned by the counter
    ctx.save(); ctx.translate(716, 330); ctx.rotate(-0.05);
    ctx.fillStyle = '#fff8e8'; rr(ctx, -34, -26, 68, 52, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(91,70,54,.4)'; ctx.lineWidth = 2; rr(ctx, -34, -26, 68, 52, 3); ctx.stroke();
    ellipse(ctx, 20, -14, 8, 8, '#f2b134');
    ctx.strokeStyle = '#a63d40'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-24, 2); ctx.lineTo(0, -14); ctx.lineTo(24, 2); ctx.stroke();
    ctx.strokeStyle = '#355070';
    ctx.strokeRect(-16, 2, 32, 18);
    ctx.restore();
  }
  if (state.flags.singerFinale || state.flags.singerIntimate) {
    // Auntie Luo's folded costume, kept where the light finds it
    const cx = state.upgrades.includes('stage') ? 812 : 512;
    const cy = state.upgrades.includes('stage') ? 322 : 306;
    ctx.fillStyle = '#b23a48';
    ctx.beginPath(); ctx.moveTo(cx - 34, cy + 14); ctx.lineTo(cx - 20, cy - 12); ctx.lineTo(cx + 24, cy - 12); ctx.lineTo(cx + 36, cy + 14); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 28, cy + 6); ctx.lineTo(cx + 30, cy + 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 22, cy - 4); ctx.lineTo(cx + 26, cy - 4); ctx.stroke();
  }
  if (state.upgrades.includes('cellar')) {
    // tea jars on the back shelf above the counter
    ctx.fillStyle = '#6b4630'; ctx.fillRect(818, 446, 162, 8);
    [838, 876, 914, 952].forEach((jx, i) => {
      ctx.fillStyle = ['#8c5a3c', '#6d597a', '#52796f', '#96683d'][i];
      rr(ctx, jx - 15, 412, 30, 34, 9); ctx.fill();
      ctx.fillStyle = '#4a3122'; rr(ctx, jx - 10, 404, 20, 10, 4); ctx.fill();
      ctx.fillStyle = '#fff4d6'; ctx.font = '700 13px "Songti SC", serif'; ctx.textAlign = 'center';
      ctx.fillText('茶', jx, 432);
    });
  }
  // counter and kettle
  ctx.fillStyle = '#5b3a26'; rr(ctx, 812, 492, 168, 92, 14); ctx.fill();
  ctx.fillStyle = '#7a4a2b'; rr(ctx, 800, 478, 188, 28, 12); ctx.fill();
  const copperKettle = state.upgrades.includes('kettle');
  ellipse(ctx, 895, 468, copperKettle ? 40 : 34, copperKettle ? 28 : 24, copperKettle ? '#d98a3d' : '#b7791f', '#6b4630');
  if (copperKettle) ellipse(ctx, 882, 458, 13, 8, 'rgba(255,240,200,.65)');
  ctx.strokeStyle = '#6b4630'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(895, 448, 24, Math.PI, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(926, 462); ctx.quadraticCurveTo(958, 448, 966, 430); ctx.stroke();
  ctx.fillStyle = '#ffe8ad'; ctx.font = '700 15px "Songti SC", serif'; ctx.fillText('柜台', 895, 540);

}

function drawDynamicRoom(ctx, state, time, dayProgress) {
  // market-day crowd, clipped to the glass so pillars stay in front
  if (state.weather?.id === 'festival') {
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < 5; i++) ctx.rect(42 + i * 192, 132, 150, 176);
    ctx.clip();
    ctx.fillStyle = 'rgba(47,33,24,.4)';
    for (let i = 0; i < 14; i++) {
      const x = ((i * 79 + time * 0.02) % (W + 60)) - 30;
      const y = 292 + Math.sin(time / 500 + i * 1.7) * 3;
      ellipse(ctx, x, y, 11, 13, 'rgba(47,33,24,.4)');
      rr(ctx, x - 13, y + 10, 26, 22, 8); ctx.fill();
    }
    ctx.restore();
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
  } else if (state.weather?.id === 'heat') {
    const glare = cachedGradient(ctx, 'heat-glare', c => {
      const g = c.createLinearGradient(0, 90, 0, 340);
      g.addColorStop(0, 'rgba(255,242,200,.34)'); g.addColorStop(1, 'rgba(255,242,200,0)');
      return g;
    });
    ctx.fillStyle = glare; ctx.fillRect(0, 90, W, 250);
    ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      const y = 356 + i * 9;
      ctx.beginPath();
      for (let x = 60; x <= 940; x += 40) {
        const yy = y + Math.sin(time / 420 + x / 55 + i) * 2.4;
        if (x === 60) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
  }

  // lantern light pooling on the floor, warmer as evening comes
  const poolAlpha = 0.05 + Math.max(0, dayProgress - 0.45) * 0.22;
  const poolCount = state.upgrades.includes('lanterns') ? 9 : 5;
  for (let i = 0; i < poolCount; i++) {
    const x = 70 + i * (860 / Math.max(1, poolCount - 1));
    ellipse(ctx, x, 566, 96, 20, `rgba(255,205,120,${poolAlpha})`);
    ellipse(ctx, x, 566, 54, 12, `rgba(255,220,150,${poolAlpha * 0.9})`);
  }
  // rain sheen and ripples along the front step
  if (state.weather?.id === 'rain') {
    ctx.fillStyle = 'rgba(170,205,220,.16)';
    ctx.beginPath(); ctx.moveTo(0, 606); ctx.lineTo(W, 592); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(230,246,255,.5)'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 10; i++) {
      const phase = ((time / 900) + i * 0.37) % 1;
      const x = 70 + i * 96, y = 618 + (i % 3) * 9;
      ctx.beginPath(); ctx.ellipse(x, y, 6 + phase * 22, 2 + phase * 6, 0, 0, Math.PI * 2);
      ctx.globalAlpha = 1 - phase; ctx.stroke(); ctx.globalAlpha = 1;
    }
  }

  const lanternCount = state.upgrades.includes('lanterns') ? 9 : 5;
  for (let i = 0; i < lanternCount; i++) {
    const x = 70 + i * (860 / Math.max(1, lanternCount - 1));
    const sway = Math.sin(time / 900 + i) * 4;
    ctx.strokeStyle = 'rgba(47,33,24,.65)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, 108); ctx.lineTo(x + sway, 132); ctx.stroke();
    lanternGlow(ctx, x + sway, 151, 42);
    ellipse(ctx, x + sway, 151, 21, 25, i % 2 ? '#c75146' : '#d98a3d', '#7a3329');
    ctx.fillStyle = '#ffe8ad'; ctx.font = '700 17px "Songti SC", serif'; ctx.fillText('茶', x + sway, 152);
  }

  // ceiling fans, lazy except in the heat
  const fanSpeed = state.weather?.id === 'heat' ? 42 : 130;
  [252, 748].forEach((fx, fi) => {
    ctx.strokeStyle = 'rgba(47,33,24,.7)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(fx, 108); ctx.lineTo(fx, 126); ctx.stroke();
    ctx.save(); ctx.translate(fx, 130); ctx.rotate(time / fanSpeed + fi * 2.1);
    ctx.fillStyle = 'rgba(122,90,58,.85)';
    for (let b = 0; b < 3; b++) {
      ctx.save(); ctx.rotate(b * Math.PI * 2 / 3);
      ellipse(ctx, 44, 0, 44, 9, 'rgba(122,90,58,.85)');
      ctx.restore();
    }
    ctx.restore();
    ellipse(ctx, fx, 130, 9, 7, '#4a3122');
  });

  // market-day bunting strung across the front
  if (state.weather?.id === 'festival') {
    const flagCols = ['#c75146', '#d9a441', '#52796f', '#355070', '#bc6c25'];
    for (let s = 0; s < 2; s++) {
      const y0 = 186 + s * 44;
      ctx.strokeStyle = 'rgba(47,33,24,.55)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(16, y0);
      ctx.quadraticCurveTo(W / 2, y0 + 52, W - 16, y0); ctx.stroke();
      for (let i = 0; i < 16; i++) {
        const t = (i + 0.5) / 16;
        const x = 16 + t * (W - 32);
        const y = y0 + 2 * 52 * t * (1 - t) + Math.sin(time / 700 + i + s * 3) * 2;
        ctx.fillStyle = flagCols[(i + s * 2) % flagCols.length];
        ctx.beginPath(); ctx.moveTo(x - 11, y); ctx.lineTo(x + 11, y); ctx.lineTo(x, y + 24); ctx.closePath(); ctx.fill();
      }
    }
  }

  if (state.flags.barberCorner || state.flags.barberApprentice || state.flags.barberFirstCut) {
    // Zhou's striped barber pole by the door
    const px = 34, py = 392;
    ctx.save();
    rr(ctx, px - 9, py, 18, 86, 8); ctx.clip();
    ctx.fillStyle = '#fff8e8'; ctx.fillRect(px - 9, py, 18, 86);
    const cols = ['#c75146', '#355070'];
    for (let i = -2; i < 8; i++) {
      ctx.fillStyle = cols[((i % 2) + 2) % 2];
      ctx.save(); ctx.translate(px, py + i * 16 + (time / 90) % 32); ctx.rotate(0.6);
      ctx.fillRect(-16, -5, 32, 9); ctx.restore();
    }
    ctx.restore();
    ctx.strokeStyle = '#6b4630'; ctx.lineWidth = 2.5; rr(ctx, px - 9, py, 18, 86, 8); ctx.stroke();
    ellipse(ctx, px, py - 6, 8, 8, '#d9a441', '#6b4630');
    ctx.fillStyle = '#7a5a3a'; rr(ctx, px + 22, py + 58, 40, 12, 5); ctx.fill();
    ctx.fillRect(px + 28, py + 70, 7, 22); ctx.fillRect(px + 49, py + 70, 7, 22);
  }
  if (state.flags.teahouseCat) {
    // the cat, asleep by the counter step, breathing slowly
    const cx = 758, cy = 566, breathe = 1 + Math.sin(time / 900) * 0.03;
    ellipse(ctx, cx, cy + 12, 40, 10, 'rgba(47,33,24,.25)');
    ellipse(ctx, cx, cy, 38 * breathe, 20 * breathe, '#c9855a');
    ctx.strokeStyle = 'rgba(91,54,32,.55)'; ctx.lineWidth = 4;
    [-18, -4, 10].forEach(off => {
      ctx.beginPath(); ctx.arc(cx + off, cy - 4, 13, Math.PI * 1.15, Math.PI * 1.75); ctx.stroke();
    });
    ellipse(ctx, cx + 34, cy - 6, 15, 13, '#d99a6c');
    ctx.fillStyle = '#d99a6c';
    ctx.beginPath(); ctx.moveTo(cx + 24, cy - 16); ctx.lineTo(cx + 28, cy - 28); ctx.lineTo(cx + 34, cy - 17); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx + 38, cy - 17); ctx.lineTo(cx + 44, cy - 28); ctx.lineTo(cx + 47, cy - 15); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx + 38, cy - 6, 4, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
    ctx.strokeStyle = '#c9855a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 36, cy + 6);
    ctx.quadraticCurveTo(cx - 52, cy - 4 + Math.sin(time / 700) * 3, cx - 44, cy - 16); ctx.stroke();
  }

  drawSteam(ctx, 895, 428, time, state.upgrades.includes('kettle') ? 1.05 : 0.8);
  // evening dimming, with the signboard glowing against it
  if (dayProgress > 0.72) {
    ctx.fillStyle = `rgba(43,32,62,${(dayProgress - 0.72) * 0.42})`;
    ctx.fillRect(0, 0, W, H);
    const signGlow = ctx.createRadialGradient(500, 50, 10, 500, 50, 240);
    signGlow.addColorStop(0, `rgba(255,214,130,${(dayProgress - 0.72) * 0.55})`);
    signGlow.addColorStop(1, 'rgba(255,214,130,0)');
    ctx.fillStyle = signGlow; ctx.fillRect(240, 0, 520, 200);
    ctx.fillStyle = '#ffe9bd'; ctx.font = '700 39px "Songti SC", "STSong", Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('盖 碗 茶 馆', 500, 51);
  }
}

function drawRoom(ctx, state, time) {
  const dayProgress = Math.max(0, Math.min(1, (state.minute - 540) / 540));
  const staticFlags = ['teacherShelf', 'teacherBasket', 'farmerNamed', 'xiaomanExhibit',
    'riderDrawing', 'singerFinale', 'singerIntimate']
    .filter(flag => state.flags[flag]).join(',');
  const key = [state.weather?.id || '', dayProgress > 0.78 ? 'dusk' : 'day',
    [...state.upgrades].sort().join(','), staticFlags].join('|');
  if (typeof document === 'undefined') {
    drawStaticRoom(ctx, state, dayProgress);
  } else {
    if (!staticLayer) {
      staticLayer = document.createElement('canvas');
      staticLayer.width = W; staticLayer.height = H;
    }
    if (key !== staticLayerKey) {
      staticLayerKey = key;
      const sctx = staticLayer.getContext('2d');
      sctx.setTransform(1, 0, 0, 1, 0, 0);
      sctx.clearRect(0, 0, W, H);
      drawStaticRoom(sctx, state, dayProgress);
    }
    ctx.drawImage(staticLayer, 0, 0);
  }
  drawDynamicRoom(ctx, state, time, dayProgress);
}

function drawSteam(ctx, x, y, time, scale = 1) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,.68)';
  ctx.lineWidth = 3 * scale;
  ctx.lineCap = 'round';
  const wisps = scale < 0.6 ? [-0.6, 0.6] : [-1, 0, 1];
  for (const i of wisps) {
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

function drawPerson(ctx, x, y, scale, color, seed, icon, mood = 60, opts = {}) {
  const h = hashCode(seed);
  const skin = SKIN[h % SKIN.length];
  const arch = opts.archetype || '';
  const child = arch === 'families' && (opts.member || 0) >= 2;
  if (child) scale *= 0.66;
  const greyHair = arch === 'elders' || h % 7 === 0;
  const hair = greyHair ? (h % 2 ? '#c9c4bb' : '#a8a29a') : HAIR[h % HAIR.length];
  ellipse(ctx, x, y + 34 * scale, 24 * scale, 8 * scale, 'rgba(47,33,24,.22)');
  // body with a clothing pattern so neighbours don't all dress alike
  ctx.fillStyle = color;
  rr(ctx, x - 17 * scale, y + 2 * scale, 34 * scale, 38 * scale, 14 * scale); ctx.fill();
  const pattern = h % 3;
  if (pattern === 0) {
    ctx.fillStyle = 'rgba(255,248,232,.28)';
    rr(ctx, x - 5 * scale, y + 8 * scale, 10 * scale, 28 * scale, 5 * scale); ctx.fill();
  } else if (pattern === 1) {
    ctx.strokeStyle = 'rgba(255,248,232,.35)'; ctx.lineWidth = 3 * scale;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(x - 15 * scale, y + (12 + i * 9) * scale); ctx.lineTo(x + 15 * scale, y + (12 + i * 9) * scale); ctx.stroke();
    }
  } else {
    ctx.fillStyle = 'rgba(47,33,24,.22)';
    ctx.beginPath(); ctx.moveTo(x - 9 * scale, y + 3 * scale); ctx.lineTo(x + 9 * scale, y + 3 * scale); ctx.lineTo(x, y + 16 * scale); ctx.closePath(); ctx.fill();
  }
  if (arch === 'poets') { // scarf
    ctx.fillStyle = '#e8dcc2'; rr(ctx, x - 11 * scale, y + 1 * scale, 22 * scale, 7 * scale, 3 * scale); ctx.fill();
  }
  // arms
  ctx.strokeStyle = color; ctx.lineWidth = 8 * scale; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 15 * scale, y + 14 * scale); ctx.quadraticCurveTo(x - 28 * scale, y + 28 * scale, x - 18 * scale, y + 38 * scale); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 15 * scale, y + 14 * scale); ctx.quadraticCurveTo(x + 28 * scale, y + 28 * scale, x + 18 * scale, y + 38 * scale); ctx.stroke();
  // archetype props, held low where hands rest
  if (arch === 'students') {
    ctx.fillStyle = '#355070'; rr(ctx, x - 10 * scale, y + 26 * scale, 20 * scale, 14 * scale, 2 * scale); ctx.fill();
    ctx.fillStyle = '#fff8e8'; rr(ctx, x - 8 * scale, y + 28 * scale, 16 * scale, 10 * scale, 1 * scale); ctx.fill();
  } else if (arch === 'tourists') {
    ctx.fillStyle = '#2f2118'; rr(ctx, x - 8 * scale, y + 24 * scale, 16 * scale, 11 * scale, 2 * scale); ctx.fill();
    ellipse(ctx, x, y + 29 * scale, 4 * scale, 4 * scale, '#9fc5bb');
  } else if (arch === 'musicians') {
    ctx.fillStyle = '#e8dcc2';
    ctx.beginPath(); ctx.moveTo(x + 18 * scale, y + 38 * scale);
    ctx.lineTo(x + 34 * scale, y + 22 * scale); ctx.lineTo(x + 38 * scale, y + 34 * scale); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(91,70,54,.5)'; ctx.lineWidth = 1.5 * scale; ctx.stroke();
  } else if (arch === 'merchants') {
    ctx.fillStyle = '#2f2118'; rr(ctx, x + 12 * scale, y + 28 * scale, 7 * scale, 12 * scale, 2 * scale); ctx.fill();
    ctx.fillStyle = '#bfe3d8'; rr(ctx, x + 13.5 * scale, y + 30 * scale, 4 * scale, 8 * scale, 1 * scale); ctx.fill();
  } else if (arch === 'elders' && (opts.member || 0) === 0) {
    ctx.strokeStyle = '#6b4630'; ctx.lineWidth = 3.5 * scale;
    ctx.beginPath(); ctx.moveTo(x - 20 * scale, y + 30 * scale); ctx.lineTo(x - 24 * scale, y + 46 * scale); ctx.stroke();
    ctx.beginPath(); ctx.arc(x - 18 * scale, y + 28 * scale, 4 * scale, Math.PI * 0.9, Math.PI * 1.9); ctx.stroke();
  }
  // head and hair
  ellipse(ctx, x, y - 14 * scale, 16 * scale, 18 * scale, skin);
  ctx.fillStyle = hair;
  ctx.beginPath(); ctx.arc(x, y - 20 * scale, 16 * scale, Math.PI, 0); ctx.fill();
  if (h % 3 === 0 && arch !== 'workers') ellipse(ctx, x + 13 * scale, y - 31 * scale, 7 * scale, 7 * scale, hair);
  if (arch === 'workers') { // delivery helmet
    ctx.fillStyle = h % 2 ? '#f2b134' : '#277da1';
    ctx.beginPath(); ctx.arc(x, y - 19 * scale, 17 * scale, Math.PI, 0); ctx.fill();
    ctx.fillRect(x - 19 * scale, y - 21 * scale, 38 * scale, 4 * scale);
  } else if (arch === 'tourists' || h % 4 === 0) { // cap brim
    ctx.fillStyle = arch === 'tourists' ? '#a63d40' : hair;
    ctx.fillRect(x - 20 * scale, y - 29 * scale, 40 * scale, 5 * scale);
  }
  if (!child && h % 6 === 0 && arch !== 'students') { // beard
    ctx.fillStyle = hair;
    ctx.beginPath(); ctx.arc(x, y - 4 * scale, 11 * scale, 0.15 * Math.PI, 0.85 * Math.PI); ctx.fill();
  }
  // face
  ctx.fillStyle = '#2f2118';
  ellipse(ctx, x - 6 * scale, y - 14 * scale, 1.8 * scale, 2.4 * scale, '#2f2118');
  ellipse(ctx, x + 6 * scale, y - 14 * scale, 1.8 * scale, 2.4 * scale, '#2f2118');
  if (h % 5 === 0) { // glasses
    ctx.strokeStyle = 'rgba(47,33,24,.75)'; ctx.lineWidth = 1.6 * scale;
    ctx.beginPath(); ctx.arc(x - 6 * scale, y - 14 * scale, 5 * scale, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 6 * scale, y - 14 * scale, 5 * scale, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 1 * scale, y - 14 * scale); ctx.lineTo(x + 1 * scale, y - 14 * scale); ctx.stroke();
  }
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
  // chairs behind table (cushions once the bamboo chairs arrive)
  for (let i = 0; i < table.capacity; i++) {
    const a = (i / table.capacity) * Math.PI * 2 + 0.35;
    const cx = x + Math.cos(a) * (radius + 8);
    const cy = y + Math.sin(a) * (radius * 0.52 + 8);
    ctx.fillStyle = '#7a5a3a'; rr(ctx, cx - 17, cy - 8, 34, 28, 8); ctx.fill();
    ctx.fillStyle = '#5b3a26'; rr(ctx, cx - 17, cy - 20, 34, 15, 6); ctx.fill();
    if (state.upgrades.includes('bambooChairs')) {
      ctx.fillStyle = i % 2 ? '#a63d40' : '#52796f';
      rr(ctx, cx - 14, cy - 4, 28, 12, 5); ctx.fill();
    }
  }
  // bamboo tabletop
  const grad = cachedGradient(ctx, `table-${table.id}`, c => {
    const g = c.createRadialGradient(x - 18, y - 18, 8, x, y, radius);
    g.addColorStop(0, '#e8c98f'); g.addColorStop(0.65, '#c99a5b'); g.addColorStop(1, '#96683d');
    return g;
  });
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
      drawPerson(ctx, px, py + bob, table.capacity >= 6 ? 0.78 : 0.88, party.color, `${party.id}-${i}`, i === 0 ? party.icon : '', party.satisfaction, { archetype: party.archetype, member: i });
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
    drawPerson(ctx, x, y - 28, 0.72, party.color, party.id, idx === 0 ? party.icon : '', 52, { archetype: party.archetype, member: 0 });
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

let cachedRect = null;
let cachedWindowSize = '';
export function drawScene(canvas, state, time, selectedPartyId, selectedTableId) {
  const ctx = canvas.getContext('2d');
  // Reading layout every frame forces synchronous reflow after the panel's
  // DOM rebuilds; the canvas box only moves when the window resizes.
  const windowSize = `${window.innerWidth}x${window.innerHeight}`;
  if (!cachedRect || windowSize !== cachedWindowSize) {
    cachedRect = canvas.getBoundingClientRect();
    cachedWindowSize = windowSize;
  }
  const rect = cachedRect;
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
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
  const backdrop = cachedGradient(ctx, `backdrop-${Math.round(rect.height)}`, c => {
    const g = c.createLinearGradient(0, 0, 0, rect.height);
    g.addColorStop(0, '#3a2a1e');
    g.addColorStop(1, '#241811');
    return g;
  });
  ctx.fillStyle = backdrop;
  // The static room layer is opaque; only the letterbox bars need the backdrop.
  if (offsetX > 0.5) {
    ctx.fillRect(0, 0, offsetX, rect.height);
    ctx.fillRect(rect.width - offsetX, 0, offsetX, rect.height);
  }
  if (offsetY > 0.5) {
    ctx.fillRect(0, 0, rect.width, offsetY);
    ctx.fillRect(0, rect.height - offsetY, rect.width, offsetY);
  }
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offsetX, dpr * offsetY);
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
  // soft vignette to settle the room's edges
  drawVignette(ctx);
  // drifting dust / tea motes, one batched path
  ctx.fillStyle = 'rgba(255,240,190,.5)';
  ctx.beginPath();
  for (let i = 0; i < 24; i++) {
    const x = (i * 97 + time * 0.012) % W;
    const y = 150 + ((i * 53 + Math.sin(time / 900 + i) * 18) % 430);
    ctx.moveTo(x + 1.6, y);
    ctx.arc(x, y, 1.6, 0, Math.PI * 2);
  }
  ctx.fill();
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

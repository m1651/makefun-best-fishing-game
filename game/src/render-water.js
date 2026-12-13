// Lanternmere Lake scenery: sky by time of day, layered hills, pines,
// animated water with sun glitter and reflections, reeds, dock, lanterns.
const PALETTES = [
  // minute, skyTop, skyMid, skyLow, sun, hillFar, hillNear, waterTop, waterDeep
  [360, '#7d8fc9', '#e8a7a0', '#ffd9a8', '#fff0c0', '#6a7ba8', '#46587e', '#7d9bb5', '#33506e'],
  [540, '#6fb3e8', '#a8d8f2', '#e8f6ff', '#fff7d6', '#7ba888', '#4a7a5c', '#5fa8c9', '#25607e'],
  [780, '#4f9fe0', '#8fd0f5', '#e2f4ff', '#fffbe8', '#6fa383', '#3f7050', '#4da3cc', '#1d5a7d'],
  [960, '#5f8fd0', '#c9b8e0', '#ffd9a0', '#ffe9b0', '#6a7a8c', '#3f5a52', '#5d92b5', '#274e6e'],
  [1065, '#3d3a6e', '#b85a78', '#ff9e5e', '#ffb347', '#4a4470', '#2e3550', '#7a6a8f', '#2c3a5e'],
  [1200, '#141a38', '#2c3460', '#5a4a78', '#f4f0dc', '#232a4a', '#171e36', '#2c3c5e', '#141e38'],
];

function hexRgb(h) {
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
}
function mix(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
}
export function paletteAt(minute) {
  const m = Math.max(360, Math.min(1200, minute));
  let i = 0;
  while (i < PALETTES.length - 2 && PALETTES[i + 1][0] < m) i++;
  const a = PALETTES[i], b = PALETTES[i + 1];
  const t = (m - a[0]) / (b[0] - a[0]);
  const out = {};
  ['skyTop', 'skyMid', 'skyLow', 'sun', 'hillFar', 'hillNear', 'waterTop', 'waterDeep']
    .forEach((k, j) => { out[k] = mix(a[j + 1], b[j + 1], t); });
  out.dusk = Math.max(0, Math.min(1, (m - 960) / 150)); // lantern glow factor
  out.sunX = 180 + ((m - 360) / 840) * 920;
  out.sunY = 330 - Math.sin(((m - 360) / 840) * Math.PI) * 250;
  return out;
}

function hill(ctx, baseY, amp, color, seed, W) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  for (let x = 0; x <= W; x += 32) {
    const y = baseY - amp * (0.55 + 0.45 * Math.sin(x * 0.004 + seed) * Math.cos(x * 0.0016 + seed * 2));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, 460); ctx.lineTo(0, 460);
  ctx.closePath(); ctx.fill();
}

function pine(ctx, x, y, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 2, y - h * 0.18, 4, h * 0.18);
  for (let i = 0; i < 3; i++) {
    const w = h * (0.42 - i * 0.1), yy = y - h * 0.14 - i * h * 0.27;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, yy); ctx.lineTo(x + w / 2, yy); ctx.lineTo(x, yy - h * 0.38);
    ctx.closePath(); ctx.fill();
  }
}

export function drawScene(ctx, W, H, minute, t, ripples) {
  const pal = paletteAt(minute);
  const WATER = 438;
  // Sky
  const sky = ctx.createLinearGradient(0, 0, 0, WATER);
  sky.addColorStop(0, pal.skyTop); sky.addColorStop(0.62, pal.skyMid); sky.addColorStop(1, pal.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, WATER);
  // Stars at dusk
  if (pal.dusk > 0.25) {
    ctx.fillStyle = `rgba(255,255,255,${(pal.dusk - 0.25) * 0.9})`;
    for (let i = 0; i < 70; i++) {
      const sx = ((i * 173) % W), sy = ((i * 97) % 240) + 14;
      ctx.fillRect(sx, sy, i % 5 === 0 ? 2.4 : 1.4, i % 5 === 0 ? 2.4 : 1.4);
    }
  }
  // Sun / moon with halo
  const halo = ctx.createRadialGradient(pal.sunX, pal.sunY, 4, pal.sunX, pal.sunY, 130);
  halo.addColorStop(0, pal.sun); halo.addColorStop(0.25, 'rgba(255,220,160,0.35)'); halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(pal.sunX - 140, pal.sunY - 140, 280, 280);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(pal.sunX, pal.sunY, minute > 1100 ? 26 : 34, 0, Math.PI * 2); ctx.fill();
  if (minute > 1100) { // moon craters
    ctx.fillStyle = 'rgba(180,175,160,0.5)';
    ctx.beginPath(); ctx.arc(pal.sunX - 8, pal.sunY - 6, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(pal.sunX + 10, pal.sunY + 9, 4.5, 0, Math.PI * 2); ctx.fill();
  }
  // Clouds
  ctx.fillStyle = 'rgba(255,255,255,0.38)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 330 + t * (4 + i)) % (W + 260)) - 130;
    const cy = 56 + i * 42;
    for (const [dx, dy, r] of [[0, 0, 30], [34, 6, 22], [-34, 8, 20], [8, -12, 20]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, r * 1.7, r * 0.62, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Hills + pines
  hill(ctx, 392, 120, pal.hillFar, 1.7, W);
  hill(ctx, 428, 74, pal.hillNear, 4.2, W);
  for (let i = 0; i < 26; i++) {
    const x = 30 + i * 50 + ((i * 37) % 22);
    const y = 428 - 74 * (0.55 + 0.45 * Math.sin(x * 0.004 + 4.2) * Math.cos(x * 0.0016 + 8.4)) + 8;
    pine(ctx, x, y, 34 + ((i * 53) % 30), pal.hillNear);
  }
  // Water
  const water = ctx.createLinearGradient(0, WATER, 0, H);
  water.addColorStop(0, pal.waterTop); water.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = water;
  ctx.fillRect(0, WATER, W, H - WATER);
  // Sun glitter path
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = pal.sun;
  for (let i = 0; i < 46; i++) {
    const yy = WATER + 8 + i * 6;
    const spread = 14 + i * 3.4;
    const xx = pal.sunX + Math.sin(t * 2.4 + i * 1.7) * spread * 0.55;
    const len = 12 + ((i * 29) % 34) * (0.6 + 0.4 * Math.sin(t * 3 + i));
    ctx.fillRect(xx - len / 2, yy, len, 2.6);
  }
  ctx.restore();
  // Moving wavelets
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  for (let r = 0; r < 7; r++) {
    ctx.beginPath();
    const yy = WATER + 26 + r * 36;
    for (let x = 0; x <= W; x += 26) {
      const y = yy + Math.sin(x * 0.02 + t * 1.7 + r * 1.9) * 3.2;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Underwater light rays + plants
  ctx.save();
  ctx.globalAlpha = 0.1 + 0.08 * (1 - pal.dusk);
  ctx.fillStyle = '#fff6d8';
  for (let i = 0; i < 5; i++) {
    const x = 420 + i * 190 + Math.sin(t * 0.4 + i) * 16;
    ctx.beginPath();
    ctx.moveTo(x, WATER); ctx.lineTo(x + 46, WATER); ctx.lineTo(x + 130, H); ctx.lineTo(x + 40, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  drawWeeds(ctx, t, WATER, H);
  // Ripples
  for (const rp of ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, 0.75 - rp.age * 0.55)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(rp.x, rp.y, 8 + rp.age * 52, (8 + rp.age * 52) * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawDock(ctx, pal, t);
  return pal;
}

function drawWeeds(ctx, t, WATER, H) {
  ctx.strokeStyle = 'rgba(38,92,64,0.75)';
  ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = 0; i < 22; i++) {
    const x = 380 + i * 42 + ((i * 61) % 26);
    const h = 60 + ((i * 47) % 90);
    ctx.beginPath();
    ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + Math.sin(t * 1.3 + i) * 12, H - h * 0.6, x + Math.sin(t * 1.3 + i * 1.4) * 20, H - h);
    ctx.stroke();
  }
  // Rocks on the lake bed
  ctx.fillStyle = 'rgba(30,48,62,0.55)';
  for (const [x, w] of [[460, 90], [720, 130], [1020, 160], [1210, 90]]) {
    ctx.beginPath(); ctx.ellipse(x, H - 4, w / 2, 26, 0, Math.PI, Math.PI * 2); ctx.fill();
  }
}

function drawDock(ctx, pal, t) {
  // Posts
  ctx.fillStyle = '#4c3826';
  for (const x of [36, 150, 268]) ctx.fillRect(x, 470, 16, 150);
  // Planks
  for (let i = 0; i < 9; i++) {
    const x = 8 + i * 36;
    ctx.fillStyle = i % 2 ? '#8a6844' : '#7a5a3a';
    ctx.fillRect(x, 462, 33, 14);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(x, 472, 33, 4);
  }
  ctx.fillStyle = '#5d4630';
  ctx.fillRect(0, 476, 330, 9);
  // Bucket + tackle box
  ctx.fillStyle = '#b84a3a';
  ctx.beginPath();
  ctx.moveTo(96, 462); ctx.lineTo(102, 434); ctx.lineTo(132, 434); ctx.lineTo(138, 462);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7e8b99';
  ctx.fillRect(148, 438, 46, 24);
  ctx.fillStyle = '#5d6a78';
  ctx.fillRect(148, 438, 46, 7);
  ctx.strokeStyle = '#3d4754'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(171, 438, 10, Math.PI, Math.PI * 2); ctx.stroke();
  // Lantern post (glows at dusk — the lake's namesake)
  ctx.fillStyle = '#3d2c1c';
  ctx.fillRect(52, 330, 8, 134);
  ctx.fillRect(52, 330, 44, 7);
  const sway = Math.sin(t * 1.6) * 3;
  const lx = 92 + sway, ly = 362;
  ctx.strokeStyle = '#3d2c1c'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(92, 337); ctx.lineTo(lx, ly - 14); ctx.stroke();
  if (pal.dusk > 0.05) {
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 95);
    glow.addColorStop(0, `rgba(255,190,90,${0.75 * pal.dusk})`);
    glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 100, ly - 100, 200, 200);
  }
  ctx.fillStyle = '#2e2118';
  ctx.fillRect(lx - 11, ly - 16, 22, 5);
  ctx.fillStyle = pal.dusk > 0.05 ? '#ffcf7a' : '#d8c9a8';
  ctx.beginPath(); ctx.ellipse(lx, ly, 10, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(90,50,20,0.7)'; ctx.lineWidth = 1.6;
  for (const dx of [-6, 0, 6]) {
    ctx.beginPath(); ctx.moveTo(lx + dx, ly - 13); ctx.lineTo(lx + dx, ly + 13); ctx.stroke();
  }
  // Reeds at the water's edge
  ctx.strokeStyle = '#3f6b46'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const x = 700 + i * 9 + ((i * 29) % 8);
    const h = 64 + ((i * 41) % 46);
    ctx.beginPath();
    ctx.moveTo(x, 492);
    ctx.quadraticCurveTo(x + Math.sin(t * 1.8 + i) * 5, 492 - h * 0.6, x + Math.sin(t * 1.8 + i * 1.3) * 9, 492 - h);
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.fillStyle = '#6b4a2a';
      ctx.beginPath(); ctx.ellipse(x + Math.sin(t * 1.8 + i * 1.3) * 9, 492 - h + 8, 4, 13, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
}

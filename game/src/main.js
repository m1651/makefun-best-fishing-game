// Lanternmere — a day of fishing on a lantern-lit lake.
// State machine: idle -> charging -> flying -> waiting -> bite -> reeling
// -> caught -> idle, with the clock running from dawn to nightfall.
import { SPECIES, pickSpecies, rollWeight, valueOf } from './species.js';
import { SPOTS, BAITS, UPGRADES, gearStats } from './spots-and-gear.js';
import { ROD_TIP, WATER_Y, landingPoint, arcPoints, flightPoint, spotAccuracy, sweetPower } from './casting.js';
import { newFight, updateFight } from './reeling.js';
import { drawScene } from './render-water.js';
import { drawFish, drawAngler } from './render-fish.js';
import { drawTopBar, drawSpotMarkers, drawPowerMeter, drawTensionMeter,
         drawMessage, drawBiteIndicator, drawCatchCard, drawSummary, clockText } from './hud-and-log.js';
import { sfx, ensureAudio, toggleMute, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = 1280, H = 720;
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

// Deterministic RNG so staged scenes (and only they) are reproducible.
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let random = shot ? mulberry32(20261213) : Math.random;

const state = {
  phase: 'idle', minute: 390, coins: 40, catches: [],
  spot: SPOTS[1], bait: BAITS[0],
  gear: { rod: 0, line: 0, baitbox: 0, lure: 0 },
  power: 0, powerDir: 1, flightT: 0, castPower: 0,
  bobber: null, accuracy: 1, waitTimer: 0, biteTimer: 0, nibbleTimer: 0, biteMisses: 0,
  approaching: null, fight: null, lastCatch: null, cardTimer: 0,
  message: '', messageSub: '', messageTimer: 0,
  ripples: [], splashes: [], panel: null, paused: false, frozen: false,
  holding: false, reelTick: 0,
};
const ambient = Array.from({ length: 6 }, (_, i) => ({
  species: SPECIES[(i * 3 + 1) % SPECIES.length],
  x: 430 + i * 140, y: 540 + (i % 3) * 52, dir: i % 2 ? -1 : 1,
  speed: 14 + i * 4, phase: i * 1.7,
}));

function say(text, sub = '', seconds = 2.6) {
  state.message = text; state.messageSub = sub; state.messageTimer = seconds;
}
function addRipple(x, y) { state.ripples.push({ x, y, age: 0 }); }
function addSplash(x, y, n = 16) {
  for (let i = 0; i < n; i++) {
    state.splashes.push({ x, y, vx: (random() - 0.5) * 190, vy: -60 - random() * 190, age: 0 });
  }
}

// ---------- panel (log + shop) ----------
const panelEl = document.getElementById('panel');
function dayWorth() { return state.catches.reduce((a, c) => a + c.value, 0); }
function renderPanel() {
  if (!state.panel) { panelEl.className = ''; panelEl.innerHTML = ''; return; }
  panelEl.className = 'open';
  const tab = state.panel;
  let html = `<h2>${tab === 'log' ? '📖 Catch Log' : '🛒 Tackle Shop'}</h2>
    <div class="worth">🐟 ${state.catches.length} caught · worth ${dayWorth()}c · purse ${state.coins}c</div>
    <div class="tabs">
      <button data-tab="log" class="${tab === 'log' ? 'active' : ''}">📖 Log</button>
      <button data-tab="shop" class="${tab === 'shop' ? 'active' : ''}">🛒 Shop</button>
    </div>`;
  if (tab === 'log') {
    if (!state.catches.length) html += '<p>No fish yet — the lake is waiting.</p>';
    for (const c of [...state.catches].reverse()) {
      const cls = c.species.rarity === 'Legendary' ? 'legendary' : c.species.rarity === 'Rare' ? 'rare' : '';
      html += `<div class="logrow"><span class="${cls}">${c.species.name}</span>
        <span>${c.weightKg.toFixed(2)} kg · ${c.value}c · ${clockText(c.minute)}</span></div>`;
    }
  } else {
    for (const up of UPGRADES) {
      const lvl = state.gear[up.id];
      const maxed = lvl >= 3;
      const price = maxed ? null : up.prices[lvl];
      const pips = '●'.repeat(lvl) + '○'.repeat(3 - lvl);
      html += `<div class="shoprow">
        <div class="name">${up.icon} ${up.name} <span class="pips">${pips}</span></div>
        <div class="lvl">Now: ${up.levels[lvl]}${maxed ? '' : ` → ${up.levels[lvl + 1]}`}</div>
        <div class="fx">${maxed ? 'Fully upgraded' : up.effect(lvl + 1)}</div>
        <button data-buy="${up.id}" ${maxed || state.coins < price ? 'disabled' : ''}>
          ${maxed ? '★ MAX' : `Buy for 🪙 ${price}`}</button></div>`;
    }
    html += '<p style="font-size:14px;color:#cfe8ff">Upgrades work immediately: longer casts, tougher line, faster bites, rarer fish.</p>';
  }
  panelEl.innerHTML = html;
  panelEl.querySelectorAll('[data-tab]').forEach((b) =>
    b.addEventListener('click', () => { state.panel = b.dataset.tab; renderPanel(); }));
  panelEl.querySelectorAll('[data-buy]').forEach((b) =>
    b.addEventListener('click', () => buyUpgrade(b.dataset.buy)));
}
function buyUpgrade(id) {
  const up = UPGRADES.find((u) => u.id === id);
  const lvl = state.gear[id];
  if (lvl >= 3 || state.coins < up.prices[lvl]) return;
  state.coins -= up.prices[lvl];
  state.gear[id] += 1;
  sfx.coin();
  say(`${up.levels[lvl + 1]}!`, up.effect(lvl + 1), 2.2);
  renderPanel();
}
function togglePanel(tab) {
  state.panel = state.panel === tab ? null : tab;
  renderPanel();
}

// ---------- pick bar (spots + baits) ----------
const pickbar = document.getElementById('pickbar');
function renderPickbar() {
  pickbar.innerHTML = '';
  for (const spot of SPOTS) {
    const b = document.createElement('button');
    b.textContent = `${spot.key} ${spot.name}`;
    b.className = state.spot === spot ? 'active' : '';
    b.addEventListener('click', () => chooseSpot(spot));
    pickbar.appendChild(b);
  }
  for (const bait of BAITS) {
    const b = document.createElement('button');
    b.textContent = `${bait.key} ${bait.name}`;
    b.title = bait.blurb;
    b.className = state.bait === bait ? 'active' : '';
    b.addEventListener('click', () => chooseBait(bait));
    pickbar.appendChild(b);
  }
}
function chooseSpot(spot) {
  if (state.phase !== 'idle' && state.phase !== 'charging') return;
  state.spot = spot;
  say(spot.name, spot.blurb, 1.8);
  renderPickbar();
}
function chooseBait(bait) {
  // Same guard as chooseSpot: swapping bait mid-wait/fight did nothing to the
  // fish already approaching but overwrote the "Hooked!"/bite message.
  if (state.phase !== 'idle' && state.phase !== 'charging') return;
  state.bait = bait;
  say(bait.name, bait.blurb, 1.6);
  renderPickbar();
}

// ---------- core actions ----------
function startCharge() {
  if (state.phase !== 'idle' || state.paused || state.frozen) return;
  ensureAudio();
  state.phase = 'charging';
  state.power = 0; state.powerDir = 1;
}
function releaseCast() {
  if (state.phase !== 'charging') return;
  const stats = gearStats(state.gear);
  state.castPower = state.power;
  state.phase = 'flying';
  state.flightT = 0;
  state.bobber = { ...ROD_TIP };
  state.landing = landingPoint(state.castPower, state.spot, stats.castBonus);
  state.accuracy = spotAccuracy(state.landing.x, state.spot);
  sfx.cast();
}
function landBobber() {
  state.phase = 'waiting';
  state.bobber = { ...state.landing };
  const stats = gearStats(state.gear);
  state.waitTimer = (3.2 + random() * 5.5) / (stats.biteSpeed * (0.55 + state.accuracy * 0.7));
  state.nibbleTimer = 1.1;
  state.biteMisses = 0;
  const hour = state.minute / 60;
  const species = pickSpecies(random, state.spot.id, state.bait.id, hour, stats.rareBonus);
  state.approaching = { species, x: state.bobber.x + (random() < 0.5 ? -260 : 260), y: state.bobber.y + 78 + species.deep * 90 };
  addRipple(state.bobber.x, state.bobber.y);
  addSplash(state.bobber.x, state.bobber.y, 12);
  sfx.splash();
  say(state.accuracy > 0.9 ? 'Perfect cast!' : 'Cast away…',
      state.accuracy > 0.9 ? 'Right in the heart of the spot' : 'Watch the bobber…', 1.8);
}
function startBite() {
  state.phase = 'bite';
  state.biteTimer = 0.95;
  addRipple(state.bobber.x, state.bobber.y);
  sfx.bite();
}
function hookSet() {
  if (state.phase !== 'bite') return;
  const species = state.approaching.species;
  const weightKg = rollWeight(random, species);
  state.fight = newFight(species, weightKg);
  state.phase = 'reeling';
  addSplash(state.bobber.x, state.bobber.y, 22);
  sfx.hook();
  say('Hooked!', 'Hold to reel — ease off when it surges', 2.2);
}
function finishFight(result) {
  const f = state.fight;
  if (result === 'caught') {
    const value = valueOf(f.species, f.weightKg);
    const entry = { species: f.species, weightKg: f.weightKg, value, minute: state.minute };
    state.catches.push(entry);
    state.coins += value;
    state.lastCatch = entry;
    state.cardTimer = 3.4;
    state.phase = 'caught';
    addSplash(360, WATER_Y + 30, 26);
    sfx.catchJingle(f.species.rarity === 'Rare' || f.species.rarity === 'Legendary');
    if (state.panel) renderPanel();
  } else {
    state.phase = 'idle';
    if (result === 'snapped') { sfx.snap(); say('Line snapped!', 'Ease off sooner when tension runs red', 2.6); }
    else { sfx.escape(); say('It slipped away…', 'Keep some tension — a slack line loses fish', 2.6); }
  }
  state.fight = null;
  state.bobber = null;
  state.approaching = null;
}
function newDay() {
  state.minute = 390; state.catches = []; state.coins = Math.max(state.coins, 40);
  state.phase = 'idle'; state.fight = null; state.bobber = null; state.approaching = null;
  say('A new day at Lanternmere', 'The lantern is lit, the lake is calm', 3);
  renderPanel();
}

// ---------- update ----------
function update(dt, t) {
  if (state.frozen || state.paused) return;
  if (state.phase !== 'summary') state.minute += dt * 1.55;
  if (state.minute >= 1200 && state.phase !== 'summary') {
    state.minute = 1200; state.phase = 'summary';
    state.fight = null; state.bobber = null;
  }
  if (state.messageTimer > 0) state.messageTimer -= dt;
  for (const rp of state.ripples) rp.age += dt;
  state.ripples = state.ripples.filter((r) => r.age < 1.6);
  for (const sp of state.splashes) { sp.age += dt; sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.vy += 620 * dt; }
  state.splashes = state.splashes.filter((s) => s.age < 0.8);
  for (const a of ambient) {
    a.x += a.dir * a.speed * dt;
    if (a.x > 1240) a.dir = -1;
    if (a.x < 380) a.dir = 1;
  }

  const stats = gearStats(state.gear);
  if (state.phase === 'charging') {
    state.power += state.powerDir * dt * 0.85;
    if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
    if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
  } else if (state.phase === 'flying') {
    state.flightT += dt / 0.85;
    state.bobber = flightPoint(Math.min(1, state.flightT), state.castPower, state.spot, stats.castBonus);
    if (state.flightT >= 1) landBobber();
  } else if (state.phase === 'waiting') {
    const a = state.approaching;
    if (a) { // the fish cruises in toward the bait
      const tx = state.bobber.x, ty = state.bobber.y + 62 + a.species.deep * 70;
      a.x += Math.sign(tx - a.x) * Math.min(Math.abs(tx - a.x), dt * 74);
      a.y += (ty - a.y) * dt * 1.4;
    }
    state.nibbleTimer -= dt;
    if (state.nibbleTimer <= 0 && state.waitTimer > 0.7) {
      state.nibbleTimer = 0.9 + random() * 1.6;
      addRipple(state.bobber.x, state.bobber.y);
      sfx.plip();
    }
    state.waitTimer -= dt;
    if (state.waitTimer <= 0) startBite();
  } else if (state.phase === 'bite') {
    state.biteTimer -= dt;
    if (state.biteTimer <= 0) { // missed it; the fish circles back, but not forever
      state.biteMisses += 1;
      if (state.biteMisses >= 2) {
        // Previously a missed bite looped waiting->bite indefinitely, so a
        // cast could never end without hooking. After two misses the fish
        // loses interest and the player casts again.
        state.phase = 'idle';
        state.bobber = null;
        state.approaching = null;
        sfx.escape();
        say('It lost interest…', 'Two missed strikes — cast again', 2.4);
      } else {
        state.phase = 'waiting';
        state.waitTimer = 2.4 + random() * 3;
        say('Too slow!', 'It is still circling — one more chance', 1.8);
      }
    }
  } else if (state.phase === 'reeling') {
    const result = updateFight(state.fight, dt, state.holding, stats.tensionTolerance, random);
    if (state.holding) {
      state.reelTick -= dt;
      if (state.reelTick <= 0) { state.reelTick = 0.07; sfx.reel(); }
    }
    if (state.fight && state.fight.leaping > 0 && !state.fight.leapSplashed) {
      // Once per leap: the old leaping<0.08 window spanned several frames and
      // spawned a fresh 14-particle splash on every one of them.
      state.fight.leapSplashed = true;
      const p = fishFightPos();
      addSplash(p.x, WATER_Y + 26, 14);
    }
    if (state.fight && state.fight.leaping === 0) state.fight.leapSplashed = false;
    if (result !== 'fighting') finishFight(result);
  } else if (state.phase === 'caught') {
    state.cardTimer -= dt;
    if (state.cardTimer <= 0) { state.phase = 'idle'; state.lastCatch = null; }
  }
}

// Where the hooked fish is on screen right now.
function fishFightPos() {
  const f = state.fight;
  const baseX = 400 + f.distance * 560;
  const baseY = WATER_Y + 66 + f.species.deep * 96;
  if (f.leaping > 0) {
    const t = f.leaping;
    return { x: baseX - t * 90, y: baseY - Math.sin(t * Math.PI) * 235, leap: t };
  }
  return { x: baseX, y: baseY, leap: 0 };
}

// ---------- render ----------
function drawBobber(x, y, dip, t) {
  const yy = y + Math.sin(t * 2.6) * 2.4 + dip;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.ellipse(x, yy + 5, 17, 5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#e8f2fa';
  ctx.beginPath(); ctx.arc(x, yy, 8.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e23b2e';
  ctx.beginPath(); ctx.arc(x, yy, 8.5, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(x - 1.6, yy - 17, 3.2, 10);
  ctx.fillStyle = '#ffd24a';
  ctx.beginPath(); ctx.arc(x, yy - 18, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  return yy;
}

function drawLine(tip, to, sag) {
  ctx.save();
  ctx.strokeStyle = 'rgba(240,248,255,0.9)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + to.x) / 2, (tip.y + to.y) / 2 + sag, to.x, to.y);
  ctx.stroke();
  ctx.restore();
}

function render(t) {
  drawScene(ctx, W, H, state.minute, t, state.ripples);
  const stats = gearStats(state.gear);

  // Ambient fish silhouettes under the surface
  for (const a of ambient) {
    drawFish(ctx, a.species, a.x, a.y + Math.sin(t * 1.4 + a.phase) * 7,
      56 * a.species.length, a.dir, t * 3 + a.phase, true, a.phase);
  }
  // Approaching fish while waiting / biting
  if ((state.phase === 'waiting' || state.phase === 'bite') && state.approaching) {
    const a = state.approaching;
    const dir = a.x <= state.bobber.x ? 1 : -1;
    drawFish(ctx, a.species, a.x, a.y, 96 * a.species.length, dir, t * 4.2, true, 5);
  }
  // Hooked fish
  let fightPos = null;
  if (state.phase === 'reeling' && state.fight) {
    fightPos = fishFightPos();
    const f = state.fight;
    const size = 108 * f.species.length * (0.75 + f.weightKg / Math.max(2, f.species.weight[1]) * 0.5);
    if (fightPos.leap > 0) {
      ctx.save();
      ctx.translate(fightPos.x, fightPos.y);
      ctx.rotate(-0.7 + fightPos.leap * 1.5);
      ctx.translate(-fightPos.x, -fightPos.y);
      drawFish(ctx, f.species, fightPos.x, fightPos.y, size, -1, t * 9, false, f.weightKg * 7);
      ctx.restore();
      addSplashHint(fightPos.x, WATER_Y + 30, t);
    } else {
      drawFish(ctx, f.species, fightPos.x, fightPos.y, size, -1, t * 6.5, true, f.weightKg * 7);
    }
  }

  drawSpotMarkers(ctx, SPOTS, state.spot.id, t,
    state.phase === 'idle' || state.phase === 'charging');

  // Aiming arc preview
  if (state.phase === 'charging' || (state.frozen && shot === 'cast')) {
    const pts = arcPoints(state.power, state.spot, stats.castBonus);
    ctx.save();
    pts.forEach((p, i) => {
      if (i % 2) return;
      ctx.fillStyle = `rgba(255,243,196,${0.55 + 0.45 * (i / pts.length)})`;
      ctx.strokeStyle = 'rgba(90,52,16,0.85)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });
    const end = pts[pts.length - 1];
    ctx.strokeStyle = '#ffe9b0'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(end.x, end.y, 30, 10, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  // Angler + rod bend by phase
  let bend = 0.08;
  if (state.phase === 'charging') bend = 0.08 + state.power * 0.3;
  if (state.phase === 'reeling' && state.fight) bend = 0.25 + (state.fight.tension / 100) * 0.75;
  const tip = drawAngler(ctx, bend, t);

  // Line + bobber
  if (state.phase === 'flying' && state.bobber) {
    drawLine(tip, state.bobber, 26);
    drawBobber(state.bobber.x, state.bobber.y, 0, t);
  } else if ((state.phase === 'waiting' || state.phase === 'bite') && state.bobber) {
    const dip = state.phase === 'bite' ? 13 : Math.max(0, Math.sin(t * 1.8)) * 3;
    drawLine(tip, { x: state.bobber.x, y: state.bobber.y + dip }, 44);
    drawBobber(state.bobber.x, state.bobber.y, dip, t);
    if (state.phase === 'bite') drawBiteIndicator(ctx, state.bobber.x, state.bobber.y, t);
  } else if (state.phase === 'reeling' && fightPos) {
    drawLine(tip, { x: fightPos.x - 30, y: fightPos.y - 6 }, fightPos.leap > 0 ? 6 : 30);
  }

  // Splashes
  ctx.fillStyle = 'rgba(235,248,255,0.92)';
  for (const sp of state.splashes) {
    ctx.beginPath(); ctx.arc(sp.x, sp.y, 3 - sp.age * 2.2, 0, Math.PI * 2); ctx.fill();
  }

  drawTopBar(ctx, state);
  if (state.phase === 'charging' || (state.frozen && shot === 'cast')) {
    drawPowerMeter(ctx, state.power, state.spot.name, sweetPower(state.spot, stats.castBonus));
  }
  if (state.phase === 'reeling' && state.fight) drawTensionMeter(ctx, state.fight);
  if (state.messageTimer > 0 || state.frozen) drawMessage(ctx, state.message, state.messageSub, t);
  if (state.phase === 'idle' && !state.frozen && state.messageTimer <= 0) {
    drawMessage(ctx, 'Hold to cast', `${state.spot.name} · ${state.bait.name} — release in the notch`, t);
  }
  if (state.phase === 'caught' && state.lastCatch) drawCatchCard(ctx, state.lastCatch, t);
  if (state.phase === 'summary') drawSummary(ctx, state);
}

function addSplashHint(x, y, t) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(x, y, 22 + i * 20 + Math.sin(t * 6 + i) * 4, 7 + i * 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------- input ----------
function pressDown() {
  ensureAudio();
  state.holding = true;
  if (state.phase === 'idle') startCharge();
  else if (state.phase === 'bite') hookSet();
}
function pressUp() {
  state.holding = false;
  if (state.phase === 'charging') releaseCast();
}
canvas.addEventListener('mousedown', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width * W;
  const y = (e.clientY - rect.top) / rect.height * H;
  if (state.phase === 'idle') {
    const near = SPOTS.find((s) => Math.abs(s.x - x) < 105 && y > 400 && y < 560);
    if (near && near !== state.spot) { chooseSpot(near); return; }
  }
  pressDown();
});
window.addEventListener('mouseup', pressUp);
canvas.addEventListener('touchstart', (e) => { e.preventDefault(); pressDown(); }, { passive: false });
window.addEventListener('touchend', pressUp);
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === ' ') { e.preventDefault(); pressDown(); }
  else if (k === '1' || k === '2' || k === '3') chooseSpot(SPOTS[Number(k) - 1]);
  else if (k === 'q') chooseBait(BAITS[0]);
  else if (k === 'w') chooseBait(BAITS[1]);
  else if (k === 'e') chooseBait(BAITS[2]);
  else if (k === 'l') togglePanel('log');
  else if (k === 'h') toggleHelp();
  else if (k === 'm') setMuteLabel(toggleMute());
  else if (k === 'p') togglePause();
  else if (k === 'r') newDay();
});
window.addEventListener('keyup', (e) => { if (e.key === ' ') pressUp(); });

const helpEl = document.getElementById('help');
function toggleHelp() { helpEl.style.display = helpEl.style.display === 'none' ? '' : 'none'; }
const muteBtn = document.getElementById('btn-mute');
function setMuteLabel(m) { muteBtn.textContent = m ? '🔇 (M)' : '🔊 (M)'; }
function togglePause() {
  state.paused = !state.paused;
  document.getElementById('paused').style.display = state.paused ? 'flex' : 'none';
}
document.getElementById('btn-log').addEventListener('click', () => togglePanel('log'));
document.getElementById('btn-shop').addEventListener('click', () => togglePanel('shop'));
document.getElementById('btn-help').addEventListener('click', toggleHelp);
muteBtn.addEventListener('click', () => setMuteLabel(toggleMute()));
document.getElementById('btn-pause').addEventListener('click', togglePause);

// ---------- staged scenes for screenshots (deterministic, frozen) ----------
function seedCatches(list) {
  state.catches = list.map(([id, weightKg, minute]) => {
    const species = SPECIES.find((s) => s.id === id);
    return { species, weightKg, value: valueOf(species, weightKg), minute };
  });
}
function stageShot(name) {
  state.frozen = true;
  if (name === 'cover') {
    state.minute = 1062; state.coins = 342;
    state.gear = { rod: 1, line: 1, baitbox: 1, lure: 1 };
    state.spot = SPOTS[2]; state.bait = BAITS[2];
    seedCatches([
      ['ember-minnow', 0.32, 430], ['pearl-trout', 1.24, 545], ['sunscale-carp', 3.1, 700],
      ['bramble-bream', 0.9, 815], ['reed-pike', 2.8, 930], ['dusk-bass', 2.15, 1005],
      ['velvet-catfish', 5.6, 1040],
    ]);
    const koi = SPECIES.find((s) => s.id === 'lantern-koi');
    state.fight = newFight(koi, 4.2);
    state.fight.distance = 0.62; state.fight.tension = 68;
    state.fight.surge = 0.7; state.fight.leaping = 0.46; state.fight.stamina = 0.55;
    state.phase = 'reeling';
    state.panel = 'log';
    say('Lantern Koi on the line!', 'Legendary — hold steady, ease on the surge', 99);
    addRipple(830, WATER_Y + 30); addRipple(760, WATER_Y + 44);
    state.ripples.forEach((r, i) => { r.age = 0.3 + i * 0.35; });
  } else if (name === 'cast') {
    state.minute = 565; state.coins = 128;
    state.spot = SPOTS[1]; state.bait = BAITS[0];
    seedCatches([['ember-minnow', 0.28, 430], ['pearl-trout', 0.95, 505], ['bramble-bream', 0.7, 545]]);
    state.phase = 'charging';
    state.power = sweetPower(state.spot, gearStats(state.gear).castBonus);
    say('Aim for the Reed Beds', 'Hold to charge — release in the white notch', 99);
  } else if (name === 'bite') {
    state.minute = 1018; state.coins = 214;
    state.spot = SPOTS[1]; state.bait = BAITS[2];
    seedCatches([
      ['pearl-trout', 1.1, 520], ['sunscale-carp', 2.6, 690], ['reed-pike', 1.9, 840],
      ['dusk-bass', 1.6, 955], ['ember-minnow', 0.35, 990],
    ]);
    const pike = SPECIES.find((s) => s.id === 'reed-pike');
    state.phase = 'bite';
    state.bobber = { x: 880, y: WATER_Y + 44 };
    state.approaching = { species: pike, x: 838, y: WATER_Y + 118 };
    say('It bites!', 'Press Space or click NOW to set the hook', 99);
    addRipple(880, WATER_Y + 44); addRipple(880, WATER_Y + 44);
    state.ripples[0].age = 0.25; state.ripples[1].age = 0.7;
  } else if (name === 'shop') {
    state.minute = 762; state.coins = 486;
    state.gear = { rod: 1, line: 1, baitbox: 0, lure: 1 };
    state.spot = SPOTS[0]; state.bait = BAITS[1];
    seedCatches([
      ['ember-minnow', 0.3, 440], ['pearl-trout', 1.3, 560], ['sunscale-carp', 3.8, 655],
      ['bramble-bream', 1.05, 715], ['reed-pike', 2.4, 745],
    ]);
    state.phase = 'idle';
    state.panel = 'shop';
    say('Tackle shop', 'Spend coins — every upgrade changes the fishing', 99);
  }
  renderPanel();
  renderPickbar();
}

// ---------- boot + loop ----------
renderPickbar();
if (shot) stageShot(shot);
else say('Lanternmere Lake', 'Hold mouse or Space to charge your first cast', 4);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = state.frozen ? 12.34 : now / 1000;
  update(dt, t);
  render(t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

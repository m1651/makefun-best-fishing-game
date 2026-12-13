// Heads-up display drawn on the canvas: big readable counters, clock,
// power and tension meters, spot markers, messages and the catch card.
import { drawFish } from './render-fish.js';

export function clockText(minute) {
  const h = Math.floor(minute / 60), m = Math.floor(minute % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function pill(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
}

export function drawTopBar(ctx, state) {
  ctx.save();
  pill(ctx, 14, 12, 560, 54, 'rgba(16,28,42,0.78)');
  ctx.strokeStyle = 'rgba(255,214,140,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(14, 12, 560, 54, 27); ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.font = '800 27px system-ui, sans-serif';
  ctx.fillStyle = '#ffd98c';
  ctx.fillText('🏮 Lanternmere', 32, 40);
  ctx.font = '800 25px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`🐟 ${state.catches.length}`, 268, 40);
  ctx.fillStyle = '#ffe27a';
  ctx.fillText(`🪙 ${state.coins}`, 352, 40);
  ctx.fillStyle = '#cfe8ff';
  ctx.fillText(`🕐 ${clockText(state.minute)}`, 452, 40);
  // Day progress bar
  pill(ctx, 14, 74, 560, 10, 'rgba(16,28,42,0.6)');
  const frac = Math.max(0, Math.min(1, (state.minute - 360) / 840));
  const g = ctx.createLinearGradient(14, 0, 574, 0);
  g.addColorStop(0, '#ffb347'); g.addColorStop(0.6, '#ffe27a'); g.addColorStop(1, '#b85a78');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.roundRect(14, 74, Math.max(10, 560 * frac), 10, 5); ctx.fill();
  ctx.restore();
}

export function drawSpotMarkers(ctx, spots, activeId, t, showAll) {
  ctx.save();
  ctx.textAlign = 'center';
  for (const spot of spots) {
    const active = spot.id === activeId;
    if (!showAll) continue;
    const y = 452 + spot.depth * 46;
    ctx.strokeStyle = active ? 'rgba(255,217,140,0.95)' : 'rgba(255,255,255,0.4)';
    ctx.lineWidth = active ? 3 : 2;
    ctx.setLineDash([8, 7]);
    ctx.beginPath();
    ctx.ellipse(spot.x, y, 86 + Math.sin(t * 2.4) * 4, 20, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    pill(ctx, spot.x - 92, y + 26, 184, 34, active ? 'rgba(90,52,16,0.88)' : 'rgba(16,28,42,0.66)');
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillStyle = active ? '#ffd98c' : '#e8f2fa';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${spot.key} · ${spot.name}`, spot.x, y + 44);
  }
  ctx.restore();
}

export function drawPowerMeter(ctx, power, spotName, sweet = 0.66) {
  ctx.save();
  const x = 492, y = 606, w = 420, h = 30;
  pill(ctx, x - 14, y - 44, w + 28, 92, 'rgba(16,28,42,0.82)');
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillStyle = '#ffd98c';
  ctx.textAlign = 'center';
  ctx.fillText(`CAST POWER — aim for ${spotName}`, x + w / 2, y - 22);
  pill(ctx, x, y, w, h, 'rgba(255,255,255,0.16)');
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, '#7dd87d'); g.addColorStop(0.62, '#ffe27a'); g.addColorStop(1, '#ff6b4a');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(8, w * power), h, 15); ctx.fill();
  // Perfect-cast band: accuracy > 0.9 means landing within ~42px of the
  // spot centre, i.e. about +/-0.05 of full power — show that whole window,
  // not just a hairline, so the target is readable at a glance.
  const halfBand = 0.051;
  ctx.fillStyle = 'rgba(255,255,255,0.38)';
  ctx.fillRect(x + w * Math.max(0, sweet - halfBand), y - 3,
    w * (Math.min(1, sweet + halfBand) - Math.max(0, sweet - halfBand)), h + 6);
  ctx.strokeStyle = 'rgba(16,28,42,0.9)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + w * Math.max(0, sweet - halfBand), y - 3,
    w * (Math.min(1, sweet + halfBand) - Math.max(0, sweet - halfBand)), h + 6);
  // Sweet-spot notch (centre of the band), outlined for contrast
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + w * sweet - 2, y - 5, 4, h + 10);
  ctx.strokeStyle = 'rgba(16,28,42,0.9)';
  ctx.strokeRect(x + w * sweet - 2, y - 5, 4, h + 10);
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('release in the white notch for a perfect cast', x + w / 2, y + h + 18);
  ctx.restore();
}

export function drawTensionMeter(ctx, fight) {
  ctx.save();
  const x = 482, y = 602, w = 440, h = 34;
  pill(ctx, x - 16, y - 50, w + 32, 108, 'rgba(16,28,42,0.85)');
  ctx.textAlign = 'center';
  ctx.font = '800 20px system-ui, sans-serif';
  // Warn on the actual lose conditions first (snap >92, slack <9), not only
  // on surges: a player can snap the line with no surge, or lose the fish to
  // slack while the old label still said everything was fine.
  const inDanger = fight.tension > 92 || fight.tension < 9;
  ctx.fillStyle = inDanger ? '#ff5040' : fight.surge > 0 ? '#ff9e7a' : '#ffd98c';
  const label = fight.tension > 92 ? '⚠ LINE ABOUT TO SNAP — RELEASE!'
    : fight.tension < 9 ? '⚠ SLACK LINE — HOLD TO REEL!'
    : fight.surge > 0.45 ? '⚠ IT SURGES — EASE OFF!' : 'HOLD to reel · RELEASE to ease';
  ctx.fillText(label, x + w / 2, y - 26);
  pill(ctx, x, y, w, h, 'rgba(255,255,255,0.16)');
  // Zones: slack / safe / danger
  ctx.fillStyle = 'rgba(110,180,255,0.5)';
  ctx.beginPath(); ctx.roundRect(x, y, w * 0.09, h, 15); ctx.fill();
  ctx.fillStyle = 'rgba(255,80,60,0.55)';
  ctx.fillRect(x + w * 0.92, y, w * 0.08 - 8, h);
  const t = Math.min(1, fight.tension / 100);
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, '#6ec6ff'); g.addColorStop(0.55, '#7dd87d'); g.addColorStop(0.85, '#ffe27a'); g.addColorStop(1, '#ff5040');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(10, w * t), h, 17); ctx.fill();
  // Zone boundary ticks drawn ON TOP of the fill (the zone tints underneath
  // get covered exactly when tension enters them, hiding the thresholds).
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + w * 0.09 - 1.5, y - 4, 3, h + 8);
  ctx.fillStyle = '#ff5040';
  ctx.fillRect(x + w * 0.92 - 1.5, y - 4, 3, h + 8);
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`LINE TENSION ${Math.round(fight.tension)}%   ·   fish ${Math.round(fight.distance * 42)} m out`, x + w / 2, y + h + 20);
  ctx.restore();
}

export function drawMessage(ctx, text, sub, t) {
  if (!text) return;
  ctx.save();
  ctx.textAlign = 'center';
  const bob = Math.sin(t * 3) * 3;
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(16,28,42,0.85)';
  ctx.strokeText(text, 640, 138 + bob);
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText(text, 640, 138 + bob);
  if (sub) {
    ctx.font = '700 21px system-ui, sans-serif';
    ctx.lineWidth = 5;
    ctx.strokeText(sub, 640, 176 + bob);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sub, 640, 176 + bob);
  }
  ctx.restore();
}

export function drawBiteIndicator(ctx, x, y, t) {
  ctx.save();
  const s = 1 + Math.sin(t * 14) * 0.16;
  ctx.translate(x, y - 54);
  ctx.scale(s, s);
  ctx.fillStyle = '#ff5040';
  ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('!', 0, 2);
  ctx.restore();
}

export function drawCatchCard(ctx, entry, t) {
  const { species, weightKg, value } = entry;
  ctx.save();
  const x = 400, y = 196, w = 480, h = 300;
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 26;
  pill(ctx, x, y, w, h, 'rgba(18,32,48,0.94)');
  ctx.shadowBlur = 0;
  ctx.strokeStyle = species.rarity === 'Legendary' ? '#ffd24a' : 'rgba(255,217,140,0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 24); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillStyle = '#ffd98c';
  ctx.fillText(species.rarity === 'Legendary' ? '✦ LEGENDARY CATCH ✦' : '— CAUGHT! —', x + w / 2, y + 40);
  drawFish(ctx, species, x + w / 2, y + 128, 300 * species.length * 0.72, 1, t * 6, false, weightKg * 10);
  ctx.font = '900 38px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(species.name, x + w / 2, y + 222);
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillStyle = '#cfe8ff';
  ctx.fillText(`${weightKg.toFixed(2)} kg   ·   ${species.rarity}`, x + w / 2, y + 256);
  ctx.fillStyle = '#ffe27a';
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillText(`+ ${value} coins`, x + w / 2, y + 288 - 6);
  ctx.restore();
}

export function drawSummary(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,18,32,0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  const x = 340, y = 130, w = 600, h = 460;
  pill(ctx, x, y, w, h, 'rgba(18,32,48,0.97)');
  ctx.strokeStyle = '#ffd98c'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 26); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = '900 42px system-ui, sans-serif';
  ctx.fillStyle = '#ffd98c';
  ctx.fillText('🌙 Day\'s End at Lanternmere', x + w / 2, y + 66);
  const worth = state.catches.reduce((a, c) => a + c.value, 0);
  const best = state.catches.reduce((a, c) => (c.value > (a?.value ?? -1) ? c : a), null);
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`Fish caught: ${state.catches.length}`, x + w / 2, y + 140);
  ctx.fillText(`Catch worth: ${worth} coins`, x + w / 2, y + 186);
  ctx.fillText(`Coins in purse: ${state.coins}`, x + w / 2, y + 232);
  if (best) {
    ctx.fillStyle = '#cfe8ff';
    ctx.fillText(`Best catch: ${best.species.name} (${best.weightKg.toFixed(2)} kg, ${best.value}c)`, x + w / 2, y + 286);
    drawFish(ctx, best.species, x + w / 2, y + 356, 240, 1, 2, false, 3);
  } else {
    ctx.fillStyle = '#cfe8ff';
    ctx.fillText('The lake kept its secrets today.', x + w / 2, y + 300);
  }
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillStyle = '#ffe27a';
  ctx.fillText('Press R for a new day', x + w / 2, y + h - 36);
  ctx.restore();
}

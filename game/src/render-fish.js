// Canvas-drawn fish and the angler. Every species gets its own body
// proportions, markings and fins — no two silhouettes are alike.
function bodyPath(ctx, L, H, species) {
  const snout = species.snout ? 0.62 : 0.5;
  ctx.beginPath();
  ctx.moveTo(-L / 2, 0);
  ctx.bezierCurveTo(-L * 0.28, -H * 0.62, L * 0.18, -H * 0.58, L * snout, -H * 0.08);
  ctx.bezierCurveTo(L * (snout + 0.04), H * 0.12, L * 0.2, H * 0.55, -L * 0.24, H * 0.55);
  ctx.bezierCurveTo(-L * 0.42, H * 0.4, -L / 2, H * 0.18, -L / 2, 0);
  ctx.closePath();
}

function drawMarkings(ctx, species, L, H, seed) {
  ctx.save();
  bodyPath(ctx, L, H, species);
  ctx.clip();
  ctx.fillStyle = species.mark;
  const p = species.pattern;
  if (p === 'stripes' || p === 'bands') {
    ctx.globalAlpha = 0.55;
    const n = p === 'stripes' ? 7 : 5;
    for (let i = 0; i < n; i++) {
      const x = -L * 0.36 + i * (L * 0.78 / n);
      ctx.beginPath();
      ctx.ellipse(x, 0, L * 0.035, H * 0.62, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p === 'stripe') {
    ctx.globalAlpha = 0.7;
    ctx.fillRect(-L / 2, -H * 0.1, L * 1.1, H * 0.2);
  } else if (p === 'spots' || p === 'glow') {
    ctx.globalAlpha = p === 'glow' ? 0.95 : 0.8;
    for (let i = 0; i < 26; i++) {
      const a = Math.sin(seed * 12.9 + i * 78.2) * 43758.5;
      const rx = (a - Math.floor(a)) * L * 0.85 - L * 0.42;
      const b = Math.sin(seed * 7.7 + i * 31.4) * 24634.6;
      const ry = ((b - Math.floor(b)) - 0.5) * H * 0.8;
      ctx.beginPath();
      ctx.arc(rx, ry, 2.2 + (i % 4), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p === 'scales') {
    ctx.globalAlpha = 0.4;
    ctx.strokeStyle = species.mark;
    ctx.lineWidth = 1.6;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) {
      ctx.beginPath();
      ctx.arc(-L * 0.4 + c * L * 0.1 + (r % 2) * 6, -H * 0.3 + r * H * 0.2, L * 0.055, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
  } else if (p === 'plates') {
    ctx.globalAlpha = 0.85;
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.ellipse(-L * 0.38 + i * L * 0.11, -H * 0.34, L * 0.045, H * 0.13, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p === 'koi') {
    ctx.globalAlpha = 0.92;
    const blobs = [[-0.28, -0.12, 0.16], [0.02, 0.16, 0.2], [0.3, -0.18, 0.14], [0.44, 0.05, 0.1]];
    for (const [bx, by, br] of blobs) {
      ctx.beginPath();
      ctx.ellipse(bx * L, by * H, br * L, br * H * 1.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Belly light
  const g = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(1, species.belly + 'cc');
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = g;
  ctx.fillRect(-L / 2, -H / 2, L * 1.15, H);
  ctx.restore();
}

// Draw a fish centred at (x,y), facing dir (+1 right, -1 left), size in px
// of body length. wiggle animates the tail; silhouette darkens it fully.
export function drawFish(ctx, species, x, y, size, dir = 1, wiggle = 0, silhouette = false, seed = 1) {
  const L = size;
  const H = species.eel ? size * 0.2 : size * (species.snout ? 0.34 : 0.46);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(Math.sin(wiggle) * 0.05);
  const tailSwing = Math.sin(wiggle * 2.2) * H * 0.35;
  const body = silhouette ? 'rgba(10,32,44,0.82)' : species.body;
  const fin = silhouette ? 'rgba(10,32,44,0.82)' : species.fin;

  // Tail fin
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.44, 0);
  ctx.quadraticCurveTo(-L * 0.72, -H * 0.62 + tailSwing, -L * 0.78, -H * 0.55 + tailSwing);
  ctx.quadraticCurveTo(-L * 0.66, tailSwing * 0.6, -L * 0.78, H * 0.55 + tailSwing);
  ctx.quadraticCurveTo(-L * 0.7, H * 0.6 + tailSwing, -L * 0.44, 0);
  ctx.fill();
  // Dorsal fin
  ctx.beginPath();
  ctx.moveTo(-L * 0.22, -H * 0.42);
  ctx.quadraticCurveTo(L * 0.02, -H * 0.95, L * 0.26, -H * 0.4);
  ctx.quadraticCurveTo(L * 0.02, -H * 0.3, -L * 0.22, -H * 0.42);
  ctx.fill();
  // Body
  if (silhouette) {
    ctx.fillStyle = body;
    bodyPath(ctx, L, H, species);
    ctx.fill();
  } else {
    const g = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
    g.addColorStop(0, species.body);
    g.addColorStop(1, species.belly);
    ctx.fillStyle = g;
    bodyPath(ctx, L, H, species);
    ctx.fill();
    drawMarkings(ctx, species, L, H, seed);
    ctx.strokeStyle = 'rgba(20,30,40,0.35)';
    ctx.lineWidth = 1.6;
    bodyPath(ctx, L, H, species);
    ctx.stroke();
  }
  // Pectoral fin
  ctx.fillStyle = fin;
  ctx.globalAlpha = silhouette ? 1 : 0.85;
  ctx.beginPath();
  ctx.ellipse(L * 0.16, H * 0.24, L * 0.13, H * 0.16, 0.7 + Math.sin(wiggle * 2.2) * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  if (!silhouette) {
    // Gill curve
    ctx.strokeStyle = 'rgba(20,30,40,0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(L * 0.3, 0, H * 0.4, -1.1, 1.1);
    ctx.stroke();
    // Eye
    const ex = L * (species.snout ? 0.48 : 0.36), ey = -H * 0.14;
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(ex, ey, Math.max(2.6, H * 0.085), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14202c';
    ctx.beginPath(); ctx.arc(ex + 1.5, ey, Math.max(1.8, H * 0.06), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(ex + 3, ey - 2, 1.6, 0, Math.PI * 2); ctx.fill();
    // Mouth
    ctx.strokeStyle = 'rgba(20,30,40,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(L * (species.snout ? 0.58 : 0.47), H * 0.08, H * 0.12, 0.3, 1.9);
    ctx.stroke();
    if (species.whiskers) {
      ctx.strokeStyle = species.fin;
      ctx.lineWidth = 2;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(L * 0.48, H * 0.1);
        ctx.quadraticCurveTo(L * 0.62, H * (0.1 + 0.22 * s), L * 0.56, H * (0.1 + 0.42 * s));
        ctx.stroke();
      }
    }
    if (species.pattern === 'glow') {
      ctx.shadowColor = '#d9a8ff';
      ctx.shadowBlur = 18;
      ctx.fillStyle = 'rgba(220,180,255,0.5)';
      bodyPath(ctx, L, H, species);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }
  ctx.restore();
}

// The angler on the dock: hat, coat, arms to the rod grip, rod with bend.
export function drawAngler(ctx, bend, t) {
  const x = 238, feet = 472;
  ctx.save();
  // Legs + boots
  ctx.strokeStyle = '#3a3f4a'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 4, feet - 52); ctx.lineTo(x - 10, feet - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8, feet - 52); ctx.lineTo(x + 16, feet - 4); ctx.stroke();
  ctx.fillStyle = '#2b2f38';
  ctx.fillRect(x - 22, feet - 8, 24, 8);
  ctx.fillRect(x + 6, feet - 8, 24, 8);
  // Coat
  const coat = ctx.createLinearGradient(x, feet - 130, x, feet - 40);
  coat.addColorStop(0, '#c95f38'); coat.addColorStop(1, '#9c3f22');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(x - 20, feet - 44);
  ctx.quadraticCurveTo(x - 24, feet - 112, x - 6, feet - 126);
  ctx.lineTo(x + 18, feet - 126);
  ctx.quadraticCurveTo(x + 30, feet - 96, x + 24, feet - 44);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7e3018';
  ctx.fillRect(x - 20, feet - 62, 45, 7); // belt
  // Scarf
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.ellipse(x + 5, feet - 124, 15, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 6, feet - 120);
  ctx.quadraticCurveTo(x - 22 - Math.sin(t * 2) * 3, feet - 96, x - 14, feet - 82);
  ctx.lineTo(x - 2, feet - 88); ctx.closePath(); ctx.fill();
  // Head + hat
  ctx.fillStyle = '#f0c297';
  ctx.beginPath(); ctx.arc(x + 6, feet - 142, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5d4a2f';
  ctx.beginPath(); ctx.ellipse(x + 6, feet - 152, 26, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 11, feet - 152);
  ctx.quadraticCurveTo(x + 4, feet - 176, x + 22, feet - 152);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e2543e';
  ctx.fillRect(x - 10, feet - 158, 32, 5);
  // Eye
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(x + 15, feet - 142, 2.2, 0, Math.PI * 2); ctx.fill();
  // Arms to grip
  const grip = { x: x + 52, y: feet - 104 };
  ctx.strokeStyle = '#b34f2c'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(x + 16, feet - 116); ctx.quadraticCurveTo(x + 40, feet - 104, grip.x, grip.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 10, feet - 108); ctx.quadraticCurveTo(x + 34, feet - 92, grip.x - 14, grip.y + 12); ctx.stroke();
  ctx.fillStyle = '#f0c297';
  ctx.beginPath(); ctx.arc(grip.x, grip.y, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(grip.x - 14, grip.y + 12, 6, 0, Math.PI * 2); ctx.fill();
  // Rod: quadratic from grip to tip, bowed by bend (0..1)
  const tip = { x: 372 - bend * 46, y: 318 + bend * 58 };
  const ctrl = { x: (grip.x + tip.x) / 2 + 10, y: (grip.y + tip.y) / 2 - 26 + bend * 44 };
  ctx.strokeStyle = '#4a3520'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(grip.x - 26, grip.y + 20); ctx.lineTo(grip.x + 6, grip.y - 4); ctx.stroke();
  ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(grip.x, grip.y); ctx.quadraticCurveTo(ctrl.x, ctrl.y, tip.x, tip.y); ctx.stroke();
  // Reel
  ctx.fillStyle = '#c8ccd4';
  ctx.beginPath(); ctx.arc(grip.x - 2, grip.y + 13, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a606c';
  ctx.beginPath(); ctx.arc(grip.x - 2, grip.y + 13, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  return tip;
}

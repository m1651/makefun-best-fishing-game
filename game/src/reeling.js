// The reeling duel: hold to gain line, ease off when the fish surges.
// Pure state update so the tension model is easy to reason about.
export function newFight(species, weightKg) {
  const heft = species.fight * (0.7 + weightKg / Math.max(1, species.weight[1]));
  return {
    species, weightKg,
    distance: 1,            // 1 = far out, 0 = at the dock
    tension: 34,            // 0..100 line tension
    stamina: 1,             // fish tires as you hold steady pressure
    surge: 0,               // current surge strength 0..1
    surgeTimer: 1.2,
    overTimer: 0,           // time spent in the danger zone
    slackTimer: 0,          // time spent with a slack line
    heft,
    leapTimer: 2.4,
    leaping: 0,             // 0..1 leap progress when > 0
  };
}

// dt seconds; reeling = player holding; tolerance from line upgrade.
// Returns 'fighting' | 'caught' | 'snapped' | 'escaped'.
export function updateFight(f, dt, reeling, tolerance, random) {
  f.surgeTimer -= dt;
  if (f.surgeTimer <= 0) {
    f.surge = random() < 0.62 ? 0.45 + random() * 0.55 : 0;
    f.surgeTimer = f.surge > 0 ? 0.9 + random() * 1.3 : 0.8 + random() * 1.6;
  }
  // Balance (simulation-checked with a hold-below-threshold bot, tolerance 1):
  // the old constants made every heavy fish uncatchable — a max-weight Reed
  // Pike, Catfish, Sturgeon and Lantern Koi all went 0/30 under every
  // hold/ease threshold, because tension rose so fast that the easing drift
  // outran the line gained while reeling. These constants keep a steep
  // gradient (minnow ~6s, max pike ~17s, max koi ~50s at ~70% bot success)
  // while making the top fish hard rather than impossible. The heft factor
  // is also floored so reeling can never push a fish backwards.
  const surgeForce = f.surge * 30 * f.heft * (0.45 + 0.55 * f.stamina);

  if (reeling) {
    f.tension += (17 * f.heft + surgeForce) * dt;
    if (f.tension < 88) f.distance -= dt * 0.20 * Math.max(0.45, 1.25 - f.heft * 0.3) * (1.35 - f.stamina * 0.55);
    f.stamina = Math.max(0.15, f.stamina - dt * 0.085);
    f.slackTimer = 0;
  } else {
    f.tension -= 64 * dt;
    f.distance += dt * (0.008 + f.surge * 0.028 * f.heft);
    if (f.tension < 9) f.slackTimer += dt; else f.slackTimer = 0;
  }
  f.tension += surgeForce * 0.35 * dt * (reeling ? 0 : 1);
  f.tension = Math.max(0, Math.min(104, f.tension));
  f.distance = Math.max(0, Math.min(1.08, f.distance));

  if (f.tension > 92) f.overTimer += dt; else f.overTimer = Math.max(0, f.overTimer - dt * 1.6);
  if (f.overTimer > 0.85 * tolerance) return 'snapped';
  if (f.slackTimer > 2.6) return 'escaped';
  if (f.distance <= 0.02) return 'caught';
  if (f.distance >= 1.07) return 'escaped';

  f.leapTimer -= dt;
  if (f.leapTimer <= 0 && f.leaping === 0) { f.leaping = 0.0001; f.leapTimer = 2.6 + random() * 2.6; }
  if (f.leaping > 0) { f.leaping += dt / 0.85; if (f.leaping >= 1) f.leaping = 0; }
  return 'fighting';
}

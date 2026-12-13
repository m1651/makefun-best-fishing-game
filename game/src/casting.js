// Casting maths: aim, charge power, and the bobber's flight arc.
export const ROD_TIP = { x: 372, y: 318 };
export const WATER_Y = 438;

// Where a cast of the given power (0..1) lands, given the chosen spot and
// rod bonus. A perfect-power cast lands in the heart of the spot.
export function landingPoint(power, spot, castBonus) {
  const reach = 90 + power * 820 * castBonus;
  const x = Math.min(1220, ROD_TIP.x + reach);
  return { x, y: WATER_Y + 14 + spot.depth * 46 };
}

// Points along the flight arc, for the aiming dotted preview.
export function arcPoints(power, spot, castBonus, steps = 26) {
  const end = landingPoint(power, spot, castBonus);
  const peak = 130 + power * 190;
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    pts.push({
      x: ROD_TIP.x + (end.x - ROD_TIP.x) * t,
      y: ROD_TIP.y + (end.y - ROD_TIP.y) * t - Math.sin(t * Math.PI) * peak,
    });
  }
  return pts;
}

// Position of the flying bobber at flight progress t (0..1).
export function flightPoint(t, power, spot, castBonus) {
  const pts = arcPoints(power, spot, castBonus, 40);
  const i = Math.min(40, Math.floor(t * 40));
  return pts[i];
}

// How well the landing matches the chosen spot: 1 = dead centre.
export function spotAccuracy(landingX, spot) {
  const off = Math.abs(landingX - spot.x);
  return Math.max(0.25, 1 - off / 420);
}

// Power whose landing sits in the heart of a spot.
export function sweetPower(spot, castBonus) {
  return Math.max(0.05, Math.min(0.98, (spot.x - ROD_TIP.x - 90) / (820 * castBonus)));
}

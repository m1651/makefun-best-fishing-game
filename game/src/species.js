// The ten fish of Lanternmere Lake. Every species is original: its own
// silhouette proportions, palette, markings, home water and daily habits.
export const SPECIES = [
  { id:'ember-minnow', name:'Ember Minnow', rarity:'Common', weight:[0.08,0.4], value:6,
    spots:['shallows','reeds'], bait:['worm','corn'], hours:[6,20], fight:0.35, length:0.55,
    body:'#f2a65a', belly:'#ffe3b3', fin:'#d96f32', mark:'#b34a1f', pattern:'bands', deep:0.25 },
  { id:'pearl-trout', name:'Pearl Trout', rarity:'Common', weight:[0.4,1.6], value:18,
    spots:['shallows','deep'], bait:['worm','lure'], hours:[6,11], fight:0.7, length:0.9,
    body:'#9fc6c9', belly:'#f4fbf7', fin:'#5d8f96', mark:'#e8f6ff', pattern:'spots', deep:0.45 },
  { id:'reed-pike', name:'Reed Pike', rarity:'Uncommon', weight:[1.2,4.5], value:42,
    spots:['reeds'], bait:['lure','worm'], hours:[7,19], fight:1.15, length:1.5,
    body:'#5f7d4f', belly:'#d9e6b8', fin:'#3d5a34', mark:'#2c4426', pattern:'stripes', deep:0.35, snout:true },
  { id:'dusk-bass', name:'Dusk Bass', rarity:'Uncommon', weight:[0.8,3.2], value:38,
    spots:['reeds','deep'], bait:['lure','corn'], hours:[15,20], fight:1.0, length:1.1,
    body:'#4f6f8f', belly:'#cfdde8', fin:'#33465e', mark:'#22344a', pattern:'stripe', deep:0.55 },
  { id:'sunscale-carp', name:'Sunscale Carp', rarity:'Common', weight:[1.0,5.0], value:30,
    spots:['shallows','deep'], bait:['corn','worm'], hours:[9,18], fight:0.85, length:1.25,
    body:'#d9a441', belly:'#ffe9ae', fin:'#b07a24', mark:'#8a5a14', pattern:'scales', deep:0.6, whiskers:true },
  { id:'velvet-catfish', name:'Velvet Catfish', rarity:'Rare', weight:[2.5,9.0], value:85,
    spots:['deep','reeds'], bait:['worm'], hours:[17,20], fight:1.35, length:1.45,
    body:'#5b4a72', belly:'#b8a8cc', fin:'#3e3154', mark:'#2c2140', pattern:'plain', deep:0.85, whiskers:true },
  { id:'violet-eel', name:'Violet Eel', rarity:'Rare', weight:[0.6,2.4], value:95,
    spots:['deep'], bait:['lure','worm'], hours:[18,20], fight:1.25, length:1.7,
    body:'#7a4fa3', belly:'#d9b8f2', fin:'#55337a', mark:'#e9c8ff', pattern:'glow', deep:0.8, eel:true },
  { id:'mist-sturgeon', name:'Mist Sturgeon', rarity:'Rare', weight:[4.0,14.0], value:150,
    spots:['deep'], bait:['corn','worm'], hours:[6,10], fight:1.6, length:1.8,
    body:'#7d8b99', belly:'#e3e9ee', fin:'#55636f', mark:'#f2f6f8', pattern:'plates', deep:0.9, snout:true },
  { id:'bramble-bream', name:'Bramble Bream', rarity:'Common', weight:[0.3,1.4], value:14,
    spots:['shallows','reeds'], bait:['corn'], hours:[8,17], fight:0.5, length:0.8,
    body:'#a8b56b', belly:'#eef2c8', fin:'#77854a', mark:'#5c6a36', pattern:'bands', deep:0.4 },
  { id:'lantern-koi', name:'Lantern Koi', rarity:'Legendary', weight:[1.5,6.5], value:320,
    spots:['shallows','deep'], bait:['lure','corn'], hours:[17,20], fight:1.8, length:1.35,
    body:'#f6f0e2', belly:'#ffffff', fin:'#f0a35e', mark:'#e2543e', pattern:'koi', deep:0.3, whiskers:true },
];

export function rarityWeight(species, spotId, baitId, hour, lureBonus) {
  let w = { Common: 100, Uncommon: 46, Rare: 17, Legendary: 4 }[species.rarity];
  if (species.spots.includes(spotId)) w *= 2.6; else w *= 0.12;
  if (species.bait.includes(baitId)) w *= 1.9; else w *= 0.35;
  const [from, to] = species.hours;
  if (hour >= from && hour <= to) w *= 1.7; else w *= 0.18;
  if (species.rarity === 'Rare' || species.rarity === 'Legendary') w *= 1 + lureBonus;
  return w;
}

export function pickSpecies(random, spotId, baitId, hour, lureBonus = 0) {
  const weights = SPECIES.map((s) => rarityWeight(s, spotId, baitId, hour, lureBonus));
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = random() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export function rollWeight(random, species) {
  const [lo, hi] = species.weight;
  // Skew toward modest fish; the monsters stay memorable.
  const t = Math.pow(random(), 1.45);
  return Math.round((lo + (hi - lo) * t) * 100) / 100;
}

export function valueOf(species, weightKg) {
  const [lo, hi] = species.weight;
  const sizeBonus = 0.7 + 0.9 * ((weightKg - lo) / Math.max(0.01, hi - lo));
  return Math.max(1, Math.round(species.value * sizeBonus));
}

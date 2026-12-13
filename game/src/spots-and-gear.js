// Fishing spots around the dock, baits, and the tackle-shop upgrades.
export const SPOTS = [
  { id:'shallows', name:'Sunlit Shallows', key:'1', x:620, depth:0.3,
    blurb:'Warm, bright, full of small fry.' },
  { id:'reeds', name:'Reed Beds', key:'2', x:880, depth:0.55,
    blurb:'Ambush country. Pike lurk here.' },
  { id:'deep', name:'The Deep Hollow', key:'3', x:1120, depth:0.92,
    blurb:'Cold and dark. Big things sleep below.' },
];

export const BAITS = [
  { id:'worm', name:'Worm', key:'Q', blurb:'Honest all-rounder' },
  { id:'corn', name:'Sweet Corn', key:'W', blurb:'Carp and bream love it' },
  { id:'lure', name:'Glow Lure', key:'E', blurb:'Tempts hunters at dusk' },
];

// Each upgrade track has three purchasable levels beyond the starting kit.
// Effects are read live by casting, reeling and bite timing.
export const UPGRADES = [
  { id:'rod', name:'Willow Rod', icon:'🎣', prices:[60,140,280],
    levels:['Bamboo pole','Willow rod','Carbon rod','Tournament rod'],
    effect:(lvl)=>`Cast power +${lvl*18}%` },
  { id:'line', name:'Braided Line', icon:'🧵', prices:[50,120,240],
    levels:['Cotton line','Nylon line','Braided line','Titan braid'],
    effect:(lvl)=>`Tension tolerance +${lvl*22}%` },
  { id:'baitbox', name:'Bait Box', icon:'🪱', prices:[45,110,220],
    levels:['Tin of worms','Fresh bait box','Scented baits','Master bait kit'],
    effect:(lvl)=>`Bites come ${lvl*18}% sooner` },
  { id:'lure', name:'Lucky Lure', icon:'✨', prices:[80,180,360],
    levels:['Plain hook','Painted lure','Glow lure','Moonlit lure'],
    effect:(lvl)=>`Rare fish odds +${lvl*35}%` },
];

export function gearStats(gear) {
  return {
    castBonus: 1 + gear.rod * 0.18,
    tensionTolerance: 1 + gear.line * 0.22,
    biteSpeed: 1 + gear.baitbox * 0.18,
    rareBonus: gear.lure * 0.35,
  };
}

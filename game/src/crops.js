// The five crops. Each pays off on its own schedule and loves one season:
// in its favourite season it grows a day faster and sells for half again.
// The heart of the game is choosing what to plant now against what the
// coming season will reward.
export const CROPS = [
  {
    id: 'bayam', name: 'Bayam', days: 2, seedCost: 3, sellPrice: 7,
    loves: 'spring', color: '#3f9142', fruit: '#58b368',
    blurb: 'Fast greens. Two days, best in Spring.',
  },
  {
    id: 'wortel', name: 'Wortel', days: 3, seedCost: 4, sellPrice: 12,
    loves: 'autumn', color: '#e07b2a', fruit: '#f39c3d',
    blurb: 'Carrots sweeten in Autumn soil.',
  },
  {
    id: 'tomat', name: 'Tomat', days: 4, seedCost: 6, sellPrice: 19,
    loves: 'summer', color: '#c0392b', fruit: '#e74c3c',
    blurb: 'Tomatoes ripen under the Summer sun.',
  },
  {
    id: 'ubi', name: 'Ubi', days: 5, seedCost: 7, sellPrice: 27,
    loves: 'winter', color: '#7d4a8c', fruit: '#a06bb4',
    blurb: 'Sweet potatoes store well through Winter.',
  },
  {
    id: 'labu', name: 'Labu', days: 6, seedCost: 9, sellPrice: 36,
    loves: 'autumn', color: '#d9822b', fruit: '#f39c3d',
    blurb: 'Pumpkins: slow, heavy, worth it in Autumn.',
  },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || null;
}

// Growth stages shown on a bed: seed, sprout, young, mature, ready.
export function stageOf(growth, days) {
  if (growth <= 0) return 0;
  const f = growth / days;
  if (f >= 1) return 4;
  if (f >= 0.72) return 3;
  if (f >= 0.38) return 2;
  return 1;
}

export const STAGE_NAMES = ['Seed', 'Sprout', 'Young', 'Mature', 'Ready'];

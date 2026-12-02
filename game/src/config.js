// Seasonplot — a gardening game about planting what the season rewards.
// Canvas and layout constants live here; every module reads from CFG.
export const CFG = {
  width: 960,
  height: 640,

  // Garden grid: 4 columns x 3 rows of beds, each bed holds 6 plants (3x2).
  cols: 4,
  rows: 3,
  bedW: 148,
  bedH: 128,
  bedGap: 10,
  gardenX: 18,
  gardenY: 84,

  // Right-hand panel (inventory, shop, goal).
  panelX: 664,
  panelW: 280,

  // A year is 28 days: four seasons of 7 days each.
  daysPerSeason: 7,
  totalDays: 28,
  goalCoins: 320,
  startCoins: 40,

  // Soil behaviour, applied once per day at dusk.
  waterAmount: 55,       // moisture added by one watering
  moistureNeed: 25,      // a crop only grows on a day it ends this wet
  drySunny: 30,          // moisture lost on a sunny day
  dryCloudy: 15,
  rainGain: 45,          // moisture gained on a rainy day
  fertilityPerHarvest: 12,
  compostGain: 45,
  compostCost: 4,

  palette: {
    skySpring: '#bfe8c8', skySummer: '#aee3f5', skyAutumn: '#f6d9a8', skyWinter: '#dfe9f2',
    soilDry: '#b98a5e', soilWet: '#7a5230', soilEdge: '#6b4423',
    grass: '#7fb069', grassDark: '#5e8c4a',
    wood: '#8a5a33', woodDark: '#6f4525',
    panel: '#fff8e7', panelEdge: '#d9c48f', ink: '#3d2b1f', muted: '#8a7455',
    gold: '#e9b44c', leaf: '#3f9142', leafDark: '#2c6e31',
    water: '#4aa3df', danger: '#c0392b',
  },
};

export const SEASONS = [
  { id: 'spring', name: 'Spring', sky: CFG.palette.skySpring, tint: '#58a65c' },
  { id: 'summer', name: 'Summer', sky: CFG.palette.skySummer, tint: '#e9b44c' },
  { id: 'autumn', name: 'Autumn', sky: CFG.palette.skyAutumn, tint: '#d9822b' },
  { id: 'winter', name: 'Winter', sky: CFG.palette.skyWinter, tint: '#7fa8c9' },
];

export function seasonOfDay(day) {
  const idx = Math.min(3, Math.floor((day - 1) / CFG.daysPerSeason));
  return SEASONS[idx];
}

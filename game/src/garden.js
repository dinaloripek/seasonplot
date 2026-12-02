// The garden's state and rules: beds carry moisture and fertility between
// days, crops grow only on days they end wet enough, and the season bends
// both growth speed and selling prices. Pure logic — no drawing here.
import { CFG, seasonOfDay } from './config.js';
import { CROPS, cropById } from './crops.js';
import { weatherForDay } from './weather.js';

export function newGarden(seed) {
  const beds = [];
  for (let i = 0; i < CFG.cols * CFG.rows; i++) {
    beds.push({ crop: null, growth: 0, moisture: 40, fertility: 70, pulse: 0 });
  }
  const seeds = {};
  const harvest = {};
  for (const c of CROPS) { seeds[c.id] = 0; harvest[c.id] = 0; }
  seeds.bayam = 4;
  seeds.wortel = 3;
  return {
    seed, day: 1, beds, seeds, harvest,
    coins: CFG.startCoins,
    tool: 'plant', cropChoice: 'bayam',
    cursor: 0, over: false, won: false,
    stats: { planted: 0, harvested: 0, watered: 0, sold: 0 },
    message: 'Plant seeds, keep beds wet, sell what the season rewards.',
  };
}

export function weatherToday(g) { return weatherForDay(g.seed, g.day); }
export function weatherTomorrow(g) { return weatherForDay(g.seed, g.day + 1); }

// Price a harvested crop fetches if sold on the current day.
export function sellPriceNow(g, crop) {
  const season = seasonOfDay(g.day);
  return crop.loves === season.id ? Math.round(crop.sellPrice * 1.5) : crop.sellPrice;
}

// Days a crop needs when planted today (its favourite season shaves one).
export function daysNeeded(g, crop) {
  const season = seasonOfDay(g.day);
  return crop.loves === season.id ? Math.max(1, crop.days - 1) : crop.days;
}

export function plant(g, bedIdx) {
  const bed = g.beds[bedIdx];
  const crop = cropById(g.cropChoice);
  if (bed.crop) { g.message = 'That bed is already growing something.'; return 'deny'; }
  if (g.seeds[crop.id] <= 0) { g.message = `No ${crop.name} seeds — buy some in the panel.`; return 'deny'; }
  g.seeds[crop.id]--;
  bed.crop = crop.id;
  bed.growth = 0;
  bed.pulse = 1;
  g.stats.planted++;
  g.message = `Planted ${crop.name} — ready in about ${daysNeeded(g, crop)} wet days.`;
  return 'plant';
}

export function water(g, bedIdx) {
  const bed = g.beds[bedIdx];
  bed.moisture = Math.min(100, bed.moisture + CFG.waterAmount);
  bed.pulse = 1;
  g.stats.watered++;
  g.message = 'Watered. Wet soil grows; dry soil waits.';
  return 'water';
}

export function harvestBed(g, bedIdx) {
  const bed = g.beds[bedIdx];
  if (!bed.crop) { g.message = 'Nothing to harvest there yet.'; return 'deny'; }
  const crop = cropById(bed.crop);
  if (bed.growth < daysNeeded(g, crop)) {
    g.message = `${crop.name} is still growing — give it wet days.`;
    return 'deny';
  }
  g.harvest[crop.id] += 6;
  bed.crop = null;
  bed.growth = 0;
  bed.fertility = Math.max(0, bed.fertility - CFG.fertilityPerHarvest);
  bed.pulse = 1;
  g.stats.harvested += 6;
  g.message = `Harvested 6 ${crop.name}. Sell while the season loves them.`;
  return 'harvest';
}

export function compost(g, bedIdx) {
  const bed = g.beds[bedIdx];
  if (g.coins < CFG.compostCost) { g.message = 'Compost costs 4 coins — sell something first.'; return 'deny'; }
  g.coins -= CFG.compostCost;
  bed.fertility = Math.min(100, bed.fertility + CFG.compostGain);
  bed.pulse = 1;
  g.message = 'Compost worked in. Rich soil grows faster.';
  return 'compost';
}

export function applyTool(g, bedIdx) {
  if (g.over) return 'deny';
  if (g.tool === 'plant') return plant(g, bedIdx);
  if (g.tool === 'water') return water(g, bedIdx);
  if (g.tool === 'harvest') return harvestBed(g, bedIdx);
  return compost(g, bedIdx);
}

export function buySeed(g, cropId) {
  const crop = cropById(cropId);
  if (g.coins < crop.seedCost) { g.message = `A ${crop.name} seed costs ${crop.seedCost} coins.`; return 'deny'; }
  g.coins -= crop.seedCost;
  g.seeds[cropId]++;
  g.message = `Bought a ${crop.name} seed.`;
  return 'buy';
}

export function sellAll(g) {
  let total = 0;
  let count = 0;
  for (const c of CROPS) {
    total += g.harvest[c.id] * sellPriceNow(g, c);
    count += g.harvest[c.id];
    g.harvest[c.id] = 0;
  }
  if (count === 0) { g.message = 'The basket is empty — harvest something first.'; return 'deny'; }
  g.coins += total;
  g.stats.sold += count;
  g.message = `Sold ${count} produce for ${total} coins.`;
  return 'sell';
}

export function harvestValue(g) {
  return CROPS.reduce((sum, c) => sum + g.harvest[c.id] * sellPriceNow(g, c), 0);
}

// Dusk: weather settles the soil, wet crops grow, the calendar turns.
export function endDay(g) {
  if (g.over) return null;
  const weather = weatherToday(g);
  let grew = 0;
  let ready = 0;
  for (const bed of g.beds) {
    if (weather.id === 'rain') bed.moisture = Math.min(100, bed.moisture + CFG.rainGain);
    else if (weather.id === 'cloudy') bed.moisture = Math.max(0, bed.moisture - CFG.dryCloudy);
    else bed.moisture = Math.max(0, bed.moisture - CFG.drySunny);
    if (bed.crop) {
      const crop = cropById(bed.crop);
      if (bed.moisture >= CFG.moistureNeed) {
        const rate = bed.fertility >= 60 ? 1.25 : bed.fertility < 30 ? 0.6 : 1;
        const before = bed.growth;
        bed.growth = Math.min(daysNeeded(g, crop), bed.growth + rate);
        if (bed.growth > before) grew++;
        if (bed.growth >= daysNeeded(g, crop)) ready++;
      }
    }
  }
  const summary = { weather, grew, ready };
  g.day++;
  if (g.day > CFG.totalDays) {
    g.over = true;
    g.won = g.coins + harvestValue(g) >= CFG.goalCoins;
  }
  return summary;
}

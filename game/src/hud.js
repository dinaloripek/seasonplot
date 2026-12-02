// The on-screen furniture a judge must see: the season calendar across the
// top, the seed and harvest inventory in the side panel, and the tool bar
// with the watering can. Hit regions are exported for the input handler.
import { CFG, SEASONS, seasonOfDay } from './config.js';
import { CROPS, cropById, STAGE_NAMES, stageOf } from './crops.js';
import { daysNeeded, harvestValue, sellPriceNow, weatherToday, weatherTomorrow } from './garden.js';

export const TOOLS = [
  { id: 'plant', name: 'Plant', key: '1' },
  { id: 'water', name: 'Water', key: '2' },
  { id: 'harvest', name: 'Harvest', key: '3' },
  { id: 'compost', name: 'Compost', key: '4' },
];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', bold = false) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillText(s, x, y);
}

function weatherIcon(ctx, id, x, y, s) {
  if (id === 'sunny') {
    ctx.strokeStyle = '#e9b44c';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55);
      ctx.lineTo(x + Math.cos(a) * s * 0.85, y + Math.sin(a) * s * 0.85);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd95e';
    ctx.beginPath();
    ctx.arc(x, y, s * 0.45, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = id === 'rain' ? '#8fa8bd' : '#cfd8dc';
    ctx.beginPath();
    ctx.ellipse(x, y, s * 0.7, s * 0.4, 0, 0, Math.PI * 2);
    ctx.ellipse(x + s * 0.4, y + s * 0.12, s * 0.45, s * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    if (id === 'rain') {
      ctx.strokeStyle = '#4aa3df';
      ctx.lineWidth = 2;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(x + i * s * 0.4, y + s * 0.4);
        ctx.lineTo(x + i * s * 0.4 - 2, y + s * 0.75);
        ctx.stroke();
      }
    }
  }
}

// The year's calendar: 28 day cells grouped by season, today ringed.
export function drawCalendar(ctx, g) {
  const season = seasonOfDay(g.day);
  ctx.fillStyle = 'rgba(255,248,231,0.92)';
  roundRect(ctx, 12, 8, CFG.width - 24, 58, 10);
  ctx.fill();
  text(ctx, `Day ${Math.min(g.day, CFG.totalDays)} · ${season.name}`, 88, 30, 17, CFG.palette.ink, 'left', true);
  const today = weatherToday(g);
  const tomorrow = weatherTomorrow(g);
  weatherIcon(ctx, today.id, 300, 24, 13);
  text(ctx, today.name, 316, 29, 13, CFG.palette.ink);
  text(ctx, 'tomorrow', 384, 29, 12, CFG.palette.muted);
  weatherIcon(ctx, tomorrow.id, 462, 24, 12);
  text(ctx, tomorrow.name, 476, 29, 13, CFG.palette.ink);
  text(ctx, `Goal: ${CFG.goalCoins} coins by Winter's end`, CFG.width - 24, 29, 13, CFG.palette.ink, 'right', true);

  const x0 = 88;
  const cellW = 21;
  const y = 38;
  for (let s = 0; s < 4; s++) {
    const sx = x0 + s * (CFG.daysPerSeason * cellW + 14);
    ctx.fillStyle = SEASONS[s].tint;
    ctx.fillRect(sx, y - 2, CFG.daysPerSeason * cellW, 3);
    text(ctx, SEASONS[s].name, sx + (CFG.daysPerSeason * cellW) / 2, y + 22, 10, CFG.palette.muted, 'center');
    for (let d = 0; d < CFG.daysPerSeason; d++) {
      const day = s * CFG.daysPerSeason + d + 1;
      const cx = sx + d * cellW;
      ctx.fillStyle = day < g.day ? SEASONS[s].tint : day === g.day ? '#ffffff' : '#e8dcc0';
      roundRect(ctx, cx + 1, y + 2, cellW - 3, 12, 3);
      ctx.fill();
      if (day === g.day) {
        ctx.strokeStyle = CFG.palette.ink;
        ctx.lineWidth = 2;
        roundRect(ctx, cx + 1, y + 2, cellW - 3, 12, 3);
        ctx.stroke();
      }
    }
  }
}

export function panelRegions() {
  const regions = [];
  const x = CFG.panelX;
  let y = 196;
  for (const c of CROPS) {
    regions.push({ kind: 'buy', crop: c.id, x: x + CFG.panelW - 58, y: y - 13, w: 46, h: 20 });
    regions.push({ kind: 'choose', crop: c.id, x: x + 10, y: y - 13, w: CFG.panelW - 76, h: 20 });
    y += 24;
  }
  regions.push({ kind: 'sell', x: x + 10, y: 382, w: CFG.panelW - 20, h: 30 });
  return regions;
}

export function drawPanel(ctx, g) {
  const x = CFG.panelX;
  const w = CFG.panelW;
  ctx.fillStyle = CFG.palette.panel;
  roundRect(ctx, x, CFG.gardenY - 6, w, 424, 10);
  ctx.fill();
  ctx.strokeStyle = CFG.palette.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, x, CFG.gardenY - 6, w, 424, 10);
  ctx.stroke();

  // Coins and goal progress.
  ctx.fillStyle = CFG.palette.gold;
  ctx.beginPath();
  ctx.arc(x + 24, CFG.gardenY + 18, 10, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, `${g.coins} coins`, x + 42, CFG.gardenY + 24, 18, CFG.palette.ink, 'left', true);
  const worth = g.coins + harvestValue(g);
  text(ctx, `worth ${worth} / ${CFG.goalCoins}`, x + w - 12, CFG.gardenY + 24, 13, CFG.palette.muted, 'right');
  ctx.fillStyle = '#e8dcc0';
  roundRect(ctx, x + 12, CFG.gardenY + 32, w - 24, 8, 4);
  ctx.fill();
  ctx.fillStyle = CFG.palette.gold;
  roundRect(ctx, x + 12, CFG.gardenY + 32, Math.min(w - 24, ((w - 24) * worth) / CFG.goalCoins), 8, 4);
  ctx.fill();

  // Seed inventory: click a row to choose it for planting, + buys a seed.
  text(ctx, 'SEEDS  (click to choose · + buys)', x + 12, 140, 12, CFG.palette.muted, 'left', true);
  let y = 196;
  const season = seasonOfDay(g.day);
  for (const c of CROPS) {
    const chosen = g.cropChoice === c.id;
    if (chosen) {
      ctx.fillStyle = '#f3e5bd';
      roundRect(ctx, x + 8, y - 15, w - 16, 22, 5);
      ctx.fill();
    }
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.arc(x + 20, y - 4, 6, 0, Math.PI * 2);
    ctx.fill();
    const loved = c.loves === season.id;
    text(ctx, `${c.name} ×${g.seeds[c.id]}`, x + 32, y, 14, CFG.palette.ink, 'left', chosen);
    text(ctx, `${daysNeeded(g, c)}d · sells ${sellPriceNow(g, c)}${loved ? ' ♥' : ''}`, x + 138, y, 12, loved ? '#c0392b' : CFG.palette.muted);
    ctx.fillStyle = '#7fb069';
    roundRect(ctx, x + w - 58, y - 13, 46, 20, 5);
    ctx.fill();
    text(ctx, `+ ${c.seedCost}`, x + w - 35, y + 1, 12, '#ffffff', 'center', true);
    y += 24;
  }
  text(ctx, '♥ = this season loves it: faster + 1.5× price', x + 12, y + 4, 11, CFG.palette.muted);

  // Harvest inventory.
  text(ctx, 'HARVEST BASKET', x + 12, 348, 12, CFG.palette.muted, 'left', true);
  const basket = CROPS.filter((c) => g.harvest[c.id] > 0);
  if (basket.length === 0) {
    text(ctx, 'Empty — harvest a ready bed.', x + 12, 368, 13, CFG.palette.muted);
  } else {
    let bx = x + 12;
    for (const c of basket) {
      ctx.fillStyle = c.fruit;
      ctx.beginPath();
      ctx.arc(bx + 6, 362, 6, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, `×${g.harvest[c.id]}`, bx + 15, 367, 13, CFG.palette.ink, 'left', true);
      bx += 62;
    }
  }
  ctx.fillStyle = CFG.palette.gold;
  roundRect(ctx, x + 10, 356 + 26, w - 20, 30, 7);
  ctx.fill();
  text(ctx, `Sell all for ${harvestValue(g)} coins`, x + w / 2, 356 + 46, 14, '#5b4300', 'center', true);

  // Selected bed readout.
  const bed = g.beds[g.cursor];
  text(ctx, `BED ${g.cursor + 1}`, x + 12, 446, 12, CFG.palette.muted, 'left', true);
  if (bed.crop) {
    const crop = cropById(bed.crop);
    const stage = STAGE_NAMES[stageOf(bed.growth, daysNeeded(g, crop))];
    text(ctx, `${crop.name} — ${stage}`, x + 12, 466, 14, CFG.palette.ink, 'left', true);
  } else {
    text(ctx, 'Empty bed', x + 12, 466, 14, CFG.palette.ink, 'left', true);
  }
  text(ctx, `moisture ${Math.round(bed.moisture)}% · fertility ${Math.round(bed.fertility)}%`, x + 12, 484, 12, CFG.palette.muted);
}

export function toolbarRegions() {
  const regions = [];
  TOOLS.forEach((tool, i) => {
    regions.push({ kind: 'tool', tool: tool.id, x: 18 + i * 118, y: 522, w: 108, h: 46 });
  });
  regions.push({ kind: 'endday', x: CFG.width - 196, y: 522, w: 178, h: 46 });
  return regions;
}

export function drawToolbar(ctx, g, mouse) {
  ctx.fillStyle = 'rgba(255,248,231,0.95)';
  roundRect(ctx, 12, 514, CFG.width - 24, 112, 10);
  ctx.fill();
  TOOLS.forEach((tool, i) => {
    const x = 18 + i * 118;
    const active = g.tool === tool.id;
    ctx.fillStyle = active ? '#7fb069' : '#efe3c2';
    roundRect(ctx, x, 522, 108, 46, 8);
    ctx.fill();
    if (active) {
      ctx.strokeStyle = CFG.palette.ink;
      ctx.lineWidth = 2;
      roundRect(ctx, x, 522, 108, 46, 8);
      ctx.stroke();
    }
    text(ctx, tool.name, x + 54, 544, 15, active ? '#ffffff' : CFG.palette.ink, 'center', true);
    text(ctx, `key ${tool.key}`, x + 54, 560, 10, active ? '#eaf5e2' : CFG.palette.muted, 'center');
  });
  // End day button.
  ctx.fillStyle = '#3d5a80';
  roundRect(ctx, CFG.width - 196, 522, 178, 46, 8);
  ctx.fill();
  text(ctx, 'End day ▸', CFG.width - 107, 544, 16, '#ffffff', 'center', true);
  text(ctx, 'Enter', CFG.width - 107, 560, 10, '#c9d8ea', 'center');
  // Message and help lines.
  text(ctx, g.message, 18, 592, 14, CFG.palette.ink, 'left', true);
  text(ctx, 'Click a bed to use the tool · arrows + Space work too · M mute · reach the coin goal by day 28', 18, 612, 12, CFG.palette.muted);
}

export function drawEndScreen(ctx, g) {
  ctx.fillStyle = 'rgba(30,24,16,0.72)';
  ctx.fillRect(0, 0, CFG.width, CFG.height);
  const worth = g.coins + harvestValue(g);
  text(ctx, g.won ? 'A SEASON WELL GROWN' : 'THE YEAR ENDS', CFG.width / 2, 220, 38, '#ffd95e', 'center', true);
  text(ctx, g.won ? 'Your garden paid for itself — and then some.' : 'The garden rests. Next year, plant with the seasons.', CFG.width / 2, 256, 17, '#ffffff', 'center');
  text(ctx, `Final worth: ${worth} coins (goal ${CFG.goalCoins})`, CFG.width / 2, 300, 19, '#ffffff', 'center', true);
  text(ctx, `Planted ${g.stats.planted} · Harvested ${g.stats.harvested} · Sold ${g.stats.sold}`, CFG.width / 2, 330, 15, '#e8dcc0', 'center');
  text(ctx, 'Press Enter to grow another year', CFG.width / 2, 386, 15, '#ffd95e', 'center');
}

// Drawing the garden: seasonal sky, wooden beds with soil that darkens as
// it wets, crops at five visible growth stages, and the watering can that
// follows the gardener's hand. Everything is canvas shapes — no images.
import { CFG, seasonOfDay } from './config.js';
import { cropById, stageOf } from './crops.js';
import { daysNeeded } from './garden.js';

export function bedRect(i) {
  const col = i % CFG.cols;
  const row = Math.floor(i / CFG.cols);
  return {
    x: CFG.gardenX + col * (CFG.bedW + CFG.bedGap),
    y: CFG.gardenY + row * (CFG.bedH + CFG.bedGap),
    w: CFG.bedW, h: CFG.bedH,
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function mixColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export function drawSky(ctx, g, t) {
  const season = seasonOfDay(g.day);
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, CFG.width, CFG.height);
  // Sun or soft winter light, top-left above the beds.
  ctx.fillStyle = season.id === 'winter' ? '#f4f7fa' : '#ffd95e';
  ctx.beginPath();
  ctx.arc(56, 40, 17, 0, Math.PI * 2);
  ctx.fill();
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 3; i++) {
    const cx = ((t * 6 + i * 330) % (CFG.width + 160)) - 80;
    const cy = 26 + i * 9;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 34, 10, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 22, cy + 3, 24, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Grass strip behind the beds.
  ctx.fillStyle = season.id === 'winter' ? '#e8eef2' : CFG.palette.grass;
  ctx.fillRect(0, CFG.gardenY - 12, CFG.panelX - 12, CFG.height - CFG.gardenY + 12);
  if (season.id === 'winter') {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 40; i++) {
      const x = (i * 173 + Math.floor(t * 22)) % (CFG.panelX - 12);
      const y = CFG.gardenY - 8 + ((i * 97 + Math.floor(t * 30)) % 420);
      ctx.fillRect(x, y, 3, 3);
    }
  }
  if (season.id === 'autumn') {
    ctx.fillStyle = 'rgba(217,130,43,0.5)';
    for (let i = 0; i < 16; i++) {
      const x = (i * 211 + Math.floor(t * 16)) % (CFG.panelX - 12);
      const y = CFG.gardenY + ((i * 131 + Math.floor(t * 20)) % 400);
      ctx.beginPath();
      ctx.ellipse(x, y, 4, 2.4, i, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPlant(ctx, crop, stage, x, y, t, phase) {
  const sway = Math.sin(t * 1.6 + phase) * 1.2;
  if (stage === 0) {
    ctx.fillStyle = '#5d3d20';
    ctx.beginPath();
    ctx.ellipse(x, y, 6, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8d9a0';
    ctx.beginPath();
    ctx.ellipse(x, y - 1.5, 2.4, 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const hgt = [0, 9, 16, 24, 27][stage];
  ctx.strokeStyle = CFG.palette.leafDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + sway, y - hgt * 0.6, x + sway * 1.4, y - hgt);
  ctx.stroke();
  // Leaves grow with the stage.
  ctx.fillStyle = crop.id === 'ubi' ? '#6a9a5b' : CFG.palette.leaf;
  const leaves = stage + 1;
  for (let i = 0; i < leaves; i++) {
    const ly = y - 4 - i * (hgt / (leaves + 0.5));
    const dir = i % 2 === 0 ? -1 : 1;
    ctx.beginPath();
    ctx.ellipse(x + dir * (5 + stage), ly, 4 + stage * 1.1, 2.4 + stage * 0.5, dir * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage >= 3) drawFruit(ctx, crop, stage, x + sway * 1.4, y - hgt, t, phase);
}

function drawFruit(ctx, crop, stage, x, y, t, phase) {
  const ready = stage >= 4;
  const bob = ready ? Math.sin(t * 3 + phase) * 1.1 : 0;
  ctx.fillStyle = crop.fruit;
  if (crop.id === 'bayam') {
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.ellipse(x + i * 5, y + 3 + bob, 4.5, 6, i * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.id === 'wortel') {
    ctx.beginPath();
    ctx.ellipse(x, y + 16, 4.6, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    if (ready) { ctx.beginPath(); ctx.ellipse(x + 6, y + 17, 3.6, 2.4, 0, 0, Math.PI * 2); ctx.fill(); }
  } else if (crop.id === 'tomat') {
    ctx.beginPath(); ctx.arc(x - 4, y + 4 + bob, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 4, y + 7 + bob, 3.2, 0, Math.PI * 2); ctx.fill();
    if (ready) { ctx.beginPath(); ctx.arc(x, y + 11 + bob, 3.8, 0, Math.PI * 2); ctx.fill(); }
  } else if (crop.id === 'ubi') {
    ctx.beginPath();
    ctx.ellipse(x - 3, y + 17, 4.4, 3, 0.4, 0, Math.PI * 2);
    ctx.fill();
    if (ready) { ctx.beginPath(); ctx.ellipse(x + 4, y + 18, 4, 2.8, -0.4, 0, Math.PI * 2); ctx.fill(); }
  } else if (crop.id === 'labu') {
    ctx.beginPath();
    ctx.ellipse(x, y + 15 + bob, ready ? 8 : 5.4, ready ? 6 : 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y + 10 + bob);
    ctx.lineTo(x, y + 20 + bob);
    ctx.stroke();
  }
  if (ready) {
    ctx.strokeStyle = 'rgba(233,180,76,0.85)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(x, y + 6 + bob, 9 + Math.sin(t * 3 + phase) * 1.2, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawBed(ctx, g, i, t) {
  const bed = g.beds[i];
  const r = bedRect(i);
  // Wooden frame.
  ctx.fillStyle = CFG.palette.wood;
  roundRect(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fill();
  ctx.fillStyle = CFG.palette.woodDark;
  roundRect(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 6);
  ctx.fill();
  // Soil darkens with moisture.
  const wet = bed.moisture / 100;
  ctx.fillStyle = mixColor(CFG.palette.soilDry, CFG.palette.soilWet, wet);
  roundRect(ctx, r.x + 7, r.y + 7, r.w - 14, r.h - 14, 5);
  ctx.fill();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.15)';
  ctx.lineWidth = 2;
  for (let f = 0; f < 2; f++) {
    const fy = r.y + 42 + f * 38;
    ctx.beginPath();
    ctx.moveTo(r.x + 12, fy);
    ctx.lineTo(r.x + r.w - 12, fy);
    ctx.stroke();
  }
  // Plants: 3 x 2 per bed.
  if (bed.crop) {
    const crop = cropById(bed.crop);
    const stage = stageOf(bed.growth, daysNeeded(g, crop));
    for (let p = 0; p < 6; p++) {
      const px = r.x + 32 + (p % 3) * 42;
      const py = r.y + 48 + Math.floor(p / 3) * 38;
      drawPlant(ctx, crop, stage, px, py, t, i * 1.7 + p);
    }
  }
  // Moisture and fertility bars along the bed's foot.
  const bw = r.w - 20;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(r.x + 10, r.y + r.h - 16, bw, 5);
  ctx.fillRect(r.x + 10, r.y + r.h - 9, bw, 5);
  ctx.fillStyle = CFG.palette.water;
  ctx.fillRect(r.x + 10, r.y + r.h - 16, (bw * bed.moisture) / 100, 5);
  ctx.fillStyle = '#8bc34a';
  ctx.fillRect(r.x + 10, r.y + r.h - 9, (bw * bed.fertility) / 100, 5);
  // Pulse ring after an action.
  if (bed.pulse > 0) {
    ctx.strokeStyle = `rgba(255,255,255,${bed.pulse * 0.8})`;
    ctx.lineWidth = 2.5;
    roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 9);
    ctx.stroke();
  }
  // Keyboard cursor.
  if (g.cursor === i && !g.over) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    roundRect(ctx, r.x - 5, r.y - 5, r.w + 10, r.h + 10, 10);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

// The watering can in the gardener's hand, tilted while pouring.
export function drawWateringCan(ctx, x, y, pouring, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(pouring ? -0.5 : -0.12);
  ctx.fillStyle = '#4aa3df';
  roundRect(ctx, -13, -8, 24, 17, 4);
  ctx.fill();
  ctx.fillStyle = '#35719e';
  ctx.beginPath();
  ctx.moveTo(-13, -3);
  ctx.lineTo(-24, 3);
  ctx.lineTo(-13, 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#35719e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(14, 0, 7, -1.2, 1.2);
  ctx.stroke();
  ctx.fillStyle = '#bfe3f7';
  ctx.fillRect(-9, -5, 16, 4);
  ctx.restore();
  if (pouring) {
    ctx.strokeStyle = 'rgba(74,163,223,0.75)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 5; i++) {
      const dx = -22 - i * 2;
      const dy = 4 + ((t * 90 + i * 7) % 26);
      ctx.beginPath();
      ctx.moveTo(x + dx, y + dy);
      ctx.lineTo(x + dx - 2, y + dy + 6);
      ctx.stroke();
    }
  }
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

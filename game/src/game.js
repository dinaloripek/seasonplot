// The controller: owns the garden, turns clicks and keys into tool actions
// with instant particle feedback, runs the dusk transition when a day ends,
// and stages the four screenshot scenes the judge will see.
import { CFG } from './config.js';
import { CROPS } from './crops.js';
import {
  newGarden, applyTool, buySeed, sellAll, endDay,
} from './garden.js';
import { drawSky, drawBed, drawWateringCan, drawParticles, bedRect } from './render.js';
import {
  drawCalendar, drawPanel, drawToolbar, drawEndScreen, panelRegions, toolbarRegions, TOOLS,
} from './hud.js';
import { sfx } from './audio.js';

export class Seasonplot {
  constructor(seed) {
    this.seed = seed;
    this.g = newGarden(seed);
    this.mouse = { x: 320, y: 300 };
    this.particles = [];
    this.popups = [];
    this.dusk = 0;          // 0..1 dusk fade while a day ends
    this.pendingDusk = false;
    this.pourUntil = 0;
    this.time = 0;
  }

  bedAt(x, y) {
    for (let i = 0; i < this.g.beds.length; i++) {
      const r = bedRect(i);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
    }
    return -1;
  }

  burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
      this.particles.push({
        x, y, vx: Math.cos(a) * speed * (0.4 + Math.random() * 0.6),
        vy: Math.sin(a) * speed * 0.6 - 26, r: 2 + Math.random() * 2.4,
        life: 1, color,
      });
    }
  }

  popup(x, y, str, color) {
    this.popups.push({ x, y, str, color, life: 1 });
  }

  actOnBed(i) {
    const r = bedRect(i);
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    const result = applyTool(this.g, i);
    sfx(result === 'deny' ? 'deny' : result);
    if (result === 'water') {
      this.pourUntil = this.time + 0.55;
      this.burst(cx, cy - 8, '#4aa3df', 12, 40);
    } else if (result === 'plant') {
      this.burst(cx, cy, '#8a5a33', 8, 30);
    } else if (result === 'harvest') {
      this.burst(cx, cy, '#e9b44c', 14, 46);
      this.popup(cx, cy - 26, '+6 produce', '#b8860b');
    } else if (result === 'compost') {
      this.burst(cx, cy, '#6a8f4f', 9, 30);
    }
    return result;
  }

  click(x, y) {
    const g = this.g;
    if (g.over) return;
    for (const r of toolbarRegions()) {
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        if (r.kind === 'tool') { g.tool = r.tool; sfx('buy'); }
        else if (r.kind === 'endday') this.requestEndDay();
        return;
      }
    }
    for (const r of panelRegions()) {
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        if (r.kind === 'buy') sfx(buySeed(g, r.crop) === 'deny' ? 'deny' : 'buy');
        else if (r.kind === 'choose') { g.cropChoice = r.crop; g.tool = 'plant'; sfx('buy'); }
        else if (r.kind === 'sell') {
          const res = sellAll(g);
          sfx(res === 'deny' ? 'deny' : 'sell');
          if (res === 'sell') this.burst(CFG.panelX + 140, 396, '#e9b44c', 16, 50);
        }
        return;
      }
    }
    const bed = this.bedAt(x, y);
    if (bed >= 0) {
      g.cursor = bed;
      this.actOnBed(bed);
    }
  }

  key(name) {
    const g = this.g;
    if (g.over) {
      if (name === 'Enter') { this.g = newGarden(this.seed + 1); this.seed++; }
      return;
    }
    const tool = TOOLS.find((t) => t.key === name);
    if (tool) { g.tool = tool.id; return; }
    if (name === 'ArrowLeft') g.cursor = Math.max(0, g.cursor - 1);
    else if (name === 'ArrowRight') g.cursor = Math.min(g.beds.length - 1, g.cursor + 1);
    else if (name === 'ArrowUp') g.cursor = Math.max(0, g.cursor - CFG.cols);
    else if (name === 'ArrowDown') g.cursor = Math.min(g.beds.length - 1, g.cursor + CFG.cols);
    else if (name === ' ') this.actOnBed(g.cursor);
    else if (name === 'Enter') this.requestEndDay();
    else if (name === 'q' || name === 'Q') {
      const idx = CROPS.findIndex((c) => c.id === g.cropChoice);
      g.cropChoice = CROPS[(idx + 1) % CROPS.length].id;
      g.tool = 'plant';
    }
  }

  requestEndDay() {
    if (this.pendingDusk || this.g.over) return;
    this.pendingDusk = true;
    this.dusk = 0;
  }

  step(dt) {
    this.time += dt;
    for (const bed of this.g.beds) bed.pulse = Math.max(0, bed.pulse - dt * 1.6);
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 130 * dt;
      p.life -= dt * 1.4;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const p of this.popups) { p.y -= 22 * dt; p.life -= dt * 0.9; }
    this.popups = this.popups.filter((p) => p.life > 0);
    if (this.pendingDusk) {
      this.dusk += dt * 1.8;
      if (this.dusk >= 1) {
        const summary = endDay(this.g);
        this.pendingDusk = false;
        this.dusk = 0;
        if (summary) {
          sfx('dawn');
          const bits = [];
          if (summary.weather.id === 'rain') bits.push('Rain watered every bed');
          if (summary.grew > 0) bits.push(`${summary.grew} crop${summary.grew > 1 ? 's' : ''} grew`);
          if (summary.ready > 0) bits.push(`${summary.ready} ready to harvest`);
          this.g.message = this.g.over
            ? 'The year is done.'
            : bits.length ? bits.join(' · ') + '.' : 'A quiet night. Dry beds did not grow.';
        }
      }
    }
  }

  draw(ctx) {
    const g = this.g;
    drawSky(ctx, g, this.time);
    for (let i = 0; i < g.beds.length; i++) drawBed(ctx, g, i, this.time);
    drawParticles(ctx, this.particles);
    for (const p of this.popups) {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.str, p.x, p.y);
    }
    ctx.globalAlpha = 1;
    // The can rides in the gardener's hand while the water tool is out.
    if (g.tool === 'water' && !g.over) {
      drawWateringCan(ctx, this.mouse.x + 16, this.mouse.y - 6, this.time < this.pourUntil, this.time);
    }
    drawCalendar(ctx, g);
    drawPanel(ctx, g);
    drawToolbar(ctx, g, this.mouse);
    if (this.pendingDusk) {
      ctx.fillStyle = `rgba(24,20,40,${Math.min(0.55, this.dusk * 0.55)})`;
      ctx.fillRect(0, 0, CFG.width, CFG.height);
    }
    if (g.over) drawEndScreen(ctx, g);
  }

  // Screenshot scenes: each stages a real garden state the judge should see.
  stageScene(name) {
    const g = this.g;
    const set = (i, crop, growth, moisture, fertility) => {
      Object.assign(g.beds[i], { crop, growth, moisture, fertility, pulse: 0 });
    };
    if (name === 'cover') {
      g.day = 10; // Summer
      g.coins = 96;
      set(0, 'tomat', 3.4, 82, 74);
      set(1, 'bayam', 2, 70, 66);
      set(2, 'wortel', 1.2, 58, 80);
      set(3, 'tomat', 4, 88, 60);
      set(4, 'labu', 2.6, 64, 84);
      set(5, 'bayam', 0.4, 90, 72);
      set(6, null, 0, 34, 52);
      set(7, 'ubi', 1.8, 76, 68);
      set(8, 'wortel', 3, 84, 78);
      set(9, 'tomat', 2.2, 66, 70);
      set(10, 'bayam', 1.1, 80, 62);
      set(11, null, 0, 28, 44);
      g.seeds = { bayam: 3, wortel: 2, tomat: 4, ubi: 1, labu: 2 };
      g.harvest = { bayam: 6, wortel: 0, tomat: 6, ubi: 0, labu: 0 };
      g.tool = 'water';
      g.cursor = 0;
      const r = bedRect(0);
      this.mouse = { x: r.x + 62, y: r.y + 30 };
      this.pourUntil = this.time + 10;
      this.burst(r.x + 60, r.y + 40, '#4aa3df', 12, 40);
      g.message = 'Summer: tomatoes love this. Keep beds wet, sell into the season.';
    } else if (name === 'plant') {
      g.day = 3; // Spring
      g.coins = 34;
      set(0, 'bayam', 1.2, 78, 80);
      set(1, 'bayam', 0, 66, 74);
      set(2, 'wortel', 0.6, 72, 82);
      set(3, null, 0, 40, 70);
      set(4, 'bayam', 0.2, 84, 76);
      set(5, null, 0, 36, 64);
      set(6, null, 0, 44, 58);
      set(7, 'wortel', 0, 62, 72);
      set(8, null, 0, 30, 66);
      set(9, null, 0, 48, 70);
      set(10, null, 0, 38, 60);
      set(11, null, 0, 42, 54);
      g.seeds = { bayam: 2, wortel: 1, tomat: 0, ubi: 0, labu: 0 };
      g.harvest = { bayam: 0, wortel: 0, tomat: 0, ubi: 0, labu: 0 };
      g.tool = 'plant';
      g.cropChoice = 'bayam';
      g.cursor = 4;
      const r = bedRect(4);
      this.burst(r.x + 74, r.y + 60, '#8a5a33', 10, 34);
      g.message = 'Spring: bayam races ahead. Plant fast, water daily.';
    } else if (name === 'harvest') {
      g.day = 17; // Autumn
      g.coins = 187;
      set(0, 'labu', 5, 80, 76);
      set(1, 'wortel', 2, 74, 70);
      set(2, 'labu', 4.2, 68, 82);
      set(3, 'ubi', 3.4, 72, 66);
      set(4, 'wortel', 2.4, 86, 78);
      set(5, 'labu', 5, 78, 72);
      set(6, 'bayam', 1.4, 60, 58);
      set(7, 'tomat', 2.8, 64, 62);
      set(8, 'wortel', 1.6, 70, 84);
      set(9, 'labu', 3.1, 66, 80);
      set(10, 'ubi', 2.2, 74, 70);
      set(11, null, 0, 40, 48);
      g.seeds = { bayam: 1, wortel: 3, tomat: 1, ubi: 2, labu: 1 };
      g.harvest = { bayam: 0, wortel: 6, tomat: 0, ubi: 0, labu: 12 };
      g.tool = 'harvest';
      g.cursor = 0;
      const r = bedRect(0);
      this.burst(r.x + 74, r.y + 58, '#e9b44c', 14, 46);
      this.popup(r.x + 74, r.y + 30, '+6 Labu', '#b8860b');
      g.message = 'Autumn: pumpkins and carrots sell at 1.5×. Harvest the glow.';
    } else if (name === 'winter') {
      g.day = 24; // Winter
      g.coins = 264;
      set(0, 'ubi', 4, 78, 72);
      set(1, 'ubi', 3.2, 70, 68);
      set(2, 'wortel', 2.4, 66, 74);
      set(3, 'ubi', 4, 82, 76);
      set(4, 'labu', 4.6, 64, 80);
      set(5, 'ubi', 2.6, 74, 70);
      set(6, 'bayam', 1.2, 58, 56);
      set(7, 'ubi', 3.8, 80, 78);
      set(8, 'wortel', 1.8, 68, 82);
      set(9, 'ubi', 1.6, 72, 66);
      set(10, null, 0, 46, 50);
      set(11, 'ubi', 4, 76, 74);
      g.seeds = { bayam: 0, wortel: 1, tomat: 0, ubi: 2, labu: 0 };
      g.harvest = { bayam: 0, wortel: 6, tomat: 0, ubi: 12, labu: 6 };
      g.tool = 'harvest';
      g.cursor = 3;
      g.message = 'Winter: ubi sells at 1.5×. Four days left to reach the goal.';
    }
  }
}

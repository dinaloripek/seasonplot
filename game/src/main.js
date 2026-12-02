// Bootstrap: wires the canvas, mouse and keyboard to the Seasonplot
// controller and runs the fixed-step loop. In screenshot mode (?shot=...)
// it stages a scene and settles a few fixed steps so renders are stable.
import { CFG } from './config.js';
import { Seasonplot } from './game.js';
import { setMuted, isMuted } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');

const canvas = document.getElementById('game');
canvas.width = CFG.width;
canvas.height = CFG.height;
const ctx = canvas.getContext('2d');

const game = new Seasonplot(seed);
if (shot) game.stageScene(shot);

function toGameCoords(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((ev.clientX - rect.left) / rect.width) * CFG.width,
    y: ((ev.clientY - rect.top) / rect.height) * CFG.height,
  };
}

canvas.addEventListener('mousemove', (ev) => {
  game.mouse = toGameCoords(ev);
});
canvas.addEventListener('mousedown', (ev) => {
  const p = toGameCoords(ev);
  game.mouse = p;
  game.click(p.x, p.y);
});
window.addEventListener('keydown', (ev) => {
  if (ev.key === 'm' || ev.key === 'M') { setMuted(!isMuted()); return; }
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(ev.key)) ev.preventDefault();
  game.key(ev.key);
});

const STEP = 1 / 60;
let last = performance.now();
let acc = 0;

function frame(now) {
  acc += Math.min(0.1, (now - last) / 1000);
  last = now;
  while (acc >= STEP) {
    game.step(STEP);
    acc -= STEP;
  }
  game.draw(ctx);
  requestAnimationFrame(frame);
}

if (shot) {
  for (let i = 0; i < 8; i++) game.step(STEP);
  game.draw(ctx);
} else {
  requestAnimationFrame(frame);
}

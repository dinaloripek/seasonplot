// Seasonplot hand-in program: copies the playable game and its screenshots
// to the output directory and writes the dossier the judge reads, using the
// kit's vendored buildDossier. Every path resolves from this file's own
// location (import.meta.url), never from the working directory, so the
// grader can run it from anywhere.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files, or a
// path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));

// Sanity check before signing off: the handed-in tree must actually contain
// the playable page and stay inside the platform's 1,000-entry output cap.
function countEntries(dir: string): number {
  let n = 0;
  for (const name of readdirSync(dir)) {
    n++;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) n += countEntries(p);
  }
  return n;
}
if (!existsSync(join(out, 'game', 'index.html'))) {
  throw new Error('hand-in is missing game/index.html');
}
const entries = countEntries(out);
if (entries > 1000) {
  throw new Error(`hand-in has ${entries} entries, over the 1000-entry output cap`);
}
console.log(`Seasonplot handed in: game, screenshots and dossier written to ${out} (${entries} entries)`);

// Double Take — entry point for the make.fun game bounty.
//
// Running `node main.ts` (Node 22, no build step, no dependencies) assembles
// the submission directory: it copies game/ and screenshots/ into the output
// folder and writes dossier.json describing them, using the vendored
// make.fun library so the dossier matches the scorer's own computation.

import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const output = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

// Start from a clean output folder so stale files can never sneak into the
// dossier, then copy the two payload trees across.
rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });
cpSync(join(here, 'game'), join(output, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(output, 'screenshots'), { recursive: true });

// The caps below are the bounty's published limits: dossier text size,
// screenshot count/bytes, and the game tree's file/byte/path budgets.
const dossier = buildDossier(output, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(output, 'dossier.json'), dossier);
console.log(`dossier.json written to ${output} (${dossier.length} bytes)`);

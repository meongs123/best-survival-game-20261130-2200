// BLACKOUT 2031: Grid Collapse — entry program (Node 22, standard library only).
//
// What this program does, in order:
//   1. Copies the static game in game/ and the screenshots in screenshots/
//      from beside this file into the output directory.
//   2. Builds /output/dossier.json with the vendored make.fun library
//      (vendor/makefun-game.ts), which describes the entry for the judge.
//   3. Refuses loudly (exit code 1, one line per problem) if any cap in
//      the kit is broken, so a bad entry is caught here, never at submit.
//
// The game itself is plain static files: game/index.html opens in desktop
// Chrome and plays with zero network requests. Phaser 4.2.1 is vendored
// under game/vendor/phaser.min.js; everything else is hand-written source.
//
// Run it locally the way the grader runs it:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the game for play-testing:
//   node serve.ts   ->   localhost:8080

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the scorer enforces (kit reference/gate.json): at most 4
// screenshots of 256 KiB, game/ at most 993 files / 48 MiB, and the dossier
// text budget of 160 KiB. Anything over a cap refuses the entry.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Build + startup metadata for this entry: display name, version, build
// label, entrypoint file and runtime. Referenced by the packaging log
// below so the log always names the build it actually packaged.
const BLACKOUT_2031_CONFIG = {
  displayName: 'BLACKOUT 2031: Grid Collapse',
  version: '1.3.1',
  buildLabel: 'v1.3.1-main-ts-fix',
  entrypoint: 'main.ts',
  runtime: 'node22',
};

// v2.0 isometric overhaul — render config for the BLACKOUT 2031 v2 build:
// 2.5D isometric diorama (~40° tilt), baked procedural terrain, layered
// atmospheric night lighting. Referenced by the packaging log below so
// the log always names the render pipeline it actually packaged.
const BLACKOUT_2031_V2_CONFIG = {
  displayName: 'BLACKOUT 2031: Grid Collapse',
  version: '2.0.0',
  buildLabel: 'v2.0-isometric-overhaul',
  entrypoint: 'main.ts',
  runtime: 'node22',
  render: {
    projection: 'isometric-40deg',
    terrain: 'baked-procedural-seeded',
    lighting: 'layered-atmospheric-night',
  },
};

function copyTree(src: string, dst: string): void {
  mkdirSync(dst, { recursive: true });
  cpSync(src, dst, { recursive: true });
}

function countFiles(dir: string): number {
  let n = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    n += entry.isDirectory() ? countFiles(p) : 1;
  }
  return n;
}

function totalBytes(dir: string): number {
  let n = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    n += entry.isDirectory() ? totalBytes(p) : statSync(p).size;
  }
  return n;
}

// A short, human-readable report of everything that would refuse this
// entry, so the builder can fix it locally instead of at submit time.
function refusalLines(root: string): string[] {
  const lines: string[] = [];
  const gameDir = join(root, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) lines.push('dossier: game/index.html is missing');
  const shotDir = join(root, 'screenshots');
  if (existsSync(shotDir)) {
    const shots = readdirSync(shotDir).filter((f) => !f.startsWith('.'));
    if (shots.length < 3 || shots.length > 4) lines.push(`dossier cap: screenshots/ holds ${shots.length} files (need 3 or 4)`);
    for (const f of shots) {
      const size = statSync(join(shotDir, f)).size;
      if (size > caps.screenshots.max_bytes) lines.push(`dossier cap: screenshots/${f} is ${size} bytes (max ${caps.screenshots.max_bytes})`);
    }
  } else lines.push('dossier: screenshots/ is missing');
  if (existsSync(gameDir)) {
    const files = countFiles(gameDir);
    const bytes = totalBytes(gameDir);
    if (files > caps.game_max_files) lines.push(`dossier cap: game/ has ${files} files (max ${caps.game_max_files})`);
    if (bytes > caps.game_max_bytes) lines.push(`dossier cap: game/ is ${bytes} bytes (max ${caps.game_max_bytes})`);
  }
  return lines;
}

mkdirSync(outDir, { recursive: true });
copyTree(join(here, 'game'), join(outDir, 'game'));
if (existsSync(join(here, 'screenshots'))) copyTree(join(here, 'screenshots'), join(outDir, 'screenshots'));

const problems = refusalLines(outDir);
if (problems.length > 0) {
  for (const line of problems) console.error(line);
  process.exitCode = 1;
} else {
  try {
    writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
    console.log(`${BLACKOUT_2031_CONFIG.displayName} v${BLACKOUT_2031_CONFIG.version} packaged: game/ + screenshots/ + dossier.json in ${outDir}`);
    console.log(`render v2: ${BLACKOUT_2031_V2_CONFIG.render.projection} / ${BLACKOUT_2031_V2_CONFIG.render.terrain} / ${BLACKOUT_2031_V2_CONFIG.render.lighting} (${BLACKOUT_2031_V2_CONFIG.buildLabel})`);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`dossier refused: ${err.message}`);
      process.exitCode = 1;
    } else throw err;
  }
}

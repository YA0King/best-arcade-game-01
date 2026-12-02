// NEON SWARM hand-in (Node 22, standard library only): the game is this
// directory's game/ folder — plain static files a desktop browser loads
// offline (game/index.html and its ES modules, no library, no network
// request) — and this program hands it in. It copies game/ and screenshots/
// from beside this file to /output and writes /output/dossier.json, the
// summary the judge reads, with the vendored make.fun library.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the
// bytes; the others refuse an entry the scorer would refuse (more than 4
// screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of
// game files, in all, or a path under game/ over 1000 bytes: game/ counts
// beside /output's own 1000-entry cap, its screenshots/ and dossier.json).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(
    join(out, 'dossier.json'),
    buildDossier(out, caps),
  );
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; print every one, each path with
  // the cap it is over, and exit 1. The grader keeps a run's output from you,
  // so a local run (above) is where you read this before you submit.
  console.error(refusalReport(out, 'game', caps, err));
  process.exitCode = 1;
}

// ---- dossier refusals: this block is the same in every make.fun game and app kit's main.ts ----

/**
 * Every refusal buildDossier would make of `dir` under `caps`, one line each,
 * where buildDossier itself stops at the first: a cap (`dossier cap:`) with
 * the path over it and what was measured, a count or bytes, or another rule
 * a file breaks (`dossier:`). `root` is the directory the kit hands in, game
 * or app. It reads only directory listings and each screenshot's first 8
 * bytes.
 */
function dossierRefusals(dir: string, root: 'game' | 'app', caps: DossierCaps): string[] {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');
  const cap = (k: 'max_files' | 'max_bytes' | 'path_max_bytes'): number | undefined => (caps as unknown as Record<string, number | undefined>)[`${root}_${k}`];
  const isDirectory = (path: string): boolean => {
    try {
      return lstatSync(path).isDirectory();
    } catch {
      return false;
    }
  };
  const listing = (path: string, shown: string) => {
    try {
      return readdirSync(path, { withFileTypes: true });
    } catch {
      found.push(`dossier: ${shown} cannot be read`);
      return [];
    }
  };
  const walk = (path: string, shown: string): void => {
    for (const entry of listing(path, shown)) {
      const child = join(path, entry.name);
      const shownChild = `${shown}/${entry.name}`;
      const bytes = new TextEncoder().encode(shownChild).length;
      const limit = cap('path_max_bytes');
      if (limit !== undefined && bytes > limit) {
        found.push(`dossier cap: ${shownChild} path is ${n(bytes)} bytes, over the ${n(limit)} byte cap`);
      }
      if (entry.isDirectory()) walk(child, shownChild);
    }
  };
  const countEntries = (path: string): number => {
    let total = 0;
    for (const entry of listing(path, path)) {
      total += 1;
      if (entry.isDirectory()) total += countEntries(join(path, entry.name));
    }
    return total;
  };
  const sumBytes = (path: string): number => {
    let total = 0;
    for (const entry of listing(path, path)) {
      const child = join(path, entry.name);
      if (entry.isDirectory()) total += sumBytes(child);
      else if (entry.isFile()) total += lstatSync(child).size;
    }
    return total;
  };
  const maxFiles = cap('max_files');
  const gameEntries = countEntries(join(dir, root));
  if (maxFiles !== undefined && gameEntries > maxFiles) {
    found.push(`dossier cap: ${root}/ holds ${n(gameEntries)} files and directories, over the ${n(maxFiles)} cap`);
  }
  const maxBytes = cap('max_bytes');
  const gameBytes = sumBytes(join(dir, root));
  if (maxBytes !== undefined && gameBytes > maxBytes) {
    found.push(`dossier cap: ${root}/ holds ${n(gameBytes)} bytes, over the ${n(maxBytes)} byte cap`);
  }
  walk(join(dir, root), root);
  const shotsDir = join(dir, 'screenshots');
  if (isDirectory(shotsDir)) {
    const shots = listing(shotsDir, 'screenshots').filter((e) => e.isFile() && !e.name.startsWith('.'));
    const maxShots = caps.screenshots.max;
    if (shots.length > maxShots) {
      found.push(`dossier cap: screenshots/ holds ${n(shots.length)} images, over the ${n(maxShots)} cap`);
    }
    for (const shot of shots) {
      const size = lstatSync(join(shotsDir, shot.name)).size;
      if (size > caps.screenshots.max_bytes) {
        found.push(`dossier cap: screenshots/${shot.name} is ${n(size)} bytes, over the ${n(caps.screenshots.max_bytes)} byte cap`);
      }
      const fd = openSync(join(shotsDir, shot.name), 'r');
      const head = new Uint8Array(8);
      readSync(fd, head, 0, 8, 0);
      closeSync(fd);
      const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) found.push(`dossier: screenshots/${shot.name} is not a PNG or JPEG`);
    }
  }
  const indexPath = join(dir, root, 'index.html');
  try {
    const size = lstatSync(indexPath).size;
    if (size > INDEX_HTML_MAX_BYTES) {
      found.push(`dossier cap: ${root}/index.html is ${n(size)} bytes, over the ${n(INDEX_HTML_MAX_BYTES)} byte cap`);
    }
  } catch {
    found.push(`dossier: ${root}/index.html is missing`);
  }
  try {
    const size = lstatSync(join(dir, 'dossier.json')).size;
    if (size > DOSSIER_MAX_BYTES) {
      found.push(`dossier cap: dossier.json is ${n(size)} bytes, over the ${n(DOSSIER_MAX_BYTES)} byte cap`);
    }
  } catch {
    found.push('dossier: dossier.json is missing');
  }
  const maxImages = DOSSIER_MAX_IMAGES;
  const shots = isDirectory(shotsDir) ? listing(shotsDir, 'screenshots').filter((e) => e.isFile() && !e.name.startsWith('.')).length : 0;
  if (shots > maxImages) found.push(`dossier cap: ${n(shots)} screenshots, over the ${n(maxImages)} cap`);
  return found;
}

/** One refusal report for the console, every refusal on its own line. */
function refusalReport(dir: string, root: 'game' | 'app', caps: DossierCaps, err: DossierError): string {
  const lines = dossierRefusals(dir, root, caps);
  if (lines.length === 0) lines.push(`dossier: ${err.message}`);
  return lines.join('\n');
}

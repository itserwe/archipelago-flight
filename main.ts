// Archipelago Flight — hand-in program (Node 22, standard library only).
//
// The game itself is the static site under game/ (open game/index.html in a
// desktop browser; it plays offline with keyboard and mouse). This program
// copies game/ and screenshots/ into the output directory — /output in the
// grader, or $MAKEFUN_OUTPUT_DIR when run locally — and writes dossier.json
// there with the vendored make.fun library, so the judge reads exactly the
// screenshots and source outline of the files handed in.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the scorer enforces: 3-4 screenshots of at most 256 KiB, a game
// tree of at most 993 entries / 48 MiB, and a 160 KiB dossier text budget.
const caps: DossierCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1_000,
};

function copyEntryTree(name: 'game' | 'screenshots'): void {
  const from = join(repoRoot, name);
  if (!existsSync(from)) throw new Error(`archipelago-flight: ${name}/ is missing beside main.ts`);
  cpSync(from, join(outputDir, name), { recursive: true });
  makeReadable(join(outputDir, name));
}

// The grader mounts the repo read-only (dirs 0555, files 0444) and cpSync
// carries those modes into the output. Round 1's grade run timed out with
// the output tree left read-only, so normalise every copied directory to
// 0755 and every file to 0644 — readable/enterable by the grader's reader
// and writable by this program for the rest of the run.
function makeReadable(path: string): void {
  chmodSync(path, 0o755);
  for (const entry of readdirSync(path, { withFileTypes: true })) {
    const child = join(path, entry.name);
    if (entry.isDirectory()) makeReadable(child);
    else chmodSync(child, 0o644);
  }
}

mkdirSync(outputDir, { recursive: true });
copyEntryTree('game');
copyEntryTree('screenshots');

try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
  chmodSync(join(outputDir, 'dossier.json'), 0o644);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`archipelago-flight: dossier refused — ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}

// Astral Foundry Pinball — make.fun entry point (Node 22+ standard library only).
// Copies static game files and screenshots to MAKEFUN_OUTPUT_DIR (default /output)
// and generates a deterministic dossier.json via the vendored makefun-game library.

import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const REPO_ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const SCORER_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: {
    max: 4,
    max_bytes: 262144,
  },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyDirectoryDeterministic(sourceDir: string, targetDir: string): void {
  mkdirSync(targetDir, { recursive: true });
  const entries = readdirSync(sourceDir, { withFileTypes: true })
    .filter((entry) => !entry.name.startsWith('.'))
    .sort((a, b) => a.name.localeCompare(b.name));

  for (const entry of entries) {
    const srcPath = join(sourceDir, entry.name);
    const dstPath = join(targetDir, entry.name);
    const stat = lstatSync(srcPath);
    if (stat.isDirectory()) {
      copyDirectoryDeterministic(srcPath, dstPath);
    } else if (stat.isFile()) {
      cpSync(srcPath, dstPath, { force: true });
    }
  }
}

function packageSubmission(): void {
  const gameSource = join(REPO_ROOT, 'game');
  const shotsSource = join(REPO_ROOT, 'screenshots');

  mkdirSync(OUTPUT_DIR, { recursive: true });
  copyDirectoryDeterministic(gameSource, join(OUTPUT_DIR, 'game'));

  const shotsTarget = join(OUTPUT_DIR, 'screenshots');
  mkdirSync(shotsTarget, { recursive: true });
  if (existsSync(shotsSource)) {
    copyDirectoryDeterministic(shotsSource, shotsTarget);
  }

  try {
    const dossierPayload = buildDossier(OUTPUT_DIR, SCORER_CAPS);
    writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossierPayload);
  } catch (error) {
    if (error instanceof DossierError) {
      console.error(`Astral Foundry submission refused by buildDossier: ${error.message}`);
      process.exitCode = 1;
      return;
    }
    throw error;
  }
}

packageSubmission();

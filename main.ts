// Beacon Post — hand-in program (Node 22, standard library only).
// What it does, in my own layout: copy the static game/ folder and the
// screenshots/ folder from beside this file into the output directory,
// then ask the vendored make.fun library to write dossier.json there.
// The output must be byte-identical across two runs, so this program
// walks files in sorted order, writes no timestamps and uses no random
// values anywhere.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// My own pre-flight tally: count what we are about to hand in, in a
// fixed sorted order, so a local run prints the same line every time.
export function tallyHandIn(root: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  const walk = (dir: string): void => {
    for (const name of readdirSync(dir).sort()) {
      const path = join(dir, name);
      const st = statSync(path);
      if (st.isDirectory()) walk(path);
      else { files += 1; bytes += st.size; }
    }
  };
  walk(join(root, 'game'));
  if (existsSync(join(root, 'screenshots'))) walk(join(root, 'screenshots'));
  return { files, bytes };
}

const tally = tallyHandIn(repoRoot);
console.log(`beacon-post: handing in ${tally.files} files, ${tally.bytes} bytes`);

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

// Caps mirror the gate: the dossier text cap shapes the bytes, the rest
// refuse early anything the scorer would refuse anyway.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`beacon-post: dossier.json written (${dossier.length} bytes)`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`beacon-post: dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}

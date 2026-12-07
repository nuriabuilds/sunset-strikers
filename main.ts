// Sunset Strikers hand-in (Node 22, standard library only): copies game/ and
// screenshots/ from beside this file to /output and writes /output/dossier.json
// with the vendored make.fun library, as the kit's starter does. Outside the
// grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fail fast on the two mistakes that would hand in an empty game.
if (!existsSync(join(here, 'game', 'index.html'))) {
  console.error('refused: game/index.html is missing');
  process.exit(1);
}
const shots = existsSync(join(here, 'screenshots')) ? readdirSync(join(here, 'screenshots')).filter(f => !f.startsWith('.')) : [];
if (shots.length === 0) {
  console.error('refused: screenshots/ is empty');
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the
// bytes; the others refuse an entry the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  const dossierPath = join(out, 'dossier.json');
  const { size } = statSync(dossierPath);
  if (size === 0) {
    console.error('refused: dossier.json was written empty');
    process.exit(1);
  }
  console.log(`handed in: game + ${shots.length} screenshots, dossier ${size} bytes written to ${dossierPath}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('refused: dossier could not be built');
  console.error(err.message);
  process.exit(1);
}

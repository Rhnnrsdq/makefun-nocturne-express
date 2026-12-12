// Packs Nocturne Express: copies game/ and screenshots/ to the output dir and writes dossier.json there.
// Run with Node 22: `node main.ts` (MAKEFUN_OUTPUT_DIR overrides the default /output).
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(out, { recursive: true });
for (const dir of ['game', 'screenshots']) {
  const src = join(here, dir);
  if (existsSync(src)) cpSync(src, join(out, dir), { recursive: true });
}

try {
  const bytes = buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(out, 'dossier.json'), bytes);
  console.log(`dossier.json written to ${out} (${bytes.length} bytes)`);
} catch (err) {
  if (err instanceof DossierError) {
    console.log(`dossier refused: ${err.message}`);
    process.exit(1);
  }
  throw err;
}

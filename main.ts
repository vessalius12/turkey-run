// Turkey Run — the hand-in program.
//
// It runs under Node 22 with nothing but the standard library. Its job is
// small: take the game and its screenshots out of this repository, lay them
// in the output directory the grader hands it, and write the dossier the
// gate will re-derive from those same files. The dossier comes from the
// kit's own library, so the bytes it writes are the bytes the gate expects.
//
// The grader gives it a fresh, writable /output. Anywhere else, the
// MAKEFUN_OUTPUT_DIR variable names the directory instead.

import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

// The caps the gate scores this bounty with: the dossier's text holds at
// most 160 KiB, at most four screenshots of at most 256 KiB each, and game/
// holds at most 993 entries and 48 MiB. The scorer re-derives the dossier
// with these same caps, so they are the gate's numbers, not a guess.
const CAPS = {
  text_max_bytes: 160 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 1000 - 7,
  game_max_bytes: 48 * 1024 * 1024,
};

// The two trees this repository hands in, by name.
const HAND_IN = ["game", "screenshots"];

// Where this file lives is the repository root; the game and its shots sit
// beside it, and the output directory comes from the environment.
const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || "/output");

// Lay one tree into the output directory, clearing whatever an earlier run
// left under that name so a re-run writes exactly the repository's files.
function layTree(name: string): void {
  const target = join(outDir, name);
  rmSync(target, { recursive: true, force: true });
  cpSync(join(repoRoot, name), target, { recursive: true });
}

mkdirSync(outDir, { recursive: true });
for (const name of HAND_IN) layTree(name);

// The dossier is derived from the output directory itself, so it describes
// exactly what was handed in — the same files, in the same place.
const dossier = buildDossier(outDir, CAPS);
writeFileSync(join(outDir, "dossier.json"), dossier);

console.log(`handed in ${HAND_IN.join(" + ")} and dossier.json to ${outDir}`);

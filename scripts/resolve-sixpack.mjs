// 6Pack-Quelle (Runner-Engine u. a.) — Fallback-Leiter, kein Entweder-oder:
//   1. Submodul im Repo      upstream/6pack-dev   (gepinnt, Standard, auch für CI)
//   2. Nachbar-Checkouts     ../6pack-dev, ../6pack-app, ~/.local/6pack-dev (lokale Entwicklung)
// Eine Importschreibweise überall: `@vos-6pack/skills/runner/engine.js` (wie in fitness-dev).
// Genutzt von vite.config.js (Alias) und scripts/vos-6pack-loader.mjs (Node-Tests).
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { resolve } from 'node:path';

const MARKER = 'skills/runner/engine.js';

export function resolveSixpack(root = resolve('.')) {
  const ladder = [
    resolve(root, 'upstream/6pack-dev'),
    resolve(root, '..', '6pack-dev'),
    resolve(root, '..', '6pack-app'),
    resolve(homedir(), '.local/6pack-dev'),
  ];
  const hit = ladder.find((dir) => existsSync(resolve(dir, MARKER)));
  if (!hit) throw new Error(`6Pack-Runner nicht gefunden (gesucht: ${ladder.join(', ')}). Submodul holen: git submodule update --init`);
  return hit;
}

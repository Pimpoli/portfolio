// Tamaño sin comprimir de los recursos que añade cada juego al portal.
import { readFile, writeFile, stat } from 'node:fs/promises';

const root = new URL('../romegames/', import.meta.url);
const file = new URL('catalog.json', root);
const games = JSON.parse(await readFile(file, 'utf8'));
const resources = {
  'roma-rush': ['../img/ROME-Arte.webp'],
  faroles: ['games/board.js'],
  gemas: ['games/board.js'],
};

for (const game of games) {
  // Los juegos de ROME pesan lo que pese su exportacion web: se anota a mano
  if (game.web) continue;
  const paths = ['player.js', 'drawing.js', 'games/' + game.id + '.js', ...(resources[game.id] || [])];
  game.bytes = 0;
  for (const path of paths) {
    const url = new URL(path, root);
    game.bytes += path.endsWith('.js')
      ? Buffer.byteLength((await readFile(url, 'utf8')).replaceAll('\r\n', '\n'))
      : (await stat(url)).size;
  }
}
await writeFile(file, JSON.stringify(games, null, 2) + '\n');

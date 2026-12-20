// Las ilustraciones se comparten en una hoja de seis columnas y cuatro filas.
// Las dos últimas referencias son los iconos de los juegos de ROME.
const button = 24;
const miner = 25;
const rows = [
  [9, 16, 10, 21, 18, 14, 0, 19, 1],
  [13, 12, 17, 11, 15, 22, 5, 20, 2],
  [20, 17, button, 8, 1, 0, 10, 3, 12],
  [6, 2, 7, 14, 16, 6, 18, 20, 9],
  [22, 4, miner, 21, 12, 9, 6, 15, 3],
  [8, 13, 23, 19, 10, 17, 5, 14, 2],
  [11, 0, 18, 16, 4, 7, 8, 3, 13],
];
const cells = rows
  .flat()
  .map((n) => {
    const tile = n === button ? 'aw-button' : n === miner ? 'aw-miner' : 'x' + (n % 6) + ' y' + Math.floor(n / 6);
    return '<i class="' + tile + '"></i>';
  })
  .join('');

export function authWall() {
  return '<div class="auth-wall" inert aria-hidden="true"><div>' + cells + '</div></div>';
}

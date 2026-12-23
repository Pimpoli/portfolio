// Código QR hecho en el navegador. Modo byte, corrección M y versiones 1 a 6,
// de sobra para un enlace corto. El enlace nunca sale hacia otro servicio.
import { tr } from './idioma.js?v=1';
const VERSIONS = [
  [16, 10, 1],
  [28, 16, 1],
  [44, 26, 1],
  [64, 18, 2],
  [86, 24, 2],
  [108, 16, 4],
];
const MASKS = [
  (x, y) => (x + y) % 2,
  (x, y) => y % 2,
  (x) => x % 3,
  (x, y) => (x + y) % 3,
  (x, y) => (Math.floor(y / 2) + Math.floor(x / 3)) % 2,
  (x, y) => ((x * y) % 2) + ((x * y) % 3),
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2,
];

const exp = [];
const log = [];
for (let i = 0, value = 1; i < 255; i++) {
  exp[i] = value;
  log[value] = i;
  value = value & 128 ? (value * 2) ^ 285 : value * 2;
}
const times = (a, b) => (a && b ? exp[(log[a] + log[b]) % 255] : 0);

function correction(data, size) {
  let poly = [1];
  for (let i = 0; i < size; i++) {
    const next = [...poly, 0];
    poly.forEach((value, k) => (next[k + 1] ^= times(value, exp[i])));
    poly = next;
  }
  const rest = [...data, ...Array(size).fill(0)];
  for (let i = 0; i < data.length; i++) {
    const lead = rest[i];
    if (lead) poly.forEach((value, k) => (rest[i + k] ^= times(value, lead)));
  }
  return rest.slice(data.length);
}

function codewords(bytes, [size, extra, blocks]) {
  let bits = '0100' + bytes.length.toString(2).padStart(8, '0');
  for (const byte of bytes) bits += byte.toString(2).padStart(8, '0');
  bits += '0000';
  const data = bits.match(/.{8}/g).map((byte) => parseInt(byte, 2));
  for (let pad = 236; data.length < size; pad ^= 236 ^ 17) data.push(pad);
  const each = size / blocks;
  const parts = Array.from({ length: blocks }, (_, i) => data.slice(i * each, (i + 1) * each));
  const checks = parts.map((part) => correction(part, extra));
  const out = [];
  for (let i = 0; i < each; i++) for (const part of parts) out.push(part[i]);
  for (let i = 0; i < extra; i++) for (const part of checks) out.push(part[i]);
  return out;
}

function base(version) {
  const n = version * 4 + 17;
  const grid = Array.from({ length: n }, () => Array(n).fill(null));
  const put = (x, y, dark) => {
    if (x >= 0 && y >= 0 && x < n && y < n) grid[y][x] = dark ? 1 : 0;
  };
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]])
    for (let y = -4; y <= 4; y++)
      for (let x = -4; x <= 4; x++) {
        const ring = Math.max(Math.abs(x), Math.abs(y));
        put(cx + x, cy + y, ring !== 2 && ring !== 4);
      }
  if (version > 1)
    for (let y = -2; y <= 2; y++)
      for (let x = -2; x <= 2; x++) put(n - 7 + x, n - 7 + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
  for (let i = 8; i < n - 8; i++) {
    put(i, 6, i % 2 === 0);
    put(6, i, i % 2 === 0);
  }
  return grid;
}

function format(grid, mask) {
  const n = grid.length;
  // La corrección M es 00, así que los cinco bits son los de la máscara.
  let rest = mask << 10;
  for (let i = 14; i >= 10; i--) if ((rest >> i) & 1) rest ^= 0x537 << (i - 10);
  const bits = ((mask << 10) | rest) ^ 0x5412;
  for (let i = 0; i < 15; i++) {
    const bit = (bits >> i) & 1;
    if (i < 6) grid[i][8] = bit;
    else if (i < 8) grid[i + 1][8] = bit;
    else if (i === 8) grid[8][7] = bit;
    else grid[8][14 - i] = bit;
    if (i < 8) grid[8][n - 1 - i] = bit;
    else grid[n - 15 + i][8] = bit;
  }
  grid[n - 8][8] = 1;
}

function fill(version, words, mask) {
  const grid = base(version);
  const n = grid.length;
  format(grid, mask);
  let index = 0;
  let up = true;
  for (let right = n - 1; right > 0; right -= 2) {
    if (right === 6) right--;
    for (let step = 0; step < n; step++) {
      const y = up ? n - 1 - step : step;
      for (const x of [right, right - 1]) {
        if (grid[y][x] !== null) continue;
        const bit = index < words.length * 8 ? (words[index >> 3] >> (7 - (index & 7))) & 1 : 0;
        index++;
        grid[y][x] = bit ^ (MASKS[mask](x, y) === 0 ? 1 : 0);
      }
    }
    up = !up;
  }
  return grid;
}

function penalty(grid) {
  const n = grid.length;
  let total = 0;
  for (const get of [(a, b) => grid[a][b], (a, b) => grid[b][a]])
    for (let a = 0; a < n; a++)
      for (let b = 1, run = 1; b <= n; b++) {
        if (b < n && get(a, b) === get(a, b - 1)) run++;
        else {
          if (run >= 5) total += run - 2;
          run = 1;
        }
      }
  for (let y = 1; y < n; y++)
    for (let x = 1; x < n; x++)
      if (grid[y][x] === grid[y - 1][x] && grid[y][x] === grid[y][x - 1] && grid[y][x] === grid[y - 1][x - 1])
        total += 3;
  return total;
}

export function qrMatrix(text) {
  const bytes = new TextEncoder().encode(text);
  const index = VERSIONS.findIndex(([size]) => bytes.length <= size - 2);
  if (index < 0) throw new RangeError(tr`Texto demasiado largo`);
  const words = codewords(bytes, VERSIONS[index]);
  const options = MASKS.map((_, mask) => fill(index + 1, words, mask));
  const scores = options.map(penalty);
  return options[scores.indexOf(Math.min(...scores))];
}

export function qrSvg(text, label) {
  const grid = qrMatrix(text);
  const size = grid.length + 8;
  let path = '';
  grid.forEach((row, y) => row.forEach((dark, x) => (path += dark ? `M${x + 4} ${y + 4}h1v1h-1z` : '')));
  return `<svg viewBox="0 0 ${size} ${size}" role="img" aria-label="${label}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${size}v${size}H0z"/><path fill="#0b0a12" d="${path}"/></svg>`;
}

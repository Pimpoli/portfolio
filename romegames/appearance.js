// Descripción común de la figura de ROME, las miniaturas y las dos vistas del probador.
export const colors = [
  '#8158ff',
  '#36d5cf',
  '#ff8c55',
  '#f94d88',
  '#ffd264',
  '#5185ff',
  '#a4dc59',
  '#efedf7',
  '#26243d',
  '#774135',
  '#cab3ff',
  '#c12340',
];
export const names = [
  'Violeta',
  'Turquesa',
  'Mandarina',
  'Rosa',
  'Sol',
  'Azul',
  'Lima',
  'Perla',
  'Noche',
  'Cacao',
  'Lavanda',
  'Carmesí',
];
export const skins = ['#ffe3c5', '#efb783', '#c88358', '#8d523b', '#5b352b', '#77cfc9'];
export const baseLook = {
  suit: 0,
  accent: 1,
  skin: 1,
  legs: 8,
  hat: 1,
  face: 0,
  mark: 0,
  dim: 3,
  motion: 0,
  cap: 0,
  back: 0,
  jacket: 0,
  glasses: 0,
};
export const slots = { cap: 'Cabeza', back: 'Espalda', jacket: 'Ropa', glasses: 'Cara' };
export const items = [
  ['cap', 1, 'Gorra del equipo', 0],
  ['cap', 2, 'Orejas de lince', 10],
  ['cap', 3, 'Auriculares Pulse', 15],
  ['cap', 4, 'Halo orbital', 25],
  ['cap', 5, 'Casco del botón', null, 'press-the-button'],
  ['cap', 6, 'Gorro polar', 0],
  ['back', 1, 'Propulsores', 20],
  ['back', 2, 'Alas del alba', 25],
  ['back', 3, 'Mochila urbana', 0],
  ['back', 4, 'Cristales de mena', null, 'meteor-miner'],
  ['jacket', 1, 'Universitaria', 0],
  ['jacket', 2, 'Órbita', 15],
  ['jacket', 3, 'Gala', 10],
  ['jacket', 4, 'Circuito', 20],
  ['glasses', 1, 'Gafas redondas', 0],
  ['glasses', 2, 'Visor solar', 10],
  ['glasses', 3, 'Píxel', 20],
].map(([slot, index, name, price, game]) => ({ slot, index, name, price, game, sku: slot + index }));
const limits = {
  suit: 11,
  accent: 11,
  skin: 5,
  legs: 11,
  hat: 3,
  face: 3,
  mark: 3,
  cap: 6,
  back: 4,
  jacket: 4,
  glasses: 3,
  dim: 3,
  motion: 3,
};
export function normalize(data) {
  const look = { ...baseLook };
  for (const [key, max] of Object.entries(limits)) {
    const v = data?.[key];
    if (Number.isInteger(v) && v <= max && v >= (key === 'dim' ? 2 : 0)) look[key] = v;
  }
  if (look.cap) look.hat = 0;
  return look;
}
export function currentAvatar(profile) {
  if (profile) return profile.avatar ? normalize(profile.avatar) : null;
  try {
    const value = JSON.parse(localStorage.getItem('rg.look'));
    return value ? normalize(value) : null;
  } catch {
    return null;
  }
}
export function resolve(avatar) {
  const v = normalize(avatar);
  for (const k of ['skin', 'suit', 'accent', 'legs']) v[k] = (k === 'skin' ? skins : colors)[v[k]];
  return v;
}
export function gameAvatar(profile) {
  const v = currentAvatar(profile);
  if (!v) return null;
  const out = resolve(v);
  // Las experiencias con el primer esqueleto siguen recibiendo sus accesorios equivalentes.
  if (out.cap) out.hat = { 1: 2, 2: 2, 3: 2, 4: 1, 5: 1, 6: 2 }[out.cap];
  return out;
}
export function equip(look, item) {
  const out = { ...look, [item.slot]: item.index };
  if (item.slot === 'cap') out.hat = 0;
  if (item.slot === 'hat') out.cap = 0;
  if (item.slot === 'glasses' && out.face === 3) out.face = 0;
  if (item.slot === 'face' && out.face === 3) out.glasses = 0;
  return out;
}
let n = 0;
export function character(avatar, crop = false, part = '') {
  const { suit: s, accent: a, legs: l, skin: k, hat, face, mark, cap, back, jacket, glasses: g } = resolve(avatar);
  const id = 'shine' + ++n;
  const both = (fn) => [-1, 1].map((i) => `<g transform="translate(110 0) scale(${i} 1)">${fn(i)}</g>`).join('');
  const r = (x, y, w, h, rad, fill) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rad}" fill="${fill}"/>`;
  const p = (d, c) => `<path d="${d}" fill="${c}"/>`;
  const shine = `url(#${id})`,
    ink = '#19172c',
    white = '#f5f6ff';
  const gear = [
    '',
    both(() => r(45, 115, 22, 71, 9, l) + r(43, 131, 26, 27, 6, a) + p('M48 187l9 24 7-24z', '#ff934d')),
    both(() => p('M30 151L100 75l-7 38-21 13 20-6-13 29-25 7 17 2-25 26Z', white) + p('m41 152 41-45-21 35Z', a)),
    r(57, 109, 106, 86, 20, a) + r(61, 118, 98, 59, 14, l),
    both(
      () =>
        p('M38 178 61 88l15-16 5 30-21 63z', '#7df4fe') +
        p('M50 175 99 114l-1 25-32 47z', '#8398ff') +
        p('m64 97 11-20-9 38z', white),
    ),
  ][back];
  const headwear = [
    [
      '',
      p('M74 52 65 20l23 13 22-26 22 26 23-13-9 32q-35 8-72 0Z', a) + p('m110 25 7 10-7 9-7-9z', s),
      p('M68 82q-17-37 5-45l-10-8 32-3 18-17 5 14q54-3 34 59l-12-27-26 10 4-11-37 12 5-11z', a),
      '',
    ][hat],
    p('M67 59V44Q69 16 109 16q37 0 44 29v14z', s) +
      r(63, 46, 103, 13, 7, a) +
      p('m108 24 9 3-8 8h5l-10 9 3-9h-4z', white),
    both(() => p('M9 40 42 9l-3 48Z', s) + p('M22 38 36 22l-2 24Z', a)),
    `<path d="M61 80 Q51 20 108 19Q169 20 159 80" stroke="${a}" stroke-width="10" fill="none"/>` +
      both(() => r(36, 60, 21, 42, 10, l) + r(43, 67, 13, 28, 6, a)),
    `<ellipse cx="110" cy="21" rx="50" ry="11" fill="none" stroke="${a}" stroke-width="7"/>`,
    p('M63 69V46q6-24 47-24t47 24v23H63Z', '#fb3e4b') +
      r(58, 51, 104, 14, 6, '#34233e') +
      r(90, 18, 40, 14, 5, l) +
      r(95, 8, 30, 14, 6, '#ff3042') +
      r(70, 34, 41, 6, 4, '#ff9d9d'),
    p('M65 55 Q58 15 110 16Q161 15 155 55Z', s) + r(60, 43, 100, 19, 9, a) + r(99, 3, 22, 22, 11, a),
  ][cap];
  const glasses = [
    '',
    both(() => `<circle cx="20" cy="80" r="15" fill="#9dc8ff33" stroke="${ink}" stroke-width="4"/>`) +
      r(103, 79, 14, 4, 2, ink),
    r(65, 68, 90, 24, 10, ink) + r(71, 72, 78, 15, 7, a) + p('m98 72-11 15h-6l10-15Z', white),
    p('M63 72h94v9h-6v6h-6v6h-23v-6h-5v-7h-14v7h-5v6H75v-6h-6v-6h-6Z', ink) +
      both(() => r(19, 76, 6, 6, 0, white) + r(25, 82, 6, 6, 0, white)),
  ][g];
  const coat = [
    '',
    both(() => p('M26 117h14v67H26Z', a)) + r(107, 124, 6, 58, 3, white),
    p('M68 175v-21l82-33v22Z', a) + p('M68 182v-4l82-32v5Z', white),
    p('M84 117h52l-26 54Z', white) + p('M102 126h16l-4 7 4 18-8 14-8-14 4-18z', a),
    both(() => p('M31 122 12 136v22l19 14v-7l-13-11v-15l13-10Z', a)),
  ][jacket];
  const markShape = [
    p('M108 134 97 153h11l-4 15 19-25h-10l6-9Z', a),
    p('m110 133 5 10 12 2-9 8 2 12-10-6-11 6 3-12-9-8 12-2Z', a),
    `<circle cx="110" cy="150" r="10" fill="${a}"/><ellipse cx="110" cy="150" rx="20" ry="5" transform="rotate(-32 110 150)" fill="none" stroke="${a}" stroke-width="3"/>`,
    '',
  ][mark];
  const legs = both(
    (i) =>
      `<g data-leg="${i}">${r(3, 176, 35, 67, 9, l)}${r(4, 200, 34, 9, 2, '#120d2929')}${r(2, 230, 46, 24, 9, a)}${r(1, 246, 48, 10, 5, white)}${r(12, 236, 16, 4, 2, white)}</g>`,
  );
  const arms = both(
    (i) =>
      `<g data-arm="${i}" transform="rotate(-13 44 133)">${r(31, 119, 30, 60, 14, s)}${r(31, 119, 30, 60, 14, shine)}${r(32, 168, 28, 30, 13, k)}${r(30, 163, 32, 13, 5, a)}</g>`,
  );
  const torso =
    r(69, 109, 82, 81, 21, s) +
    r(69, 109, 82, 81, 21, shine) +
    coat +
    r(70, 176, 80, 10, 5, a) +
    r(85, 111, 50, 15, 6, a) +
    (jacket ? markShape.replace(/^(.+)$/, '<g transform="translate(87 62) scale(.4)">$1</g>') : markShape);
  const head =
    r(60, 73, 100, 22, 11, k) +
    r(68, 34, 84, 83, 27, k) +
    r(68, 34, 84, 83, 27, shine) +
    `<g fill="${ink}" stroke="${ink}" stroke-linecap="round" stroke-width="4">${
      face === 3
        ? r(70, 71, 80, 21, 9, ink) + both(() => r(15, 76, 13, 4, 2, '#595376'))
        : both((i) =>
            face === 2 || (face === 1 && i === 1)
              ? '<path d="M13 82q6-8 12 0" fill="none"/>'
              : r(15, 73, 5, 12, 2, ink),
          )
    }
     ${face === 2 ? '<path d="M99 95h22q-10 20-22 0z"/>' : '<path d="M102 97q8 7 16-1" fill="none"/>'}</g>` +
    glasses +
    headwear;
  const staff =
    hat === 3
      ? p('m168 250 10-152 7 1-10 151z', a) + p('m183 58 17 26-20 23-17-26Z', a) + p('m183 71 7 13-10 11-7-13Z', s)
      : '';
  const standalone = {
    cap: ['46 -11 128 124', headwear],
    back: ['1 28 218 218', gear],
    glasses: ['48 18 124 124', glasses],
    jacket: ['40 76 140 140', arms + torso],
    hat: hat === 3 ? ['110 33 135 238', staff] : null,
  }[part];
  const view = standalone?.[0] || (crop ? '39 0 142 142' : '0 -9 220 284');
  return `<svg class="character" role="img" aria-label="Avatar de ROME" xmlns="http://www.w3.org/2000/svg" viewBox="${view}">
  <defs><linearGradient id="${id}" x2=".35" y2="1"><stop stop-color="#fff" stop-opacity=".26"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#170932" stop-opacity=".19"/></linearGradient></defs>
  ${standalone ? standalone[1] : `<ellipse cx="110" cy="257" rx="74" ry="11" fill="#110e29" opacity=".29"/>${legs}<g data-torso>${gear}${arms}${torso}<g data-head>${head}</g>${staff}</g>`}</svg>`;
}

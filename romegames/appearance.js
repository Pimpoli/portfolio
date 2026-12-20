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
  rig: 15,
  style: 0,
  width: 100,
  height: 100,
  pants: 0,
  motion: 0,
  cap: 0,
  back: 0,
  jacket: 0,
  glasses: 0,
};
export const slots = { cap: 'Cabeza', back: 'Espalda', jacket: 'Camisetas', pants: 'Pantalones', glasses: 'Cara' };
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
  ['jacket', 5, 'Camiseta Órbita 2D', 0],
  ['jacket', 6, 'Camiseta Meta 2D', 0],
  ['jacket', 7, 'Sudadera Aurora 3D', 0],
  ['jacket', 8, 'Chaleco Expedición 3D', 0],
  ['pants', 1, 'Vaqueros Índigo 2D', 0],
  ['pants', 2, 'Cargo 3D', 0],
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
  jacket: 8,
  pants: 2,
  width: 120,
  height: 115,
  glasses: 3,
  dim: 3,
  motion: 3,
  style: 1,
};
const minimum = { dim: 2, width: 80, height: 85 };
export const creatorSku = (value) => typeof value === 'string' && /^ugc[a-f0-9]{20}$/.test(value);
export function normalize(data) {
  const look = { ...baseLook };
  for (const [key, max] of Object.entries(limits)) {
    const v = data?.[key];
    if (Number.isInteger(v) && v <= max && v >= (minimum[key] ?? 0)) look[key] = v;
  }
  if (data?.rig === 6) look.rig = 6;
  for (const slot of Object.keys(slots)) {
    const sku = data?.custom?.[slot];
    if (slot === 'pants' || !creatorSku(sku)) continue;
    (look.custom ??= {})[slot] = sku;
    look[slot] = 0;
  }
  if (look.cap || look.custom?.cap) look.hat = 0;
  if ((look.glasses || look.custom?.glasses) && look.face === 3) look.face = 0;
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
  return resolve(v);
}
export function equippedItem(look, item) {
  return creatorSku(item.sku)
    ? look.custom?.[item.slot] === item.sku
    : !look.custom?.[item.slot] && look[item.slot] === item.index;
}
export function equip(look, item) {
  const { slot, index, sku } = item;
  if (slot === 'pants' && creatorSku(sku)) return look;
  const out = { ...look, [slot]: index };
  const custom = { ...look.custom };
  if (Object.hasOwn(slots, slot)) {
    if (creatorSku(sku)) {
      custom[slot] = sku;
      out[slot] = 0;
    } else delete custom[slot];
  }
  if (slot === 'cap') out.hat = 0;
  if (slot === 'hat') {
    out.cap = 0;
    delete custom.cap;
  }
  if (slot === 'glasses' && out.face === 3) out.face = 0;
  if (slot === 'face' && out.face === 3) {
    out.glasses = 0;
    delete custom.glasses;
  }
  if (Object.keys(custom).length) out.custom = custom;
  else delete out.custom;
  return out;
}
// La ropa prediseñada cubre el color base sin sustituir los tonos guardados del usuario.
export function fabrics(v) {
  return {
    shirt: { 5: '#17274b', 6: '#d53043', 7: '#aa8af3', 8: '#faeace' }[v.jacket] || v.suit,
    trim: { 5: '#42e4da', 6: '#fff8f3', 7: '#8365d4', 8: '#faeace' }[v.jacket] || v.accent,
    trousers: { 1: '#325883', 2: '#596156' }[v.pants] || v.legs,
    short: [5, 6, 8].includes(v.jacket),
    print: v.jacket === 5 || v.jacket === 6,
    hoodie: v.jacket === 7,
  };
}
let n = 0;
export function character(avatar, crop = false, part = '') {
  const v = resolve(avatar);
  const { shirt: s, trim, trousers: l, short, hoodie } = fabrics(v);
  const { accent: a, pants, width, height, skin: k, hat, face, mark, cap, back, jacket, glasses: g, rig, style } = v;
  const block = rig === 6,
    classic = style === 0;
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
    '<circle cx="110" cy="144" r="15" fill="#77b8ff"/>' +
      p('M97 136l5-4 20 5 2 4Z', trim) +
      p('M99 153l23-5q-7 17-23 5Z', '#487bdd') +
      '<ellipse cx="110" cy="144" rx="25" ry="7" transform="rotate(-22 110 144)" fill="none" stroke="#ff8368" stroke-width="3"/>' +
      p('M86 127l1 4 4 1-4 2-1 4-1-4-4-2 4-1Z M133 151l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z', '#fff4da'),
    p('M79 151 141 122v10l-62 29zM79 164 141 135v3l-62 29z', trim) +
      r(81, 124, 28, 18, 1, '#1d2435') +
      Array.from({ length: 15 }, (_, i) =>
        i % 2 === 0 ? r(82 + (i % 5) * 5, 125 + Math.floor(i / 5) * 5, 5, 5, 0, trim) : '',
      ).join(''),
    r(72, 106, 76, 22, 11, trim) +
      r(70, 166, 80, 8, 3, trim) +
      p('M86 166v-10l10-11h28l10 11v10Z', trim) +
      '<path d="M100 121l-1 19m22-19 1 15" stroke="#f6f3ff" stroke-linecap="round" stroke-width="3"/>',
    both(
      () =>
        r(2, 112, 35, 61, 5, '#176462') +
        [0, 1, 2].map((i) => r(3, 114 + 19 * i, 33, 18, 3, '#21827b')).join('') +
        r(19, 108, 9, 24, 2, '#123e45') +
        r(18, 126, 11, 6, 1, '#ffb44d') +
        r(8, 142, 24, 20, 3, '#176462') +
        r(7, 141, 26, 7, 2, '#21827b') +
        r(16, 146, 6, 5, 1, '#ffb44d'),
    ) +
      r(108, 113, 4, 60, 1, '#123e45') +
      r(107, 119, 6, 8, 1, '#ffb44d'),
  ][jacket];
  const markShape = [
    p('M108 134 97 153h11l-4 15 19-25h-10l6-9Z', a),
    p('m110 133 5 10 12 2-9 8 2 12-10-6-11 6 3-12-9-8 12-2Z', a),
    `<circle cx="110" cy="150" r="10" fill="${a}"/><ellipse cx="110" cy="150" rx="20" ry="5" transform="rotate(-32 110 150)" fill="none" stroke="${a}" stroke-width="3"/>`,
    '',
  ][jacket >= 5 ? 3 : mark];
  // Miniaturas y respaldo accesible si el navegador no puede crear un contexto WebGL.
  const legTrim =
    pants === 1
      ? r(31, 190, 4, classic ? 65 : 40, 0, '#6b95bc') +
        `<path d="M28 191v${classic ? 65 : 40}" stroke="#f6c980" stroke-width="1.5" stroke-dasharray="4 3"/>`
      : pants === 2
        ? r(1, 197, 39, 4, 1, '#303f3a') +
          r(1, 218, 39, 4, 1, '#303f3a') +
          r(30, 197, 16, 24, 2, '#596156') +
          r(29, 196, 18, 10, 2, '#7e8774') +
          r(38, 203, 4, 6, 1, '#d9b161')
        : '';
  const legs = classic
    ? both(
        (i) =>
          `<g data-leg="${i}">${
            block
              ? r(0, 188, 41, 82, 2, l)
              : r(0, 188, 39, 43, 3, l) + r(0, 228, 39, 34, 3, l) + r(0, 257, 40, 13, 2, a)
          }${legTrim}</g>`,
      )
    : block
      ? both(
          (i) =>
            `<g data-leg="${i}">${r(2, 176, 38, 68, 3, l)}${r(2, 230, 45, 22, 3, a)}${r(1, 248, 47, 8, 2, white)}${r(12, 236, 16, 4, 2, white)}${legTrim}</g>`,
        )
      : both(
          (i) =>
            `<g data-leg="${i}">${r(3, 176, 35, 67, 9, l)}${r(4, 200, 34, 9, 2, '#120d2929')}${r(2, 230, 46, 24, 9, a)}${r(1, 246, 48, 10, 5, white)}${r(12, 236, 16, 4, 2, white)}${legTrim}</g>`,
        );
  const arms =
    short || hoodie
      ? both((i) => {
          const x = classic ? 41 : 34,
            y = classic ? 109 : 116,
            w = classic ? 40 : 33;
          return `<g data-arm="${i}" transform="rotate(-10 ${x + w / 2} 128)">${
            r(x, y, w, 82, 3, k) +
            r(x - 1, y, w + 2, short ? 34 : 71, hoodie ? 6 : 3, s) +
            (hoodie ? r(x - 1, y + 62, w + 2, 10, 3, trim) : jacket === 8 ? '' : r(x, y + 29, w, 5, 1, trim))
          }</g>`;
        })
      : classic
        ? both(
            (i) =>
              `<g data-arm="${i}" transform="rotate(-9 60 128)">${
                block
                  ? r(41, 109, 41, 82, 2, k) + r(41, 109, 41, 34, 2, jacket === 1 ? a : s)
                  : r(39, 108, 40, 44, 3, jacket === 1 ? a : s) + r(39, 151, 40, 31, 3, s) + r(39, 180, 40, 13, 2, k)
              }</g>`,
          )
        : block
          ? both(
              (i) =>
                `<g data-arm="${i}" transform="rotate(-10 46 133)">${r(36, 119, 36, 55, 3, jacket === 1 ? a : s)}${r(36, 168, 36, 30, 3, k)}${r(35, 162, 38, 13, 2, a)}</g>`,
            )
          : both(
              (i) =>
                `<g data-arm="${i}" transform="rotate(-13 44 133)">${r(31, 119, 30, 60, 14, s)}${r(31, 119, 30, 60, 14, shine)}${r(32, 168, 28, 30, 13, k)}${r(30, 163, 32, 13, 5, a)}</g>`,
            );
  const base = classic
    ? r(69, 109, 82, 81, 2, s) + (block ? '' : r(69, 177, 82, 14, 2, l))
    : r(69, 109, 82, 81, block ? 5 : 21, s) +
      r(69, 109, 82, 81, block ? 5 : 21, shine) +
      r(70, 176, 80, 10, 5, trim) +
      r(85, 111, 50, 15, 6, trim);
  const torso =
    base +
    coat +
    (jacket ? markShape.replace(/^(.+)$/, '<g transform="translate(87 62) scale(.4)">$1</g>') : markShape);
  const classicEyes = both((i) =>
    face === 2 || (face === 1 && i === 1)
      ? '<path d="M6 71Q11 64 16 71" fill="none" stroke="#171621" stroke-width="2.5" stroke-linecap="round"/>'
      : '<ellipse cx="11" cy="70" rx="3" ry="6" fill="#171621"/>',
  );
  const classicMouth =
    face === 2
      ? p('M99 81H121Q118 91 110 91T99 81Z', '#171621')
      : '<path d="M95 78Q98 83 110 83T125 78" fill="none" stroke="#171621" stroke-width="2.5" stroke-linecap="round"/>';
  const head = classic
    ? `<g transform="translate(44 39) scale(.6)">${
        r(68, 34, 84, 83, 17, k) +
        classicEyes +
        classicMouth +
        (face === 3 ? r(66, 62, 88, 24, 6, ink) + r(71, 66, 78, 16, 4, '#454160') : '') +
        '<g transform="translate(0 -8)">' +
        glasses +
        '</g>' +
        headwear
      }</g>`
    : r(60, 73, 100, 22, 11, k) +
      r(68, 34, 84, 83, block ? 9 : 27, k) +
      r(68, 34, 84, 83, block ? 9 : 27, shine) +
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
    jacket: [classic ? '9 49 202 202' : '20 65 180 180', arms + torso],
    pants: [classic ? '51 169 118 118' : '51 158 118 118', legs],
    hat: hat === 3 ? ['110 33 135 238', staff] : null,
  }[part];
  const view =
    standalone?.[0] ||
    (classic ? (crop ? '59 32 102 102' : '-14 -6 248 294') : crop ? '39 0 142 142' : '-14 -44 248 327');
  const pivot = crop ? (classic ? 84 : 75) : classic ? 270 : 257;
  const transform = `translate(110 ${pivot}) scale(${width / 100} ${height / 100}) translate(-110 ${-pivot})`;
  return `<svg class="character" role="img" aria-label="Avatar ${classic ? 'Clásico' : 'ROME'} R${rig}" xmlns="http://www.w3.org/2000/svg" viewBox="${view}">
  <defs><linearGradient id="${id}" x2=".35" y2="1"><stop stop-color="#fff" stop-opacity=".26"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#170932" stop-opacity=".19"/></linearGradient></defs>
  ${standalone ? standalone[1] : `<g transform="${transform}"><ellipse cx="110" cy="${classic ? 270 : 257}" rx="74" ry="11" fill="#110e29" opacity=".29"/>${legs}<g data-torso>${gear}${arms}${torso}<g data-head>${head}</g>${staff}</g></g>`}</svg>`;
}

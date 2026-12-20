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
export const hairStyles = ['Sin pelo', 'Flequillo', 'Rizos', 'Melena', 'Coletas', 'Puntas', 'Trenzas', 'Moños', 'Ondas'];
export const hairNames = ['Azabache', 'Chocolate', 'Avellana', 'Cobre', 'Miel', 'Platino', 'Nieve', 'Rosa', 'Violeta', 'Índigo', 'Menta', 'Cereza'];
export const hairColors = ['#252039', '#60382c', '#985735', '#cb522c', '#efac49', '#ffdf9e', '#e9edff', '#fa80ad', '#965beb', '#4165dc', '#48d7be', '#ac2045'];
export const baseLook = {
  hair: 0,
  hairColor: 1,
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
// Los estilos incluidos se pueden guardar sin comprarlos, también como invitado.
const included = [
  ['cap', 7, 'Gorro de Navidad'],
  ['cap', 8, 'Astas de reno'],
  ['cap', 9, 'Gorro de duende'],
  ['cap', 10, 'Gorro Nevada'],
  ['back', 5, 'Mochila de regalo'],
  ['back', 6, 'Bastones de caramelo'],
  ['glasses', 4, 'Gafas de estrella'],
].map(([slot, index, name]) => ({ slot, index, name, sku: slot + index, price: 0, included: true }));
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
].map(([slot, index, name, price, game]) => ({ slot, index, name, price, game, sku: slot + index })).concat(included);
const limits = {
  suit: 11,
  accent: 11,
  skin: 5,
  legs: 11,
  hat: 3,
  face: 11,
  hair: hairStyles.length - 1,
  hairColor: hairColors.length - 1,
  mark: 3,
  cap: 10,
  back: 6,
  jacket: 8,
  pants: 2,
  width: 120,
  height: 115,
  glasses: 4,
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
  if (look.cap || look.custom?.cap || (look.hair && look.hat === 2)) look.hat = 0;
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
  if (slot === 'hair' && out.hat === 2) out.hat = 0;
  if (slot === 'hat' && index === 2) out.hair = 0;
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
// Las mismas coordenadas locales que usa la cabeza en el SDK de ROME.
// El visor las adapta a la superficie y las miniaturas las dibujan en SVG.
export function faceArt(face, { oval, line, fill }) {
  const star = (color, x, y, radius, layer) => {
    const points = [];
    for (let j = 0; j < 10; j++) {
      const a = j * Math.PI / 5, r = radius * (j % 2 ? 0.51 : 1);
      points.push(x + r * Math.sin(a), y + r * Math.cos(a));
    }
    fill(color, points, layer);
  };
  switch (face) {
    case 4: // Estrellitas
      for (const s of [-1, 1]) {
        star('#211930', s * 23, 4, 14, 0);
        star('#ffcd3d', s * 23, 4, 10, 1);
        oval('#fffafb', s * 23 - 2, 7, 2.1, 2.1, 2);
      }
      fill('#211930', [-17, -14, 0, -16, 17, -14, 13, -25, 6, -31, -6, -31, -13, -25]);
      oval('#f57b9c', 0, -26, 8, 3.4, 1);
      break;
    case 5: // Carcajada
      for (const s of [-1, 1]) {
        line('#211930', [s * 31, 12, s * 16, 4, s * 31, -2], 2.8);
        fill('#52caff', [s * 34, -5, s * 29, -12, s * 30, -16, s * 35, -18, s * 39, -14, s * 38, -11]);
        oval('#fffafb', s * 35, -13, 1.6, 2.3, 1);
      }
      fill('#211930', [-21, -10, 0, -12, 21, -10, 17, -22, 9, -30, 0, -32, -9, -30, -17, -22]);
      fill('#fffafb', [-17, -13, 0, -15, 17, -13, 14, -18, 0, -19, -14, -18], 1);
      oval('#f57b9c', 0, -26, 10, 4, 1);
      break;
    case 6: // Asombro
      for (const s of [-1, 1]) {
        line('#211930', [s * 12, 19, s * 22, 23, s * 29, 22], 1.9);
        oval('#211930', s * 22, 3, 12.5, 13.5);
        oval('#fffafb', s * 22, 3, 10, 11, 1);
        oval('#211930', s * 20, 3, 5.5, 7.5, 2);
        oval('#fffafb', s * 20 - 1.8, 6, 1.7, 2, 3);
      }
      oval('#211930', 0, -22, 7.5, 10.5);
      oval('#f57b9c', 0, -27, 3.5, 2.4, 1);
      break;
    case 7: // Sonrojo
      for (const s of [-1, 1]) {
        line('#211930', [s * 13, 1, s * 21, 7, s * 29, 1], 2.5);
        oval('#ff8490', s * 29, -10, 10.5, 5.7);
        line('#a8244b', [s * 29 - 5, -12, s * 29 - 2, -8], 1.1, 1);
        line('#a8244b', [s * 29 + 1, -12, s * 29 + 4, -8], 1.1, 1);
      }
      line('#211930', [-13, -17, -8, -21, 0, -18, 8, -21, 13, -17], 2.2);
      break;
    case 8: // Decisión
      for (const s of [-1, 1]) {
        line('#211930', [s * 10, 6, s * 21, 12, s * 33, 17], 3.1);
        oval('#211930', s * 22, 2, 5.5, 9);
        oval('#fffafb', s * 22 - 1.5, 5, 1.6, 1.8, 1);
        line('#a8244b', [s * 22, -15, s * 30, -10], 1.7);
      }
      line('#211930', [-13, -21, -3, -22, 10, -19, 16, -15], 2.5);
      break;
    case 9: // Somnolencia
      for (const s of [-1, 1]) {
        line('#211930', [s * 12, 3, s * 21, -1, s * 30, 1, s * 34, 4], 2.4);
        line('#211930', [s * 13, 14, s * 18, 16, s * 25, 15], 1.55);
      }
      oval('#211930', 0, -21, 6.4, 7.5);
      line('#7056df', [25, 28, 37, 28, 26, 17, 38, 17], 1.8);
      break;
    case 10: // Corazones
      for (const s of [-1, 1]) {
        fill('#a8244b', [s * 23, 12, s * 29, 17, s * 35, 15, s * 38, 10, s * 37, 3, s * 23, -11, s * 9, 3, s * 8, 10, s * 11, 15, s * 17, 17]);
        fill('#ff3f67', [s * 23, 8, s * 29, 14, s * 34, 12, s * 35, 7, s * 33, 3, s * 23, -7, s * 13, 3, s * 11, 8, s * 14, 13, s * 17, 14], 1);
        oval('#fffafb', s * 23 - 6, 10, 2.6, 2.1, 2);
      }
      line('#211930', [-14, -15, -9, -21, 0, -24, 9, -21, 14, -15], 2.5);
      break;
    case 11: // Reno de Navidad
      for (const s of [-1, 1]) {
        oval('#211930', s * 22, 5, 5.5, 9.7);
        oval('#fffafb', s * 22 - 1.5, 9, 2.2, 2.5, 1);
        oval('#fffafb', s * 24, -11, 1.9, 1.9);
        oval('#fffafb', s * 31, -8, 2.2, 2.2);
        oval('#fffafb', s * 34, -14, 1.6, 1.6);
      }
      oval('#a8244b', 0, -7, 11, 9);
      oval('#fc3441', 0, -6, 10, 7.5, 1);
      oval('#fffafb', -3.5, -3, 3, 2.1, 2);
      line('#211930', [-17, -18, -10, -23, 0, -25, 10, -23, 17, -18], 2.2);
      break;
  }
}

// Miniaturas estáticas de las mallas de ROME Studio. Solo las ranuras del
// catálogo local pueden elegir una ruta. Los UGC usan el visor de items.js.
const rendered = new Set(['hat', 'hair', 'face', 'mark', 'cap', 'back', 'glasses', 'jacket', 'pants']);
function productImage(v, part) {
  if (!rendered.has(part) || v.custom?.[part]) return '';
  const index = v[part];
  if (part === 'mark' ? index === 3 : !index && !['jacket', 'pants', 'face'].includes(part)) return '';
  const src = `./objetos/${part}${index}.webp?v=1`;
  const img = `<img class="character rome-product" src="${src}" loading="lazy" decoding="async" width="320" height="320" alt="">`;
  if (index === 0 && (part === 'jacket' || part === 'pants')) {
    const color = part === 'jacket' ? v.suit : v.legs;
    return `<span class="character rome-fabric" style="--tint:${color};--mask:url('${src}')">${img}</span>`;
  }
  return img;
}
let n = 0;
export function character(avatar, crop = false, part = '') {
  const v = resolve(avatar);
  const tile = part && productImage(v, part);
  if (tile) return tile;
  if (part === 'hair') {
    crop = true;
    Object.assign(v, { cap: 0, hat: 0, glasses: 0, back: 0, custom: undefined });
  }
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
  const circle = (x, y, radius, color) => `<circle cx="${x}" cy="${y}" r="${radius}" fill="${color}"/>`;
  const stroke = (d, color, size) => `<path d="${d}" stroke="${color}" stroke-width="${size}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  const repeat = (count, draw) => Array.from({ length: count }, (_, j) => draw(j)).join('');
  const red = '#e82746', wine = '#a91234', gold = '#ffba36', frost = '#fff7ec', pine = '#0d7057', mint = '#32ca8b';
  function holidayCap() {
    if (cap === 7) {
      // Paño doblado, acebo y borde de lana.
      return p('M59 46Q59 13 87 1C130 -18 158 -7 169 34L156 42Q153 24 142 25L151 48Z', red) +
        p('M60 43Q65 12 94 5Q76 16 78 43ZM119 39Q139 16 148 18Q138 22 147 42Z', wine) +
        circle(167, 40, 13, frost) + circle(162, 36, 6, white) +
        r(56, 35, 106, 22, 10, '#ffe8d5') +
        repeat(9, (i) => circle(64 + i * 11.25, 45, 10.5, i % 2 ? frost : '#ffefdf')) +
        p('M87 43Q70 44 65 29Q82 29 87 43', pine) + p('M87 42Q75 28 89 20Q94 31 87 42', mint) +
        circle(81, 43, 4.6, red) + circle(90, 45, 4.8, wine) + circle(89, 38, 4.5, red) + circle(80, 42, 1.6, gold);
    }
    if (cap === 8) return stroke('M61 65Q59 16 110 16T159 65', wine, 7) + both(() =>
      stroke('M31 37L43 19 58 10 63 -1V-14', '#9e5132', 10) +
      stroke('M54 12L70 11 76 2M43 19L40 6 44 -4', '#e29753', 7) +
      p('M35 43Q39 23 69 25Q57 48 35 43', '#bd7347') + p('M39 41Q49 31 60 31Q49 42 39 41', '#ffa68c') +
      r(25, 26, 24, 9, 4, pine) + circle(38, 37, 7.5, gold) + circle(38, 41, 1.6, wine));
    if (cap === 9) return p('M61 45Q60 11 76 4L56 12Q67 -14 91 -9Q151 -1 158 45Z', pine) +
      p('M73 3Q91 -12 120 0L131 9Q102 0 73 3M64 25Q105 6 151 22L155 31Q118 17 62 34Z', mint) +
      r(55, 38, 110, 18, 9, red) +
      repeat(5, (i) => `<g transform="translate(${70 + i * 20} 30)">` + p('M-10 16L0 0 10 16Z', wine) + circle(0, 0, 3.1, gold) + '</g>') +
      circle(57, 11, 10.5, gold) + r(46, 10, 22, 4, 2, '#ffe391') + circle(57, 17, 2.4, wine);
    if (cap === 10) return circle(110, 2, 12, '#94e7ff') + circle(108, 0, 10, frost) +
      p('M60 44Q62 10 88 9Q157 0 160 44Z', '#3862c8') +
      repeat(9, (i) => `<g transform="translate(${70 + i * 10} 27)">` + p('M-4 0L0 -5 4 0 0 5Z', i % 2 ? '#94e7ff' : frost) + '</g>') +
      r(56, 35, 108, 22, 9, '#233d93') +
      both(() => repeat(5, (i) => r(16 + i * 7, 39, 3, 14, 1.5, '#3862c8'))) +
      stroke('M110 38V54M103 42L117 50M103 50L117 42', frost, 2.7) + circle(110, 46, 2.6, '#94e7ff');
    return '';
  }
  function holidayBack() {
    if (back === 5) return r(59, 108, 102, 89, 9, pine) + r(56, 106, 108, 20, 5, mint) +
      r(58, 143, 104, 15, 4, wine) + r(101, 104, 18, 92, 3, red) +
      both(() => stroke('M0 105C57 64 51 118 0 105Z', red, 11) + circle(33, 135, 3.6, gold) + circle(33, 176, 3.6, gold)) +
      circle(110, 105, 10, gold);
    if (back === 6) {
      const cane = 'M-58 204L50 89C71 66 99 94 80 111';
      return both(() => stroke(cane, frost, 14) +
        `<path d="${cane}" stroke="${red}" stroke-width="14.5" stroke-dasharray="11 11" fill="none"/>` +
        circle(80, 111, 7.3, red) + circle(-58, 204, 7.2, red) + r(0, 134, 24, 24, 8, pine)) +
        circle(110, 146, 9, gold);
    }
    return '';
  }
  function hairArt() {
    const style = v.hair;
    if (!style) return ['', ''];
    const tone = hairColors[v.hairColor];
    const mod = (factor) => {
      const rgb = tone.slice(1).match(/../g).map(hex => {
        const c = parseInt(hex, 16);
        return Math.round(factor < 0 ? c * (1 + factor) : c + (255 - c) * factor);
      });
      return `rgb(${rgb.join(',')})`;
    };
    const shadow = mod(-0.25), mid = mod(-0.09), light = mod(0.15), glint = mod(0.31);
    const tucked = [1, 5, 6, 7, 9, 10].includes(cap) || hat === 1 || !!v.custom?.cap;
    const band = [2, 3, 8].includes(cap);
    const long = style === 3 || style === 8;
    let backHair = r(60, tucked ? 42 : 26, 100, long ? 94 : 69, 25, shadow);
    const crown = tucked ? '' : p('M57 66Q51 15 110 15T163 66Q139 41 110 44T57 66Z', mid);
    const temples = both(() => p('M31 44Q62 29 45 91Q36 82 36 58Z', mid) + p('M36 45Q57 36 44 79Q38 66 36 45', tone));
    let fringe = crown + temples;
    if (style === 1) {
      fringe += p('M60 61Q56 24 91 23L139 27L157 54L140 49L125 59L126 50L102 62L106 51L83 63L87 52Z', tone) +
        p('M61 58Q67 28 97 26L84 40Q88 35 107 31L80 49Z', light) +
        p('M111 56L124 34L142 32Q128 39 111 56', light);
    } else if (style === 2) {
      if (!tucked) fringe += repeat(6, (i) => circle(70 + i * 16, 31 - 13 * Math.sin(i * Math.PI / 5), 16, i%2 ? tone : mid));
      fringe += both(() => circle(47, 63, 13, mid)) +
        repeat(7, (i) => circle(63 + i * 15.6, 47 + 4 * (i%2), 12.5, i%2 ? light : tone));
    } else if (style === 5) {
      if (!tucked) fringe += `<g transform="translate(0 ${band ? 7 : 0})">` +
        p('M60 53L50 19L72 31L73 7L94 21L120 -3L122 20L154 7L146 29L169 24L155 52Z', tone) +
        p('M76 15L96 26L89 37ZM98 40L119 2L112 29ZM125 36L149 11L134 32Z', light) + '</g>';
      fringe += p('M58 39Q111 30 162 43L144 61L135 49L121 60L112 48L99 63L91 49L75 62Z', mid) +
        p('M78 38L107 31L92 52L88 44L78 53ZM116 39L145 33L125 54Z', tone);
    } else {
      fringe += both((sign) => p('M0 26Q10 43 39 60L37 48L49 66Q56 21 0 22Z', sign > 0 ? light : tone));
      if (long) {
        fringe += both(() => style === 3
          ? p('M37 46Q61 53 51 92Q48 103 58 118L41 111L39 118Q31 85 37 46Z', tone) +
            stroke('M45 58Q49 65 44 96', glint, 2)
          : p('M41 44Q64 54 56 81Q51 93 62 104L55 104L66 116Q36 109 41 85Q46 72 38 60Z', tone) +
            stroke('M48 57Q56 65 49 82Q46 93 54 99', glint, 2.6));
        if (style === 8) fringe += p('M123 23Q109 23 92 60Q109 58 131 31Z', light);
      }
      if (style === 4 || style === 7) {
        const y = tucked ? 65 : style === 4 ? 46 : 26;
        backHair += both(() => `<g transform="translate(53 ${y})">` + (style === 7
          ? circle(4, 0, 22, tone) + circle(6, -2, 16, light) + circle(8, -4, 10, mid)
          : p('M-6 5Q27 -19 21 22Q18 39 27 57Q7 53 7 37L5 52Q-9 36 5 12Z', tone) +
            stroke('M10 6Q17 9 14 25T18 48', light, 4)) + circle(-6, 3, 6, a) + '</g>');
      }
      if (style === 6) fringe += both(() =>
        p('M48 114Q59 123 52 134L40 127L44 114Z', tone) +
        repeat(6, (i) => circle(i%2 ? 50 : 46, 66 + i*9, 9, i%2 ? mid : tone) + circle(i%2 ? 47 : 49, 67 + i*9, 5, light)) +
        r(39, 114, 18, 8, 4, a));
    }
    return [backHair, fringe];
  }
  const [nape, fringe] = hairArt();
  const gear = back >= 5 ? holidayBack() : [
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
  const headwear = cap >= 7 ? holidayCap() : [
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
    both(() => `<circle cx="16" cy="78" r="13.5" fill="#9dc8ff" fill-opacity=".13" stroke="${ink}" stroke-width="3.2"/>` +
      r(29, 76.5, 11.5, 3.5, 1.5, ink)) + r(106, 74, 8, 3, 1.5, ink),
    r(65, 68, 90, 24, 10, ink) + r(71, 72, 78, 15, 7, a) + p('m98 72-11 15h-6l10-15Z', white),
    p('M63 72h94v9h-6v6h-6v6h-23v-6h-5v-7h-14v7h-5v6H75v-6h-6v-6h-6Z', ink) +
      both(() => r(19, 76, 6, 6, 0, white) + r(25, 82, 6, 6, 0, white)),
    stroke('M101 79Q110 73 119 79', wine, 4) + both(() =>
      stroke('M22 61L28 72L41 74L31 84L33 97L22 91L10 97L12 84L3 74L16 72Z', gold, 4) +
      stroke('M22 61L16 72L3 74', '#ffde6e', 3) + circle(41, 75, 2.7, red)),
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
  function expression() {
    if (face < 4 || face > 11) return '';
    let art = '';
    faceArt(face, {
      oval(color, x, y, rx, ry) {
        art += `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${color}"/>`;
      },
      line(color, points, radius) {
        art += `<polyline points="${points.join(' ')}" fill="none" stroke="${color}" stroke-width="${2 * radius}"/>`;
      },
      fill(color, points) {
        art += `<polygon points="${points.join(' ')}" fill="${color}"/>`;
      },
    });
    const unit = classic ? 0.61 : 0.76;
    return `<g transform="translate(110 ${classic ? 72 : 78}) scale(${unit} ${-unit})" stroke-linejoin="round" stroke-linecap="round">${art}</g>`;
  }
  const gesture = expression();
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
        nape +
        r(68, 34, 84, 83, 17, k) +
        (gesture || classicEyes + classicMouth) +
        (face === 3 ? r(66, 62, 88, 24, 6, ink) + r(71, 66, 78, 16, 4, '#454160') : '') +
        '<g transform="translate(0 -8)">' +
        glasses +
        '</g>' +
        fringe +
        headwear
      }</g>`
    : nape +
      r(60, 73, 100, 22, 11, k) +
      r(68, 34, 84, 83, block ? 9 : 27, k) +
      r(68, 34, 84, 83, block ? 9 : 27, shine) +
      (gesture || `<g fill="${ink}" stroke="${ink}" stroke-linecap="round" stroke-width="4">${
        face === 3
          ? r(70, 71, 80, 21, 9, ink) + both(() => r(15, 76, 13, 4, 2, '#595376'))
          : both((i) =>
              face === 2 || (face === 1 && i === 1)
                ? '<path d="M13 82q6-8 12 0" fill="none"/>'
                : r(15, 73, 5, 12, 2, ink),
            )
      }
     ${face === 2 ? '<path d="M99 95h22q-10 20-22 0z"/>' : '<path d="M102 97q8 7 16-1" fill="none"/>'}</g>`) +
      glasses +
      fringe +
      headwear;
  const staff =
    hat === 3
      ? p('m168 250 10-152 7 1-10 151z', a) + p('m183 58 17 26-20 23-17-26Z', a) + p('m183 71 7 13-10 11-7-13Z', s)
      : '';
  const straps = back === 5 ? both(() => r(25, 111, 10, 69, 5, red) + r(24, 149, 12, 13, 3, gold)) : '';
  const standalone = {
    cap: [cap === 8 ? '21 -65 178 178' : cap >= 7 ? '42 -47 140 140' : '46 -11 128 124', headwear],
    back: [back === 5 ? '39 69 142 142' : back === 6 ? '8 40 204 204' : '1 28 218 218', gear],
    glasses: ['48 18 124 124', glasses],
    jacket: [classic ? '9 49 202 202' : '20 65 180 180', arms + torso],
    pants: [classic ? '51 169 118 118' : '51 158 118 118', legs],
    hat: hat === 3 ? ['110 33 135 238', staff] : null,
  }[part];
  const pivot = crop ? (classic ? 84 : 75) : classic ? 270 : 257;
  function framing() {
    const wide = cap === 8 || [4, 7].includes(v.hair);
    const tall = cap >= 7 || v.hair === 5;
    if (!crop) {
      const side = Math.max(124, (back === 2 || back === 6 ? 109 : 101) * width / 100);
      const top = Math.min(classic ? -6 : -44, pivot + ((classic ? 20 : -22) - pivot) * height / 100 - 12);
      return [110 - side, top, 2 * side, (classic ? 288 : 283) - top].join(' ');
    }
    const scale = classic ? 0.6 : 1;
    const reach = wide ? 88 : cap === 7 ? 76 : 68;
    const radius = Math.ceil(Math.max(reach * width / 100, (tall ? 86 : 72) * height / 100) * scale);
    const center = pivot - (tall ? 17 : 5) * scale * height / 100;
    return [110 - radius, center - radius, 2 * radius, 2 * radius].join(' ');
  }
  const view = standalone?.[0] || framing();
  const transform = `translate(110 ${pivot}) scale(${width / 100} ${height / 100}) translate(-110 ${-pivot})`;
  return `<svg class="character" role="img" aria-label="Avatar ${classic ? 'Clásico' : 'ROME'} R${rig}" xmlns="http://www.w3.org/2000/svg" viewBox="${view}">
  <defs><linearGradient id="${id}" x2=".35" y2="1"><stop stop-color="#fff" stop-opacity=".26"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#170932" stop-opacity=".19"/></linearGradient></defs>
  ${standalone ? standalone[1] : `<g transform="${transform}"><ellipse cx="110" cy="${classic ? 270 : 257}" rx="74" ry="11" fill="#110e29" opacity=".29"/>${legs}<g data-torso>${gear}${arms}${torso}${straps}<g data-head>${head}</g>${staff}</g></g>`}</svg>`;
}

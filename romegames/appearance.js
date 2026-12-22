import { zonas, conGorro, zoneKey, zoneColors, claro } from './zonas.js?v=5';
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
export const hairStyles = ['Sin pelo', 'Flequillo', 'Rizos', 'Melena', 'Coletas', 'Puntas', 'Trenzas', 'Moños', 'Ondas', 'Cresta', 'Bob asimétrico', 'Melena de león', 'Cola alta', 'Gorro de punto'];
export const faceNames = ['Sonrisa','Guiño','Alegre','Sombra','Estrellitas','Carcajada','Asombro','Sonrojo','Decisión','Somnolencia','Corazones','Reno de Navidad','Pecas','Michi','Hipnosis','Rock','Nube triste','Pixel feliz'];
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
  neck: 0,
  shoulder: 0,
  front: 0,
  waist: 0,
};
export const slots = { cap: 'Cabeza', back: 'Espalda', jacket: 'Camisetas', pants: 'Pantalones', glasses: 'Cara', neck: 'Cuello', shoulder: 'Hombros', front: 'Frente', waist: 'Cintura' };
// Los estilos incluidos se pueden guardar sin comprarlos, también como invitado.
const wardrobePlus = [
  ['cap', 11, 'Corona del arrecife'],
  ['cap', 12, 'Boina de artista'],
  ['cap', 13, 'Sombrero de medianoche'],
  ['cap', 14, 'Antenas de mariposa'],
  ['glasses', 5, 'Ojo de piloto'],
  ['glasses', 6, 'Mirada de gato'],
  ['glasses', 7, 'Monóculo de engranajes'],
  ['back', 7, 'Alas de monarca'],
  ['back', 8, 'Patín callejero'],
  ['back', 9, 'Espadas gemelas'],
  ['jacket', 9, 'Chaqueta retro 3D'],
  ['jacket', 10, 'Camiseta Marea 2D'],
  ['jacket', 11, 'Gabardina lunar 3D'],
  ['jacket', 12, 'Kimono Sakura 3D'],
  ['pants', 3, 'Deportivo retro 3D'],
  ['pants', 4, 'Vaqueros Sakura 2D'],
  ['neck', 1, 'Bufanda de rayas'],
  ['neck', 2, 'Colgante solar'],
  ['neck', 3, 'Auriculares al cuello'],
  ['shoulder', 1, 'Gatito de bolsillo'],
  ['shoulder', 2, 'Dron abeja'],
  ['shoulder', 3, 'Dragón de jade'],
  ['shoulder', 4, 'Ajolote de peluche'],
  ['front', 1, 'Cámara instantánea'],
  ['front', 2, 'Bolso de fresa'],
  ['waist', 1, 'Riñonera cítrica'],
  ['waist', 2, 'Cinturón de alquimia'],
];
const included = [
  ...wardrobePlus,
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
  face: faceNames.length - 1,
  hair: hairStyles.length - 1,
  hairColor: hairColors.length - 1,
  mark: 3,
  cap: 14,
  back: 9,
  jacket: 12,
  pants: 4,
  neck: 3,
  shoulder: 4,
  front: 2,
  waist: 2,
  width: 120,
  height: 115,
  glasses: 7,
  dim: 3,
  motion: 3,
  style: 1,
};
const minimum = { dim: 2, width: 80, height: 85 };
export const creatorSku = (value) => typeof value === 'string' && /^ugc[a-f0-9]{20}$/.test(value);
const creatorSlots = new Set(['cap','glasses','back','jacket']);
export const bodyParts = {head:'Cabeza',torso:'Torso',leftArm:'Brazo izquierdo',rightArm:'Brazo derecho',leftLeg:'Pierna izquierda',rightLeg:'Pierna derecha'};
export const attachmentSlots = ['cap','hat','hair','glasses','neck','shoulder','front','back','waist'];
export const wearLimits = { cap:3, hair:2 };
export const maxAccessories = 10;
const tintSlots = [...Object.keys(slots), 'hair'];
const colorValue = c => typeof c === 'string' && /^#[\da-f]{6}$/i.test(c);
export function attachmentCount(v) {
  return attachmentSlots.filter(s => v[s] || v.custom?.[s]).length + (v.extraWear?.length || 0);
}
export function canTint(i) {
  return i && tintSlots.includes(i.slot) && i.index > 0 && !creatorSku(i.sku);
}
function addDetails(look,data) {
  for (const part of Object.keys(bodyParts)) {
    const color=data?.bodyColors?.[part];
    if (colorValue(color)) (look.bodyColors ??= {})[part]=color;
  }
  if (Array.isArray(data?.extraWear)) {
    const count={cap:1,hair:1};
    for (const sku of data.extraWear.slice(0,3)) {
      if (typeof sku!=='string' || !/^(hair|cap)[1-9]\d?$/.test(sku)) continue;
      const key=sku.startsWith('cap')?'cap':'hair';
      if (!look[key] || Number(sku.slice(key.length))>limits[key] || sku===key+look[key] ||
          count[key]>=wearLimits[key] || look.extraWear?.includes(sku) || attachmentCount(look)>=maxAccessories) continue;
      (look.extraWear ??= []).push(sku);
      count[key]++;
    }
  }
  for (const sku of [...tintSlots.filter(k=>look[k]).map(k=>k+look[k]),...(look.extraWear||[])]) {
    const color=data?.tints?.[sku];
    if (colorValue(color)) (look.tints ??= {})[sku]=color;
    for (let n=2;n<=(zonas[sku]?.length||0);n++) {
      const key=zoneKey(sku,n),extra=data?.tints?.[key];
      if (colorValue(extra)) (look.tints ??= {})[key]=extra;
    }
  }
  return look;
}
export function normalize(data) {
  const look = { ...baseLook };
  for (const [key, max] of Object.entries(limits)) {
    const v = data?.[key];
    if (Number.isInteger(v) && v <= max && v >= (minimum[key] ?? 0)) look[key] = v;
  }
  if (data?.rig === 6) look.rig = 6;
  // El cuerpo ROME ya no existe: quien lo tenía guardado se ve en Clásico
  look.style = 0;
  for (const slot of Object.keys(slots)) {
    const sku = data?.custom?.[slot];
    if (!creatorSlots.has(slot) || !creatorSku(sku)) continue;
    (look.custom ??= {})[slot] = sku;
    look[slot] = 0;
  }
  if (look.cap || look.custom?.cap || (look.hair && look.hat === 2)) look.hat = 0;
  if ((look.glasses || look.custom?.glasses) && look.face === 3) look.face = 0;
  return addDetails(look,data);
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
    : !look.custom?.[item.slot] && (look[item.slot] === item.index || !!look.extraWear?.includes(item.sku));
}
export function equip(look, item) {
  const { slot, index, sku } = item;
  if (!creatorSlots.has(slot) && creatorSku(sku)) return look;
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
  // El pelo con gorro no admite otro encima: se cambia por el mismo peinado sin gorro
  if (slot === 'hair' && conGorro[index]) {
    out.cap = out.hat = 0;
    delete custom.cap;
    if (out.extraWear) out.extraWear = out.extraWear.filter((s) => !/^(cap|hair)/.test(s));
  }
  if ((slot === 'cap' || slot === 'hat') && conGorro[out.hair] && (index || creatorSku(sku))) out.hair = conGorro[out.hair];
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
  if (out.extraWear && (slot in wearLimits || slot==='hat')) {
    const key=slot==='hat'?'cap':slot;
    out.extraWear=out.extraWear.filter(s => !s.startsWith(key));
  }
  return normalize(out);
}
// La ropa prediseñada cubre el color base sin sustituir los tonos guardados del usuario.
export function fabrics(v) {
  const zone = zonas['jacket' + v.jacket] && zoneColors(v, 'jacket' + v.jacket),
    pantalon = zonas['pants' + v.pants] && zoneColors(v, 'pants' + v.pants);
  return {
    zone,
    pantalon,
    sleeves: zone && (zone.Mangas || zone.Camiseta || Object.values(zone)[0]),
    shirt: zone ? Object.values(zone)[0] : v.suit,
    trousers: pantalon ? Object.values(pantalon)[0] : v.legs,
    short: [5, 6, 8, 10].includes(v.jacket),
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
    case 12: // Pecas
      for (const s of [-1,1]) {
        oval('#432235',21*s,4,5,9);
        oval('#fffefb',21*s-1,8,1.8,2,1);
        oval('#ff927f',s*25,-11,12,5);
        for(const [x,y] of [[17,-11],[23,-8],[27,-13],[32,-9]]) oval('#98482e',s*x,y,1.5,1.6,1);
      }
      line('#311b31',[-14,-16,-7,-21,1,-22,9,-20,14,-16],2.4);
      break;
    case 13: // Michi
      for (const s of [-1,1]) {
        line('#26192c',[s*12,2,s*17,7,s*23,8,s*30,3],2.6);
        line('#26192c',[s*18,-9,s*37,-6],1.65);
        line('#26192c',[s*18,-13,s*36,-17],1.65);
        line('#26192c',[0,-10,s*1,-16,s*5,-20,s*10,-19,s*13,-16],2.3);
      }
      fill('#d75374',[-6,-6,6,-6,0,-12],1);
      break;
    case 14: // Hipnosis
      for(const s of [-1,1]) {
        const curve=[];
        for(let n=0;n<26;n++){
          const a=n*.52,r=1+n*.49;
          curve.push(s*(21+r*Math.cos(a)),4+r*Math.sin(a));
        }
        line('#352452',curve,1.9);
      }
      line('#352452',[-12,-21,-7,-17,-1,-22,6,-17,12,-21],2.3);
      break;
    case 15: // Rock
      fill('#6442e3',[-32,24,-13,25,-24,8,-11,9,-31,-20,-25,-1,-37,-3]);
      for(const s of [-1,1]) {
        line('#231d32',[s*11,9,s*29,14],2.9,1);
        oval('#231d32',s*20,2,4.9,8.4,1);
      }
      fill('#231d32',[-15,-16,15,-14,12,-26,7,-31,-6,-30,-12,-26]);
      fill('#fffaf2',[-10,-18,11,-17,8,-21,-8,-21],1);
      oval('#fc6479',2,-27,7,2.8,1);
      break;
    case 16: // Nube triste
      for(const s of [-1,1]) {
        line('#352442',[s*12,19,s*19,14,s*30,13],2);
        oval('#281d36',s*22,2,9,10.5);
        oval('#67c7f5',s*22,-4,7,3.5,1);
        oval('#fffefc',s*22-3,6,3,3,1);
        oval('#fffefc',s*22+3,2,1.5,1.5,1);
      }
      oval('#65c5ff',28,-13,3.2,5.2);
      line('#281d36',[-10,-22,-4,-18,4,-18,10,-22],2.3);
      break;
    case 17: // Pixel feliz
      for(const s of [-1,1]) {
        fill('#2b2046',[s*10,9,s*16,9,s*16,15,s*27,15,s*27,9,s*33,9,s*33,-1,s*26,-1,s*26,6,s*17,6,s*17,-1,s*10,-1]);
        fill('#fc6091',[s*21,-8,s*33,-8,s*33,-14,s*21,-14]);
      }
      line('#2b2046',[-12,-13,-12,-19,-6,-19,-6,-23,6,-23,6,-19,12,-19,12,-13],2.5);
      break;
  }
}

// Miniaturas estáticas de las mallas de ROME Studio. Solo las ranuras del
// catálogo local pueden elegir una ruta. Los UGC usan el visor de items.js.
const rendered = new Set(['hat', 'hair', 'face', 'mark', 'cap', 'back', 'glasses', 'jacket', 'pants', 'neck', 'shoulder', 'front', 'waist']);
function productImage(v, part) {
  if (!rendered.has(part) || v.custom?.[part]) return '';
  const index = v[part];
  if (part === 'mark' ? index === 3 : !index && !['jacket', 'pants', 'face'].includes(part)) return '';
  const src = `./objetos/${part}${index}.webp?v=7`;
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
  const { shirt, trousers: l, short, sleeves, zone, pantalon } = fabrics(v);
  const { accent: a, pants, width, height, hat, face, mark, cap, back, jacket, glasses: g, rig } = v;
  const body = v.bodyColors || {}, k = body.head || v.skin, s = (!jacket && body.torso) || shirt;
  const arm = i => body[i > 0 ? "leftArm" : "rightArm"];
  const legColor = i => (!pants && body[i > 0 ? "leftLeg" : "rightLeg"]) || l;
  const handColor = i => arm(i) || v.skin, sleeveColor = i => (!jacket && arm(i)) || sleeves || s;
  const block = rig === 6;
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
  // Las siluetas de respaldo usan los mismos anclajes que el probador.
  const dyed = (slot, fallback, index = v[slot]) => v.tints?.[slot + index] || fallback;
  const stack = (slot) => [
    v[slot],
    ...(v.extraWear || []).filter((s) => s.startsWith(slot)).map((s) => Number(s.slice(slot.length))),
  ];
  const wrap = (transform, html) => `<g transform="${transform}">${html}</g>`;
  const blossom = (x, y, size, color) =>
    wrap(
      `translate(${x} ${y}) scale(${size})`,
      repeat(5, (i) => wrap('rotate(' + 72 * i + ')', circle(0, -3, 2.3, color))) + circle(0, 0, 1.7, gold),
    );
  function modernCap(index) {
    const main = dyed('cap', ['#f79850', '#cd315a', '#49306f', '#eb4f92'][index - 11], index);
    if (index === 11)
      return (
        p('M59 44L57 15 74 32 88 8 97 29 110 3 123 29 132 8 146 32 163 15 161 44Q110 55 59 44', main) +
        stroke('M62 42Q110 53 158 42', gold, 5) +
        repeat(5, (j) => circle(59 + 25.5 * j, [15, 8, 3, 8, 15][j], 3.4, frost)) +
        repeat(5, (j) =>
          wrap(
            'rotate(' + (j - 2) * 19 + ' 110 42)',
            p('M108 42Q100 23 110 21Q120 23 112 42', j % 2 ? '#fa9774' : '#ffd0ac'),
          ),
        ) +
        circle(110, 42, 7, '#43dec9')
      );
    if (index === 12)
      return wrap(
        'rotate(9 110 33)',
        r(63, 29, 94, 19, 7, main) +
          r(63, 29, 94, 19, 7, '#0003') +
          p('M53 29C48 -2 116 -6 148 11Q187 37 130 37Q59 41 53 29', main) +
          p('M65 22Q76 8 111 8Q85 13 77 26Z', '#fff3') +
          circle(104, 5, 5, main) +
          circle(140, 29, 10, gold) +
          circle(140, 29, 8, ink) +
          p('M140 22L142 27 147 27 143 31 144 36 140 33 136 36 137 31 133 27 138 27Z', frost),
      );
    if (index === 13)
      return (
        p('M62 40L85 1 106 -23 141 -24 128 -14 146 12 156 40Z', main) +
        p('M62 40L85 1 100 -11 83 39Z', '#0002') +
        p('M65 27Q110 35 152 27L157 42H62Z', ink) +
        stroke('M62 37Q110 48 157 37', gold, 4) +
        p('M40 45Q105 34 180 45Q180 57 110 54T40 45Z', main) +
        p('M116 20A12 12 0 1 0 120 36A10 10 0 0 1 116 20M132 -15l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z', gold)
      );
    if (index === 14)
      return (
        stroke('M60 71Q51 19 110 19T160 71', ink, 6) +
        both(
          () =>
            stroke('M34 28Q36 0 52 -8', gold, 3) +
            circle(52, -8, 5, main) +
            p('M41 8Q56 -16 66 -5Q74 8 48 11Q66 14 57 24Q46 27 41 8', main) +
            circle(58, 3, 3, frost) +
            circle(52, 18, 2.4, gold) +
            circle(41, 10, 4, '#70efc5'),
        )
      );
    return '';
  }
  function modernBack() {
    const c = dyed('back', ['#ff782f', '#2869c5', '#bd284a'][back - 7]);
    if (back === 7)
      return both(
        () =>
          p('M4 139Q54 54 102 58Q128 88 86 135C99 185 34 219 4 150Z', ink) +
          p(
            'M13 137Q47 80 91 67L50 117ZM30 135L69 111 101 75Q108 108 80 128ZM17 145L77 139 81 158ZM25 154L73 169Q40 207 25 154',
            c,
          ) +
          repeat(6, (j) => circle([72, 85, 98, 106, 98, 87][j], [68, 64, 64, 79, 119, 130][j], 2.2, frost)),
      );
    if (back === 8)
      return wrap(
        'rotate(34 110 147)',
        r(88, 49, 44, 196, 22, ink) +
          r(91, 52, 38, 190, 19, c) +
          repeat(
            2,
            (j) =>
              r(78, 78 + 124 * j, 64, 9, 4, metalGray) +
              r(77, 72 + 124 * j, 12, 21, 5, gold) +
              r(133, 72 + 124 * j, 12, 21, 5, gold),
          ),
      );
    if (back === 9)
      return both(() =>
        wrap(
          'rotate(46 0 146)',
          p('M-7 85H7L5 233 0 253-5 233Z', metalGray) +
            r(-6, 29, 12, 62, 4, c) +
            repeat(5, (j) => stroke('M-6 ' + (42 + j * 8) + 'l12 -6', ink, 3)) +
            r(-24, 79, 48, 11, 4, gold) +
            circle(0, 29, 8, gold) +
            circle(0, 85, 6, c),
        ),
      );
    return '';
  }
  const metalGray = '#bfd1ed';
  function newFrames() {
    const c = dyed('glasses', ['#f79c38', '#dc2b68', '#f8b651'][g - 5]);
    if (g === 5)
      return (
        r(64, 74, 92, 6, 2, c) +
        both(
          () =>
            r(3, 64, 37, 28, 9, c) +
            r(6, 67, 31, 22, 7, '#195c97') +
            r(9, 82, 24, 4, 2, '#2bbfec') +
            p('M11 78L16 69H19L14 78ZM17 78L22 69H25L20 78', white),
        )
      );
    if (g === 6)
      return (
        r(98, 74, 24, 5, 2, c) +
        both(
          () =>
            p('M2 72L48 63Q44 94 20 90Q6 90 2 72', c) +
            p('M7 75L42 69Q29 99 7 75', '#372055') +
            circle(31, 75, 2.6, frost),
        )
      );
    return (
      circle(126, 76, 16, c) +
      circle(126, 76, 13, '#e7b786') +
      circle(126, 76, 12, k) +
      circle(124, 76, 3.8, ink) +
      repeat(12, (j) => wrap('rotate(' + 30 * j + ' 126 76)', r(124, 57, 4, 5, 1, c))) +
      stroke('M139 85L155 107', c, 2) +
      circle(155, 107, 4, c)
    );
  }
  function jacketArt() {
    if (jacket === 9)
      return (
        both(() => p('M0 134L41 118V132L0 148Z', zone.Franja) + p('M0 152L41 136V140L0 156Z', zone.Filos) + stroke('M17 160L30 171', zone.Filos, 2)) +
        r(69, 176, 82, 14, 3, zone.Franja) +
        r(108.5, 110, 3, 70, 1, zone.Filos) +
        p('M129 114l3 5 6 2-6 2-3 5-3-5-6-2 6-2Z', zone.Estrella)
      );
    if (jacket === 10)
      return (
        circle(110, 143, 14, zone.Sol) +
        repeat(2, (j) => r(95, 145 + j * 5, 30, 1.8, 0, s)) +
        p('M69 156Q79 148 90 154T111 154T131 154T151 152V190H69Z', zone.Olas) +
        stroke('M70 156Q79 148 90 154T111 154T131 154T150 152', zone.Espuma, 4) +
        stroke('M70 171Q80 164 90 169T111 169T131 169T150 168', zone.Espuma, 3) +
        stroke('M83 123l4 3 4-3M127 119l4 3 4-3M137 128l3 2 3-2', zone.Olas, 1.8) +
        r(92, 105, 36, 5, 2.5, zone.Espuma)
      );
    if (jacket === 11)
      return (
        both(() => p('M0 174H41L48 222H3Z', s) + p('M3 219H47.6L48 222H3Z', zone.Vivos) + p('M0 149L15 109 31 109 34 122 27 126 33 133Z', zone.Solapas) + stroke('M1 149L32 133', zone.Vivos, 1.6)) +
        [156, 167, 188].map((y) => circle(98, y, 2.6, zone.Vivos) + circle(122, y, 2.6, zone.Vivos)).join('') +
        r(69, 173, 82, 8, 2, zone['Cinturón']) +
        r(103, 171, 14, 12, 2, zone.Vivos) +
        r(106, 174, 8, 6, 1, zone['Cinturón'])
      );
    if (jacket === 12)
      return (
        p('M94 109H126L110 140Z', zone.Flores) +
        p('M120 109H132L99 159L88 157Z', zone.Ribetes) +
        p('M88 109H100L112 134L106 144Z', zone.Ribetes) +
        r(69, 157, 82, 18, 2, zone.Obi) +
        r(69, 158, 82, 2, 0, zone.Lazo) + r(69, 172, 82, 2, 0, zone.Lazo) + r(69, 164.5, 82, 3, 0, zone.Flores) +
        blossom(110, 166, 0.9, zone.Lazo) +
        blossom(135, 137, 1.1, zone.Flores) +
        blossom(141, 149, 0.7, zone.Flores) +
        blossom(80, 124, 0.8, zone.Flores)
      );
    return '';
  }
  const ivory = '#fff5e2';
  function pet() {
    const index = v.shoulder;
    if (!index) return '';
    if (index === 4) {
      const { Cuerpo, Branquias, Barriga } = zoneColors(v, 'shoulder4');
      const side = (draw) => [-1, 1].map((i) => wrap('scale(' + i + ' 1)', draw())).join('');
      return wrap('translate(173 93)',
        side(() => p('M10 -10L25 -21 21 -10 31 -7 21 -2 27 6 10 4Z', Branquias)) +
        side(() => circle(8, 16, 4, Cuerpo)) +
        r(-9, 0, 18, 19, 8, Cuerpo) + r(-5, 6, 10, 12, 5, Barriga) + r(-15, -16, 30, 21, 10, Cuerpo) +
        side(() => circle(7, -6, 2.3, ink) + circle(6.4, -6.8, 0.8, white)) + stroke('M-3 -2Q0 1 3 -2', ink, 1.4));
    }
    const c = dyed('shoulder', ['#f99958', '#ffb42e', '#24b898'][index - 1]);
    const pair = (draw) => [-1, 1].map((i) => wrap('scale(' + i + ' 1)', draw())).join('');
    let art = pair(() =>
      index === 2
        ? p('M9 0C11 -32 37 -18 14 1Z', '#b0e4ff')
        : index === 1
          ? p('M1 -5L13 -23 15 -1Z', c)
          : p('M4 4L22 -8 23 7 16 4 10 9Z', c) + p('M4 -6L11 -21 13 -6Z', gold),
    );
    art += circle(0, 8, 10, c) + r(-15, -12, 30, 24, 12, c);
    if (index === 2) art += r(-13, -5, 26, 12, 4, ink);
    art += pair(() => circle(6, 0, 2.6, index === 2 ? '#5deedd' : ink) + circle(5, -1, 0.81, white));
    if (index !== 2)
      art +=
        circle(0, 6, 4, index === 3 ? '#76ecc5' : ivory) +
        circle(0, 5, 1.5, ink) +
        pair(() => circle(7, 15, 4, index === 1 ? ivory : c));
    return wrap('translate(173 93)', art);
  }
  function neckwear() {
    const index = v.neck,
      c = dyed('neck', ['#db3247', gold, '#4cc5d9'][index - 1]);
    if (index === 1)
      return (
        r(79, 112, 62, 15, 7, c) +
        r(79, 118, 62, 4, 2, ivory) +
        p('M83 120L96 123 85 154 73 149Z', c) +
        stroke('M79 143l7 3', ivory, 3)
      );
    if (index === 2)
      return stroke('M88 114L110 137 132 114', c, 3) + circle(110, 140, 10, c) + circle(110, 140, 6, '#2fc4bc');
    if (index === 3)
      return (
        stroke('M83 119Q110 132 137 119', ink, 6) +
        both(() => circle(17, 125, 12, ink) + circle(17, 125, 9, c) + circle(17, 125, 5, white))
      );
    return '';
  }
  function bag() {
    const c = dyed('front', v.front === 1 ? '#f0a848' : '#ff4467');
    if (v.front === 1)
      return (
        stroke('M84 114L95 151H126L136 114', ink, 3) +
        r(86, 140, 48, 31, 5, c) +
        r(86, 140, 48, 14, 4, ivory) +
        circle(110, 156, 12, ink) +
        circle(110, 156, 8, metalGray) +
        circle(110, 156, 6, '#23558f') +
        circle(108, 153, 2, white)
      );
    if (v.front === 2)
      return (
        stroke('M137 116L88 163', '#317265', 6) +
        p('M79 150Q98 138 112 150Q114 168 95 180Q76 170 79 150Z', c) +
        p('M78 149L89 146 94 138 99 146 110 149 103 153 95 150 89 155Z', mint) +
        repeat(5, (j) => circle(85 + j * 5, 158 + (j % 2) * 7, 1.8, ivory))
      );
    return '';
  }
  function belt() {
    const c = dyed('waist', v.waist === 1 ? '#fb8336' : '#995238');
    if (v.waist === 1)
      return (
        r(66, 175, 88, 11, 4, ink) +
        r(96, 171, 51, 22, 7, c) +
        r(102, 176, 36, 3, 1, ivory) +
        circle(135, 185, 6, ivory) +
        circle(135, 185, 4, c)
      );
    if (v.waist === 2)
      return (
        r(66, 175, 88, 11, 4, c) +
        r(99, 173, 22, 15, 3, gold) +
        r(103, 177, 14, 7, 2, c) +
        both((i) => r(21, 168, 10, 11, 2, gold) + circle(26, 185, 8, i > 0 ? '#3fcbaf' : '#b774e9'))
      );
    return '';
  }
  function holidayCap(cap) {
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
  function hairArt(style) {
    if (!style) return ['', ''];
    const punto = style === 13,
      paint = zoneColors(v, 'hair' + style, hairColors[v.hairColor]);
    const tone = dyed('hair',hairColors[v.hairColor],style);
    const mod = (factor) => {
      const rgb = tone.slice(1).match(/../g).map(hex => {
        const c = parseInt(hex, 16);
        return Math.round(factor < 0 ? c * (1 + factor) : c + (255 - c) * factor);
      });
      return `rgb(${rgb.join(',')})`;
    };
    const shadow = mod(-0.25), mid = mod(-0.09), light = mod(0.15), glint = mod(0.31);
    const tucked = punto || stack('cap').some(i => [1, 5, 6, 7, 9, 10, 12, 13].includes(i)) || hat === 1 || !!v.custom?.cap;
    const band = [2, 3, 8].includes(cap);
    const long = style === 3 || style === 8;
    let backHair = r(60, tucked ? 42 : 26, 100, long ? 94 : 69, 25, shadow);
    const crown = tucked ? '' : p('M57 66Q51 15 110 15T163 66Q139 41 110 44T57 66Z', mid);
    const temples = both(() => p('M31 44Q62 29 45 91Q36 82 36 58Z', mid) + p('M36 45Q57 36 44 79Q38 66 36 45', tone));
    let fringe = crown + (style === 9 ? temples.replaceAll(mid, paint.Rapado).replaceAll(tone, paint.Rapado) : temples);
    if (style === 9) {
      if (!tucked) fringe += p('M84 43L76 8 95 18 99 -13 114 3 130 -12 131 14 142 6 135 43Z',tone) + p('M99 28L102 1 110 23 126 0 120 37Z',light);
      fringe += p('M83 35Q111 28 138 36L127 51 121 47 112 64 102 51 98 55Z',tone);
    } else if (style === 10) {
      backHair += p('M58 48Q48 78 54 104L76 113Q125 108 164 125Q172 70 155 40Z',shadow);
      fringe += p('M61 64Q57 18 116 21Q171 24 164 116L143 107 145 56 136 69 135 48Q108 68 77 61L99 49Z',tone)
        + p('M77 48Q98 23 136 34Q110 33 91 51ZM142 38Q159 46 158 93Q149 46 142 38',light);
    } else if (style === 11) {
      backHair += repeat(14,i=>wrap('rotate('+i*360/14+' 110 66)',p('M92 34L96 1 109 9 125 -1 131 31Z',i%2?mid:tone)));
      fringe += both(()=>p('M0 24Q36 18 58 56L38 46 41 71 23 48 27 62Q5 55 0 24Z',tone)+stroke('M12 34L30 45',light,4));
    } else if (style === 12) {
      backHair += p('M111 22Q162 -29 176 31Q177 54 187 66L171 59 169 82Q150 67 151 50Q150 20 111 22Z',tone)
        +stroke('M143 10Q165 9 167 41',light,5)+circle(132,16,10,paint.Goma);
      fringe += p('M62 61Q71 21 135 22L147 47Q124 40 105 52L113 44Q87 62 62 61Z',tone)+stroke('M83 46L117 32',glint,4);
    } else if (style === 1 || punto) {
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
          ? p('M33 44Q61 50 53 88Q50 108 58 126L50 146L44 132L38 140Q27 88 33 44Z', tone) +
            p('M44 119L55 118L58 126L50 146L44 132L38 140L36 122Z', paint.Puntas) + stroke('M43 58Q48 72 44 108', glint, 2)
          : p('M37 42Q64 50 56 76Q48 92 60 104Q64 114 54 130Q55 120 46 114Q30 100 38 82Q44 70 34 58Z', tone) +
            p('M41 109L62 109Q62 118 54 130Q55 120 46 114Z', paint.Puntas) + stroke('M47 54Q55 63 47 80Q42 93 52 105', glint, 2.6));
        if (style === 8) fringe += p('M123 23Q109 23 92 60Q109 58 131 31Z', light);
      }
      if (style === 4 || style === 7) {
        const y = tucked ? 65 : style === 4 ? 46 : 26;
        backHair += both(() => `<g transform="translate(53 ${y})">` + (style === 7
          ? circle(4, 0, 22, tone) + circle(6, -2, 16, light) + circle(8, -4, 10, mid)
          : p('M-6 4Q30 -24 27 26Q18 58 27 90L16 83L12 98L5 82Q-6 52 5 12Z', tone) +
            stroke('M12 4Q20 8 16 32T17 76', light, 4)) + circle(-6, 3, 6, paint.Gomas) + '</g>');
      }
      if (style === 6) fringe += both(() =>
        p('M48 114Q59 123 52 134L40 127L44 114Z', paint.Puntas) +
        repeat(6, (i) => circle(i%2 ? 50 : 46, 66 + i*9, 9, i%2 ? mid : tone) + circle(i%2 ? 47 : 49, 67 + i*9, 5, light)) +
        r(39, 114, 18, 8, 4, paint.Gomas));
    }
    if (punto)
      fringe += circle(110, -8, 12, paint.Doblez) + p('M58 46Q57 2 110 2T162 46Z', paint.Gorro) +
        repeat(5, (i) => stroke('M' + (72 + i * 19) + ' 38L' + (91 + i * 9.5) + ' 9', '#0002', 3)) +
        r(54, 35, 112, 20, 10, paint.Doblez);
    return [backHair, fringe];
  }
  const layers = stack('hair').map(hairArt);
  const [nape, fringe] = [0,1].map(i=>layers.map((set,j)=>j?wrap('translate(5 -3)',set[i]):set[i]).join(''));
  const backBase = [a, l, white, a, '#7df4fe', pine, red][back];
  const gear = back >= 7 ? modernBack() : (back >= 5 ? holidayBack() : [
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
  ][back]).replaceAll(backBase, dyed('back', backBase));
  function capArt(cap) {
    if (cap >= 11) return modernCap(cap);
    const tint = dyed('cap',null,cap);
    const primary = [a,s,s,a,a,'#fb3e4b',s,red,'#9e5132',pine,'#3862c8'][cap];
    return (cap >= 7 ? holidayCap(cap) : [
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
  ][cap]).replaceAll(primary,tint || primary);
  }
  const headwear = stack('cap').map((index, j) => {
    const lift = j * ([2, 3, 14].includes(index) ? 5 : 14);
    const scale = 1 + j * 0.037;
    return wrap(`translate(110 ${44-lift}) scale(${scale}) translate(-110 -44)`, capArt(index));
  }).join('');
  const glasses = g >= 5 ? newFrames() : [
    '',
    both(() => `<circle cx="16" cy="78" r="13.5" fill="#9dc8ff" fill-opacity=".13" stroke="${ink}" stroke-width="3.2"/>` +
      r(29, 76.5, 11.5, 3.5, 1.5, ink)) + r(106, 74, 8, 3, 1.5, ink),
    r(65, 68, 90, 24, 10, ink) + r(71, 72, 78, 15, 7, a) + p('m98 72-11 15h-6l10-15Z', white),
    p('M63 72h94v9h-6v6h-6v6h-23v-6h-5v-7h-14v7h-5v6H75v-6h-6v-6h-6Z', ink) +
      both(() => r(19, 76, 6, 6, 0, white) + r(25, 82, 6, 6, 0, white)),
    stroke('M101 79Q110 73 119 79', wine, 4) + both(() =>
      stroke('M22 61L28 72L41 74L31 84L33 97L22 91L10 97L12 84L3 74L16 72Z', gold, 4) +
      stroke('M22 61L16 72L3 74', '#ffde6e', 3) + circle(41, 75, 2.7, red)),
  ][g].replaceAll(g === 4 ? gold : ink, dyed('glasses',g === 4 ? gold : ink));
  const coat = jacket >= 9 ? jacketArt() : [
    '',
    zone && jacket === 1 ? both(() => stroke('M18 158L27 172', zone.Mangas, 4)) +
      r(88, 105, 44, 7, 3, zone['Elásticos']) +
      r(69, 176, 82, 14, 3, zone['Elásticos']) + r(69, 181.5, 82, 3.5, 0, zone.Rayas) +
      [0, 1, 2, 3, 4].map((i) => circle(110, 119 + i * 13, 2.5, zone['Elásticos'])).join('') : '',
    zone && jacket === 2 ? r(69, 175, 82, 15, 2, s) + r(69, 184, 82, 2.5, 0, zone.Filos) + p('M69 172v-20l82-34v20Z', zone.Banda) + p('M69 178v-3l82-34v3Z', zone.Filos) + p('M69 149v-2l82-34v2Z', zone.Filos) +
      circle(133, 136, 9, zone.Filos) + stroke('M119 142Q133 143 147 130', s, 2.4) +
      p('M86 124l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5Z', zone.Filos) : '',
    zone && jacket === 3 ? r(69, 175, 82, 15, 2, s) + p('M88 109h44l-22 48Z', zone.Camisa) + p('M105 111h10l-2 7 4 26-7 9-7-9 4-26z', zone.Corbata) +
      both(() => p('M0 160L18 109 33 109 36 122 29 126 34 132Z', zone.Solapas) + r(12, 168, 17, 5, 1, zone.Solapas)) +
      p('M126 139l3-6 4 4 4-5 2 7Z', zone.Camisa) + circle(110, 166, 2.4, zone.Solapas) + circle(110, 178, 2.4, zone.Solapas) : '',
    zone && jacket === 4 ? both(() => p('M10 109H34V121L27 128H17L10 121Z', zone.Paneles) +
        stroke('M22 128V141L12 151V163', zone['Líneas'], 2.6) + circle(12, 164, 3.4, zone['Líneas']) +
        stroke('M33 188V174L25 166V154', zone['Líneas'], 2.6) + circle(25, 153, 3.4, zone['Líneas'])) +
      r(107, 109, 6, 81, 0, zone.Paneles) + r(109.2, 109, 1.6, 81, 0, zone['Líneas']) + r(69, 176, 82, 14, 2, zone.Paneles) + r(69, 184, 82, 2.4, 0, zone['Líneas']) : '',
    zone && jacket === 5 ? r(92, 105, 36, 5, 2.5, zone.Filos) + stroke('M89 151Q80 157 84 160Q92 163 110 156T136 134Q139 129 129 132', zone.Anillo, 2.6) +
      circle(110, 145, 15, zone.Planeta) + p('M97 138l5-5 20 4 2 5Z', zone.Filos) +
      stroke('M84 160Q92 163 110 156T136 134', zone.Anillo, 2.6) +
      p('M84 125l1.4 5 5 1.4-5 1.4-1.4 5-1.4-5-5-1.4 5-1.4Z M136 156l1.2 4 4 1.2-4 1.2-1.2 4-1.2-4-4-1.2 4-1.2Z M131 116l.9 3 3 .9-3 .9-.9 3-.9-3-3-.9 3-.9Z', zone.Estrellas) : '',
    zone && jacket === 6 ? r(92, 105, 36, 5, 2.5, zone.Franjas) + p('M69 153L151 126V144L69 171ZM69 175L151 148V151L69 178Z', zone.Franjas) +
      repeat(18, (j) => (j % 2 ? '' : p('M' + (70 + j * 4.5) + ' ' + (154.5 - j * 1.48) + 'l4.5-1.48v7l-4.5 1.48ZM' + (74.5 + j * 4.5) + ' ' + (160 - j * 1.48) + 'l4.5-1.48v7l-4.5 1.48Z', zone.Cuadros))) : '',
    zone && jacket === 7 ? r(72, 106, 76, 22, 11, zone.Ribetes) +
      r(70, 166, 80, 8, 3, zone.Ribetes) +
      p('M86 166v-10l10-11h28l10 11v10Z', zone.Ribetes) +
      '<path d="M100 121l-1 19m22-19 1 15" stroke="#f6f3ff" stroke-linecap="round" stroke-width="3"/>' : '',
    zone && jacket === 8 ? r(69, 174, 82, 16, 2, zone.Camiseta) + repeat(5, (j) => r(68, 107 + j * 13.5, 84, 13.5, 5, j % 2 ? claro(s, 0.07) : s)) +
      r(68, 172, 84, 7, 2, zone.Correas) + r(88, 102, 44, 9, 4, claro(s, 0.1)) + r(107.5, 109, 5, 63, 1, zone.Correas) + r(109.2, 109, 1.6, 63, 0, zone.Hebillas) + r(107.5, 118, 5, 7, 1, zone.Hebillas) +
      both(() => r(16, 109, 7, 20, 1, zone.Correas) + r(14.5, 124, 10, 7, 1, zone.Hebillas) + r(17, 126, 5, 3, 0, zone.Correas) + r(9, 147, 23, 19, 3, claro(s, 0.05)) + r(8, 145, 25, 8, 2, claro(s, 0.14)) + r(18, 150, 5, 5, 1, zone.Hebillas)) : '',
  ][jacket];
  const markShape = [
    p('M108 134 97 153h11l-4 15 19-25h-10l6-9Z', a),
    p('m110 133 5 10 12 2-9 8 2 12-10-6-11 6 3-12-9-8 12-2Z', a),
    `<circle cx="110" cy="150" r="10" fill="${a}"/><ellipse cx="110" cy="150" rx="20" ry="5" transform="rotate(-32 110 150)" fill="none" stroke="${a}" stroke-width="3"/>`,
    '',
  ][jacket >= 5 ? 3 : mark];
  // Miniaturas y respaldo accesible si el navegador no puede crear un contexto WebGL.
  // El borde de cada manga
  const cuff = zone && { 1: zone['Elásticos'], 2: zone.Filos, 3: zone.Camisa, 4: zone.Paneles, 5: zone.Filos, 6: zone.Cuadros, 7: zone.Ribetes, 9: zone.Franja, 10: zone.Olas, 11: zone.Vivos, 12: zone.Ribetes }[jacket];
  const legTrim =
    pants === 3
      ? r(30, 190, 6, 63, 0, pantalon.Franja) + r(28, 190, 1.8, 63, 0, pantalon.Filos) + r(36.2, 190, 1.8, 63, 0, pantalon.Filos) +
        stroke('M27 209L10 218', pantalon.Franja, 3) + stroke('M27 214L10 223', pantalon.Filos, 1.8) + r(0, 253, 39, 2.5, 1, pantalon.Franja)
      : pants === 4
        ? p('M36 226L46 260H28Z', pantalon.Bajos) + blossom(9, 247, 1.1, pantalon.Flores) + blossom(22, 251, 0.8, pantalon.Flores) + blossom(20, 238, 0.7, pantalon.Flores) +
          stroke('M8 211h12M6 215h15M9 219h11', pantalon.Bajos, 1.6) + stroke('M4 194Q12 199 30 199', pantalon.Costuras, 1.2)
        : pants === 1
          ? stroke('M4 194Q12 201 32 201', pantalon.Costuras, 1.3) + stroke('M33 201V244M36 201V244', pantalon.Costuras, 1) + circle(31, 200, 1.5, pantalon.Botones) + r(-1, 246, 41, 10, 2, pantalon.Vueltas)
          : pants === 2
            ? r(0, 221, 39, 3.5, 1, pantalon.Cintas) +
              r(0, 249, 39, 3.5, 1, pantalon.Cintas) +
              r(8, 227, 22, 17, 4, pantalon.Bolsillos) +
              r(33, 200, 11, 18, 2, pantalon.Bolsillos) +
              r(32, 198, 13, 8, 2, claro(pantalon.Bolsillos, 0.14)) +
              r(37, 203, 4, 6, 1, pantalon.Hebillas)
            : '';
  const legs = both(
        (i) =>
          `<g data-leg="${i}">${
            block
              ? r(0, 188, 41, 82, 2, legColor(i))
              : r(0, 188, 39, 43, 3, legColor(i)) + r(0, 228, 39, 34, 3, legColor(i)) + r(0, 257, 40, 13, 2, a)
          }${legTrim}</g>`,
      );
  const arms =
    zone
      ? both((i) => {
          const x = 41,
            y = 109,
            w = 40;
          return `<g data-arm="${i}" transform="rotate(-10 ${x + w / 2} 128)">${
            r(x, y, w, 82, 3, handColor(i)) +
            r(x - 1, y, w + 2, short ? 34 : 71, jacket === 7 ? 6 : 3, sleeveColor(i)) +
            (!short ? r(x - 1, y + 62, w + 2, 10, 3, cuff) : cuff ? r(x - 1, y + 27, w + 2, 5, 1, cuff) : '')
          }</g>`;
        })
      : both(
            (i) =>
              `<g data-arm="${i}" transform="rotate(-9 60 128)">${
                block
                  ? r(41, 109, 41, 82, 2, handColor(i)) + r(41, 109, 41, 34, 2, sleeveColor(i))
                  : r(39, 108, 40, 44, 3, sleeveColor(i)) + r(39, 151, 40, 31, 3, sleeveColor(i)) + r(39, 180, 40, 13, 2, handColor(i))
              }</g>`,
          );
  const base = r(69, 109, 82, 81, 2, s) + (block ? '' : r(69, 177, 82, 14, 2, l));
  const torso =
    base +
    coat +
    (jacket ? markShape.replace(/^(.+)$/, '<g transform="translate(87 62) scale(.4)">$1</g>') : markShape);
  function expression() {
    if (face < 4 || face >= faceNames.length) return '';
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
    const unit = 0.61;
    return `<g transform="translate(110 ${72}) scale(${unit} ${-unit})" stroke-linejoin="round" stroke-linecap="round">${art}</g>`;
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
  const head = `<g transform="translate(44 39) scale(.6)">${
        nape +
        r(68, 34, 84, 83, 17, k) +
        (gesture || classicEyes + classicMouth) +
        (face === 3 ? r(66, 62, 88, 24, 6, ink) + r(71, 66, 78, 16, 4, '#454160') : '') +
        '<g transform="translate(0 -8)">' +
        glasses +
        '</g>' +
        fringe +
        headwear
      }</g>`;
  const staff =
    hat === 3
      ? p('m168 250 10-152 7 1-10 151z', a) + p('m183 58 17 26-20 23-17-26Z', a) + p('m183 71 7 13-10 11-7-13Z', s)
      : '';
  const straps = back === 5 ? both(() => r(25, 111, 10, 69, 5, red) + r(24, 149, 12, 13, 3, gold)) : '';
  const standalone = {
    cap: [cap === 8 ? '21 -65 178 178' : cap >= 7 ? '42 -47 140 140' : '46 -11 128 124', headwear],
    back: [back === 5 ? '39 69 142 142' : back === 6 ? '8 40 204 204' : '1 28 218 218', gear],
    glasses: ['48 18 124 124', glasses],
    jacket: ['9 49 202 202', arms + torso],
    pants: ['51 169 118 118', legs],
    hat: hat === 3 ? ['110 33 135 238', staff] : null,
  }[part];
  const pivot = crop ? 84 : 270;
  function framing() {
    const caps = stack('cap'), hairs = stack('hair'), lift = (caps.length - 1) * 17;
    const wide = caps.some(i=>[8,13,14].includes(i)) || hairs.some(i=>[4,7,11,12].includes(i));
    const tall = caps.some(i=>i>=7) || lift || hairs.some(i=>[5,9,11,12].includes(i));
    if (!crop) {
      const side = Math.max(124, (back === 2 || back >= 6 ? 113 : 101) * width / 100);
      const top = Math.min(-6, pivot + (15 - lift - pivot) * height / 100 - 12);
      return [110 - side, top, 2 * side, 288 - top].join(' ');
    }
    const scale = 0.6;
    const reach = wide ? 88 : cap === 7 ? 76 : 68;
    const radius = Math.ceil(Math.max((reach + (caps.length - 1) * 4) * width / 100, (tall ? 95 + lift / 2 : 72) * height / 100) * scale);
    const center = pivot - (tall ? 20 + lift / 2 : 5) * scale * height / 100;
    return [110 - radius, center - radius, 2 * radius, 2 * radius].join(' ');
  }
  const view = standalone?.[0] || framing();
  const transform = `translate(110 ${pivot}) scale(${width / 100} ${height / 100}) translate(-110 ${-pivot})`;
  return `<svg class="character" role="img" aria-label="Avatar ${'Clásico'} R${rig}" xmlns="http://www.w3.org/2000/svg" viewBox="${view}">
  <defs><linearGradient id="${id}" x2=".35" y2="1"><stop stop-color="#fff" stop-opacity=".26"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#170932" stop-opacity=".19"/></linearGradient></defs>
  ${standalone ? standalone[1] : `<g transform="${transform}"><ellipse cx="110" cy="${270}" rx="74" ry="11" fill="#110e29" opacity=".29"/>${legs}<g data-torso>${gear}${arms}${torso}${straps}${neckwear()}${bag()}${belt()}<g data-head>${head}</g>${pet()}${staff}</g></g>`}</svg>`;
}

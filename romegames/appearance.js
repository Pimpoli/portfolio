import { tr } from './idioma.js?v=1';
import { zonas, conGorro, zoneKey, zoneColors, claro, oscuro } from './zonas.js?v=14';
import { gratis, precios } from './precios.js?v=2';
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
// El color de una comunidad o de un rol: el numero de la paleta, o uno libre desde 0x1000000
export const tinta = (n) => (n >= 0x1000000 ? '#' + (n - 0x1000000).toString(16).padStart(6, '0') : colors[n] || colors[0]);
export const deTinta = (color) => (colors.includes(color) ? colors.indexOf(color) : 0x1000000 + parseInt(color.slice(1), 16));
// Los muy oscuros se aclaran para que el nombre se lea
export function legible(color) {
  const luz = (c) => c.slice(1).match(/../g).reduce((n, x, i) => n + parseInt(x, 16) * [0.3, 0.59, 0.11][i], 0);
  while (luz(color) < 110) color = claro(color, 0.15);
  return color;
}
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
].map(tr);
export const skins = ['#ffe3c5', '#efb783', '#c88358', '#8d523b', '#5b352b', '#77cfc9'];
export const hairStyles = ['Sin pelo', 'Flequillo', 'Rizos', 'Melena', 'Coletas', 'Puntas@@peinado', 'Trenzas', 'Moños', 'Ondas', 'Cresta', 'Bob asimétrico', 'Melena de león', 'Cola alta', 'Gorro de punto', 'Gorra al revés', 'Osito dormido', 'Sombrero pescador', 'Visera y coleta', 'Boina y trenza'].map(tr);
export const faceNames = ['Sonrisa','Guiño','Alegre','Sombra','Estrellitas','Carcajada','Asombro','Sonrojo','Decisión','Somnolencia','Corazones','Reno de Navidad','Pecas','Michi','Hipnosis','Rock','Nube triste','Pixel feliz'].map(tr);
export const hatNames = ['Sin accesorio', 'Corona', 'Cabello clásico', 'Báculo'].map(tr);
export const markNames = ['Rayo', 'Estrella', 'Órbita', 'Sin emblema'].map(tr);
export const hairNames = ['Azabache', 'Chocolate', 'Avellana', 'Cobre', 'Miel', 'Platino', 'Nieve', 'Rosa', 'Violeta', 'Índigo', 'Menta', 'Cereza'].map(tr);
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
export const slots = { cap: tr`Cabeza`, back: tr`Espalda`, jacket: tr`Camisetas`, pants: tr`Pantalones`, glasses: tr`Cara`, neck: tr`Cuello`, shoulder: tr`Hombros`, front: tr`Frente`, waist: tr`Cintura` };
// El cuarto dato es el juego que la da de premio
const piezas = [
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
  ['jacket', 13, 'Motera en llamas 3D'],
  ['jacket', 14, 'Cárdigan Fresa 3D'],
  ['jacket', 15, 'Peto vaquero 3D'],
  ['jacket', 16, 'Plumífero Glaciar 3D'],
  ['pants', 3, 'Deportivo retro 3D'],
  ['pants', 4, 'Vaqueros Sakura 2D'],
  ['pants', 5, 'Falda plisada 3D'],
  ['pants', 6, 'Cuero rockero 3D'],
  ['neck', 1, 'Bufanda de rayas'],
  ['neck', 2, 'Colgante solar'],
  ['neck', 3, 'Auriculares al cuello'],
  ['neck', 4, 'Lazo con cascabel'],
  ['shoulder', 1, 'Gatito de bolsillo'],
  ['shoulder', 2, 'Dron abeja'],
  ['shoulder', 3, 'Dragón de jade'],
  ['shoulder', 4, 'Ajolote de peluche'],
  ['shoulder', 5, 'Ranita con hoja'],
  ['shoulder', 6, 'Fantasmita del farol'],
  ['shoulder', 7, 'Cactus en maceta'],
  ['shoulder', 8, 'Perrito vaquero'],
  ['front', 1, 'Cámara instantánea'],
  ['front', 2, 'Bolso de fresa'],
  ['front', 3, 'Perezoso abrazado'],
  ['waist', 1, 'Riñonera cítrica'],
  ['waist', 2, 'Cinturón de alquimia'],
  ['waist', 3, 'Cola de zorro'],
  ['cap', 7, 'Gorro de Navidad'],
  ['cap', 8, 'Astas de reno'],
  ['cap', 9, 'Gorro de duende'],
  ['cap', 10, 'Gorro Nevada'],
  ['back', 5, 'Mochila de regalo'],
  ['back', 6, 'Bastones de caramelo'],
  ['glasses', 4, 'Gafas de estrella'],
  ['cap', 1, 'Gorra del equipo'],
  ['cap', 2, 'Orejas de lince'],
  ['cap', 3, 'Auriculares Pulse'],
  ['cap', 4, 'Halo orbital'],
  ['cap', 5, 'Casco del botón', 'press-the-button'],
  ['cap', 6, 'Gorro polar'],
  ['cap', 15, 'Gorro de cocinero', 'hamburgueseria'],
  ['jacket', 17, 'Chaqueta de cocinero 3D', 'hamburgueseria'],
  ['pants', 7, 'Pantalón de cocina 3D', 'hamburgueseria'],
  ['back', 10, 'Espátula gigante', 'hamburgueseria'],
  ['neck', 5, 'Pañuelo de cocina', 'hamburgueseria'],
  ['back', 1, 'Propulsores'],
  ['back', 2, 'Alas del alba'],
  ['back', 3, 'Mochila urbana'],
  ['back', 4, 'Cristales de mena', 'meteor-miner'],
  ['jacket', 1, 'Universitaria'],
  ['jacket', 2, 'Órbita'],
  ['jacket', 3, 'Gala'],
  ['jacket', 4, 'Circuito'],
  ['jacket', 5, 'Camiseta Órbita 2D'],
  ['jacket', 6, 'Camiseta Meta 2D'],
  ['jacket', 7, 'Sudadera Aurora 3D'],
  ['jacket', 8, 'Chaleco Expedición 3D'],
  ['pants', 1, 'Vaqueros Índigo 2D'],
  ['pants', 2, 'Cargo 3D'],
  ['glasses', 1, 'Gafas redondas'],
  ['glasses', 2, 'Visor solar'],
  ['glasses', 3, 'Píxel'],
];
const basicas = Object.entries({ hat: hatNames, hair: hairStyles, face: faceNames, mark: markNames }).flatMap(([slot, labels]) =>
  labels.map((name, index) => [slot, index, name]).filter(([, index]) => slot === 'face' || (slot === 'mark' ? index !== 3 : index)),
);
export const items = [...piezas, ...basicas].map(([slot, index, name, game], n) => {
  const sku = slot + index;
  return { slot, index, name: tr(name), sku, game, price: game ? null : precios[sku] ?? 0, included: gratis.has(sku), basic: n >= piezas.length };
});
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
  cap: 15,
  back: 10,
  jacket: 17,
  pants: 7,
  neck: 5,
  shoulder: 8,
  front: 3,
  waist: 3,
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
export const bodyParts = {head:tr`Cabeza`,torso:tr`Torso`,leftArm:tr`Brazo izquierdo`,rightArm:tr`Brazo derecho`,leftLeg:tr`Pierna izquierda`,rightLeg:tr`Pierna derecha`};
export const attachmentSlots = ['cap','hat','hair','glasses','neck','shoulder','front','back','waist'];
export const wearLimits = { cap:3, hair:2 };
export const maxAccessories = 10;
const tintSlots = [...Object.keys(slots), 'hair'];
export const libres = ['suit','legs','accent'];
const colorValue = c => typeof c === 'string' && /^#[\da-f]{6}$/i.test(c);
export function attachmentCount(v) {
  return attachmentSlots.filter(s => v[s] || v.custom?.[s]).length + (v.extraWear?.length || 0);
}
export function canTint(i) {
  return i && (tintSlots.includes(i.slot) || zonas[i.sku]) && i.index > 0 && !creatorSku(i.sku);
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
  for (const k of libres) if (colorValue(data?.tints?.[k])) (look.tints ??= {})[k]=data.tints[k];
  for (const sku of [...[...tintSlots,'hat'].filter(k=>look[k] && (k!=='hat' || zonas['hat'+look.hat])).map(k=>k+look[k]),...(look.extraWear||[])]) {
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
  for (const k of ['skin', 'suit', 'accent', 'legs']) v[k] = v.tints?.[k] || (k === 'skin' ? skins : colors)[v[k]];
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
    trousers: pantalon ? pantalon.Medias || Object.values(pantalon)[0] : v.legs,
    short: [5, 6, 8, 10, 15].includes(v.jacket),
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
  const src = `./objetos/${part}${index}.webp?v=12`;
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
  const wine = '#a91234', gold = '#ffba36';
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
  // La Corona de siempre
  function crownArt() {
    const z = zoneColors(v, 'hat1'), filo = 'M58 40L53 5Q60 26 68 29Q76 26 81 12Q86 26 94 28Q105 22 110 -8Q115 22 126 28Q134 26 139 12Q144 26 152 29Q160 26 167 5L162 40';
    return p('M64 38L74 8 88 28 98 4 110 26 122 4 132 28 146 8 156 38Z', oscuro(z.Corona, 0.3)) + p(filo + 'Z', z.Corona) + stroke(filo, z.Filos, 3) + r(57, 35, 106, 19, 5, z.Corona) +
      stroke('M58 36H162M58 53H162', z.Filos, 3.6) + circle(110, -11, 6, z.Perlas) + both(() => circle(29, 9, 4.2, z.Perlas) + circle(57, 2, 5, z.Perlas) + circle(18, 44.5, 2.6, z.Perlas) + circle(41, 44.5, 2.6, z.Perlas) + p('M30 37.5L36 44.5 30 51.5 24 44.5Z', z.Filos) + p('M30 40L34 44.5 30 49 26 44.5Z', z.Gemas)) +
      p('M110 5Q117 16 117 20A7 7 0 0 1 103 20Q103 16 110 5Z', z.Filos) + p('M110 9.5Q114.5 17 114.5 20A4.5 4.5 0 0 1 105.5 20Q105.5 17 110 9.5Z', z.Gemas) +
      `<ellipse cx="110" cy="44.5" rx="11" ry="8.6" fill="${z.Filos}"/><ellipse cx="110" cy="44.5" rx="8.4" ry="6.2" fill="${z.Gemas}"/>` + p('M104 43Q106 40 110 39.8L108 43Z', claro(z.Gemas, 0.5));
  }
  // Lo de la espalda hecho en Blender, con el color de cada parte
  function zoneBack() {
    if (!back) return '';
    const z = zoneColors(v, 'back' + back);
    if (back === 1)
      return r(84, 106, 52, 70, 8, z.Cuerpo) + both(() => p('M46 160L66 182 60 192 44 180Z', z.Cuerpo) + r(20, 96, 30, 74, 15, z.Paneles) + r(19, 110, 32, 6, 2, z.Metal) + r(19, 152, 32, 6, 2, z.Metal) +
        p('M27 169H43L48 181H22Z', z.Cuerpo) + p('M24 181H46L41 200 35 214 29 200Z', z.Llama) + p('M29 181H41L35 197Z', z.Centro)) + circle(110, 124, 9, z.Metal) + circle(110, 124, 6, z.Centro) + r(97, 142, 26, 5, 2, z.Metal) + r(97, 152, 26, 5, 2, z.Metal);
    if (back === 2)
      return both(() => repeat(8, (i) => wrap(`translate(${8 + i * 9.2} ${132 - i * 8}) rotate(${-4 - i * 8})`, r(-8, 0, 16, 66 + 8 * Math.sin(i * 0.5), 8, z.Plumas) + r(-8, 44 + 8 * Math.sin(i * 0.5), 16, 22, 8, z.Puntas))) +
        repeat(8, (i) => wrap(`translate(${8 + i * 9.2} ${126 - i * 8}) rotate(${-8 - i * 8})`, r(-7.5, 0, 15, 40, 7.5, z.Medias))) + repeat(8, (i) => wrap(`translate(${7 + i * 9.2} ${122 - i * 8}) rotate(${-12 - i * 8})`, r(-7, 0, 14, 22, 7, z.Plumas))) +
        stroke('M4 128Q38 66 66 62T86 82', z.Plumas, 9)) + p('M110 150l-12-14 4-12h16l4 12Z', z.Broche);
    if (back === 3)
      return stroke('M100 106V98Q110 92 120 98V106', z.Correas, 5) + r(57, 104, 106, 92, 20, z.Mochila) + stroke('M60 128Q110 120 160 128', z.Cierres, 3) + both(() => r(46, 148, 14, 38, 6, z.Bolsillos)) +
        r(69, 148, 82, 42, 12, z.Bolsillos) + r(67, 146, 86, 15, 7, claro(z.Bolsillos, 0.12)) + r(104, 150, 12, 16, 3, z.Correas) + r(101, 157, 18, 8, 3, z.Cierres) + p('m110 129 2.6 5.4 6 .8-4.4 4 1.1 6-5.3-3-5.3 3 1.1-6-4.4-4 6-.8Z', z.Detalles);
    if (back === 4)
      return [[-100, 58], [100, 58], [-74, 84], [74, 84], [-50, 96], [50, 96], [-22, 104], [22, 104], [-8, 60], [8, 60]].map(([a, l]) =>
        wrap(`rotate(${a} 110 160) translate(110 ${160 - l})`, p(`M-7 ${l}V20L0 14V${l}Z`, z.Cristales) + p(`M7 ${l}V20L0 14V${l}Z`, z.Facetas) + p('M-7 20L0 0 7 20 0 25Z', z.Puntas))).join('') +
        p('M88 158L96 142 112 138 128 146 134 162 126 178 108 184 92 174Z', z.Roca) + stroke('M94 158L106 162 112 152M106 162L110 174M112 152L124 156', z.Vetas, 1.8);
    if (back === 5)
      return both(() => stroke('M2 101Q18 74 38 82T30 104 2 101', z.Lazo, 7)) + r(70, 112, 80, 77, 5, z.Caja) + r(66, 102, 88, 20, 5, z.Tapa) + both(() => circle(20, 134, 3, z.Adornos) + circle(30, 146, 2, z.Adornos) + circle(20, 174, 3, z.Adornos) + circle(31, 181, 2, z.Adornos)) +
        r(70, 154, 80, 12, 0, z.Lazo) + r(103, 102, 14, 87, 0, z.Lazo) + circle(110, 101, 6, z.Broches);
    if (back === 8)
      return wrap('translate(0 -25) rotate(-27 110 150)', r(89, 80, 42, 140, 21, z.Canto) + r(91.5, 82.5, 37, 135, 18.5, z.Tabla) + stroke('M99 95Q110 86 121 95M99 205Q110 214 121 205', z.Dibujo, 4) +
        circle(110, 150, 15, z.Dibujo) + circle(110, 150, 12.5, ink) + p('M113 140L103 152H109L106 161 117 148H111Z', z.Dibujo) + [108, 192].map((y) =>
          r(86, y - 4, 48, 8, 4, z.Ejes) + r(79, y - 9, 11, 18, 5, z.Ruedas) + r(130, y - 9, 11, 18, 5, z.Ruedas) + r(88, y + (y < 150 ? 13 : -21), 44, 8, 2, z.Correas) + r(105, y + (y < 150 ? 12 : -22), 10, 10, 2, z.Ejes)).join(''));
    if (back === 6) {
      const cane = 'M-58 204L50 89C71 66 99 94 80 111';
      return both(() => stroke(cane, z.Caramelo, 15) + `<path d="${cane}" stroke="${z.Rayas}" stroke-width="15" stroke-dasharray="11 11" fill="none"/>`) +
        both(() => p('M0 142Q22 122 36 132Q42 150 32 160Q18 162 0 150ZM4 150L22 184 10 182 0 158Z', z.Lazo)) + circle(110, 146, 9, z.Cascabel);
    }
    if (back === 7)
      return both(() => p('M4 139Q54 54 102 58Q128 88 86 135C99 185 34 219 4 150Z', z.Bordes) + p('M13 137Q47 80 91 67L50 117ZM30 135L69 111 101 75Q108 108 80 128Z', z.Alas) + p('M17 145L77 139 81 158ZM25 154L73 169Q40 207 25 154', z['Alas bajas']) +
        repeat(6, (j) => circle([72, 85, 98, 106, 98, 87][j], [68, 64, 64, 79, 119, 130][j], 2.2, z.Puntos))) + r(104, 116, 12, 54, 6, z.Bordes) + r(103, 146, 14, 4, 2, z.Broche);
    if (back === 9)
      return both(() => wrap('rotate(46 0 146)', p('M-7 85H7L5 233 0 253-5 233Z', z.Filo) + p('M-3.5 85H3.5L2.5 230 0 243-2.5 230Z', z.Hoja) + r(-6, 29, 12, 62, 4, z['Empuñadura']) +
        repeat(5, (j) => stroke('M-6 ' + (42 + j * 8) + 'l12 -6', '#0003', 3)) + r(-24, 79, 48, 11, 4, z.Guarda) + circle(0, 29, 8, z.Guarda) + circle(0, 85, 5, z.Adornos))) +
        p('M91 132Q110 124 129 132V148Q127 162 110 171Q93 162 91 148Z', z.Guarda) + p('M96 136Q110 130 124 136V148Q122 158 110 165Q98 158 96 148Z', z['Empuñadura']) + p('m110 138 2.8 5.8 6.4.8-4.7 4.3 1.2 6.4-5.7-3.2-5.7 3.2 1.2-6.4-4.7-4.3 6.4-.8Z', z.Adornos);
    if (back === 10)
      return wrap('rotate(33 110 150)', p('M83 36Q82 28 90 27H130Q138 28 137 36L133 74Q129 90 117 96L114 124H106L103 96Q91 90 87 74Z', z.Hoja) + repeat(4, (i) => r(91.5 + i * 10.5, 36, 5, i % 3 ? 48 : 40, 2.5, oscuro(z.Hoja, 0.38))) +
        circle(110, 59, 17, z.Carne) + wrap('rotate(28 110 59)', r(96, 45, 28, 28, 3, z.Queso)) + r(103, 122, 14, 9, 3, z.Remates) + p('M104 130H116L115 172 118 214Q110 224 102 214L105 172Z', z.Mango) +
        [146, 172, 198].map((y) => circle(110, y, 2.2, z.Remates)).join('') + `<circle cx="110" cy="226" r="6" fill="none" stroke="${z.Remates}" stroke-width="3"/>`);
    return '';
  }
  function frames(g, z) {
    // Dos rayitas de luz en cada cristal
    const luz = (x, y, n = 1) => p(`M${x + 3} ${y}h${3 * n}l-5 ${11 * n}h${-3 * n}ZM${x + 9} ${y}h${1.6 * n}l-4 ${8 * n}h${-1.6 * n}Z`, z.Brillo || z.Destellos);
    if (g === 1)
      return both(() => stroke('M30 75L43 74', z.Patillas, 3.2) + `<circle cx="16" cy="78" r="13" fill="${z.Brillo}" fill-opacity=".16" stroke="${z.Montura}" stroke-width="3.6"/><circle cx="16" cy="78" r="10.7" fill="none" stroke="${z.Detalles}" stroke-width="1.3"/>` +
        circle(31.5, 75, 1.6, z.Detalles) + stroke('M9 74Q10 71 13 69.5', z.Brillo, 2)) + stroke('M105.5 76Q110 71 114.5 76', z.Montura, 3.4);
    if (g === 2)
      return both(() => r(38, 69, 7, 7, 2, z.Patillas) + r(39.5, 70.5, 3, 4, 0.5, z.Cristal)) + p('M66 68Q110 61 154 68Q160 71 156 80Q151 93 131 93Q118 93 110 86.5Q102 93 89 93Q69 93 64 80Q60 71 66 68Z', z.Montura) +
        p('M69 72Q110 66 151 72Q155 74 152 80Q147 89 131 89Q119 89 110 82Q101 89 89 89Q73 89 68 80Q65 74 69 72Z', z.Cristal) + luz(76, 72) + p('M142 77h2.5l-5 9h-2.5Z', z.Brillo);
    if (g === 3)
      return both(() => r(44, 68, 3, 9, 0, z.Patillas)) + p('M65 70H155V78H151V90H147V94H119V90H115V79H105V90H101V94H73V90H69V78H65Z', z.Montura) +
        repeat(2, (i) => wrap(`translate(${i * 42} 0)`, p('M75 76H101V86H97V90H79V86H75Z', z.Cristal) + r(80, 77, 4, 4, 0, z.Brillo) + r(88, 77, 4, 4, 0, z.Brillo) + r(84, 81, 4, 4, 0, z.Brillo)));
    if (g === 4)
      return stroke('M100 77Q110 72 120 77', z.Montura, 4) + repeat(2, (i) => wrap(`translate(${88 + i * 44} 0)`,
        `<path d="M0 61L6 72L19 74L9 84L11 97L0 91L-12 97L-10 84L-19 74L-6 72Z" fill="${z.Cristal}" stroke="${z.Montura}" stroke-width="4.2" stroke-linejoin="round"/>` + luz(-7, 74, 0.8))) +
        both(() => stroke('M41 75L45 74', z.Patillas, 3.4) + p('M40 70l1.5 3.2 3.5.4-2.6 2.4.7 3.5-3.1-1.7-3.1 1.7.7-3.5-2.6-2.4 3.5-.4Z', z.Brillo));
    if (g === 5)
      return r(64, 72, 92, 7, 2, z.Correa) + r(100, 74, 20, 2.4, 1, z.Montura) + r(100, 78, 20, 2.4, 1, z.Montura) +
        repeat(2, (i) => wrap(`translate(${(i * 2 - 1) * 23} 0)`, r(92, 63, 36, 30, 11, z.Goma) + r(93, 62, 34, 28, 10, z.Montura) + r(97, 66, 26, 20, 7, z.Cristal) + luz(100, 69) +
          [[96.5, 65.5], [123.5, 65.5], [96.5, 86.5], [123.5, 86.5]].map((q) => circle(...q, 1.3, z.Brillo)).join('')));
    if (g === 6)
      return stroke('M102 75Q110 71 118 75', z.Montura, 4) + both(() => stroke('M40 68L45 70', z.Patillas, 3.4) + p('M3 73Q18 67 33 70L45 60Q46 90 24 92Q5 92 3 73Z', z.Montura) + p('M8 76Q22 71 39 72Q37 88 24 88Q10 88 8 76Z', z.Cristal) +
        circle(35, 70.5, 1.3, z.Destellos) + circle(38, 68.4, 1.4, z.Destellos) + circle(41, 66, 1.3, z.Destellos)) + luz(76, 75, 0.8) + luz(124, 75, 0.8);
    return `<path d="M137 84Q143 101 150 97T153 72" fill="none" stroke="${z.Cadena}" stroke-width="2" stroke-dasharray="3 1.6"/>` + p('M146 98l3.4 4.6-3.4 6-3.4-6Z', z.Gema) + stroke('M152.5 73V67', z.Engranaje, 3) +
      repeat(12, (j) => wrap('rotate(' + 30 * j + ' 126 76)', r(123.6, 57.5, 4.8, 6, 1, z.Engranaje))) + `<circle cx="126" cy="76" r="13" fill="${z.Brillo}" fill-opacity=".16" stroke="${z.Engranaje}" stroke-width="4.6"/>` + stroke('M118.5 72Q119.5 69 123 67.6', z.Brillo, 2.2);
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
    if (jacket === 13)
      return (
        p('M94 109H126L110 138Z', zone.Interior) +
        both(() => p('M0 177V168Q4 164 3 156Q10 163 10 170Q13 161 11 149Q20 158 20 170Q24 165 23 158Q29 164 29 171Q35 162 33 147Q41 156 41 168V177Z', zone.Llamas) +
          p('M1 177Q2 170 5 168Q7 172 7 177ZM12 177Q12 166 15 163Q18 170 18 177ZM32 177Q32 164 36 160Q39 168 39 177Z', zone.Centro) +
          p('M0 140L15 109H30L35 121 28 125 32 132 8 146Z', claro(s, 0.13)) + circle(29, 120, 1.5, zone.Metal) + circle(27, 131, 1.5, zone.Metal)) +
        stroke('M112 143L120 158V176', zone.Metal, 2.4) +
        r(69, 176, 82, 11, 2, claro(s, 0.1)) + r(113, 175, 13, 13, 2, zone.Metal) + r(116.5, 178.5, 6, 6, 1, s) +
        [77, 87, 97, 140].map((x) => circle(x, 181.5, 1.7, zone.Metal)).join('')
      );
    if (jacket === 14)
      return (
        p('M92 109H128L110 164Z', zone.Blusa) +
        both(() => stroke('M20 111L3 160V178', zone.Ribetes, 5) + stroke('M30 112l4 5-4 5 4 5-4 5 4 5', claro(s, 0.35), 2) +
          p('M1 111Q2 125 14 125Q25 121 21 107H2Z', zone.Blusa) + p('M0 119L10 113V126Z', zone.Fresas) +
          r(12, 150, 22, 19, 3, claro(s, 0.18)) + r(11, 148.5, 24, 4, 1.5, zone.Ribetes) +
          p('M17 157Q23 153 29 157Q29 163 23 167Q17 163 17 157Z', zone.Fresas) + p('M18 157L23 152 28 157 23 158Z', zone.Hojas)) +
        circle(110, 119.5, 2.6, zone.Fresas) + circle(113, 164, 2, zone.Fresas) + circle(113, 172, 2, zone.Fresas) +
        r(69, 178, 82, 12, 3, zone.Ribetes)
      );
    if (jacket === 15)
      return (
        r(69, 109, 82, 52, 2, zone.Camiseta) + repeat(5, (j) => r(69, 113 + j * 10, 82, 5, 0, zone.Rayas)) + r(92, 105, 36, 5, 2.5, zone.Rayas) +
        p('M92 130H128L133 159H87Z', s) + stroke('M94 132.5H126L130.5 159M94 132.5L89.5 159', zone.Costuras, 1) +
        r(98, 139, 24, 17, 3, claro(s, 0.12)) + p('M110 153L103 146Q104 141 110 144.5Q116 141 117 146Z', zone.Rayas) +
        both(() => r(11, 109, 8, 24, 1, claro(s, 0.08)) + r(9.5, 127, 11, 8, 2, zone.Hebillas) + circle(35, 164, 1.6, zone.Hebillas)) +
        r(69, 159, 82, 31, 2, s) + stroke('M70 161H150M70 173H150M70 179H150', zone.Costuras, 1)
      );
    if (jacket === 16)
      return (
        repeat(4, (j) => r(68, 134 + j * 11.5, 84, 12.5, 6, j % 2 ? claro(s, 0.14) : s)) +
        r(68, 107, 84, 14, 6, zone['Canesú']) + r(68, 119, 84, 14, 6, claro(zone['Canesú'], 0.08)) + r(69, 132.5, 82, 2, 0, zone.Cremallera) +
        r(86, 100, 48, 10, 5, claro(zone['Canesú'], 0.14)) + r(69, 179, 82, 11, 3, zone['Canesú']) +
        r(106.5, 105, 7, 74, 1, zone['Canesú']) + r(109, 105, 2, 74, 0, zone.Cremallera) + r(107.5, 114, 5, 8, 1, zone.Cremallera) +
        both(() => stroke('M17 156L25 171', zone['Canesú'], 5) + stroke('M17 156L25 171', zone.Cremallera, 1.6)) +
        circle(133, 122, 7, zone.Cremallera) + circle(133, 122, 6, zone.Parche) + p('M128 125L132 118 134 121 135 120 138 125Z', zone['Canesú'])
      );
    if (jacket === 17)
      return (
        p('M89 103H131L125 113H95Z', claro(s, 0.3)) + stroke('M89 103.5L95 112M131 103.5L125 112', zone.Vivos, 1.8) + stroke('M134 110L131 164', zone.Vivos, 1.8) +
        both(() => [120, 133, 146].map((y) => circle(12, y, 3, zone.Botones)).join('')) + r(137, 127, 10, 11, 2, claro(s, 0.35)) + r(137, 127, 10, 2.4, 1, zone.Vivos) +
        p('M68 166H152L160 226H112L111 196H109L108 226H60Z', zone.Delantal) + r(66, 160, 88, 10, 2, claro(zone.Delantal, 0.1)) + stroke('M68 162.5H152M68 167.5H152', zone.Costuras, 0.9) +
        both(() => stroke('M4 222H45', zone.Costuras, 0.9) + r(13, 204, 22, 15, 3, claro(zone.Delantal, 0.12)) + r(12.5, 203, 23, 3, 1, zone.Vivos)) +
        r(76, 167, 15, 27, 2, s) + r(76, 185, 15, 1.8, 0, zone.Vivos) + r(76, 188.5, 15, 1.8, 0, zone.Vivos)
      );
    return '';
  }
  function pet() {
    const index = v.shoulder;
    if (!index) return '';
    const z = zoneColors(v, 'shoulder' + index);
    const side = (draw) => [-1, 1].map((i) => wrap('scale(' + i + ' 1)', draw())).join('');
    const ojos = (x, y, n = 2.3) => side(() => circle(x, y, n, ink) + circle(x - 0.6, y - 0.8, 0.35 * n, white) + circle(x + 3.4, y + 4, 1.5, '#ff8aa8'));
    const cara = (x, y) => ojos(x, y) + stroke(`M-3 ${y + 3}Q0 ${y + 6} 3 ${y + 3}`, ink, 1.4);
    const hocico = (y) => r(-2, y, 4, 2.8, 1.4, ink) + stroke(`M0 ${y + 2}V${y + 4}M-3.6 ${y + 3.6}Q-1.6 ${y + 6} 0 ${y + 4}Q1.6 ${y + 6} 3.6 ${y + 3.6}`, ink, 1.1);
    if (index === 1)
      return wrap('translate(173 92)',
        stroke('M9 14Q27 15 24 -3', z.Pelaje, 5) + stroke('M24.6 1L24 -3M20.5 11.5L22 10', z.Rayas, 5) + side(() => p('M2 -11L13 -26 16 -5Z', z.Pelaje) + p('M7 -13L12.4 -21 13.6 -9Z', z.Orejas)) +
        r(-10, 0, 20, 19, 9, z.Pelaje) + r(-6, 6, 12, 11, 5.5, z.Pancita) + side(() => circle(6.5, 17.5, 3.4, z.Pancita)) + stroke('M-8 6Q0 10 8 6', z.Collar, 3.4) +
        r(-16, -16, 32, 22, 11, z.Pelaje) + stroke('M0 -15V-10M-4.5 -14.5V-11.5M4.5 -14.5V-11.5M-15 -4L-12 -3.5M15 -4L12 -3.5', z.Rayas, 2) + r(-6, -3, 12, 8, 4, z.Pancita) +
        ojos(7, -6) + hocico(-3) + circle(0, 9.6, 2.8, z.Cascabel));
    if (index === 2)
      return wrap('translate(173 92)',
        side(() => wrap('rotate(-26 14 -8)', r(8, -13, 25, 11, 5.5, z.Alas)) + stroke('M5 -14Q5 -20 9 -23', z.Metal, 1.8) + circle(9.5, -24, 2.6, z.Luces)) + p('M-4 13H4L0 22Z', z.Metal) + r(-16, -16, 32, 31, 15.5, z.Carcasa) +
        p('M-15.8 2.5H15.8Q15.2 6 13.8 8H-13.8Q-15.2 6 -15.8 2.5Z', z.Franjas) + p('M-11.5 11H11.5Q8 14.6 4 15H-4Q-8 14.6 -11.5 11Z', z.Franjas) + r(-12.5, -11, 25, 11.5, 5.7, ink) + side(() => circle(5.6, -5.3, 3, z.Luces) + circle(4.7, -6.4, 1, white)));
    if (index === 3)
      return wrap('translate(173 92)',
        side(() => p('M7 5Q14 -14 29 -13Q25 -4 28 6Q22 2 19 9Q14 4 7 10Z', z.Alas) + stroke('M7 6Q14 -13 29 -13', z.Escamas, 2.4) + p('M4 -13Q6 -24 14 -27Q11 -19 13 -11Z', z.Cuernos)) + stroke('M9 16Q22 21 23 12', z.Escamas, 4.4) + p('M19 12L24 4 27 12Z', z['Púas']) +
        r(-10, 0, 20, 19, 9, z.Escamas) + r(-6, 5, 12, 13, 6, z.Barriga) + stroke('M-4.5 10H4.5M-4.5 13.5H4.5', oscuro(z.Barriga, 0.16), 1) + side(() => circle(7.5, 17.5, 3.4, z.Escamas)) +
        p('M-5 -14L-3 -21 0 -16 3 -21 5 -14Z', z['Púas']) + r(-15, -16, 30, 22, 11, z.Escamas) + r(-8, -4, 16, 9, 4.5, z.Barriga) + ojos(7, -7) + side(() => circle(2.2, -1.6, 0.8, ink)) + stroke('M-3.5 1.2Q0 3.6 3.5 1.2', ink, 1.2));
    if (index === 8)
      return wrap('translate(173 92)',
        stroke('M9 15Q25 14 22 -2', z.Pelaje, 5) + stroke('M22.7 1L22 -3', z.Pancita, 5) + r(-10, 0, 20, 19, 9, z.Pelaje) + r(-5, 9, 10, 9, 4, z.Pancita) + p('M-10 5Q0 9 10 5L0 17Z', z['Pañuelo']) + circle(-3.5, 9.5, 1, z.Lunares) + circle(3.5, 9.5, 1, z.Lunares) + circle(0, 13, 1, z.Lunares) +
        r(-16, -17, 32, 23, 11.5, z.Pelaje) + r(1.5, -13, 12, 14, 6, z.Manchas) + side(() => p('M9 -16Q23 -17 21 3Q17 8 14.5 0Q15 -9 8 -13Z', z.Manchas)) + r(-7.5, -4, 15, 9, 4.5, z.Pancita) + r(-2, 2, 4, 5.6, 2, '#ff7f96') + ojos(7, -7) + hocico(-4) +
        side(() => circle(7.5, 17.5, 3.2, z.Pancita)) + stroke('M-6 20H6', z.Hueso, 3) + side(() => circle(7, 18.6, 2, z.Hueso) + circle(7, 21.4, 2, z.Hueso)));
    if (index === 4)
      return wrap('translate(173 93)',
        side(() => p('M10 -10L25 -21 21 -10 31 -7 21 -2 27 6 10 4Z', z.Branquias)) +
        side(() => circle(8, 16, 4, z.Cuerpo)) +
        r(-9, 0, 18, 19, 8, z.Cuerpo) + r(-5, 6, 10, 12, 5, z.Barriga) + r(-15, -16, 30, 21, 10, z.Cuerpo) +
        side(() => circle(7, -6, 2.3, ink) + circle(6.4, -6.8, 0.8, white)) + stroke('M-3 -2Q0 1 3 -2', ink, 1.4));
    if (index === 5)
      return wrap('translate(175 93)',
        stroke('M15 16Q17 -14 6 -30', z.Hoja, 2.6) + side(() => circle(9, 15, 5, z.Cuerpo)) + r(-10, 0, 20, 19, 8, z.Cuerpo) + r(-6, 5, 12, 12, 5, z.Barriga) +
        r(-16, -14, 32, 18, 9, z.Cuerpo) + side(() => circle(8.5, -14, 5.6, z.Cuerpo)) + stroke('M3 6L15 3', z.Cuerpo, 5) +
        side(() => circle(8.5, -14, 2.8, ink) + circle(7.8, -15, 1, white) + circle(11.5, -5, 1.7, '#ff8aa8')) + stroke('M-7 -6Q0 -1 7 -6', ink, 1.4) +
        p('M-19 -24Q-10 -42 6 -41Q22 -40 27 -23Q21 -27 16 -23Q10 -28 4 -24Q-2 -29 -8 -24Q-14 -28 -19 -24Z', z.Hoja) + stroke('M5 -40L4 -26M5 -40Q-6 -36 -9 -27M5 -40Q14 -36 17 -26', claro(z.Hoja, 0.28), 1.3));
    if (index === 6)
      return wrap('translate(173 91)',
        p('M-15 14V-8Q-14 -23 0 -23Q3 -29 8 -28Q6 -25 5 -22Q14 -19 15 -7V14Q12 20 8 15Q4 20 0 15Q-4 20 -8 15Q-12 20 -15 14Z', z['Sábana']) + side(() => circle(16, 0, 4, z['Sábana'])) + cara(5.5, -8) +
        stroke('M17 7Q21 1 25 7', z.Farol, 1.5) + r(17, 6, 8, 3, 1, z.Farol) + r(17.5, 9, 7, 9, 2, z.Luz) + r(17, 17, 8, 3, 1, z.Farol));
    return wrap('translate(173 91)',
      side(() => stroke('M9 -4H17V-13', z.Cactus, 7)) + r(-11, -21, 22, 32, 11, z.Cactus) + stroke('M-6 -18V-12M6 -18V-12M0 -20V-14', claro(z.Cactus, 0.25), 1.2) + cara(4.5, -7) +
      repeat(5, (j) => circle(-3 + 4 * Math.sin(j * 1.257), -22 - 4 * Math.cos(j * 1.257), 3, z.Flor)) + circle(-3, -22, 2.2, '#ffcf4a') +
      p('M-12 6H12L10 20H-10Z', z.Maceta) + r(-14, 3, 28, 6, 2, claro(z.Maceta, 0.12)) + stroke('M-10 14L-6 11 -2 14 2 11 6 14 10 11', z.Detalles, 1.5));
  }
  function neckwear() {
    const index = v.neck,
      z = index && zoneColors(v, 'neck' + index);
    if (index === 1)
      return p('M88 122L102 124 98 161 85 159Z', claro(z.Bufanda, 0.06)) + p('M97 122L113 123 113 174 98 174Z', z.Bufanda) + p('M86.5 146L99.5 148 99 152 86 150ZM98 154H113V158.5H98ZM98 164H113V168H98Z', z.Rayas) +
        repeat(5, (i) => stroke(`M${99.4 + i * 3} 175v6`, z.Flecos, 2)) + repeat(4, (i) => stroke(`M${86.6 + i * 3.4} ${161 + i * 0.4}l-.6 5`, z.Flecos, 2)) +
        r(72, 107, 76, 18, 9, z.Bufanda) + repeat(4, (i) => p(`M${[78, 116, 129, 141][i]} 107h5l-1.5 18h-5Z`, z.Rayas)) + stroke('M76 115Q110 121 144 114', oscuro(z.Bufanda, 0.25), 1.6) + r(92, 104, 19, 26, 8, z.Bufanda) + stroke('M97 107Q95 117 98 127M105 107Q107 117 104 127', oscuro(z.Bufanda, 0.25), 1.4);
    if (index === 2)
      return stroke('M80 109Q86 120 110 136Q134 120 140 109', z.Oro, 2.6) + both(() => repeat(5, (i) => circle(6 + i * 4.4, 131.6 - i * 3.6, 2.5, z.Perlas))) +
        repeat(16, (i) => wrap(`rotate(${i * 22.5} 110 151)`, p(i % 2 ? 'M107.6 143L110 137.5 112.4 143Z' : 'M107 143L110.6 133 113 143Z', i % 2 ? z.Rayos : z.Oro))) + circle(110, 151, 9.4, z.Oro) + circle(110, 151, 7.4, z.Rayos) + p('M110 145l4.4 6-4.4 6-4.4-6Z', z.Gema) + p('M110 145l4.4 6H110Z', claro(z.Gema, 0.35));
    if (index === 3)
      return stroke('M76 109Q110 119 144 109', z.Diadema, 8) + stroke('M76 137Q70 150 76 162T73 189', z.Cable, 2.6) + both(() => stroke('M31 110V116', z.Tapas, 7) + circle(30, 126, 16, z.Almohadillas) + circle(30, 126, 14.4, z.Diadema) + circle(30, 126, 12, z.Tapas) +
        `<circle cx="30" cy="126" r="8.8" fill="none" stroke="${z.Aros}" stroke-width="1.5"/>` + [[-5, 4], [-2.5, 8], [0, 5.5], [2.5, 9.5], [5, 4.5]].map(([x, h]) => r(29.2 + x, 126 - h / 2, 1.6, h, 0.8, z.Diadema)).join(''));
    if (index === 4)
      return stroke('M78 110Q110 121 142 110', z.Collar, 8) + stroke('M78 107Q110 118 142 107M78 113.4Q110 124.4 142 113.4', z.Ribete, 1.2) + both(() => p('M1 121L19 144 13 146 9.5 151 0 126Z', claro(z.Lazo, 0.08)) + stroke('M3 123L19 144M0 128L9.5 151', z.Ribete, 1.2) +
        `<path d="M1 119Q14 105 27 109Q31 119 27 131Q13 131 1 122Z" fill="${z.Lazo}" stroke="${z.Ribete}" stroke-width="1.4"/>` + stroke('M5 119.5L15 116M5 121.5L14 124', oscuro(z.Lazo, 0.25), 1.4)) + r(105, 114.5, 10, 12, 4, claro(z.Lazo, 0.16)) + circle(110, 133, 7, z.Cascabel) + r(102.4, 131.6, 15.2, 2.4, 1.2, claro(z.Cascabel, 0.4)) + stroke('M106 136.5Q110 138.5 114 136.5', ink, 1.4);
    if (index === 5)
      return stroke('M77 109Q110 122 143 109', z['Pañuelo'], 12) + repeat(9, (i) => circle(80 + i * 7.5, 110.5 + 5.4 * Math.sin((i / 8) * Math.PI) + (i % 2 ? 2.4 : -2.4), 1.4, z.Lunares)) +
        both(() => p('M0 122L16 131 19 142 9 145 2 152Z', z['Pañuelo']) + stroke('M15 131.5L18 141 9 144 3 150', z.Ribete, 1.4) + circle(8, 133, 1.5, z.Lunares) + circle(12, 139, 1.5, z.Lunares) + circle(5, 141, 1.5, z.Lunares)) +
        r(102.5, 113, 15, 14, 6, claro(z['Pañuelo'], 0.12)) + stroke('M107 116Q106 120 107.5 124M112.5 116Q113.5 120 112 124', oscuro(z['Pañuelo'], 0.25), 1.3);
    return '';
  }
  function bag() {
    if (v.front === 1) {
      const z = zoneColors(v, 'front1');
      return (
        stroke('M84 109L89 146M136 109L131 146', z.Correa, 5) + r(83, 124, 7, 5, 1, z.Detalles) + r(130, 124, 7, 5, 1, z.Detalles) +
        r(98, 170, 24, 25, 1, white) + r(100.5, 171, 19, 17, 0, '#8ed6f5') + p('M100.5 188V182Q107 175 119.5 183V188Z', '#58b177') + circle(114.5, 175, 2, '#ffd34d') +
        r(86, 158, 48, 16, 5, z.Base) + r(96, 167, 28, 2.6, 1.3, ink) + r(92, 134.5, 8, 6, 2, z['Botón']) + r(118, 135, 9, 5, 2, z.Detalles) + r(87, 138, 46, 25, 5, z['Cámara']) +
        r(90, 141, 10, 6, 1.5, z.Detalles) + r(120, 141, 10, 6, 1.5, ink) + circle(93.5, 156, 2.8, z['Botón']) + ['#e8505b', '#ff9c3c', '#ffd34d', '#4fb36e'].map((c, i) => r(123 + i * 2, 150, 2, 9, 0, c)).join('') +
        circle(110, 152, 11.5, z.Objetivo) + `<circle cx="110" cy="152" r="8.6" fill="#23558f" stroke="${z.Detalles}" stroke-width="1.4"/>` + circle(107.4, 149, 2, white)
      );
    }
    if (v.front === 2) {
      const { Fresa, Hojas, Semillas, Correa, Flor, Herrajes } = zoneColors(v, 'front2');
      const hoja = (a) => `<path d="M93 141Q87 149 93 157Q99 149 93 141Z" fill="${Hojas}" transform="rotate(${a} 93 140)"/>`;
      return (
        stroke('M142 114L68 154', Correa, 6) + `<g transform="rotate(-28 119 126.5)">${r(114.5, 121.5, 9, 10, 2, Herrajes)}${r(117, 124, 4, 5, 1, Correa)}</g>` +
        p('M93 141C109 137 113 149 108 161C104 171 97 177 93 178C89 177 82 171 78 161C73 149 77 137 93 141', Fresa) +
        [[84, 160], [93, 164], [102, 160], [88, 169], [98, 169], [79.5, 153], [106.5, 153]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.2" ry="1.9" fill="${Semillas}"/>`).join('') +
        stroke('M93 142V136', Hojas, 3.4) + circle(93, 136, 2.6, Herrajes) + [-74, 74, -38, 38, 0].map(hoja).join('') +
        [0, 72, 144, 216, 288].map((a) => circle(93 + 3.4 * Math.sin((a * Math.PI) / 180), 155 - 3.4 * Math.cos((a * Math.PI) / 180), 2.5, Flor)).join('') + circle(93, 155, 1.9, Herrajes)
      );
    }
    if (v.front === 3) {
      const z = zoneColors(v, 'front3');
      return both(() => stroke('M8 150Q26 146 27 113', z.Pelaje, 9) + stroke('M8 170Q24 178 32 166', z.Pelaje, 9) + stroke('M24 112V107M28 112V107', z.Garras, 2) + stroke('M32 164L35 159', z.Garras, 2)) +
        r(96, 140, 28, 38, 13, z.Pelaje) + r(101, 150, 18, 23, 8, z.Cara) + r(93, 118, 34, 28, 13, z.Pelaje) + r(97, 122, 26, 19, 9, z.Cara) +
        both(() => p('M3 129Q8 124 12 131Q12 136 9 135Q4 133 3 129Z', z.Antifaz) + circle(6.6, 130, 1.9, ink) + circle(6.1, 129.3, 0.7, white)) + r(107.5, 131, 5, 3.4, 1.6, ink) + stroke('M107 137Q110 139 113 137', ink, 1.3);
    }
    return '';
  }
  function belt() {
    if (v.waist === 1) {
      const { Bolso, Gajos, Ribete, Correa, Hebilla, Hoja } = zoneColors(v, 'waist1');
      const gajo = (a) => p(`M112 184L${112 + 21 * Math.cos(a - 0.23)} ${184 + 14 * Math.sin(a - 0.23)}Q${112 + 23 * Math.cos(a)} ${184 + 16 * Math.sin(a)} ${112 + 21 * Math.cos(a + 0.23)} ${184 + 14 * Math.sin(a + 0.23)}Z`, Gajos);
      return (
        r(66, 173, 88, 12, 4, Correa) + r(66, 178, 88, 2, 0, Ribete) +
        r(70, 171, 13, 16, 3, Hebilla) + r(73, 175, 7, 8, 2, Correa) +
        `<g transform="rotate(4 112 184)">${p('M82 180Q82 173 90 173H134Q142 173 142 180C142 195 129 204 112 204S82 195 82 180', Bolso)}
        ${stroke('M84 181C84 194 96 202 112 202S140 194 140 181', Ribete, 1.6)}${stroke('M88 178H136', Correa, 3)}${stroke('M88 178H136', Hebilla, 1.4)}
        ${p('M88 183H136C136 193 125 200 112 200S88 193 88 183', Ribete)}${[0.31, 0.94, 1.57, 2.2, 2.83].map(gajo).join('')}
        ${p('M93 179Q100 185 96 194Q88 189 93 179', Hoja)}</g>`
      );
    }
    if (v.waist === 2) {
      const { Correa, Hebilla, Gema, 'Poción redonda': uno, 'Poción cónica': dos, Tapones } = zoneColors(v, 'waist2');
      const boca = (x) => r(x - 4, 169, 8, 7, 2, Tapones) + r(x - 3, 175, 6, 12, 1, '#e6f1fb');
      return (
        r(66, 173, 88, 13, 4, Correa) + r(69, 170, 6, 19, 2, Correa) + r(145, 170, 6, 19, 2, Correa) +
        boca(86) + circle(86, 194, 9, '#e6f1fb') + p('M77 193H95A9 9 0 0 1 77 193', uno) +
        boca(134) + p('M131 184H137L144 200Q144 203 140 203H128Q124 203 124 200Z', '#e6f1fb') + p('M128 191H140L144 200Q144 203 140 203H128Q124 203 124 200Z', dos) +
        [86, 134].map((x) => r(x - 6, 178, 12, 5, 2, Correa) + r(x - 4, 184, 8, 2, 1, Hebilla)).join('') +
        p('M104 169H116L122 179 116 190H104L98 179Z', Hebilla) + p('M106 172H114L118 179 114 187H106L102 179Z', Gema)
      );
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
    if (style > 13) return hatHair(style, paint, { tone, shadow, mid, light, glint });
    const tucked = punto || stack('cap').some(i => [1, 5, 6, 7, 9, 10, 12, 13, 15].includes(i)) || hat === 1 || !!v.custom?.cap;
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
  // Pelos que ya traen su gorro
  function hatHair(style, z, { tone, shadow, mid, light, glint }) {
    const temples = both(() => p('M31 46Q58 38 46 88Q36 80 36 58Z', mid) + p('M36 48Q55 42 44 77Q38 66 36 48', tone));
    let atras = r(60, 42, 100, 69, 25, shadow), delante = temples;
    if (style === 14) {
      atras += p('M45 56Q110 26 175 56L168 66Q110 46 52 66Z', z.Visera);
      delante = both(() => p('M40 44Q66 52 64 74L56 70 58 90 48 82 45 96 38 80 34 60Z', mid) + p('M42 46Q60 54 58 70L50 66 49 82 42 72 38 56Z', tone)) +
        p('M60 54Q55 9 110 8T160 54Q110 40 60 54Z', z.Gorra) + p('M85 48Q86 24 110 24T135 48Z', shadow) + r(82, 40, 56, 8, 3, z.Visera) +
        stroke('M88 11Q72 26 70 47M132 11Q148 26 150 47M110 8V22', z.Visera, 1.5) + r(105, 4, 10, 6, 3, z.Gorra) +
        p('M88 34Q98 24 111 27Q126 23 133 36L137 58 127 52 124 65 114 54 107 67 101 54 92 64 91 52 81 58Z', tone) + p('M96 32L109 30 98 50ZM115 31L127 34 118 50Z', light);
    } else if (style === 15) {
      atras = both(() => circle(37, -1, 15, z.Gorro) + circle(37, -1, 8.5, z.Detalles)) + r(57, 42, 106, 84, 22, shadow);
      delante = both(() => p('M38 46Q60 52 57 92L55 150 48 134 42 148Q32 92 34 50Z', tone) + stroke('M44 58Q50 84 47 128', glint, 2) + p('M43 122L56 120 55 150 48 134 42 148Z', z.Puntas)) +
        p('M62 44H158L153 62 144 57 137 66 127 58 118 67 110 58 101 67 92 58 83 66 76 57 67 62Z', tone) + stroke('M80 50V58M102 50V60M124 50V60M142 50V57', light, 2.6) +
        both(() => p('M36 38H58L52 78Q47 86 43 78Z', z.Gorro) + stroke('M57 46L52 78Q47 86 43 78L38 50', z.Detalles, 3.4) + stroke('M48 84V94', z.Detalles, 2.4) + circle(48, 99, 6, z.Gorro)) +
        p('M59 50Q54 -7 110 -7T161 50Q110 38 59 50Z', z.Gorro) + stroke('M59 50Q110 38 161 50', z.Detalles, 5) +
        stroke('M88 20Q94 26 100 20M120 20Q126 26 132 20', z.Detalles, 2.6) + `<ellipse cx="110" cy="28" rx="12" ry="7.5" fill="${claro(z.Gorro, 0.45)}"/>` + p('M105 23H115L110 29Z', z.Detalles);
    } else if (style === 16) {
      atras = p('M58 50Q50 78 56 112Q78 122 110 118Q142 122 164 112Q170 78 162 50Z', shadow);
      delante = both(() => p('M36 44Q62 54 58 86Q58 104 46 116Q50 104 42 110Q30 84 34 48Z', tone) + stroke('M44 58Q52 78 46 100', glint, 2.4)) +
        p('M66 42H154L150 58 138 53 128 64 117 54 104 65 96 54 84 62 78 52Z', tone) + p('M84 46L106 47 90 57ZM114 47L138 47 122 57Z', light) +
        p('M70 36L79 -4Q110 -11 141 -4L150 36Z', z.Sombrero) + p('M79 -4Q110 -11 141 -4 110 4 79 -4Z', claro(z.Sombrero, 0.14)) + p('M72 26Q110 34 148 26L150 36Q110 44 70 36Z', z.Cinta) +
        p('M37 56Q50 36 70 35Q110 43 150 35Q170 36 183 56Q110 40 37 56Z', z.Sombrero) + stroke('M52 47Q110 38 168 47M45 52Q110 38 175 52', '#0002', 1.4) +
        circle(93, 12, 6, z.Cinta) + repeat(8, (i) => wrap(`rotate(${i * 45} 93 12)`, p('M90 6.5L93 1 96 6.5Z', z.Cinta))) + circle(93, 12, 3, z.Sombrero);
    } else if (style === 17) {
      atras += p('M104 10Q104 -28 134 -26Q166 -22 164 30Q163 60 171 78L159 72 156 90 147 70Q138 50 142 22Q142 0 118 12Z', tone) + stroke('M124 -14Q152 -18 151 30T158 70', light, 4) + p('M147 66L166 66 171 78 159 72 156 90Z', z.Puntas);
      delante += both(() => p('M38 48Q56 56 52 82L48 104 40 84Z', tone)) + p('M60 46Q57 9 110 8T160 46Z', tone) + stroke('M76 36Q84 18 106 11M98 34Q102 20 110 12M124 34Q120 20 114 12M145 36Q138 20 118 11', mid, 3) + r(98, 2, 24, 9, 4.5, z.Detalles) +
        p('M64 50H156L151 64 140 58 131 66 121 58 110 67 99 58 89 66 80 58 69 64Z', tone) + p('M84 54L98 54 89 62ZM122 54L136 54 129 62Z', light) +
        r(57, 31, 106, 16, 6, z.Visera) + stroke('M60 36H160M60 42H160', z.Detalles, 1.8) + p('M66 45Q110 40 154 45L165 60Q110 49 55 60Z', z.Visera) + stroke('M63 55Q110 45 157 55', z.Detalles, 1.4) +
        circle(110, 38, 9, z.Visera) + circle(110, 38, 7.2, z.Detalles) + p('M112 32L106 39H110L108 44 114 37H110Z', z.Visera);
    } else {
      // La trenza cae por delante del hombro
      delante += p('M36 45Q64 52 56 76Q50 90 60 100L49 98 44 106Q34 78 34 50Z', tone).replace(/^/, '<g transform="translate(110 0) scale(-1 1)">') + '</g>' + p('M146 48Q168 56 166 92L154 88Z', mid) +
        p('M64 44H156L154 62 143 55 134 62 124 53 116 60 105 53 96 63 88 54 76 65 72 56 64 66Z', tone) + p('M84 48L104 49 90 57ZM118 49L140 48 128 56Z', light) +
        repeat(8, (i) => circle(i % 2 ? 161 : 155, 88 + i * 9.4, 9.6 - i * 0.25, i % 2 ? mid : tone) + circle(i % 2 ? 158 : 157, 87 + i * 9.4, 4.6, light)) +
        p('M150 162H164L167 184 160 177 156 188 152 177 146 183Z', z.Puntas) + p('M157 161L142 152 143 171ZM157 161L172 152 171 171Z', z.Lazo) + circle(157, 161, 4.6, claro(z.Lazo, 0.16)) +
        wrap('rotate(-7 110 33)', r(63, 30, 94, 18, 7, z.Lazo) + p('M172 30C178 -4 108 -8 72 9Q32 34 88 37Q164 42 172 30', z.Boina) + stroke('M120 1L118 -7', z.Boina, 5) + p('M150 6Q126 -3 96 4Q124 3 150 6', claro(z.Boina, 0.25)));
    }
    return [atras, delante];
  }
  const layers = stack('hair').map(hairArt);
  const [nape, fringe] = [0,1].map(i=>layers.map((set,j)=>j?wrap('translate(5 -3)',set[i]):set[i]).join(''));
  const gear = zoneBack();
  // Cabello clásico: raya a un lado y flequillo peinado
  function pelado() {
    const z = zoneColors(v, 'hat2');
    return p('M62 84Q52 22 100 14Q168 6 160 84L151 86 148 52 133 44Q112 60 76 62L70 88Z', z.Pelo) + p('M133 42Q112 20 80 24Q110 30 124 47Z', z.Mechas) + stroke('M133 42Q108 56 78 58', z.Puntas, 2.4) + stroke('M133 41Q124 26 108 19', '#0003', 2);
  }
  // Los gorros hechos en Blender, con el color de cada parte
  function zoneCap(cap) {
    const z = zoneColors(v, 'cap' + cap);
    if (cap === 1)
      return p('M61 50Q57 12 110 10Q163 12 159 50Z', z.Copa) + stroke('M85 14Q73 28 73 48M135 14Q147 28 147 48', z.Costuras, 1.4) + r(105, 6, 10, 6, 3, z.Copa) +
        p('m112 17-9 13h6l-3 11 12-15h-7l4-9Z', z.Emblema) + p('M59 46Q110 36 161 46L169 60Q110 47 51 60Z', z.Visera) + stroke('M57 54Q110 42 163 54', z.Costuras, 1.2);
    if (cap === 2)
      return both(() => p('M10 38Q12 6 36 -16Q52 12 44 46Z', z.Orejas) + p('M19 35Q21 13 34 -2Q43 17 38 39Z', z.Interior) + p('M29 -8L42 -36 45 -4 37 0Z', z.Pinceles) + stroke('M25 35Q26 25 31 19M32 37Q32 28 36 23', z.Pelusa, 1.8));
    if (cap === 3)
      return stroke('M63 78Q57 17 110 17T157 78', z.Diadema, 11) + stroke('M66 58Q66 22 110 21T154 58', z.Luz, 2) + p('M84 21Q110 14 136 21L133 28Q110 22 87 28Z', z.Almohadillas) +
        both(() => stroke('M46 57V44', z.Metal, 9) + r(36, 58, 12, 38, 6, z.Almohadillas) + r(43, 56, 17, 42, 8, z.Copas) + r(56, 62, 6, 30, 3, z.Diadema) + stroke('M52 62V92', z.Metal, 2.4) + r(61, 71, 2, 12, 1, z.Luz));
    if (cap === 9)
      return p('M61 46Q58 6 92 -10Q128 -25 150 -8Q160 0 156 13L148 11Q149 2 138 2Q154 18 159 46Z', z.Gorro).replace('<path', '<path transform="translate(220 0) scale(-1 1)"') +
        wrap('translate(220 0) scale(-1 1)', p('M72 46Q69 17 97 -12Q104 -15 111 -16.5Q84 11 87 46ZM105 46Q103 14 125 -17Q133 -16 139 -13Q117 14 120 46ZM138 46Q137 24 128 7L138 2Q149 18 152 46Z', z.Rayas)) +
        circle(68, 21, 9.5, z.Cascabeles) + r(58, 19.6, 20, 3, 1.5, claro(z.Cascabeles, 0.4)) + stroke('M63 26Q68 28.5 73 26', wine, 1.8) +
        r(56, 40, 108, 17, 8, z.Vuelta) + repeat(6, (i) => p(`M${59 + i * 17} 44l8.5-20 8.5 20Z`, z.Vuelta) + circle(67.5 + i * 17, 23.5, 3.6, z.Cascabeles)) + stroke('M60 47L67.5 31 76 45 84.5 31 93 45 101.5 31 110 45 118.5 31 127 45 135.5 31 144 45 152.5 31 160 47', z.Rayas, 1.4);
    if (cap === 4)
      return wrap('rotate(-9 110 12)', `<ellipse cx="110" cy="12" rx="59" ry="15" fill="none" stroke="${z['Órbita']}" stroke-width="2.4"/>`) + `<ellipse cx="110" cy="13" rx="42" ry="11" fill="none" stroke="${z.Aro}" stroke-width="7.5"/><ellipse cx="110" cy="14" rx="42" ry="11" fill="none" stroke="${z.Luz}" stroke-width="2"/>` +
        circle(53, 17, 3.6, z.Lunas) + circle(92, 29, 3.2, z.Lunas) + circle(157, 14, 9.5, z.Planeta) + stroke('M148.5 11.5H165.5M148.5 16.5H165.5', z.Lunas, 2) + `<ellipse cx="157" cy="14" rx="15" ry="4" transform="rotate(-14 157 14)" fill="none" stroke="${z['Órbita']}" stroke-width="2"/>`;
    if (cap === 8)
      return stroke('M62 74Q54 25 110 25T158 74', z.Diadema, 9) + stroke('M64 70Q59 27 110 26.5T156 70', z.Cascabeles, 1.8) + both(() => p('M46 40Q64 26 84 38Q72 55 47 51Z', z.Orejas) + p('M51 43Q65 33 77 39Q69 49 52 48Z', z.Interior) +
        stroke('M30 26Q45 14 50 -3Q53 -16 46 -29', z.Astas, 7.5) + stroke('M50 -3Q62 -9 64 -27M36 21Q38 11 36 2', z.Astas, 6) + p('M36 27Q26 30 21 21Q31 15 36 27ZM36 29Q47 24 54 32Q45 40 36 29Z', z.Acebo) +
        circle(33, 23, 3, '#e8364f') + circle(39, 22, 3, '#e8364f') + circle(37, 32, 6.4, z.Cascabeles) + r(30.4, 31, 13.2, 2, 1, claro(z.Cascabeles, 0.4)) + stroke('M34.5 35.5H39.5', ink, 1.3));
    if (cap === 5)
      return p('M61 48Q59 9 110 9T159 48Z', z.Casco) + r(100, 9, 20, 36, 3, claro(z.Casco, 0.1)) + p('M71 30Q76 19 88 17L86 22Q78 25 76 33Z', z.Brillo) +
        r(55, 43, 110, 18, 7, z.Base) + repeat(7, (i) => p(`M${64 + i * 14} 58l6-12h6l-6 12Z`, z.Franjas)) + r(85, 4, 50, 9, 4, z.Base) + r(92, -8, 36, 14, 6, z['Botón']);
    if (cap === 6)
      return p('M64 50Q62 8 110 6T156 50Z', z.Gorro) + both(() => r(37, 12, 19, 46, 9, claro(z.Pelaje, 0.12))) + stroke('M65 13Q88 3 110 5Q132 3 155 13', z.Adornos, 2.5) + circle(110, -3, 13, z.Pelaje) +
        r(66, 29, 88, 27, 12, z.Pelaje) + repeat(8, (i) => circle(71 + i * 11.1, 55, 6.4, z.Pelaje)) + stroke('M110 34V54M101 39L119 49M101 49L119 39', z.Adornos, 2.6);
    if (cap === 7)
      return p('M59 44Q61 12 84 -9Q117 -33 151 -15Q179 3 177 34L161 38Q160 17 141 11Q153 27 155 44Z', z.Gorro) + p('M71 38Q74 10 99 -8Q87 11 88 36Z', claro(z.Gorro, 0.12)) + stroke('M141 11Q124 12 110 24', claro(z.Gorro, 0.2), 2) +
        repeat(6, (i) => circle(170 + 8 * Math.cos(i * 1.05), 40 + 8 * Math.sin(i * 1.05), 5.6, z['Pompón'])) + circle(170, 40, 8.5, claro(z['Pompón'], 0.4)) +
        r(56, 38, 108, 16, 8, z.Borde) + repeat(10, (i) => circle(61 + i * 10.9, 47 + (i % 2) * 2, 8.6, i % 2 ? claro(z.Borde, 0.45) : z.Borde)) +
        p('M84 43L76 45 74 40 67 41 69 35 63 31 70 29 72 25 79 31Z', z.Hojas) + p('M85 42L82 34 86 31 84 25 91 26 95 20 99 27 104 29 98 34 98 40Z', z.Hojas) + stroke('M84 42L69 31M86 41L95 27', claro(z.Hojas, 0.35), 1.2) +
        circle(80, 47, 5, z.Bayas) + circle(90, 47, 5, z.Bayas) + circle(85, 40, 5, z.Bayas) + circle(83.5, 38.5, 1.4, claro(z.Bayas, 0.6));
    if (cap === 10)
      return repeat(7, (i) => circle(110 + 8.5 * Math.cos(i * 0.9), -5 + 8.5 * Math.sin(i * 0.9), 5.6, z['Pompón'])) + circle(110, -5, 9, claro(z['Pompón'], 0.4)) +
        p('M61 45Q59 6 110 5T159 45Z', z.Gorro) +
        repeat(3, (i) => wrap(`translate(${80 + i * 30} ${i === 1 ? 22 : 25}) scale(${i === 1 ? 1 : 0.86})`, p('M-12 0L-9 0 -9 -3 -6 -3 -6 -6 -3 -6 -3 -9 3 -9 3 -6 6 -6 6 -3 9 -3 9 0 12 0 12 3 9 3 9 6 6 6 6 9 3 9 3 12 -3 12 -3 9 -6 9 -6 6 -9 6 -9 3 -12 3Z', z.Dibujo) + r(-5, -4, 10, 11, 1, z.Gorro) + r(-1.4, -3, 2.8, 9, 0, z.Copos) + r(-4.5, 0.1, 9, 2.8, 0, z.Copos))) +
        repeat(2, (i) => r(94 + i * 30, 12, 2.4, 7, 0, z.Copos) + r(91.7 + i * 30, 14.3, 7, 2.4, 0, z.Copos)) +
        r(55, 36, 110, 21, 8, z.Doblez) + repeat(15, (i) => r(61 + i * 6.9, 39, 2, 15, 1, claro(z.Doblez, 0.12))) +
        stroke('M110 36V56M101.3 41L118.7 51M101.3 51L118.7 41M106.5 38.5L110 42 113.5 38.5M106.5 53.5L110 50 113.5 53.5', z.Copos, 2.4) + circle(110, 46, 2.7, z.Dibujo);
    if (cap === 11)
      return repeat(7, (i) => stroke(`M${64 + i * 15.3} 38V${[8, 16, 5, 12, 5, 16, 8][i]}M${64 + i * 15.3} 26l6-7`, z.Coral, 5) + circle(64 + i * 15.3, [5, 13, 2, 9, 2, 13, 5][i], 4, z.Perlas) + circle(70 + i * 15.3, 18, 2.6, z.Perlas)) +
        r(58, 34, 104, 17, 5, z.Coral) + r(57, 32, 106, 4, 2, z.Oro) + r(57, 49, 106, 4, 2, z.Oro) + both(() => p('M26 34l5 8-5 8-5-8Z', z.Gemas) + p('M41 36l4 6-4 6-4-6Z', z.Perlas)) +
        p('M92 47Q88 24 110 20Q132 24 128 47L110 52Z', z.Conchas) + stroke('M110 48V24M107 48L98 29M113 48L122 29', claro(z.Conchas, 0.4), 1.6) + circle(110, 46, 5, z.Perlas);
    if (cap === 12)
      return wrap('rotate(8 110 33)', r(63, 30, 94, 19, 7, z.Cinta) + p('M48 30C42 -4 112 -8 148 9Q188 34 132 37Q56 42 48 30', z.Boina) + stroke('M100 1L102 -7', z.Boina, 5) +
        circle(140, 29, 10, z.Insignia) + circle(140, 29, 7.6, z.Cinta) + p('M140 22L142 27 147 27 143 31 144 36 140 33 136 36 137 31 133 27 138 27Z', z.Estrella));
    if (cap === 13)
      return p('M62 40L86 0 104 -26 134 -30 124 -16 146 12 158 40Z', z.Sombrero) + p('M66 25Q110 34 153 25L158 41H62Z', z.Cinta) + stroke('M67 25Q110 34 152 25', z.Oro, 2.4) +
        p('M36 45Q105 33 184 45Q182 57 110 54T36 45Z', z.Sombrero) + stroke('M36 46Q46 53 110 55T184 46', z.Oro, 2.6) + p('M114 24A9 9 0 1 0 117 38A8 8 0 0 1 114 24Z', z.Oro) +
        p('M133 2l2 5 5 2-5 2-2 5-2-5-5-2 5-2ZM98 -2l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6Z', z.Estrellas);
    if (cap === 14) {
      const alas = ['M47 -16Q50 -42 66 -40Q76 -29 64 -15Q56 -9 47 -13Z', 'M43 -15Q32 -38 21 -32Q15 -19 29 -11Q38 -7 43 -12Z', 'M46 -12Q61 -11 62 -1Q61 7 55 11Q48 3 46 -8Z', 'M43 -11Q31 -8 30 1Q33 8 39 10Q44 2 45 -7Z'];
      return stroke('M62 74Q54 25 110 25T158 74', z.Diadema, 9) + stroke('M64 70Q59 29 110 28.5T156 70', z.Muelles, 1.8) +
        both(() => stroke('M33 28L41 25 33 21 42 18 35 14 44 11 37 8 45 4 41 1', z.Muelles, 2.6) + repeat(5, (i) => circle(34 + 5 * Math.cos(i * 1.257), 30 + 5 * Math.sin(i * 1.257), 3.6, z.Manchas)) + circle(34, 30, 3, z.Muelles) +
          alas.map((d) => p(d, z.Alas) + stroke(d, z.Bordes, 3.2)).join('') + circle(60, -28, 3.6, z.Manchas) + circle(27, -24, 3.2, z.Manchas) + circle(54, -20, 2.4, z.Manchas) + circle(35, -16, 2, z.Manchas) + circle(54, -3, 2.6, z.Manchas) + circle(37, -1, 2.2, z.Manchas) +
          stroke('M45 -20V4M45 -20Q46 -32 53 -34M45 -20Q43 -31 37 -33', z.Bordes, 3.4) + circle(45, -21, 4, z.Bordes) + circle(53, -34, 2.2, z.Muelles) + circle(37, -33, 2.2, z.Muelles));
    }
    if (cap === 15)
      return p('M65 32Q66 12 54 0Q40 -18 57 -28Q66 -42 85 -36Q101 -47 118 -37Q138 -46 151 -33Q174 -30 169 -9Q167 3 157 8Q153 18 155 32Z', z.Tela) +
        stroke('M84 30Q84 6 73 -12M103 30Q105 4 98 -20M121 30Q122 6 130 -18M140 30Q141 14 152 -2', oscuro(z.Tela, 0.14), 2.4) +
        r(59, 28, 102, 23, 5, z.Banda) + stroke('M61 30.5H159M61 48.5H159', z.Filos, 2.8) + circle(91, 39.5, 12.5, z.Filos) + circle(91, 39.5, 9.8, z.Tela) +
        p('M83.5 38.5Q83.5 31.5 91 31.5T98.5 38.5Z', z.Pan) + r(82.5, 38, 17, 2.4, 1.2, z.Banda) + r(83.5, 40, 15, 3, 1.2, z.Carne) + p('M84 43H98Q97.5 47 94 47H88Q84.5 47 84 43Z', z.Pan);
    return '';
  }
  function capArt(cap) {
    if (cap) return zoneCap(cap);
    return hat === 1 ? crownArt() : hat === 2 ? pelado() : '';
  }
  const headwear = stack('cap').map((index, j) => {
    const lift = j * ([2, 3, 8, 14].includes(index) ? 5 : 14);
    const scale = 1 + j * 0.037;
    return wrap(`translate(110 ${44-lift}) scale(${scale}) translate(-110 -44)`, capArt(index));
  }).join('');
  const glasses = g ? frames(g, zoneColors(v, 'glasses' + g)) : '';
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
  const cuff = zone && { 1: zone['Elásticos'], 2: zone.Filos, 3: zone.Camisa, 4: zone.Paneles, 5: zone.Filos, 6: zone.Cuadros, 7: zone.Ribetes, 9: zone.Franja, 10: zone.Olas, 11: zone.Vivos, 12: zone.Ribetes, 13: zone.Llamas, 14: zone.Ribetes, 15: zone.Rayas, 16: zone['Canesú'], 17: zone.Vivos }[jacket];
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
            : pants === 5
              ? p('M-1 186H41L50 216H-1Z', pantalon.Falda) +
                repeat(5, (j) => stroke(`M${3 + j * 8.6} 188L${3 + j * 10.6} 215`, pantalon.Cuadros, 2.6) + stroke(`M${5 + j * 8.6} 188L${5.4 + j * 10.6} 215`, pantalon['Líneas'], 0.8)) +
                r(-1, 203, 48, 4, 0, pantalon.Cuadros) + r(-1, 204.4, 48, 1.2, 0, pantalon['Líneas']) +
                r(-2, 236, 43, 24, 5, pantalon.Calentadores) + r(-2, 239, 43, 3, 1, pantalon.Falda) + stroke('M0 246H39M0 253H39', '#00000022', 1.4)
              : pants === 6
                ? r(7, 214, 24, 25, 3, pantalon.Rodilleras) + repeat(4, (j) => r(9, 217 + j * 5.5, 20, 2.4, 1, claro(pantalon.Rodilleras, 0.2))) +
                  stroke('M8 196L16 203', pantalon.Metal, 1.8) + stroke('M12 192Q30 212 42 196', pantalon.Metal, 2) +
                  repeat(2, (j) => r(-1, 243 + j * 7, 41, 4, 1, pantalon.Correas) + r(25, 241.5 + j * 7, 8, 7, 1, pantalon.Metal))
                : pants === 7
                  ? repeat(40, (j) => ((j % 5) + Math.floor(j / 5)) % 2 ? '' : r((j % 5) * 7.8, 188 + Math.floor(j / 5) * 7.8, 7.8, 7.8, 0, pantalon.Cuadros)) +
                    r(0, 187, 40, 6, 1, pantalon.Cinturilla) + r(-1, 247, 42, 12, 3, pantalon.Vuelta) + stroke('M0 250H40', pantalon.Cuadros, 1)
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
        
        '<g transform="translate(0 -8)">' +
        (glasses || (face === 3 ? frames(2, { Montura: ink, Patillas: ink, Cristal: '#423e63', Brillo: white }) : '')) +
        '</g>' +
        fringe +
        headwear
      }</g>`;
  const vara = hat === 3 ? zoneColors(v, 'hat3') : null;
  const staff = vara ? wrap('translate(39 0)', p('M-3 78L3 78 2 128 3.4 190 2 262H-2L-3.4 200-2 140Z', vara.Madera) + r(-3, 258, 6, 10, 2, vara.Oro) + r(-3.6, 160, 7.2, 34, 2, vara.Cuero) + p('M0 32L7 48 4.4 66 0 72-4.4 66-7 48Z', vara.Cristal) + p('M0 32L7 48 0 50ZM0 50L4.4 66 0 72Z', claro(vara.Cristal, 0.35)) + stroke('M-3 41L-1.6 38', vara.Brillo, 1.6) +
    stroke('M-1 78Q-15 66 -10 52T-13 36M1 78Q15 66 10 52T13 36', vara.Madera, 4) + r(-5, 74, 10, 6, 2, vara.Oro)) : '';
  // Los dedos se cierran por delante de la vara
  const dedos = vara ? repeat(3, (i) => r(28, 168 + i * 6, 19, 6.6, 3, i % 2 ? handColor(-1) : claro(handColor(-1), 0.08))) : '';
  const tirantes = [1, 3, 5, 8].includes(back) ? zoneColors(v, 'back' + back) : null;
  const straps = tirantes ? both(() => stroke('M29 110V158Q29 172 41 180', back === 1 ? tirantes.Cuerpo : tirantes.Correas, back === 1 ? 7 : 9) + r(23, back === 1 || back > 4 ? 128 : 150, 12, 6, 2, tirantes[{ 1: 'Metal', 3: 'Cierres', 5: 'Broches', 8: 'Ejes' }[back]])) : '';
  const standalone = {
    cap: [cap === 8 ? '21 -65 178 178' : cap >= 7 ? '42 -47 140 140' : '46 -11 128 124', headwear],
    back: [back === 5 ? '39 69 142 142' : back === 6 ? '8 40 204 204' : '1 28 218 218', gear],
    glasses: ['48 18 124 124', glasses],
    jacket: ['9 49 202 202', arms + torso],
    pants: ['51 169 118 118', legs],
    hat: hat === 3 ? ['-83 27 244 244', staff] : null,
  }[part];
  const cola = v.waist === 3 ? zoneColors(v, 'waist3') : null;
  const tail = cola ? p('M122 182Q136 226 172 226Q206 224 209 194Q210 170 199 156Q196 184 180 194Q158 204 144 176Z', cola.Cola) + p('M209 194Q210 170 199 156Q197 172 189 186L196 188 198 198 204 196 205 206Q208 201 209 194Z', cola.Punta) : '';
  const pivot = crop ? 84 : 270;
  function framing() {
    const caps = stack('cap'), hairs = stack('hair'), lift = (caps.length - 1) * 17;
    const wide = caps.some(i=>[8,13,14].includes(i)) || hairs.some(i=>[4,7,11,12,16,18].includes(i));
    const tall = caps.some(i=>i>=7) || lift || hairs.some(i=>[5,9,11,12,15,17].includes(i));
    if (!crop) {
      const side = Math.max(124, (back === 2 || back >= 6 ? 113 : 101) * width / 100);
      const top = Math.min(-6, pivot + (15 - lift - pivot) * height / 100 - 12);
      return [110 - side, top, 2 * side, 288 - top].join(' ');
    }
    const scale = 0.6;
    const reach = wide ? 88 : cap === 7 ? 76 : 68;
    const radius = Math.ceil(Math.max((reach + (caps.length - 1) * 4) * width / 100, (tall ? (caps.some((i) => i > 13) ? 106 : 95) + lift / 2 : hat === 1 ? 84 : 72) * height / 100) * scale);
    const center = pivot - (tall ? (caps.some((i) => i > 13) ? 26 : 20) + lift / 2 : hat === 1 ? 15 : 5) * scale * height / 100;
    return [110 - radius, center - radius, 2 * radius, 2 * radius].join(' ');
  }
  const view = standalone?.[0] || framing();
  const transform = `translate(110 ${pivot}) scale(${width / 100} ${height / 100}) translate(-110 ${-pivot})`;
  return `<svg class="character" role="img" aria-label="${tr`Personaje Clásico R${rig}`}" xmlns="http://www.w3.org/2000/svg" viewBox="${view}">
  <defs><linearGradient id="${id}" x2=".35" y2="1"><stop stop-color="#fff" stop-opacity=".26"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#170932" stop-opacity=".19"/></linearGradient></defs>
  ${standalone ? standalone[1] : `<g transform="${transform}"><ellipse cx="110" cy="${270}" rx="74" ry="11" fill="#110e29" opacity=".29"/>${tail}${legs}<g data-torso>${gear}${arms}${torso}${straps}${neckwear()}${bag()}${belt()}<g data-head>${head}</g>${pet()}${staff}${dedos}</g></g>`}</svg>`;
}

import { tr } from './idioma.js?v=1';
export const sceneLabels = {
  rome: tr`Órbita`,
  marea: tr`Marea`,
  noche: tr`Noche`,
  ambar: tr`Atardecer`,
  bosque: tr`Bosque`,
  galaxia: tr`Galaxia`,
  neon: tr`Ciudad neón`,
  dunas: tr`Dunas`,
  coral: tr`Arrecife`,
  cerezos: tr`Cerezos`,
  polar: tr`Luz polar`,
  pradera: tr`Pradera`,
  volcan: tr`Caldera`,
  puerto: tr`El faro`,
};

// Fondos rasterizados al publicarse. El orden de sceneLabels también identifica
// los fondos guardados en el vestidor y debe conservarse.
export function landscape(id) {
  const scene = typeof id === 'string' && Object.hasOwn(sceneLabels, id) ? id : 'rome';
  return './paisajes/' + scene + '.webp';
}

const pigments = {
  rome: '20184d 6240b8 b968ee ffbdc6 fff5cb',
  marea: '07334a 0b76b2 16b6d1 4de3c9 ffe69a',
  noche: '0b163b 22396e 5586bc c0eaff ffa94c',
  ambar: '30132f 922e4a e85344 ffbe65 fff8b0',
  bosque: '052a3a 0c5251 269467 91edcb fff3b1',
  galaxia: '191043 7038df e9379b ff9dc8 66f9ff',
  neon: '151236 442e87 dc3987 ff9268 ffeda3',
  dunas: '31213a 165165 c95449 f8a04a fce5a0',
  coral: '071838 123a75 128ca6 78f3ec ff8671',
  cerezos: '3c1e48 923959 ec5083 ff9bb3 fffad4',
  polar: '061c38 164166 297b94 43ffae ffbb5b',
  pradera: '145750 36b3ed 8ec447 ffd375 fffcf6',
  volcan: '1b1027 5a1533 b6252b ff511b ffda1f',
  puerto: '211638 464571 9b567a f49474 ffe7a5',
};
export const sceneColors = id => pigments[id].split(' ').map(color => '#' + color);

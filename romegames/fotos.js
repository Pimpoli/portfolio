// Fotos de las piezas con los colores que lleva puestos. Las de siempre ya vienen hechas en objetos/
import { baseLook, resolve, hairColors } from './appearance.js?v=23';
import { zonas, zoneColors } from './zonas.js?v=14';

// Desde donde se mira cada pieza: giro e inclinacion, igual que en las fotos de siempre
const Poses = {
  hair: [-0.42, 0.14], hair9: [-1.2, 0.2], hair12: [-0.95, 0.18], hair14: [-0.5, 0.1], hair15: [-0.36, 0.08], hair17: [-0.72, 0.12], hair18: [-0.3, 0.1],
  jacket: [-0.28, 0.17],
  pants: [-0.42, 0.12],
  shoulder: [-0.27, 0.14],
  front: [-0.3, 0.08], front2: [-0.3, 0.1],
  neck: [-0.3, 0.16], neck2: [-0.2, 0.2], neck3: [-0.3, 0.22],
  waist: [2.55, 0.14], waist1: [-0.28, 0.2], waist2: [-0.28, 0.2],
  cap: [-0.42, 0.16], cap2: [-0.3, 0.1], cap3: [-0.62, 0.14], cap7: [0.16, 0.12], cap9: [-0.3, 0.12], cap13: [-0.42, 0.12], cap4: [0.25, 0.4], cap8: [-0.26, 0.1],
  hat: [-0.42, 0.14], hat3: [-0.42, 0.14, -0.72],
  glasses: [-0.5, 0.14], glasses7: [-0.3, 0.1],
  back: [2.72, 0.14], back2: [3, 0.1], back6: [2.95, 0.1], back7: [2.9, 0.1], back9: [3, 0.1], back4: [3.0, 0.08], back5: [2.72, 0.2], back8: [2.86, 0.12],
};
const Lado = 256;
const hechas = new Map();
let fila = Promise.resolve(),
  estudio,
  apaga;

const pieza = (sku) => /^([a-z]+)(\d+)$/.exec(sku);
function colores(v, sku) {
  if (!zonas[sku]) return v.tints[sku];
  return Object.values(zoneColors(resolve(v), sku, hairColors[v.hairColor])).join();
}
async function montar() {
  const [T, { figure }, { fetchPieces }] = await Promise.all([import('./three-core.js?v=2'), import('./figure.js?v=25'), import('./piezas.js?v=14')]);
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.setSize(Lado, Lado);
  const scene = new T.Scene();
  scene.add(new T.HemisphereLight('#fffaff', '#9d9fc7', 1.75));
  for (const [color, fuerza, x, y, z] of [['#fff5e9', 2.2, -4, 7, 6], ['#b7dbff', 0.9, 4, 2, 3]]) {
    const luz = new T.DirectionalLight(color, fuerza);
    luz.position.set(x, y, z);
    scene.add(luz);
  }
  return { T, figure, fetchPieces, renderer, scene };
}
async function retratar(sku, v) {
  const [, slot, n] = pieza(sku);
  const look = resolve({
    ...baseLook,
    hat: 0,
    mark: 3,
    hair: 0,
    suit: v.suit,
    legs: v.legs,
    accent: v.accent,
    hairColor: v.hairColor,
    tints: v.tints,
    [slot]: +n,
  });
  estudio ??= montar();
  const { T, figure, fetchPieces, renderer, scene } = await estudio;
  await fetchPieces(look);
  const modelo = figure();
  modelo.update(look);
  // Los brazos un poco abiertos para que se vea la chaqueta
  if (slot === 'jacket')
    modelo.arms.forEach((brazo, i) => {
      brazo.rotation.z = (i ? 1 : -1) * 0.205;
      brazo.position.x *= 0.976;
      brazo.position.y += 0.019;
    });
  const [giro, cabeceo, tumba = 0] = Poses[sku] || Poses[slot];
  const base = new T.Group();
  base.rotation.set(cabeceo, giro, tumba, 'ZXY');
  base.add(modelo.player);
  scene.add(base);
  base.updateWorldMatrix(true, true);
  const caja = new T.Box3();
  const manga = ![5, 6, 8, 10, 15].includes(look.jacket);
  modelo.player.traverse((o) => {
    if (!o.isMesh) return;
    const capa = o.userData.layer;
    o.visible =
      slot === 'jacket'
        ? capa === 'details' || (capa === 'sleeves' && (!o.name || (manga && /(Upper|Lower)Arm$/.test(o.name))))
        : capa === slot || (sku === 'pants5' && /(Upper|Lower)Leg$/.test(o.name));
    if (o.visible) caja.expandByObject(o, true);
  });
  if (caja.isEmpty()) throw Error('No se ve la pieza');
  const medio = caja.getCenter(new T.Vector3()),
    talla = caja.getSize(new T.Vector3()),
    m = Math.max(talla.x, talla.y) * 0.54;
  const camara = new T.OrthographicCamera(medio.x - m, medio.x + m, medio.y + m, medio.y - m, 0.1, 60);
  camara.position.z = medio.z + 30;
  renderer.render(scene, camara);
  const foto = renderer.domElement.toDataURL('image/webp', 0.9);
  scene.remove(base);
  modelo.dispose();
  return foto;
}
// Se suelta el lienzo cuando lleva un rato sin usarse
function apagar() {
  clearTimeout(apaga);
  apaga = setTimeout(async () => {
    const viejo = await estudio;
    estudio = null;
    viejo?.renderer.dispose();
    viejo?.renderer.forceContextLoss();
  }, 20000);
}

// siempre: la foto sale con los colores de verdad aunque no haya cambiado ninguno
export function enColor(html, sku, v, siempre = false) {
  const cambiada = Object.keys(v.tints || {}).some((k) => k.split(':')[0] === sku);
  if (!Poses[pieza(sku)?.[1]] || !(cambiada || (siempre && zonas[sku]))) return html;
  const clave = sku + ' ' + colores(v, sku);
  const lista = hechas.get(clave);
  return lista ? html.replace(/src="[^"]*"/, `src="${lista}"`) : html.replace('<img ', `<img data-foto="${clave}" `);
}
export function sacarFotos(root, v) {
  const faltan = new Set([...root.querySelectorAll('img[data-foto]')].map((x) => x.dataset.foto));
  for (const clave of faltan) {
    const sku = clave.split(' ')[0];
    fila = fila
      .then(async () => {
        const suyas = () => [...root.querySelectorAll('img[data-foto]')].filter((x) => x.dataset.foto === clave);
        if (!suyas().length) return;
        if (!hechas.has(clave)) {
          if (hechas.size > 150) hechas.delete(hechas.keys().next().value);
          hechas.set(clave, await retratar(sku, v));
        }
        for (const img of suyas()) {
          img.src = hechas.get(clave);
          delete img.dataset.foto;
        }
        apagar();
      })
      // Sin 3D se queda la foto de siempre
      .catch(() => {});
  }
}

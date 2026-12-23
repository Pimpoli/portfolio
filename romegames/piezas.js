import * as T from './three-core.js?v=2';
import { grain } from './hebras.js?v=1';
import { wornPieces } from './zonas.js?v=14';

// Mallas de Blender: un trozo por hueso, con su sombra por vértice y un tramo de índices por zona.
// Solo se bajan las que alguien lleva puestas o está mirando.
const done = new Map(),
  asked = new Map();
export const piece = (sku) => done.get(sku);

function read(bytes) {
  const dv = new DataView(bytes);
  if (dv.getUint32(0, true) !== 0x315a5052) throw Error('Pieza dañada');
  const size = dv.getUint32(4, true);
  const { trozos } = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 8, size)));
  return trozos.map((t) => {
    let at = 8 + size + t.desde;
    const take = (Type, n) => {
      const list = new Type(bytes.slice(at, at + n * Type.BYTES_PER_ELEMENT));
      at += n * Type.BYTES_PER_ELEMENT;
      return list;
    };
    const q = take(Uint16Array, t.n * 3),
      i = take(Uint16Array, t.i),
      n = take(Int8Array, t.n * 3),
      s = take(Uint8Array, t.n);
    // Los pelos nuevos traen además el sitio de cada vértice en su mechón
    const u = t.hebras && take(Uint16Array, t.n),
      w = t.hebras && take(Uint8Array, t.n),
      h = u && Float32Array.from({ length: t.n * 2 }, (_, k) => (k % 2 ? w[k >> 1] / 255 : u[k >> 1] / 1000));
    const v = Float32Array.from(q, (x, k) => t.min[k % 3] + (x / 65535) * (t.max[k % 3] - t.min[k % 3]));
    return { hueso: t.hueso, libre: t.libre === 1 ? [0.36, 0.17] : t.libre, zonas: t.zonas, v, i, n, s, h };
  });
}
async function load(sku) {
  const url = new URL(`./piezas/${sku}.rpz?v=2`, import.meta.url);
  // El horno del servidor las lee del disco
  if (url.protocol === 'file:') {
    const { readFile } = await import('node:fs/promises');
    url.search = '';
    return read(new Uint8Array(await readFile(url)).buffer);
  }
  const res = await fetch(url);
  if (!res.ok) throw Error('Pieza no disponible');
  return read(await res.arrayBuffer());
}
export function fetchPieces(v) {
  return Promise.all(
    [...wornPieces(v), ...(v.hat === 3 ? ['mano1'] : [])].map((sku) => {
      if (done.has(sku)) return;
      if (!asked.has(sku))
        asked.set(
          sku,
          load(sku)
            .then((parts) => done.set(sku, parts))
            .finally(() => asked.delete(sku)),
        );
      return asked.get(sku);
    }),
  );
}

// Caja de cada hueso [x, y mínimo, y máximo, z]. Las piezas se modelan sobre el R15 clásico.
const master = {
  UpperTorso: [0.972, 0.4, 2.098, 0.492],
  LowerTorso: [0.996, 0, 0.4, 0.502],
  UpperArm: [0.501, -1.04, 0.202, 0.486],
  LowerArm: [0.486, -0.834, 0.284, 0.501],
  UpperLeg: [0.496, -1.153, 0.21, 0.486],
  LowerLeg: [0.481, -1.064, 0.237, 0.486],
  Foot: [0.504, -0.262, 0.05, 0.501],
};
const bodies = {
  15: master,
  // En R6 el brazo y la pierna son un solo bloque: los dos trozos cuelgan de él
  6: {
    UpperTorso: [1, 0.381, 2, 0.5],
    LowerTorso: [1, -0.149, 0.381, 0.5],
    UpperArm: [0.512, -0.699, 0.5, 0.502],
    LowerArm: [0.512, -1.247, -0.168, 0.502],
    UpperLeg: [0.5, -1.053, 0.192, 0.5],
    LowerLeg: [0.5, -1.812, -0.624, 0.5],
    Foot: [0.5, -2, -1.717, 0.5],
  },
};
// Lo que sobresale una prenda por delante y por detrás, en casillas de 0,05: el pelo largo cae por encima
const Lado = 45,
  casilla = (x, y) => Math.max(0, Math.min(Lado - 1, Math.round((x + 1.1) / 0.05))) + Lado * Math.max(0, Math.min(Lado - 1, Math.round(y / 0.05)));
const bultos = new Map();
export function bulto(sku) {
  const parts = piece(sku);
  if (!parts || bultos.has(sku)) return bultos.get(sku);
  let mapa = [new Float32Array(Lado * Lado), new Float32Array(Lado * Lado)];
  for (const { hueso, v, i } of parts) {
    if (hueso !== 'UpperTorso') continue;
    for (let k = 0; k < i.length; k += 3)
      for (let a = 0; a <= 8; a++)
        for (let b = 0; b <= 8 - a; b++) {
          const [x, y, z] = [0, 1, 2].map((c) => (v[i[k] * 3 + c] * a + v[i[k + 1] * 3 + c] * b + v[i[k + 2] * 3 + c] * (8 - a - b)) / 8);
          const at = casilla(x, y),
            m = mapa[z < 0 ? 0 : 1];
          m[at] = Math.max(m[at], Math.abs(z));
        }
  }
  // Los bordes se suavizan para que ningún mechón dé un salto
  for (let paso = 0; paso < 6; paso++)
    mapa = mapa.map((m) => m.map((h, k) => Math.max(h, ...[-1, 1, -Lado, Lado].map((d) => (m[k + d] || 0) - 0.05))));
  bultos.set(sku, mapa);
  return mapa;
}
// Lo que la ropa separa del pecho algo que va delante, entre dos alturas
export function frente(sku, abajo, arriba) {
  const m = bulto(sku)?.[1];
  if (!m) return 0;
  let suma = 0, n = 0;
  for (let y = abajo; y <= arriba; y += 0.05) for (let x = -0.3; x <= 0.3; x += 0.05) (suma += m[casilla(x, y)]), n++;
  return Math.max(0, suma / n - master.UpperTorso[3]);
}
// Lo que abulta una prenda a la altura del cinturon: a los lados, delante y detras
const cinturas = new Map();
export function cintura(sku) {
  if (cinturas.has(sku)) return cinturas.get(sku);
  const parts = piece(sku), out = [0, 0, 0];
  if (!parts) return out;
  const [x, , , z] = master.LowerTorso;
  for (const { hueso, v } of parts)
    if (/Torso$/.test(hueso))
      for (let k = 0; k < v.length; k += 3)
        if (v[k + 1] > 0.09 && v[k + 1] < 0.33) {
          out[0] = Math.max(out[0], Math.abs(v[k]) - x);
          out[1] = Math.max(out[1], v[k + 2] - z);
          out[2] = Math.max(out[2], -v[k + 2] - z);
        }
  cinturas.set(sku, out);
  return out;
}
// Lo que sube el hombro de una prenda por donde pasa una correa
export function hombro(sku) {
  let alto = master.UpperTorso[2];
  for (const { hueso, v } of piece(sku) || [])
    if (hueso === 'UpperTorso') for (let k = 0; k < v.length; k += 3) if (Math.abs(v[k] - 0.8) < 0.08 && Math.abs(v[k + 2]) < 0.4) alto = Math.max(alto, v[k + 1]);
  return alto - master.UpperTorso[2];
}
// Lo que sube la manga de una prenda, para que el muñequito no se hunda en ella
export function manga(sku) {
  let alto = master.UpperArm[2];
  for (const { hueso, v } of piece(sku) || [])
    if (hueso === 'LeftUpperArm') for (let k = 0; k < v.length; k += 3) if (Math.abs(v[k]) < 0.42 && Math.abs(v[k + 2]) < 0.38) alto = Math.max(alto, v[k + 1]);
  return Math.max(0, alto - 0.01 - master.UpperArm[2]);
}
// Lo que sube un pelo justo por donde pasa la diadema de unos auriculares
export function copete(sku) {
  let alto = 0;
  for (const { hueso, v } of piece(sku) || [])
    if (hueso === 'Head') for (let k = 0; k < v.length; k += 3) if (Math.abs(v[k]) < 0.35 && Math.abs(v[k + 2]) < 0.11) alto = Math.max(alto, v[k + 1]);
  return alto;
}
// Pasa un trozo del cuerpo maestro al que toca. tucked aplasta el pelo bajo un gorro o los bolsillos bajo un abrigo largo.
// La corona es abierta y deja ver la coronilla
export function shape(part, side, rig, tucked, debajo) {
  const v = part.v.slice(),
    n = Float32Array.from(part.n, (x) => x / 127),
    bone = part.hueso.replace(/^(Left|Right)/, '');
  const from = master[bone],
    to = bodies[rig][bone];
  const mirror = side < 0 && part.hueso.startsWith('Left');
  for (let k = 0; k < v.length; k += 3) {
    if (from) {
      // Lo de la espalda se separa cuando debajo hay ropa gruesa
      if (tucked > 0) {
        v[k + 1] += Math.max(0, Math.min(1, (v[k + 1] - 1.9) / 0.15)) * tucked * 0.8;
        // Las correas de delante siguen el relieve de la prenda
        const sale = v[k + 2] > 0.42 && debajo ? Math.max(...[-0.1, 0, 0.1].flatMap((x) => [-0.1, 0, 0.1].map((y) => debajo[1][casilla(v[k] + x, v[k + 1] + y)]))) - from[3] + 0.01 : 0;
        v[k + 2] += Math.max(-1, Math.min(1, v[k + 2] / 0.42)) * Math.max(tucked, sale);
      } else if (tucked === 'corta') {
        // En R6 la pierna no dobla: falda mas corta y con mas fondo abajo
        const abajo = Math.max(0, Math.min(1, (0.1 - v[k + 1]) / 0.25));
        v[k] *= 1 + 0.02 * abajo;
        v[k + 1] = 0.39 - (0.39 - v[k + 1]) * 0.8;
        v[k + 2] *= 1 + 0.11 * abajo;
      } else if (tucked === 'falda') {
        // Bajo un abrigo largo la falda no abre
        for (const [c, m] of [[k, from[0]], [k + 2, from[3]]]) if (Math.abs(v[c]) > m) v[c] = Math.sign(v[c]) * (m + (Math.abs(v[c]) - m) * 0.25);
      } else if (tucked === 'bolso' || tucked === 'camara') {
        // La correa sigue la ropa de debajo y lo que cuelga se separa entero
        const z = v[k + 2],
          m = debajo[z < 0 ? 0 : 1],
          suelto = Math.max(0, Math.min(1, (z - 0.58) / 0.04)),
          sale = Math.max(0, m[casilla(v[k], v[k + 1])] - from[3]);
        const [x0, x1, y0, y1] = tucked === 'bolso' ? [-0.75, 0, 0.5, 1.2] : [-0.5, 0.51, 0.7, 1.55];
        let entero = 0;
        if (suelto) for (let x = x0; x < x1; x += 0.15) for (let y = y0; y < y1; y += 0.1) entero = Math.max(entero, m[casilla(x, y)] - from[3]);
        // Por detrás la correa de la cámara se mete bajo el cuello de la prenda
        if (tucked === 'camara' && z < -0.2) v[k + 2] = -0.2 + (z + 0.2) * 0.55;
        else if (Math.abs(z) > 0.45) v[k + 2] += Math.sign(z) * (sale + (entero - sale) * suelto);
        v[k + 1] += debajo.hombro * Math.max(0, Math.min(1, (v[k + 1] - 1.9) / 0.18));
      } else if (Array.isArray(tucked)) {
        // El cinturon va por encima de la ropa, sin estirar lo que cuelga de el
        const cerca = (a, b) => Math.max(0, Math.min(1, (Math.abs(a) - b) / 0.2));
        v[k] += Math.sign(v[k]) * tucked[0] * cerca(v[k], 0.76);
        v[k + 2] += v[k + 2] > 0 ? tucked[1] * cerca(v[k + 2], 0.28) : -tucked[2] * cerca(v[k + 2], 0.28);
      } else if (tucked && Math.abs(v[k]) > 0.56) v[k] = Math.sign(v[k]) * (0.56 + (Math.abs(v[k]) - 0.56) * 0.32);
      v[k] *= to[0] / from[0];
      v[k + 1] = to[1] + ((v[k + 1] - from[1]) * (to[2] - to[1])) / (from[2] - from[1]);
      v[k + 2] *= to[3] / from[3];
      if (mirror) {
        v[k] *= -1;
        n[k] *= -1;
      }
    } else if (bone === 'Head') {
      const r = Math.hypot(v[k], v[k + 2]);
      if (tucked === 'diadema') {
        // El pelo es más redondo que la cabeza
        const y = v[k + 1] - 0.72,
          f = y > 0 ? 1 - 0.1 * ((2 * v[k] * y) / (v[k] ** 2 + y ** 2)) ** 2 : 1;
        v[k] *= f;
        v[k + 1] = 0.72 + y * f;
      } else if (tucked && part.libre) {
        v[k + 1] -= part.libre[0];
        v[k + 2] -= part.libre[1];
      } else if (tucked && v[k + 1] > 0.72) {
        const f = Math.min(1, (v[k + 1] - 0.72) / 0.2),
          max = 0.625 + (1 - f) * 0.32;
        if (r > max) {
          // Se aprieta sin que dos mechones acaben en el mismo sitio, que parpadea. Ya dentro del gorro da igual
          const sobra = tucked === 'corona' ? 0.055 : 0.055 * Math.max(0, Math.min(1, (1 - v[k + 1]) / 0.1)),
            x = (max + sobra * (1 - Math.exp((max - r) / 0.09))) / r;
          v[k] *= x;
          v[k + 2] *= x;
        }
        // Dentro de la corona baja sin quedar todo en un mismo plano, que parpadea
        v[k + 1] = tucked === 'corona' ? Math.min(v[k + 1], 1.18 + (v[k + 1] - 1.18) * 0.38) : Math.min(v[k + 1], 1.225);
      }
      if (debajo && v[k + 1] < 0.7) {
        const z = Math.abs(v[k + 2]),
          hay = debajo[v[k + 2] < 0 ? 0 : 1][casilla(v[k], v[k + 1] + 2.042)],
          sale = hay + 0.02 + (z - 0.4) * 0.7 - z;
        if (hay && z > 0.4 && sale > 0) v[k + 2] += Math.sign(v[k + 2]) * sale * Math.min(1, (0.7 - v[k + 1]) / 0.35);
      }
    }
  }
  const color = new Float32Array(v.length);
  for (let k = 0; k < color.length; k++) color[k] = part.s[(k / 3) | 0] / 255;
  // Las zonas comparten los vértices y cada una dibuja su tramo
  const shared = Object.entries({ position: v, normal: n, color, ...(part.h && { hebra: part.h, hilo: grain(v, part.i, part.h) }) }).map(([k, list]) => [k, new T.Float32BufferAttribute(list, k === 'hebra' ? 2 : 3)]);
  return part.zonas.map(([, , start, count]) => {
    const g = new T.BufferGeometry();
    for (const [k, list] of shared) g.setAttribute(k, list);
    const index = part.i.slice(start, start + count);
    if (mirror) for (let k = 0; k < index.length; k += 3) [index[k + 1], index[k + 2]] = [index[k + 2], index[k + 1]];
    g.setIndex(Array.from(index));
    return g;
  });
}
// El muñequito va sentado en el hombro: sube con el brazo cuando este se levanta
export const perch = { 15: [1.36, 2.05, 0.06, 0.95], 6: [1.4, 2, 0.06, 0.95] };
// Altura a la que un rayo que cae en (x, z) toca la caja de un hueso
function boxTop([half, low, high, deep], bone, x, z) {
  bone.from.set(x, 9, z).applyMatrix4(bone.inside);
  const { from, way } = bone;
  let near = -Infinity,
    far = Infinity;
  for (const [p, d, a, b] of [[from.x, way.x, -half, half], [from.y, way.y, low, high], [from.z, way.z, -deep, deep]]) {
    if (Math.abs(d) < 1e-6) {
      if (p < a || p > b) return -Infinity;
      continue;
    }
    near = Math.max(near, Math.min((a - p) / d, (b - p) / d));
    far = Math.min(far, Math.max((a - p) / d, (b - p) / d));
  }
  return near > far ? -Infinity : 9 - near;
}
// Lo más alto del brazo bajo el muñequito. Lo que queda a los lados cuenta menos, para que suba y baje sin saltos
export function armTop(size, arm, elbow, x, z) {
  const { UpperArm: up, LowerArm: low } = bodies[size];
  const bone = (matrix) => {
    const inside = matrix.clone().invert();
    return { inside, from: arm.position.clone(), way: arm.position.clone().set(0, -1, 0).transformDirection(inside) };
  };
  arm.updateMatrix();
  if (elbow) elbow.updateMatrix();
  const bones = elbow
    ? [[up, bone(arm.matrix)], [[low[0], low[1] - 0.33, low[2], low[3]], bone(arm.matrix.clone().multiply(elbow.matrix))]]
    : [[[low[0], low[1] - 0.25, up[2], low[3]], bone(arm.matrix)]];
  let y = -Infinity;
  for (let k = -7; k <= 7; k++)
    for (const [box, b] of bones) y = Math.max(y, boxTop(box, b, x + k * 0.1, z) - 0.3 * Math.max(0, Math.abs(k) - 2));
  return y;
}

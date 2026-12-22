import * as T from './three-core.js?v=2';
import { wornPieces } from './zonas.js?v=1';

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
    const v = Float32Array.from(q, (x, k) => t.min[k % 3] + (x / 65535) * (t.max[k % 3] - t.min[k % 3]));
    return { hueso: t.hueso, libre: !!t.libre, zonas: t.zonas, v, i, n, s };
  });
}
async function load(sku) {
  const url = new URL(`./piezas/${sku}.rpz?v=1`, import.meta.url);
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
    wornPieces(v).map((sku) => {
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
  '0:15': master,
  // En R6 el brazo y la pierna son un solo bloque: los dos trozos cuelgan de él
  '0:6': {
    UpperTorso: [1, 0.381, 2, 0.5],
    LowerTorso: [1, -0.149, 0.381, 0.5],
    UpperArm: [0.512, -0.699, 0.5, 0.502],
    LowerArm: [0.512, -1.247, -0.168, 0.502],
    UpperLeg: [0.5, -1.053, 0.192, 0.5],
    LowerLeg: [0.5, -1.812, -0.624, 0.5],
    Foot: [0.5, -2, -1.717, 0.5],
  },
  '1:15': {
    UpperTorso: [0.595, 0.225, 1.18, 0.36],
    LowerTorso: [0.595, -0.16, 0.225, 0.36],
    UpperArm: [0.23, -0.464, 0.208, 0.317],
    LowerArm: [0.2225, -0.338, 0.088, 0.2945],
    UpperLeg: [0.2875, -0.581, 0.081, 0.303],
    LowerLeg: [0.274, -0.456, 0.108, 0.3],
    Foot: [0.313, -0.365, 0.163, 0.44],
  },
  '1:6': {
    UpperTorso: [0.595, 0.225, 1.18, 0.36],
    LowerTorso: [0.595, -0.16, 0.225, 0.36],
    UpperArm: [0.28, -0.591, 0.215, 0.3175],
    LowerArm: [0.28, -0.96, -0.235, 0.3175],
    UpperLeg: [0.3, -0.73, 0.133, 0.314],
    LowerLeg: [0.3, -1.256, -0.433, 0.314],
    Foot: [0.313, -1.386, -1.189, 0.44],
  },
};
// Radio de la cabeza ROME, un rectángulo de esquinas redondas, en la dirección (x, z)
function squareHead(x, z) {
  const r = 0.31,
    a = 0.702 - r,
    b = 0.6 - r;
  let near = 0,
    far = 1;
  for (let k = 0; k < 14; k++) {
    const m = (near + far) / 2;
    if (Math.hypot(Math.max(0, Math.abs(x) * m - a), Math.max(0, Math.abs(z) * m - b)) < r) near = m;
    else far = m;
  }
  return near;
}
// La cabeza ROME de R6 tiene las esquinas más vivas: el pelo guarda la misma distancia que en R15
const headBox = [0.702, 0.63, 0.6];
function edge(p, r) {
  const q = p.map((x, k) => Math.abs(x) - headBox[k] + r),
    out = q.map((x) => Math.max(0, x)),
    long = Math.hypot(...out);
  return { d: long + Math.min(0, Math.max(...q)) - r, n: long ? out.map((x, k) => (Math.sign(p[k]) * x) / long) : [0, 0, 0] };
}
// Pasa un trozo del cuerpo maestro al que toca. tucked aplasta el pelo que queda bajo un gorro
export function shape(part, side, style, rig, tucked) {
  const v = part.v.slice(),
    n = Float32Array.from(part.n, (x) => x / 127),
    bone = part.hueso.replace(/^(Left|Right)/, '');
  const from = master[bone],
    to = bodies[style + ':' + rig][bone];
  const mirror = side < 0 && part.hueso.startsWith('Left');
  for (let k = 0; k < v.length; k += 3) {
    if (from) {
      v[k] *= to[0] / from[0];
      v[k + 1] = to[1] + ((v[k + 1] - from[1]) * (to[2] - to[1])) / (from[2] - from[1]);
      v[k + 2] *= to[3] / from[3];
      if (mirror) {
        v[k] *= -1;
        n[k] *= -1;
      }
    } else if (bone === 'Head') {
      let r = Math.hypot(v[k], v[k + 2]);
      if (tucked && part.libre) {
        v[k + 1] -= 0.36;
        v[k + 2] -= 0.17;
      } else if (tucked && v[k + 1] > 0.72) {
        const f = Math.min(1, (v[k + 1] - 0.72) / 0.2),
          max = 0.625 + (1 - f) * 0.32;
        if (r > max) {
          v[k] *= max / r;
          v[k + 2] *= max / r;
          r = max;
        }
        v[k + 1] = Math.min(v[k + 1], 1.225);
      }
      if (style === 1 && r > 0.001) {
        const x = v[k] / r,
          z = v[k + 2] / r,
          grow = (squareHead(x, z) - 0.6) * Math.min(1, r / 0.6);
        v[k] += x * grow;
        v[k + 2] += z * grow;
        v[k + 1] += 0.03 * Math.max(0, Math.min(1, v[k + 1] / 1.2));
        if (rig === 6) {
          const p = [v[k], v[k + 1] - 0.632, v[k + 2]],
            round = edge(p, 0.31);
          for (let j = 0; j < 2; j++) {
            const more = Math.max(0, round.d - edge(p, 0.136).d);
            for (let a = 0; a < 3; a++) p[a] += round.n[a] * more;
          }
          v[k] = p[0];
          v[k + 1] = p[1] + 0.632;
          v[k + 2] = p[2];
        }
      }
    }
  }
  const color = new Float32Array(v.length);
  for (let k = 0; k < color.length; k++) color[k] = part.s[(k / 3) | 0] / 255;
  // Las zonas comparten los vértices y cada una dibuja su tramo
  const shared = Object.entries({ position: v, normal: n, color }).map(([k, list]) => [k, new T.Float32BufferAttribute(list, 3)]);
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
export const perch = { '0:15': [1.36, 2.05, 0.06, 0.95], '0:6': [1.4, 2, 0.06, 0.95], '1:15': [0.86, 1.18, 0.05, 0.66], '1:6': [0.92, 1.18, 0.05, 0.66] };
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

// Cada pieza sale de una serie de secciones transversales. El visor y Godot
// consumen los mismos vértices, colores y normales en el espacio local de la cabeza o el torso.
import { hairColors } from './appearance.js?v=8';

const tau = 2 * Math.PI,
  frost = '#fff7ec',
  gold = '#ffba36',
  red = '#e82746',
  wine = '#a91234',
  pine = '#0d7057',
  mint = '#32ca8b';
function tint(color, factor) {
  return (
    '#' +
    color
      .slice(1)
      .match(/../g)
      .map((hex) => {
        const c = parseInt(hex, 16);
        return Math.round(factor < 0 ? c * (1 + factor) : c + (255 - c) * factor)
          .toString(16)
          .padStart(2, '0');
      })
      .join('')
  );
}
const round = (x) => Math.round(x * 10000) / 10000;
export function builder() {
  const batches = new Map();
  // Filas [x,y,z,radio,profundidad]. Una potencia menor redondea un perfil rectangular.
  function sweep(color, rows, sides = 12, power = 1, level = false) {
    if (!batches.has(color)) batches.set(color, { color, center: [0, 0, 0], v: [], i: [], n: [] });
    const { v, i } = batches.get(color);
    const start = v.length / 3;
    const signed = (x) => Math.sign(x) * Math.pow(Math.abs(x), power);
    rows.forEach(([x, y, z, r, d = r], j) => {
      const a = rows[Math.max(j - 1, 0)],
        b = rows[Math.min(j + 1, rows.length - 1)];
      const angle = level ? 0 : Math.atan2(a[0] - b[0], b[1] - a[1]);
      const c = Math.cos(angle),
        s = Math.sin(angle);
      for (let k = 0; k < sides; k++) {
        const t = (tau * k) / sides,
          offset = signed(Math.cos(t)) * r;
        v.push(round(x + offset * c), round(y + offset * s), round(z + signed(Math.sin(t)) * d));
        if (!j) continue;
        const prev = start + (j - 1) * sides,
          u = prev + k,
          w = prev + ((k + 1) % sides);
        i.push(u, u + sides, w, w, u + sides, w + sides);
      }
    });
    const end = start + (rows.length - 1) * sides;
    for (let k = 1; k < sides - 1; k++) i.push(start, start + k, start + k + 1, end, end + k + 1, end + k);
  }
  function oval(color, x, y, z, w, h = w, d = w, n = 12, pow = 1) {
    const rows = [],
      steps = Math.max(5, Math.ceil(n / 2));
    for (let k = 0; k <= steps; k++) {
      const t = (k / steps - 0.5) * Math.PI,
        a = Math.sin(t),
        b = Math.max(0.006, Math.cos(t) ** pow);
      rows.push([x, y + Math.sign(a) * Math.abs(a) ** pow * h, z, b * w, b * d]);
    }
    sweep(color, rows, n, pow, true);
  }
  const cord = (color, points, r, n = 10) =>
    sweep(
      color,
      points.map(([x, y, z]) => [x, y, z, r]),
      n,
    );
  function finish() {
    for (const { v, i, n } of batches.values()) {
      // Normales ponderadas por área para conservar la silueta suave sin mapas de textura.
      n.length = v.length;
      n.fill(0);
      for (let j = 0; j < i.length; j += 3) {
        const a = 3 * i[j],
          b = 3 * i[j + 1],
          c = 3 * i[j + 2];
        const x = v[b] - v[a],
          y = v[b + 1] - v[a + 1],
          z = v[b + 2] - v[a + 2],
          u = v[c] - v[a],
          w = v[c + 1] - v[a + 1],
          t = v[c + 2] - v[a + 2];
        for (const k of [a, b, c]) {
          n[k] += y * t - z * w;
          n[k + 1] += z * u - x * t;
          n[k + 2] += x * w - y * u;
        }
      }
      for (let k = 0; k < n.length; k += 3) {
        const size = Math.hypot(n[k], n[k + 1], n[k + 2]);
        if (!size) n[k + 1] = 1;
        else for (let j = k; j < k + 3; j++) n[j] = round(n[j] / size);
      }
    }
    return [...batches.values()];
  }
  return { sweep, oval, cord, finish };
}

export function haircut({ sweep, oval }, v) {
  const style = v.hair;
  if (!style) return;
  const color = v.hairTint || hairColors[v.hairColor] || hairColors[1],
    deep = tint(color, -0.25),
    mid = tint(color, -0.09),
    glint = tint(color, 0.115),
    bright = tint(color, 0.24);
  const tucked = [1, 5, 6, 7, 9, 10].includes(v.cap) || v.hat === 1 || !!v.custom?.cap;
  const band = v.cap === 8 || v.cap === 3 || v.cap === 2;
  const x = v.style === 1 ? 0.71 : 0.593;
  const long = style === 3 || style === 8,
    side = [-1, 1];
  const brim = tucked ? 1.05 : band ? 1.34 : 1.43;
  // Casquete, nuca y mechones laterales. El corte se adapta al volumen del tocado.
  const w = x + 0.09,
    depth = v.style === 1 ? 0.56 : 0.83;
  if (!tucked) oval(mid, 0, 1.077, -0.045, w, brim - 1.01, 0.704, 24, depth);
  oval(deep, 0, 0.759, -0.427, w - 0.069, 0.552, 0.265, 20, 0.68);
  for (let k = -3; k <= 3; k++) {
    const d = Math.abs(k) / 3,
      px = (k * (w - 0.16)) / 3,
      pz = -0.64 + 0.26 * d * d;
    sweep(
      k % 2 ? mid : color,
      [
        [px * 0.82, brim - 0.14, pz + 0.18, 0.145, 0.14],
        [px, 0.98, pz + 0.02, 0.17, 0.148],
        [px, 0.64, pz, 0.159, 0.13],
        [px * 1.01, long ? 0.18 : 0.365, pz - 0.007, 0.134, 0.119],
        [px * 1.05, long ? -0.065 - 0.063 * (k % 2) : 0.25 + 0.043 * (k % 2), pz - 0.03, 0.018, 0.024],
      ],
      10,
    );
  }
  for (const s of side) {
    const b = (x - 0.013) * s;
    oval(mid, b, 0.811, 0, 0.13, 0.423, v.style === 1 ? 0.55 : 0.395, 14, 0.68);
    const z = v.style === 1 ? 0.469 : 0.35;
    sweep(
      color,
      [
        [b * 0.83, brim - 0.13, z - 0.09, 0.169, 0.19],
        [b, 0.955, z, 0.146, 0.205],
        [b * 1.02, 0.72, z + 0.031, 0.092, 0.132],
        [b * 0.99, 0.493, z + 0.049, 0.011, 0.033],
      ],
      12,
    );
  }
  // El borde del flequillo sigue la curvatura del cráneo, por encima de las cejas.
  function bang(start, end, bottom, width, col = color, peak = 1.36) {
    const z = (a) => (v.style === 1 ? 0.615 - 0.14 * a * a : Math.sqrt(Math.max(0.073, 0.42 - a * a)));
    const root = tucked ? 1.105 : Math.min(peak, brim + 0.02),
      m = start * 0.4 + end * 0.6;
    const r = Math.min(width, (root - bottom) * 0.64);
    sweep(
      col,
      [
        [start, root, z(start) - 0.17, r * 0.72, 0.103],
        [start * 0.69 + end * 0.31, root * 0.67 + bottom * 0.33, z(m) - 0.028, r, 0.147],
        [m, root * 0.32 + bottom * 0.68, z(m) + 0.017, r * 0.78, 0.099],
        [end, bottom, z(end) + 0.028, 0.007, 0.008],
      ],
      12,
    );
  }
  if (style === 1) {
    for (let k = 0; k < 5; k++)
      bang(
        -0.255 + 0.183 * k,
        -0.54 + 0.212 * k,
        0.836 + 0.026 * (k % 2) + 0.02 * k,
        0.175,
        k % 2 ? color : glint,
        1.28 + 0.056 * k,
      );
    if (!tucked) bang(-0.06, 0.54, 1.05, 0.225, color, 1.54);
  } else if (style === 2) {
    // Rizos en dos filas de distinta altura y volumen.
    for (let k = 0; k < 12; k++) {
      const a = (tau * k) / 12;
      oval(
        k % 3 ? color : glint,
        (w - 0.034) * Math.sin(a),
        (tucked ? 0.916 : 1.103) + 0.036 * (k % 2),
        0.58 * Math.cos(a),
        tucked ? 0.142 : 0.219,
        tucked ? 0.107 : 0.237,
        0.17,
        12,
      );
    }
    if (!tucked) {
      for (let k = 0; k < 8; k++)
        oval(
          k % 2 ? mid : color,
          0.435 * Math.sin((tau * k) / 8),
          brim - 0.118,
          0.403 * Math.cos((tau * k) / 8),
          0.251,
          0.232,
          0.25,
        );
      oval(glint, -0.03, brim - 0.01, 0, 0.356, 0.19, 0.335);
    }
    for (const s of side) oval(mid, s * (w - 0.04), 0.774, 0.005, 0.171, 0.185, 0.22);
  } else if (style === 5) {
    for (let k = -2; k <= 2; k++) {
      bang(k * 0.169, k * 0.214 + 0.05, 0.85 + 0.035 * (k % 2), 0.15, k % 2 ? color : mid);
      if (!tucked)
        for (const f of [-1, 1]) {
          const delta = Math.abs(k) * 0.089 + (band ? 0.12 : 0);
          sweep(
            k % 2 ? glint : color,
            [
              [k * 0.191, 1.13, 0.245 * f, 0.226, 0.26],
              [k * 0.229, 1.374 - delta, 0.29 * f, 0.187, 0.195],
              [k * 0.258 + 0.086, 1.548 - delta, 0.161 * f, 0.112, 0.146],
              [k * 0.315 + 0.15, 1.762 - delta, 0.036 * f, 0.006, 0.007],
            ],
            10,
          );
        }
    }
  } else {
    for (const s of side) {
      const q = style === 8 ? 0.136 : 0;
      bang(q + s * 0.09, s * 0.431, style === 3 ? 0.883 : 0.857, 0.204, s === 1 ? glint : color);
      bang(q + s * 0.274, s * 0.57, 0.785, 0.168, mid);
      const bx = (w - 0.038) * s;
      if (long) {
        const slice = style === 8 ? 0.13 : 0.031;
        for (let j = 0; j < 3; j++) {
          const z = 0.34 - 0.285 * j;
          sweep(
            [color, glint, mid][j],
            [
              [bx * 0.91, 1.09, z, 0.119, 0.15],
              [bx, 0.8, z, 0.17, 0.208],
              [bx + s * slice, 0.57, z + 0.04, 0.162, 0.207],
              [bx + 0.03 * s, 0.297, z, 0.154, 0.2],
              [bx + s * slice, 0.126, z + 0.02, 0.11, 0.151],
              [bx + s * (slice + 0.09), 0.058 + 0.03 * j, z, 0.013, 0.022],
            ],
            12,
          );
        }
        sweep(
          bright,
          [
            [bx, 0.869, 0.555, 0.009],
            [bx + s * slice, 0.57, 0.574, 0.022],
            [bx + 0.039 * s, 0.336, 0.539, 0.008],
          ],
          8,
        );
      }
      if (style === 4 || style === 7) {
        const buns = style === 7,
          y = tucked ? 0.75 : buns ? 1.347 : 1.076,
          z = -0.32;
        const tx = s * (w + (tucked ? 0.092 : 0.07));
        oval(v.accent, tx * 0.88, y, z, 0.145, 0.14, 0.195);
        if (buns) {
          oval(color, tx * 1.128, y + 0.018, z, 0.305, 0.33, 0.336, 18);
          oval(glint, tx * 1.174, y + 0.058, z + 0.113, 0.248, 0.25, 0.226, 14);
          oval(mid, tx * 1.225, y + 0.078, z + 0.182, 0.181, 0.164, 0.174);
        } else {
          for (let j = -1; j <= 1; j++) {
            const a = tx + s * (0.15 + j * 0.091);
            sweep(
              j === 1 ? mid : j ? glint : color,
              [
                [tx, y, z, 0.085],
                [a, y - 0.082, z + j * 0.103, 0.178, 0.145],
                [a + 0.064 * s, y * 0.66, z + j * 0.15, 0.145, 0.159],
                [a + 0.014 * s, 0.294, z + j * 0.17, 0.12, 0.132],
                [a + 0.12 * s, 0.089 + 0.06 * j, z + j * 0.153, 0.017, 0.021],
              ],
              12,
            );
          }
        }
        oval(v.accent, tx * 0.992, y - 0.061, z + 0.244, 0.091, 0.078, 0.061);
      }
      if (style === 6) {
        const xb = s * (w + 0.007);
        for (let i = 0; i < 6; i++) {
          const y = 0.807 - i * 0.132,
            a = i % 2 ? 1 : -1;
          oval(i % 2 ? mid : color, xb + s * a * 0.031, y, 0.33 + 0.031 * i, 0.139, 0.148, 0.142);
          oval(i % 2 ? color : glint, xb - s * a * 0.047, y - 0.023, 0.403 + 0.035 * i, 0.099, 0.1, 0.085);
        }
        oval(v.accent, xb, 0.042, 0.523, 0.119, 0.066, 0.116);
        sweep(
          color,
          [
            [xb, 0.042, 0.52, 0.051],
            [xb, -0.055, 0.54, 0.108],
            [xb + s * 0.04, -0.158, 0.52, 0.046],
          ],
          10,
        );
      }
    }
    if (style === 8) bang(0.22, -0.215, 0.834, 0.213, glint, 1.49);
  }
}
export function holidayHead(b, v) {
  // Dejar pasar el flequillo y las cejas por debajo de las vueltas de lana.
  const lift = [7, 9, 10].includes(v.cap) ? (v.hair ? 0.145 : 0.086) : 0;
  const up = (rows) => rows.map(([x, y, ...tail]) => [x, y + lift, ...tail]);
  const sweep = (c, rows, ...args) => b.sweep(c, up(rows), ...args);
  const cord = (c, rows, ...args) => b.cord(c, up(rows), ...args);
  const oval = (c, x, y, ...args) => b.oval(c, x, y + lift, ...args);
  const w = (v.style === 1 ? 0.789 : 0.718) + (v.hair ? 0.059 : 0),
    d = v.hair ? 0.782 : 0.701;
  const profile = v.style === 1 ? 0.59 : 0.9;
  const cuff = (c, y, h) => oval(c, 0, y, 0, w + 0.045, h, d + 0.033, 24, 0.48);
  if (v.cap === 7) {
    // Gorro de paño doblado con pompón y dos hojas de acebo.
    sweep(
      red,
      [
        [0, 1.03, 0, w, d],
        [0, 1.23, 0, w - 0.027, d - 0.031],
        [0.035, 1.477, 0, w * 0.82, d * 0.773],
        [0.153, 1.675, -0.019, w * 0.57, d * 0.49],
        [0.394, 1.759, -0.023, 0.239, 0.262],
        [0.633, 1.698, 0.014, 0.184, 0.187],
        [0.794, 1.544, 0.076, 0.133, 0.14],
        [0.89, 1.31, 0.13, 0.042, 0.051],
      ],
      24,
      profile,
    );
    cuff(frost, 1.073, 0.149);
    for (let j = 0; j < 24; j++) {
      const a = (tau * j) / 24,
        cos = Math.cos(a),
        sin = Math.sin(a);
      oval(
        j % 3 ? '#fff9ee' : '#ffe8d5',
        (w - 0.034) * Math.sign(cos) * Math.abs(cos) ** 0.5,
        1.05,
        (d - 0.038) * Math.sign(sin) * Math.abs(sin) ** 0.5,
        0.13,
        0.133,
        0.119,
        10,
      );
    }
    oval(frost, 0.9, 1.218, 0.18, 0.204, 0.207, 0.204, 18);
    for (let j = 0; j < 7; j++)
      oval(frost, 0.9 + 0.148 * Math.sin((j * tau) / 7), 1.207 + 0.143 * Math.cos((j * tau) / 7), 0.239, 0.083);
    const z = d + 0.037;
    sweep(
      pine,
      [
        [-0.388, 1.134, z, 0.027],
        [-0.531, 1.184, z, 0.081, 0.04],
        [-0.692, 1.282, z, 0.007],
      ],
      10,
    );
    sweep(
      mint,
      [
        [-0.397, 1.126, z, 0.018],
        [-0.427, 1.273, z, 0.072, 0.034],
        [-0.364, 1.395, z - 0.051, 0.007],
      ],
      10,
    );
    for (const [x, y] of [
      [-0.464, 1.13],
      [-0.363, 1.171],
      [-0.361, 1.071],
    ])
      oval(red, x, y, z + 0.058, 0.065);
    oval(gold, -0.435, 1.071, z + 0.134, 0.032);
  }
  if (v.cap === 8) {
    cord(
      wine,
      [
        [-w, 0.788, 0],
        [-w, 1.074, 0],
        [-w * 0.7, 1.316, 0],
        [0, 1.442, 0],
        [w * 0.7, 1.316, 0],
        [w, 1.074, 0],
        [w, 0.788, 0],
      ],
      0.067,
    );
    for (const s of [-1, 1]) {
      const horn = '#9e5132',
        tip = '#e29753';
      const branch = (points, r, col = horn) => {
        const path = points.map(([x, y]) => [s * x, y, 0]);
        cord(col, path, r);
        oval(col, ...path.at(-1), r);
      };
      branch(
        [
          [0.492, 1.205],
          [0.678, 1.446],
          [0.909, 1.574],
          [0.99, 1.766],
          [0.991, 1.909],
        ],
        0.081,
      );
      branch(
        [
          [0.865, 1.543],
          [1.123, 1.541],
          [1.213, 1.672],
        ],
        0.065,
        tip,
      );
      branch(
        [
          [0.675, 1.437],
          [0.648, 1.661],
          [0.704, 1.775],
        ],
        0.065,
        tip,
      );
      sweep(
        '#bd7347',
        [
          [s * 0.587, 1.045, 0, 0.031],
          [s * 0.878, 1.148, 0, 0.166, 0.113],
          [s * 1.103, 1.301, 0, 0.018],
        ],
        14,
      );
      sweep(
        '#ffa68c',
        [
          [s * 0.69, 1.081, 0.079, 0.018],
          [s * 0.867, 1.138, 0.1, 0.08, 0.027],
          [s * 1.018, 1.245, 0.064, 0.013],
        ],
        10,
      );
      oval(pine, s * 0.587, 1.274, 0.111, 0.176, 0.067, 0.098);
      oval(gold, s * 0.594, 1.206, 0.18, 0.113);
      oval(wine, s * 0.594, 1.155, 0.279, 0.021);
    }
  }
  if (v.cap === 9) {
    const rows = [
      [0, 1.01, 0, w, d],
      [0, 1.278, 0, w - 0.019, d - 0.02],
      [-0.02, 1.409, 0, 0.64, 0.641],
      [-0.087, 1.534, 0, 0.572, 0.525],
      [-0.185, 1.663, 0, 0.443, 0.421],
      [-0.324, 1.79, 0, 0.321, 0.289],
      [-0.508, 1.865, 0, 0.195, 0.179],
      [-0.658, 1.852, 0, 0.115, 0.101],
      [-0.798, 1.739, 0, 0.024, 0.03],
    ];
    // Secciones orientadas independientes para que las franjas no dejen juntas al doblarse.
    sweep(
      pine,
      [
        ...rows.slice(0, 6),
        [-0.39, 1.882, 0, 0.226, 0.2],
        [-0.461, 1.913, 0, 0.109, 0.117],
        [-0.491, 1.925, 0, 0.016, 0.02],
      ],
      24,
      profile,
      true,
    );
    sweep(
      pine,
      [
        [-0.383, 1.758, 0, 0.144, 0.159],
        [-0.54, 1.788, 0, 0.135, 0.135],
        [-0.679, 1.775, 0, 0.093, 0.107],
        [-0.797, 1.71, 0, 0.055, 0.061],
      ],
      20,
      profile,
    );
    for (const j of [2, 4])
      sweep(
        mint,
        rows.slice(j, j + 2).map(([x, y, z, a, b]) => [x, y, z, a + 0.033, b + 0.033]),
        24,
        profile,
        true,
      );
    cuff(red, 1.043, 0.135);
    for (let k = -2; k <= 2; k++) {
      const x = 0.286 * k,
        z = d + 0.018 - 0.248 * x * x;
      sweep(
        wine,
        [
          [x, 1.087, z, 0.146, 0.051],
          [x, 1.241, z - 0.019, 0.082, 0.044],
          [x, 1.304, z - 0.025, 0.006, 0.011],
        ],
        10,
      );
      oval(gold, x, 1.294, z, 0.036);
    }
    oval(gold, -0.814, 1.664, 0, 0.16, 0.156, 0.158);
    oval('#ffe391', -0.811, 1.652, 0.006, 0.177, 0.032, 0.173);
    oval(wine, -0.814, 1.595, 0.145, 0.028, 0.042, 0.014);
  }
  if (v.cap === 10) {
    const azure = '#3862c8',
      ice = '#94e7ff',
      blue = '#233d93';
    oval(azure, 0, 1.15, 0, w, 0.483, d, 24, 0.71);
    cuff(blue, 1.073, 0.161);
    for (let j = -5; j <= 5; j++) {
      const x = j * 0.132,
        z = d - 0.04 - 0.29 * x * x;
      sweep(
        j % 2 ? ice : frost,
        [
          [x, 1.335, z, 0.008],
          [x, 1.395, z - 0.027, 0.06, 0.031],
          [x, 1.454, z - 0.078, 0.009],
        ],
        8,
      );
    }
    oval(ice, 0, 1.722, 0, 0.186);
    oval(frost, -0.028, 1.735, 0.037, 0.167);
    for (let j = -7; j <= 7; j++) {
      const x = j * 0.1;
      if (Math.abs(j) < 2) continue;
      oval(azure, x, 1.066, d + 0.027 - 0.105 * x * x, 0.021, 0.115, 0.022, 8, 0.54);
    }
    for (let j = 0; j < 3; j++) {
      const u = 0.132 * Math.cos((tau * j) / 6),
        t = 0.132 * Math.sin((tau * j) / 6);
      cord(
        frost,
        [
          [-u, 1.073 - t, d + 0.065],
          [u, 1.073 + t, d + 0.065],
        ],
        0.021,
        8,
      );
    }
    oval(ice, 0, 1.073, d + 0.086, 0.042);
  }
  if (v.glasses === 4) starGlasses(b, v.style === 0);
}
function starGlasses({ cord, oval }, classic) {
  for (const s of [-1, 1]) {
    const shape = [];
    for (let j = 0; j < 10; j++) {
      const r = j % 2 ? 0.161 : 0.281,
        a = (tau * j) / 10;
      shape.push([
        (classic ? 0.283 : 0.328) * s + r * Math.sin(a),
        (classic ? 0.66 : 0.605) + r * Math.cos(a),
        0.754,
      ]);
    }
    for (let i = 0; i < 10; i++) {
      cord(gold, [shape[i], shape[(i + 1) % 10]], 0.032, 8);
      oval(i % 2 ? gold : '#ffde6e', ...shape[i], 0.034, 0.034, 0.034, 8);
    }
    cord(red, [shape[s === 1 ? 2 : 8], [s * (classic ? 0.605 : 0.673), 0.65, 0.744]], 0.031);
    oval(red, s * (classic ? 0.605 : 0.673), 0.65, 0.341, 0.035, 0.045, 0.413, 10, 0.6);
  }
  cord(
    wine,
    [
      [classic ? -0.126 : -0.172, classic ? 0.7 : 0.65, 0.748],
      [0, classic ? 0.728 : 0.677, 0.748],
      [classic ? 0.126 : 0.172, classic ? 0.7 : 0.65, 0.748],
    ],
    0.031,
  );
}
export function holidayBack({ oval, sweep, cord }, type) {
  if (type === 5) {
    oval(pine, 0, 0.621, -0.658, 0.628, 0.634, 0.307, 20, 0.24);
    oval(mint, 0, 1.087, -0.661, 0.662, 0.131, 0.327, 20, 0.27);
    for (const s of [-1, 1]) {
      oval(red, s * 0.431, 0.661, -0.021, 0.073, 0.594, 0.419, 12, 0.4);
      oval(gold, s * 0.431, 0.485, 0.386, 0.075, 0.092, 0.031, 10, 0.42);
      sweep(
        red,
        [
          [0, 1.176, -0.69, 0.06, 0.12],
          [s * 0.187, 1.339, -0.69, 0.109, 0.16],
          [s * 0.389, 1.363, -0.69, 0.091, 0.148],
          [s * 0.481, 1.276, -0.69, 0.078, 0.133],
          [s * 0.379, 1.193, -0.69, 0.072, 0.14],
          [s * 0.086, 1.211, -0.69, 0.042, 0.084],
        ],
        12,
      );
    }
    oval(wine, 0, 0.579, -0.661, 0.646, 0.106, 0.314, 16, 0.26);
    oval(red, 0, 0.604, -0.676, 0.112, 0.652, 0.323, 16, 0.24);
    oval(gold, 0, 1.268, -0.689, 0.134, 0.115, 0.175);
    for (const s of [-1, 1])
      for (const y of [0.248, 0.843]) oval(gold, 0.391 * s, y, -0.967, 0.045, 0.046, 0.022, 8);
  }
  if (type === 6) {
    for (const s of [-1, 1]) {
      const z = -0.518 + 0.079 * s,
        path = [];
      for (let k = 0; k <= 13; k++) path.push([s * (-0.715 + 0.111 * k), -0.083 + 0.121 * k, z]);
      for (let k = 1; k <= 14; k++) {
        const t = -0.742 + (k * 3.48) / 14;
        path.push([s * (0.915 + 0.25 * Math.sin(t)), 1.292 + 0.25 * Math.cos(t), z]);
      }
      cord(frost, path, 0.083);
      for (let j = 0; j < path.length - 1; j += j < 13 ? 2 : 3)
        cord(red, path.slice(j, j + (j < 13 ? 2 : 3)), 0.087);
      oval(red, ...path[0], 0.085);
      oval(red, ...path.at(-1), 0.085);
      oval(pine, s * 0.157, 0.651, -0.732, 0.176, 0.154, 0.079, 12, 0.55);
    }
    oval(gold, 0, 0.648, -0.798, 0.111);
  }
}
export function costume(v) {
  const gear = {};
  if (v.hair || v.cap >= 7 || v.glasses === 4) {
    const b = builder();
    haircut(b, v);
    holidayHead(b, v);
    gear.head = b.finish();
  }
  if (v.back >= 5) {
    const b = builder();
    holidayBack(b, v.back);
    gear.back = b.finish();
  }
  return gear;
}

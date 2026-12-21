// Cada prenda vive en la articulación que la lleva. Las medidas del torso y de las piernas
// usan el espacio normalizado del probador, con la misma escala de los diseños anteriores.
import * as T from './three-core.js?v=2';
const dark = '#211c39',
  ivory = '#fff4db',
  gold = '#ffbd49',
  metal = '#a5c8df',
  mint = '#61f7d8';
const signs = [-1, 1],
  tau = 2 * Math.PI;
const around = (n, fn) => Array.from({ length: n }, (_, j) => fn((j * tau) / n, j));
const star = (r, n = 5) =>
  around(2 * n, (a, j) => [Math.sin(a) * r * (j % 2 ? 0.46 : 1), Math.cos(a) * r * (j % 2 ? 0.46 : 1)]);
const moon = (r) => {
  const arc = (i, a) => [r * Math.cos(a), r * Math.sin(a)];
  return [
    ...Array.from({ length: 23 }, (_, j) => arc(j, 0.96 + (j * (tau - 1.92)) / 22)),
    ...Array.from({ length: 17 }, (_, j) => [
      r * (0.57 - 0.83 * Math.sin((j * Math.PI) / 16)),
      r * (-0.82 * Math.cos((j * Math.PI) / 16)),
    ]),
  ];
};
export function tint(hex, amount) {
  return (
    '#' +
    hex
      .slice(1)
      .match(/../g)
      .map((code) => {
        const n = parseInt(code, 16);
        return Math.round(n + (amount < 0 ? n : 255 - n) * amount)
          .toString(16)
          .padStart(2, '0');
      })
      .join('')
  );
}
export function atelier({ group, mesh, box, orb, ring, cyl, gem, cut, line, patch, stripe }, animate) {
  const bead = (node, color, x, y, z, w, h = w, d = w) => {
    const part = mesh(node, 'bead', () => new T.SphereGeometry(1, 10, 7), color, x, y, z);
    part.scale.set(w, h, d);
    return part;
  };
  const disc = (node, color, x, y, z, r, depth = 0.035) => {
    const part = cyl(node, color, x, y, z, r, depth);
    part.rotation.x = Math.PI / 2;
    return part;
  };
  const cord = (node, color, points, r = 0.022) =>
    mesh(
      node,
      'cord' + points + '/' + r,
      () =>
        new T.TubeGeometry(
          new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z))),
          20,
          r,
          7,
          false,
        ),
      color,
    );
  function flower(node, x, y, z, r, color, angle = 0) {
    for (const a of around(5, (a) => a + angle)) {
      bead(
        node,
        color,
        x + Math.cos(a) * r * 0.58,
        y + Math.sin(a) * r * 0.58,
        z,
        r * 0.5,
        r * 0.28,
        0.014,
      ).rotation.z = a;
    }
    bead(node, gold, x, y, z + 0.016, r * 0.24, r * 0.24, 0.02);
  }
  function headwear(node, index, main, v) {
    const classic = v.style === 0;
    if (index === 11) {
      const color = main || '#f79850',
        sea = '#56edd1';
      const base = group(node, 0, 1.097);
      cyl(base, color, 0, 0.022, 0, 0.758, 0.156, 0.73);
      for (const y of [-0.04, 0.109]) ring(base, gold, 0, y, 0, 0.75, 0.024).rotation.x = Math.PI / 2;
      for (let k = 0; k < 10; k++) {
        const point = group(base);
        point.rotation.y = (k * tau) / 10;
        const h = k % 2 ? 0.225 : 0.345;
        cut(
          point,
          color,
          [
            [-0.223, 0.091],
            [-0.104, 0.158],
            [0, h + 0.121],
            [0.104, 0.158],
            [0.223, 0.091],
          ],
          0,
          0,
          0.712,
          0.041,
        );
        orb(point, ivory, 0, h + 0.123, 0.73, 0.047);
        gem(point, k % 2 ? ivory : sea, 0, 0.113, 0.79, 0.061, 0.126);
      }
      const shell = group(base, 0, 0.17, 0.807);
      for (let j = -3; j <= 3; j++) {
        const a = j * 0.256;
        orb(
          shell,
          j % 2 ? '#ff9d8a' : '#ffcec1',
          Math.sin(a) * 0.135,
          Math.cos(a) * 0.135,
          0,
          0.057,
          0.153,
          0.047,
        ).rotation.z = -a;
      }
      bead(shell, sea, 0, 0.025, 0.044, 0.098);
      bead(shell, ivory, -0.027, 0.052, 0.13, 0.019);
    } else if (index === 12) {
      const c = main || '#cd315a',
        trim = tint(c, -0.38);
      const hat = group(node, 0.009, 1.147, 0);
      hat.rotation.z = -0.14;
      cyl(hat, trim, 0, -0.048, 0, 0.739, 0.133, 0.722).scale.z = 0.921;
      orb(hat, c, -0.067, 0.108, -0.018, 0.865, 0.247, 0.757);
      orb(hat, tint(c, 0.18), -0.103, 0.343, -0.037, 0.088, 0.063, 0.086);
      const badge = group(hat, 0.42, 0.087, 0.638);
      badge.rotation.y = 0.44;
      disc(badge, gold, 0, 0, 0, 0.129, 0.045);
      disc(badge, dark, 0, 0, 0.031, 0.102);
      cut(badge, ivory, star(0.082), 0, 0, 0.057, 0.01);
      for (const i of signs) bead(hat, gold, -0.32 + i * 0.06, -0.058, 0.599, 0.024);
    } else if (index === 13) {
      const c = main || '#49306f',
        trim = tint(c, -0.48);
      const hat = group(node, 0, 1.126, 0);
      hat.rotation.z = 0.072;
      cyl(hat, c, 0, 0, 0, 1.017, 0.091, 1.065).scale.z = 0.91;
      const seam = ring(hat, tint(c, 0.23), 0, -0.003, 0, 1.04, 0.034);
      seam.rotation.x = Math.PI / 2;
      seam.scale.y = 0.91;
      cyl(hat, c, 0, 0.247, 0, 0.459, 0.472, 0.752);
      const tip = group(hat, -0.037, 0.558, -0.014);
      tip.rotation.z = 0.28;
      cyl(tip, c, 0, 0.088, 0, 0.203, 0.469, 0.475);
      const end = group(tip, -0.126, 0.375, -0.018);
      end.rotation.z = 1.02;
      cyl(end, c, 0, 0.061, 0, 0.012, 0.484, 0.218);
      cyl(hat, trim, 0, 0.148, 0, 0.618, 0.174, 0.738);
      cyl(hat, gold, 0, 0.075, 0, 0.719, 0.028, 0.745);
      cut(hat, gold, moon(0.148), 0.036, 0.198, 0.706, 0.033).rotation.z = 0.5;
      for (const i of signs) cut(hat, ivory, star(0.058, 4), i * 0.297, 0.139, 0.643, 0.013);
      line(
        hat,
        gold,
        0,
        0,
        0.028,
        [
          [-0.47, 1.005],
          [-0.55, 0.883],
          [-0.57, 0.77],
        ],
        0.012,
      );
      cut(hat, gold, star(0.096), -0.57, 0.767, 0.065, 0.022);
    } else if (index === 14) {
      const c = main || '#eb4f92',
        second = tint(c, 0.51);
      const width = classic ? 0.694 : 0.742;
      line(
        node,
        dark,
        0,
        0,
        0.035,
        [
          [-width, 0.649],
          [-width, 1.13],
          [-0.346, 1.358],
          [0.34, 1.358],
          [width, 1.13],
          [width, 0.649],
        ],
        0.048,
      );
      for (const i of signs) {
        const wing = group(node, i * 0.508, 1.296, 0.029);
        wing.rotation.z = i * -0.27;
        cord(
          wing,
          gold,
          [
            [0, -0.05, 0],
            [i * 0.034, 0.208, 0.027],
            [i * 0.15, 0.389, 0.114],
            [i * 0.227, 0.463, 0.14],
          ],
          0.023,
        );
        bead(wing, c, 0, -0.001, 0.021, 0.062);
        bead(wing, c, i * 0.226, 0.468, 0.14, 0.093);
        for (const dir of signs) {
          const u = group(wing, i * 0.047, 0.27, 0.13);
          u.rotation.z = i * (dir === 1 ? -0.49 : -1.93);
          if (dir === -1) u.scale.setScalar(0.79);
          orb(u, dark, 0, 0.15, 0, 0.132, 0.229, 0.044);
          orb(u, dir < 0 ? second : c, 0, 0.158, 0.01, 0.11, 0.201, 0.049);
          bead(u, ivory, 0.02, 0.256, 0.061, 0.044, 0.073, 0.015);
          bead(u, gold, 0, 0.045, 0.06, 0.035);
        }
        gem(wing, mint, i * 0.039, 0.254, 0.193, 0.046, 0.111);
        animate((p) => (wing.rotation.y = i * p.head * 1.8));
      }
    }
  }
  function eyewear(node, index, main, classic) {
    const x = classic ? 0.218 : 0.269,
      temple = classic ? 0.606 : 0.714;
    node.position.y = 0.673;
    const c = main || { 5: '#f79c38', 6: '#dc2b68', 7: '#f8b651' }[index];
    if (index === 7) {
      const lens = group(node, x, 0.022, 0.672);
      ring(lens, c, 0, 0, 0, 0.198, 0.032);
      ring(lens, tint(c, -0.23), 0, 0, -0.029, 0.183, 0.013);
      for (let j = 0; j < 14; j++) {
        const a = (j * tau) / 14;
        box(lens, c, 0.222 * Math.cos(a), 0.222 * Math.sin(a), 0, 0.062, 0.043, 0.057, 0.009, true).rotation.z =
          a;
      }
      bead(lens, mint, -0.077, 0.066, 0.029, 0.021, 0.071, 0.017).rotation.z = -0.64;
      line(
        lens,
        tint(c, -0.23),
        0,
        0,
        0,
        [
          [0.18, -0.098],
          [0.257, -0.217],
          [0.401, -0.342],
          [0.48, -0.324],
        ],
        0.012,
      );
      for (let j = 0; j < 7; j++) {
        const y = j * 0.044,
          offset = 0.2 + 0.05 * j;
        bead(lens, c, offset, -0.144 - y + 0.37 * y * y, 0.011, 0.024);
      }
      gem(lens, c, 0.512, -0.457, 0.004, 0.052, 0.094);
      return;
    }
    for (const i of signs) {
      box(node, tint(c, -0.42), i * temple, 0, 0.286, 0.057, 0.101, 0.792, 0.022);
      if (index === 5) {
        const lens = group(node, x * i * 1.13, 0, 0.664);
        const width = classic ? 0.47 : 0.55;
        box(lens, tint(c, -0.36), 0, 0, -0.026, width + 0.048, 0.439, 0.104, 0.158);
        box(lens, c, 0, 0, 0.02, width, 0.414, 0.089, 0.156, true);
        box(lens, '#164573', 0, 0, 0.061, width - 0.072, 0.333, 0.073, 0.136, true);
        box(lens, '#27aee8', 0, -0.059, 0.097, width - 0.129, 0.11, 0.015, 0.01);
        for (const j of [0, 1])
          box(
            lens,
            ivory,
            -0.088 + j * 0.082,
            0.037,
            0.108,
            0.026,
            0.181 - 0.055 * j,
            0.016,
            0.007,
          ).rotation.z = -0.54;
        box(node, c, i * (temple - 0.046), 0, 0.667, 0.132, 0.127, 0.074, 0.024);
      } else {
        const lens = group(node, 0.292 * i, 0, 0.682);
        lens.scale.x = i * (classic ? 0.886 : 1);
        cut(
          lens,
          c,
          [
            [-0.281, 0.072],
            [-0.192, 0.139],
            [0.112, 0.15],
            [0.408, 0.239],
            [0.328, -0.012],
            [0.18, -0.159],
            [-0.045, -0.18],
            [-0.184, -0.126],
          ],
          0,
          0,
          0,
          0.067,
        );
        cut(
          lens,
          '#392153',
          [
            [-0.213, 0.062],
            [-0.085, 0.098],
            [0.302, 0.132],
            [0.228, -0.031],
            [0.151, -0.102],
            [-0.053, -0.12],
            [-0.146, -0.08],
          ],
          0,
          0,
          0.073,
          0.015,
        );
        line(
          lens,
          '#b568b4',
          0,
          0,
          0.103,
          [
            [-0.109, -0.026],
            [0.039, -0.069],
            [0.15, -0.048],
          ],
          0.017,
        );
        cut(lens, ivory, star(0.051, 4), 0.216, 0.064, 0.105, 0.013);
        bead(lens, gold, 0.321, 0.143, 0.079, 0.022);
      }
    }
    box(node, c, 0, 0.017, 0.682, 0.251, 0.084, 0.082, 0.035);
  }

  function backpiece(node, index, main) {
    // Las decoraciones se miran desde atrás. La base es la misma para R6 y R15.
    node.rotation.y = Math.PI;
    node.position.set(0, 0.633, -0.459);
    if (index === 7) {
      const color = main || '#ff782f',
        lower = tint(color, 0.35);
      orb(node, dark, 0, 0, 0, 0.137, 0.423, 0.113);
      for (const i of signs) {
        const wing = group(node, i * 0.062, 0.042);
        wing.scale.x = i;
        const outline = [
          [0, 0.04],
          [0.257, 0.525],
          [0.597, 0.831],
          [1.15, 1.072],
          [1.394, 1.031],
          [1.476, 0.852],
          [1.421, 0.53],
          [1.24, 0.168],
          [1.026, 0.032],
          [0.947, -0.297],
          [0.761, -0.53],
          [0.483, -0.65],
          [0.201, -0.557],
          [0.062, -0.314],
        ];
        cut(wing, dark, outline, 0, 0, -0.049, 0.104);
        const veins = [
          [
            [0.111, 0.143],
            [0.31, 0.512],
            [0.63, 0.765],
            [0.493, 0.438],
          ],
          [
            [0.182, 0.127],
            [0.562, 0.432],
            [0.761, 0.782],
            [1.091, 0.883],
            [0.91, 0.467],
          ],
          [
            [0.185, 0.071],
            [0.971, 0.417],
            [1.184, 0.789],
            [1.285, 0.677],
            [1.164, 0.367],
            [0.938, 0.209],
          ],
          [
            [0.212, 0.02],
            [0.976, 0.157],
            [1.153, 0.295],
            [1.095, 0.162],
            [0.886, 0.055],
          ],
          [
            [0.139, -0.038],
            [0.895, -0.029],
            [0.852, -0.241],
            [0.495, -0.243],
          ],
          [
            [0.1, -0.093],
            [0.437, -0.251],
            [0.742, -0.312],
            [0.579, -0.486],
            [0.361, -0.41],
          ],
          [
            [0.086, -0.164],
            [0.284, -0.409],
            [0.48, -0.525],
            [0.294, -0.514],
            [0.136, -0.366],
          ],
        ];
        for (const [k, line] of veins.entries()) cut(wing, k < 4 ? color : lower, line, 0, 0, -0.066, 0.137);
        for (const [x, y] of [
          [0.976, 0.978],
          [1.148, 0.967],
          [1.299, 0.893],
          [1.363, 0.724],
          [1.326, 0.55],
          [1.245, 0.362],
          [0.916, -0.113],
          [0.786, -0.356],
          [0.643, -0.486],
          [0.495, -0.575],
          [0.346, -0.526],
        ]) {
          bead(wing, ivory, x, y, 0, 0.044, 0.047, 0.069);
        }
        animate((p) => (wing.rotation.y = -0.196 + p.head * 1.37 + p.lift * 1.24));
        wing.rotation.y = -0.196;
      }
      for (const y of [-0.224, 0, 0.224]) gem(node, gold, 0, y, 0.123, 0.059, 0.118);
    } else if (index === 8) {
      const c = main || '#2869c5';
      node.rotation.z = -0.52;
      node.position.z = -0.526;
      const deck = group(node);
      box(deck, dark, 0, 0, 0, 0.665, 2.04, 0.121, 0.052);
      for (const i of signs) {
        const end = group(deck, 0, 0.986 * i, 0.031);
        end.rotation.x = 0.18 * i;
        disc(end, dark, 0, 0, 0, 0.333, 0.117);
        disc(end, c, 0, 0, 0.052, 0.314, 0.049);
        const truck = group(deck, 0, 0.763 * i, 0.164);
        box(truck, metal, 0, 0, -0.025, 0.273, 0.252, 0.129, 0.042, true);
        cyl(truck, dark, 0, 0.013, 0.083, 0.046, 0.812).rotation.z = Math.PI / 2;
        for (const j of signs) {
          cyl(truck, '#ffb23e', j * 0.345, 0.012, 0.083, 0.131, 0.148).rotation.z = Math.PI / 2;
          cyl(truck, ivory, j * 0.417, 0.012, 0.083, 0.063, 0.033).rotation.z = Math.PI / 2;
          bead(truck, dark, j * 0.439, 0.012, 0.083, 0.031);
        }
      }
      box(deck, c, 0, 0, 0.066, 0.619, 2.04, 0.04, 0.017);
      for (const i of signs) {
        box(deck, mint, i * 0.263, 0, 0.092, 0.026, 1.831, 0.017, 0.008);
        for (const y of [0.32, 0.489])
          box(deck, ivory, 0, i * y, 0.107, 0.497, 0.043, 0.027, 0.008).rotation.z = 0.25;
      }
      disc(deck, ivory, 0, 0, 0.11, 0.218, 0.032);
      disc(deck, dark, 0, 0, 0.127, 0.189, 0.032);
      cut(
        deck,
        '#ff9c3c',
        [
          [0.075, 0.266],
          [-0.123, -0.028],
          [-0.011, -0.02],
          [-0.079, -0.252],
          [0.121, 0.047],
          [0.028, 0.042],
        ],
        0,
        0,
        0.154,
        0.023,
      );
    } else if (index === 9) {
      const c = main || '#bd284a';
      for (const i of signs) {
        const blade = group(node, 0, 0, 0.095 * i + 0.075);
        blade.rotation.z = i * 0.75;
        cut(
          blade,
          metal,
          [
            [-0.107, 0.656],
            [-0.082, -0.989],
            [0, -1.374],
            [0.085, -0.989],
            [0.107, 0.656],
          ],
          0,
          0,
          -0.048,
          0.086,
        );
        cut(
          blade,
          ivory,
          [
            [-0.085, 0.62],
            [-0.064, -1],
            [0, -1.29],
            [0, 0.62],
          ],
          0,
          0,
          0.04,
          0.02,
        );
        box(blade, '#4b547b', 0, -0.13, 0.063, 0.034, 1.476, 0.025, 0.01);
        box(blade, gold, 0, 0.677, 0, 0.652, 0.139, 0.216, 0.056, true);
        for (const j of signs) gem(blade, gold, j * 0.305, 0.687, 0, 0.092, 0.149);
        cyl(blade, dark, 0, 1.02, 0, 0.1, 0.59);
        for (let k = 0; k < 5; k++) ring(blade, c, 0, 0.808 + 0.105 * k, 0, 0.091, 0.023).rotation.x = 1.355;
        cyl(blade, gold, 0, 1.309, 0, 0.136, 0.089);
        gem(blade, c, 0, 1.43, 0, 0.111, 0.171);
        gem(blade, c, 0, 0.677, 0.145, 0.119, 0.167);
      }
      ring(node, '#4a253d', 0, 0, 0.231, 0.224, 0.04);
      gem(node, gold, 0, 0, 0.234, 0.12, 0.188);
    }
  }
  function necklace(node, index, main, v) {
    if (index === 1) {
      const c = main || '#cd3644';
      for (let i = 0; i < 3; i++) {
        const loop = ring(node, i === 1 ? ivory : c, 0, 1.067 + i * 0.086, 0, 0.477 - i * 0.012, 0.093);
        loop.scale.y = 0.89;
        loop.rotation.set(1.57, 0, 0);
        loop.rotation.y = 0.074 * (i % 2 ? -1 : 1);
      }
      const end = group(node, -0.293, 1.057, 0.472);
      end.rotation.z = -0.147;
      box(end, c, 0, -0.231, 0, 0.226, 0.594, 0.108, 0.047);
      for (const y of [-0.34, -0.431]) box(end, ivory, 0, y, 0.053, 0.216, 0.046, 0.02, 0.009);
      for (let j = -2; j <= 2; j++) cyl(end, c, j * 0.042, -0.553, 0, 0.014, 0.105);
      orb(node, tint(c, 0.13), -0.294, 1.075, 0.414, 0.154, 0.138, 0.12);
      animate((p) => (end.rotation.z = -0.147 + p.lean * 0.87));
    } else if (index === 2) {
      const c = main || '#feb345';
      cord(
        node,
        c,
        [
          [-0.385, 1.16, 0.042],
          [-0.333, 1.095, 0.373],
          [-0.196, 0.947, 0.46],
          [0, 0.807, 0.466],
          [0.196, 0.947, 0.46],
          [0.333, 1.095, 0.373],
          [0.385, 1.16, 0.042],
        ],
        0.019,
      );
      for (let j = -4; j <= 4; j++) {
        const u = j * 0.067;
        bead(node, ivory, u, 0.807 + Math.abs(u) * 0.69, 0.47 - 0.069 * Math.abs(u), 0.031);
      }
      const sun = group(node, 0, 0.676, 0.492);
      cut(sun, c, star(0.188, 10), 0, 0, -0.037, 0.044);
      ring(sun, tint(c, 0.36), 0, 0, 0.03, 0.097, 0.018);
      gem(sun, '#04c5c9', 0, 0, 0.039, 0.084, 0.084);
      ring(sun, c, 0, 0.144, 0.005, 0.037, 0.009);
      animate((p) => (sun.rotation.z = p.turn * 0.79));
    } else if (index === 3) {
      const c = main || '#46bbcc';
      const loop = ring(node, dark, 0, 1.132, 0.045, 0.474, 0.062);
      loop.rotation.x = 1.468;
      loop.scale.y = 0.943;
      for (const i of signs) {
        const pad = group(node, 0.269 * i, 0.996, 0.436);
        pad.rotation.y = i * 0.369;
        disc(pad, dark, 0, 0, 0, 0.191, 0.128);
        disc(pad, c, 0, 0, 0.076, 0.166, 0.065);
        ring(pad, ivory, 0, 0, 0.114, 0.119, 0.012);
        for (let j = -1; j <= 1; j++)
          box(pad, dark, 0.039 * j, 0, 0.115, 0.022, j === 0 ? 0.132 : 0.072, 0.02, 0.009);
      }
    }
    if ([7, 8, 11, 12].includes(v.jacket)) node.position.z = 0.05;
  }
  function front(node, index, main, v) {
    node.position.z = v.jacket === 8 ? 0.204 : [7, 9, 11, 12].includes(v.jacket) ? 0.123 : 0.035;
    if (index === 1) {
      const c = main || '#f0a848';
      cord(
        node,
        dark,
        [
          [-0.283, 0.693, 0.418],
          [-0.408, 1.169, 0.353],
          [0, 1.17, -0.307],
          [0.408, 1.169, 0.353],
          [0.283, 0.693, 0.418],
        ],
        0.026,
      );
      const body = group(node, 0, v.neck ? 0.472 : 0.583, 0.509);
      box(body, c, 0, 0, 0, 0.737, 0.495, 0.267, 0.074);
      box(body, ivory, 0, 0.097, 0.013, 0.739, 0.273, 0.278, 0.064);
      box(body, dark, 0, -0.19, 0.143, 0.46, 0.034, 0.027, 0.009);
      box(body, dark, -0.203, 0.165, 0.149, 0.155, 0.076, 0.031, 0.014);
      box(body, metal, -0.203, 0.17, 0.17, 0.117, 0.041, 0.012, 0.004);
      cyl(body, '#ed485a', 0.249, 0.247, 0, 0.055, 0.058);
      for (const [k, cc] of ['#ff4359', gold, mint, '#36a2dd'].entries())
        box(body, cc, 0.21 + 0.023 * k, 0.075, 0.158, 0.024, 0.149, 0.018, 0.003);
      for (const [z, r, color] of [
        [0.155, 0.179, dark],
        [0.189, 0.143, metal],
        [0.217, 0.119, dark],
        [0.236, 0.089, '#23598a'],
      ])
        disc(body, color, 0, 0.014, z, r, 0.049);
      bead(body, ivory, -0.033, 0.049, 0.261, 0.028);
      animate((p) => (body.rotation.z = -p.lean * 0.42));
    } else if (index === 2) {
      const c = main || '#ff4467';
      cord(
        node,
        '#2c695a',
        [
          [-0.515, 0.391, 0.41],
          [-0.236, 0.686, 0.425],
          [0.331, 1.135, 0.42],
          [0.364, 1.154, -0.298],
        ],
        0.052,
      );
      const purse = group(node, -0.176, 0.499, 0.535);
      purse.rotation.z = -0.187;
      orb(purse, c, 0, 0, 0, 0.305, 0.276, 0.131);
      orb(purse, c, 0, -0.123, 0, 0.224, 0.207, 0.119);
      for (let i = -2; i < 3; i++) {
        const a = i * 0.523;
        bead(
          purse,
          '#54b161',
          Math.sin(a) * 0.137,
          0.221 - Math.abs(i) * 0.036,
          0.109,
          0.074,
          0.128,
          0.043,
        ).rotation.z = -a;
      }
      for (let i = -2; i < 3; i++)
        for (let j = 0; j < (i % 2 ? 2 : 1); j++) {
          const y = i % 2 ? 0.066 - j * 0.164 : -0.034;
          bead(purse, ivory, i * 0.099, y, 0.142 - 0.009 * i * i, 0.022, 0.035, 0.015);
        }
      bead(purse, ivory, 0, -0.197, 0.114, 0.02, 0.031, 0.014);
      ring(purse, gold, 0.186, 0.178, 0.025, 0.069, 0.016);
      animate((p) => (purse.rotation.z = -0.187 + p.lean));
    }
  }

  function companion(node, index, main, classic, block) {
    // Situado sobre el hombro izquierdo, fuera del barrido de la cabeza.
    node.position.set(
      classic ? 1.493 : 1.015,
      classic ? (block ? 2.064 : 2.15) : 1.247,
      classic ? 0.097 : 0.218,
    );
    node.scale.setScalar(classic ? 1.19 : 0.874);
    const body = group(node);
    animate((p) => {
      body.position.y = (index === 2 ? 0.096 : 0.015) + p.halo * (index === 2 ? 2 : 0.28);
      body.rotation.z = -p.lean * 0.75;
    });
    function eyes(x, y, z, s = 0.047) {
      for (const i of signs) {
        orb(body, dark, i * x, y, z, s, s * 1.37, s * 0.58);
        bead(body, '#ffffff', i * x - 0.012, y + 0.021, z + s * 0.532, 0.014);
      }
    }
    if (index === 1) {
      const c = main || '#f99958';
      orb(body, c, 0, 0.186, 0, 0.249, 0.217, 0.194);
      orb(body, ivory, 0, 0.131, 0.101, 0.175, 0.182, 0.104);
      orb(body, c, 0, 0.436, 0, 0.341, 0.284, 0.246);
      for (const i of signs) {
        cut(
          body,
          c,
          [
            [-0.164, -0.07],
            [0.071, 0.23],
            [0.12, -0.079],
          ],
          i * 0.158,
          0.584,
          -0.106,
          0.215,
        ).scale.x = i;
        cut(
          body,
          '#fa8883',
          [
            [-0.065, 0.018],
            [0.049, 0.159],
            [0.077, 0.012],
          ],
          i * 0.158,
          0.583,
          0.115,
          0.017,
        ).scale.x = i;
        orb(body, ivory, 0.17 * i, 0.048, 0.175, 0.102, 0.077, 0.09);
        bead(body, ivory, 0.057 * i, 0.379, 0.247, 0.065, 0.054, 0.019);
        bead(body, '#f56d70', 0.198 * i, 0.395, 0.2, 0.057, 0.026, 0.025);
        for (let j = 0; j < 2; j++)
          line(
            body,
            dark,
            0.174 * i,
            0.341 - 0.042 * j,
            0.201,
            [
              [0, 0],
              [0.123 * i, -0.02 * j],
            ],
            0.008,
          );
      }
      eyes(0.132, 0.47, 0.22, 0.039);
      bead(body, '#ae4052', 0, 0.399, 0.271, 0.031, 0.021, 0.017);
      for (let j = -1; j <= 1; j++)
        bead(body, tint(c, -0.26), j * 0.066, 0.633, 0.151, 0.021, 0.057 - 0.013 * Math.abs(j), 0.017);
      const tail = group(body, 0.201, 0.121, -0.096);
      line(
        tail,
        c,
        0,
        0,
        0,
        [
          [0, 0],
          [0.149, 0.072],
          [0.197, 0.245],
          [0.164, 0.311],
        ],
        0.064,
      );
      bead(tail, ivory, 0.16, 0.312, 0, 0.064);
      animate((p) => (tail.rotation.z = p.head * 1.46));
    } else if (index === 2) {
      const c = main || '#ffb42e';
      orb(body, c, 0, 0.321, 0, 0.327, 0.29, 0.291);
      box(body, dark, 0, 0.324, 0.183, 0.524, 0.263, 0.213, 0.105);
      for (const i of signs) {
        bead(body, mint, 0.117 * i, 0.321, 0.288, 0.047, 0.078, 0.026);
        const wing = group(body, i * 0.203, 0.45, -0.122);
        wing.rotation.z = -i * 0.898;
        orb(wing, '#acddff', 0, 0.191, 0, 0.129, 0.271, 0.043);
        orb(wing, '#f4fbff', 0, 0.177, 0.046, 0.034, 0.179, 0.014);
        animate((p) => (wing.rotation.x = p.halo * 13));
        line(
          body,
          dark,
          i * 0.058,
          0.569,
          0,
          [
            [0, 0],
            [i * 0.034, 0.1],
            [i * 0.109, 0.133],
          ],
          0.016,
        );
        bead(body, c, i * 0.168, 0.7, 0, 0.047);
      }
      for (const y of [0.117, 0.173]) cyl(body, dark, 0, y, 0, 0.233 + (y - 0.117) * 0.6, 0.035);
      gem(body, dark, 0, 0.047, 0, 0.071, 0.132);
      ring(body, mint, 0, -0.082, 0, 0.111, 0.014).rotation.x = 1.57;
    } else if (index === 3) {
      const c = main || '#24b898',
        light = tint(c, 0.54);
      orb(body, c, 0, 0.204, 0, 0.218, 0.245, 0.2);
      orb(body, '#ffe095', 0, 0.176, 0.093, 0.137, 0.193, 0.127);
      orb(body, c, 0, 0.46, 0.02, 0.303, 0.262, 0.25);
      orb(body, light, 0, 0.371, 0.192, 0.229, 0.122, 0.151);
      for (const i of signs) {
        gem(body, gold, 0.178 * i, 0.677, 0, 0.082, 0.192).rotation.z = -0.292 * i;
        bead(body, dark, i * 0.074, 0.409, 0.326, 0.021, 0.014, 0.012);
        bead(body, c, i * 0.157, 0.064, 0.142, 0.094, 0.083, 0.077);
        const wing = group(body, i * 0.19, 0.254, -0.122);
        wing.scale.x = i;
        cut(
          wing,
          c,
          [
            [0, 0],
            [0.083, 0.286],
            [0.288, 0.358],
            [0.32, 0.109],
            [0.188, 0.153],
            [0.126, 0.037],
          ],
          0,
          0,
          0,
          0.044,
        );
        cut(
          wing,
          light,
          [
            [0.063, 0.092],
            [0.125, 0.249],
            [0.241, 0.298],
            [0.285, 0.167],
            [0.196, 0.214],
          ],
          0,
          0,
          0.05,
          0.011,
        );
        animate((p) => (wing.rotation.y = p.halo * 9));
      }
      eyes(0.124, 0.508, 0.243, 0.047);
      for (let k = 0; k < 3; k++) gem(body, light, 0, 0.661 - 0.033 * k, 0.141 - 0.135 * k, 0.059, 0.131);
      const tail = group(body, 0.165, 0.055, -0.097);
      cord(
        tail,
        c,
        [
          [0, 0, 0],
          [0.192, 0.016, 0.013],
          [0.285, 0.128, 0.021],
          [0.326, 0.19, 0.035],
        ],
        0.055,
      );
      gem(tail, gold, 0.326, 0.193, 0.035, 0.056, 0.114).rotation.z = -0.47;
      animate((p) => (tail.rotation.z = p.head * 1.51));
    }
  }
  function belt(node, index, main) {
    const c = main || (index === 1 ? '#fb8336' : '#8b4a38');
    const base = tint(c, -0.52);
    box(node, base, 0, 0.102, 0, 1.264, 0.162, 0.794, 0.069);
    if (index === 1) {
      const purse = group(node, 0.135, 0.071, 0.443);
      purse.rotation.z = 0.096;
      box(purse, c, 0, 0, 0, 0.742, 0.346, 0.201, 0.088);
      box(purse, ivory, 0, 0.075, 0.106, 0.578, 0.031, 0.022, 0.011);
      ring(purse, gold, -0.194, 0.044, 0.134, 0.045, 0.012);
      const fruit = group(purse, 0.188, -0.011, 0.121);
      disc(fruit, ivory, 0, 0, 0, 0.103, 0.045);
      for (let j = 0; j < 6; j++) {
        const wedge = group(fruit);
        wedge.rotation.z = (j * tau) / 6;
        cut(
          wedge,
          c,
          [
            [-0.033, 0.073],
            [0, 0.01],
            [0.032, 0.073],
          ],
          0,
          0,
          0.026,
          0.005,
        );
      }
      bead(fruit, '#449557', 0.061, 0.084, 0.034, 0.066, 0.031, 0.015).rotation.z = 0.59;
      box(node, gold, -0.426, 0.083, 0.411, 0.213, 0.183, 0.074, 0.032);
      box(node, base, -0.426, 0.083, 0.451, 0.145, 0.111, 0.019, 0.009);
    } else if (index === 2) {
      box(node, gold, 0, 0.091, 0.413, 0.278, 0.191, 0.066, 0.036, true);
      box(node, c, 0, 0.091, 0.45, 0.199, 0.116, 0.047, 0.017);
      gem(node, mint, 0, 0.089, 0.489, 0.054, 0.096);
      for (const i of signs) {
        const tube = group(node, i * 0.376, 0.058, 0.445);
        tube.rotation.z = i * -0.172;
        const dye = i < 0 ? '#bc65e4' : '#23cec8';
        orb(tube, dye, 0, -0.067, 0.017, 0.118, 0.126, 0.117);
        bead(tube, '#faedff', -0.056, -0.035, 0.117, 0.019, 0.032, 0.013);
        cyl(tube, tint(dye, 0.57), 0, 0.076, 0.018, 0.057, 0.107);
        cyl(tube, gold, 0, 0.125, 0.018, 0.074, 0.042);
        cyl(tube, c, 0, 0.173, 0.018, 0.058, 0.06, 0.052);
        ring(tube, gold, 0, -0.091, 0.019, 0.118, 0.014).rotation.x = 1.571;
        box(node, c, 0.557 * i, 0.107, 0.264, 0.111, 0.241, 0.348, 0.041);
      }
    }
  }
  function coat(node, v, shirt, trim) {
    const deep = tint(shirt, -0.33);
    if (v.jacket === 9) {
      box(node, deep, 0, 0.256, 0, 1.204, 0.122, 0.757, 0.052);
      for (const i of signs) {
        box(node, shirt, 0.293 * i, 0.724, 0.363, 0.566, 0.84, 0.099, 0.047);
        cut(
          node,
          trim,
          [
            [0.018, 0.886],
            [0.556, 1.074],
            [0.559, 0.945],
            [0.018, 0.747],
          ],
          0,
          0,
          0.42,
          0.012,
        ).scale.x = i;
        cut(
          node,
          ivory,
          [
            [0.021, 0.73],
            [0.561, 0.916],
            [0.557, 0.871],
            [0.021, 0.685],
          ],
          0,
          0,
          0.42,
          0.012,
        ).scale.x = i;
        box(node, deep, i * 0.359, 0.469, 0.424, 0.224, 0.051, 0.031, 0.014).rotation.z = -i * 0.62;
        box(node, trim, i * 0.264, 0.257, 0.386, 0.479, 0.042, 0.021, 0.008);
      }
      box(node, deep, 0, 0.694, 0.425, 0.051, 0.864, 0.046, 0.021);
      box(node, metal, 0, 1.005, 0.456, 0.049, 0.141, 0.024, 0.011);
      ring(node, ivory, 0, 0.924, 0.48, 0.036, 0.012);
      cut(node, gold, star(0.094), 0.221, 0.995, 0.435, 0.011);
    } else if (v.jacket === 10) {
      const disk = (x, y, r, color, z) =>
        patch(
          node,
          color,
          around(40, (a) => [x + r * Math.cos(a), y + r * Math.sin(a)]),
          z,
        );
      disk(-0.104, 0.771, 0.205, '#ffcd49', 0.365);
      for (let j = 0; j < 3; j++) {
        const points = [];
        for (let k = 0; k <= 24; k++) {
          const x = (k / 24 - 0.5) * 0.833;
          points.push([x, 0.659 - j * 0.113 + 0.055 * Math.sin(x * 10 - j)]);
        }
        const faces = [];
        const curve = points.concat(points.map(([x, y]) => [x, y - 0.089]));
        for (let k = 0; k < 24; k++) faces.push(k, k + 25, k + 1, k + 1, k + 25, k + 26);
        patch(node, [trim, '#257fcd', '#144577'][j], curve, 0.37 + j * 0.002, faces);
      }
      for (const [x, y, r] of [
        [0.117, 0.944, 0.07],
        [0.269, 0.852, 0.053],
      ]) {
        for (const i of signs)
          patch(
            node,
            dark,
            [
              [x, y],
              [x + i * r, y + r * 0.41],
              [x + i * r * 0.43, y + r * 0.4],
              [x, y + 0.021],
            ],
            0.372,
          );
      }
      for (const i of signs) stripe(node, trim, 0, 0.268 + i * 0.023, 0.364, 0.95, 0.019);
    } else if (v.jacket === 11) {
      box(node, deep, 0, 0.388, -0.366, 1.151, 1.44, 0.114, 0.052);
      for (const i of signs) {
        const panel = group(node);
        panel.scale.x = i;
        cut(
          panel,
          shirt,
          [
            [0.014, 0.346],
            [0.017, 1.091],
            [0.539, 1.115],
            [0.567, 0.295],
            [0.619, -0.182],
            [0.142, -0.103],
          ],
          0,
          0,
          0.357,
          0.064,
        );
        cut(
          panel,
          deep,
          [
            [0, 0.645],
            [0.229, 1.181],
            [0.425, 1.035],
            [0.269, 0.916],
            [0.383, 0.89],
          ],
          0,
          0,
          0.428,
          0.034,
        );
        line(
          panel,
          trim,
          0,
          0,
          0.472,
          [
            [0.006, 0.653],
            [0.092, 0.865],
            [0.226, 1.158],
          ],
          0.016,
        );
        for (let j = 0; j < 3; j++) disc(panel, trim, 0.103, 0.555 - 0.144 * j, 0.433, 0.032, 0.039);
        box(panel, trim, 0.381, 0.205, 0.434, 0.225, 0.053, 0.025, 0.012).rotation.z = -0.28;
      }
      cut(node, trim, moon(0.112), 0.323, 0.758, 0.473, 0.023);
      cut(node, ivory, star(0.045, 4), 0.39, 0.766, 0.48, 0.013);
    } else if (v.jacket === 12) {
      for (const i of signs) {
        const lapel = group(node);
        lapel.scale.x = i;
        cut(
          lapel,
          trim,
          [
            [0.21, 1.176],
            [0.348, 1.147],
            [-0.185, 0.416],
            [-0.368, 0.416],
          ],
          0,
          0,
          i === 1 ? 0.369 : 0.398,
          0.016,
        );
        line(
          lapel,
          deep,
          0,
          0,
          i === 1 ? 0.39 : 0.424,
          [
            [0.301, 1.148],
            [0.06, 0.842],
            [-0.26, 0.419],
          ],
          0.012,
        );
      }
      box(node, '#6e2347', 0, 0.348, 0, 1.204, 0.235, 0.819, 0.045);
      box(node, gold, 0, 0.346, 0.416, 1.138, 0.037, 0.014, 0.006);
      for (const [x, y, r] of [
        [0.191, 0.629, 0.071],
        [0.29, 0.72, 0.097],
        [0.414, 0.631, 0.062],
        [-0.33, 0.861, 0.071],
        [-0.446, 0.969, 0.053],
        [-0.213, 0.34, 0.072],
      ])
        flower(node, x, y, 0.434, r, ivory);
      for (const i of signs)
        orb(node, trim, i * 0.188, 0.346, -0.486, 0.213, 0.181, 0.123).rotation.z = 0.37 * i;
      orb(node, gold, 0, 0.356, -0.546, 0.11, 0.123, 0.08);
    }
  }
  function leg(node, index, side, length, lower, base) {
    const x = 0.306 * side;
    if (index === 3) {
      const block = length > 1;
      for (const j of signs)
        stripe(node, j === 1 ? '#ff9953' : ivory, x + j * 0.06, -length / 2, 0.506, 0.075, length);
      if (!lower) {
        for (const j of signs)
          box(
            node,
            j === 1 ? '#ff994f' : ivory,
            0.012,
            -0.584 + 0.123 * j,
            0.51,
            0.504,
            0.074,
            0.023,
            0.01,
          ).rotation.z = 0.44 * side;
      }
      if (block || lower) {
        box(node, tint(base, -0.3), 0, -length + 0.035, 0, 1.019, 0.165, 1.028, 0.042);
        box(node, '#ff994f', 0, -length + 0.035, 0.517, 0.954, 0.041, 0.022, 0.009);
      }
    } else if (index === 4) {
      stripe(node, tint(base, 0.36), x, -length / 2, 0.505, 0.053, length);
      if (!lower) {
        stripe(node, '#efd189', 0, -0.162, 0.502, 0.669, 0.024).rotation.z = 0.243 * side;
        for (const j of signs)
          stripe(node, tint(base, 0.33), -0.09 * side, -0.506 + 0.056 * j, 0.511, 0.261 + 0.041 * j, 0.032);
      }
      if (lower || length > 1) {
        for (const [hx, hy, r] of [
          [0.262, 0.287, 0.143],
          [0.038, 0.196, 0.101],
          [-0.216, 0.35, 0.094],
        ]) {
          const y = -length + hy;
          for (const a of around(5, (t) => t + 0.14)) {
            const u = hx * side + Math.cos(a) * r * 0.56,
              q = y + Math.sin(a) * r * 0.56;
            patch(
              node,
              hx === 0.038 ? '#ffe3ce' : '#ff9ac1',
              around(10, (t) => [u + Math.cos(t) * r * 0.406, q + Math.sin(t) * r * 0.406]),
              0.517,
            );
          }
          patch(
            node,
            gold,
            around(10, (t) => [hx * side + Math.cos(t) * r * 0.24, y + Math.sin(t) * r * 0.24]),
            0.521,
          );
        }
      }
    }
  }
  return { headwear, eyewear, backpiece, necklace, front, companion, belt, coat, leg };
}

// Mechones de sección variable. Las raíces se recortan bajo los sombreros.
export function hairstyle({ sweep, oval }, v, col) {
  const mid = tint(col, -0.17),
    shade = tint(col, -0.33),
    shine = tint(col, 0.215),
    gleam = tint(col, 0.4);
  const wide = v.style === 1 ? 0.71 : 0.606;
  const hat = [1, 5, 6, 7, 9, 10, 12, 13].includes(v.cap) || v.hat === 1 || v.custom?.cap;
  const brim = hat ? 1.085 : 1.376;
  const block = v.style === 1;
  if (!hat) {
    oval(mid, 0, 1.086, -0.029, wide + 0.076, 0.354, 0.739, 24, block ? 0.5 : 0.88);
    // Una raya de mechones afinados cierra las uniones entre flequillo y coronilla.
    for (let j = -2; j <= 2; j++) {
      const x = j * 0.211,
        y = 1.448 - Math.abs(j) * 0.013;
      sweep(
        j % 2 ? col : mid,
        [
          [x * 0.33, y - 0.123, -0.418, 0.081, 0.175],
          [x * 0.73, y - 0.052, -0.118, 0.148, 0.286],
          [x * 0.94, y - 0.019, 0.123, 0.107, 0.233],
          [x, y, 0.169, 0.003],
        ],
        10,
      );
    }
  } else oval(mid, 0, 1.011, -0.029, wide + 0.053, 0.164, 0.672, 20, block ? 0.5 : 0.88);
  oval(shade, 0, 0.85, -0.446, wide + 0.05, hat ? 0.297 : 0.456, 0.251, 18, 0.81);
  if (block)
    for (const i of signs) {
      oval(mid, i * 0.603, 0.956, 0.381, 0.151, 0.257, 0.25, 14, 0.55);
      oval(mid, i * 0.608, 1.146, 0.395, 0.137, 0.129, 0.209, 14, 0.55);
    }
  const lock = (color, x, z, h, lean, w) => {
    sweep(
      color,
      [
        [x + lean, h, z + 0.032, 0.009],
        [x + lean * 0.45, h * 0.64 + brim * 0.36, z + 0.071, w * 0.78, w * 0.47],
        [x, h * 0.33 + brim * 0.67, z, w, w * 0.66],
        [x * 0.83, brim - 0.035, -0.113 + z, w * 0.66, w * 0.43],
        [x * 0.61, brim + 0.002, z * 0.61, 0.016, 0.027],
      ],
      12,
    );
  };
  if (v.hair === 9) {
    for (const side of signs) {
      for (let j = 0; j < 3; j++)
        lock(j % 2 ? col : mid, (wide - 0.045) * side, -0.26 + j * 0.234, 0.604 + 0.1 * j, 0.112 * side, 0.175);
      for (let j = 0; j < 2; j++)
        sweep(
          shine,
          [
            [side * (wide + 0.126), 0.85 + j * 0.095, 0.194, 0.026],
            [side * (wide + 0.116), 0.924 + j * 0.095, -0.138, 0.022],
          ],
          8,
        );
    }
    for (let j = -3; j <= 3; j++) {
      const z = j * 0.194,
        top = 1.998 - 0.084 * Math.abs(j);
      if (hat) continue;
      sweep(
        j % 2 ? col : shine,
        [
          [0, 0.974, z, 0.205, 0.184],
          [0, 1.198, z + 0.014, 0.183, 0.161],
          [0.099, top - 0.118, z - 0.109, 0.079, 0.073],
          [0.218, top, z - 0.196, 0.004],
        ],
        12,
      );
    }
    lock(col, -0.174, 0.526, 0.811, 0.256, 0.206);
  } else if (v.hair === 10) {
    for (let j = -5; j <= 5; j++) {
      const a = j * 0.324,
        x = Math.sin(a) * (wide + 0.044),
        z = -Math.cos(a) * 0.646;
      const h = 0.062 - 0.054 * j;
      sweep(
        j % 3 ? mid : col,
        [
          [x * 1.051, h, z, 0.052],
          [x * 1.085, h + 0.125, z * 1.068, 0.156],
          [x, 0.863, z, 0.195],
          [x * 0.948, brim - 0.109, z * 0.868, 0.146],
          [x * 0.684, brim - 0.021, z * 0.645, 0.053],
        ],
        12,
      );
    }
    lock(shine, wide, 0.251, -0.149, 0.082, 0.183);
    lock(col, -wide, 0.246, 0.259, -0.023, 0.171);
    for (let j = 0; j < 6; j++) {
      const x = -0.375 + j * 0.168;
      lock(j % 2 ? col : mid, x, 0.581 - 0.22 * x * x, 0.971 - 0.047 * j, 0.161, 0.183);
    }
    for (const j of [0, 1])
      sweep(
        gleam,
        [
          [0.12 + 0.072 * j, 1.001, 0.69, 0.014],
          [0.046 + 0.072 * j, 1.139, 0.621, 0.018],
        ],
        9,
      );
  } else if (v.hair === 11) {
    for (let j = 0; j < 15; j++) {
      const a = (tau * j) / 15,
        u = Math.cos(a),
        q = Math.sin(a);
      const z = -0.236 + 0.06 * (j % 3),
        w = j % 2 ? 0.181 : 0.237;
      const radius = hat && q > 0 ? 0.73 : j % 2 ? 1.111 : 1.001;
      sweep(
        j % 3 === 1 ? col : mid,
        [
          [u * 0.513, 0.707 + q * 0.513, z, 0.217, 0.305],
          [u * 0.772, 0.707 + q * 0.781, z + 0.017, w, 0.317],
          [u * radius - 0.104 * q, 0.707 + q * radius + 0.109 * u, z, 0.008],
        ],
        12,
      );
    }
    for (const i of signs) {
      for (let j = 0; j < 3; j++)
        lock(
          j === 2 ? shine : col,
          i * (wide - 0.015),
          0.36 - 0.131 * j,
          0.506 - 0.23 * j,
          i * (0.122 + 0.084 * j),
          0.186,
        );
      lock(mid, 0.298 * i, 0.534, 0.818, 0.194 * i, 0.26);
    }
    lock(shine, 0.043, 0.632, 0.824, -0.216, 0.245);
  } else {
    for (const i of signs) {
      lock(mid, wide * i, 0.18, 0.552, 0.058 * i, 0.121);
      lock(col, i * (wide - 0.073), 0.318, 0.455, -0.018 * i, 0.125);
      lock(shine, i * 0.287, 0.536, 0.839, 0.174 * i, 0.248);
    }
    lock(col, 0, 0.592, 0.817, 0.168, 0.234);
    oval(mid, 0, 1.216, -0.513, 0.303, 0.296, 0.354, 16);
    oval('#e04b83', 0, 1.359, -0.643, 0.347, 0.164, 0.266, 18);
    for (let j = -2; j <= 2; j++) {
      const x = j * 0.094;
      sweep(
        j % 2 ? col : shine,
        [
          [x + 0.174, 0.31 - 0.061 * j, -0.965, 0.003],
          [x - 0.061, 0.677, -1.096, 0.168, 0.21],
          [x - 0.014, 1.148, -0.968, 0.163, 0.211],
          [x, 1.531, -0.921, 0.159, 0.221],
          [x, 1.604, -0.738, 0.132, 0.194],
          [x * 0.7, 1.399, -0.655, 0.081, 0.105],
        ],
        12,
      );
    }
  }
}

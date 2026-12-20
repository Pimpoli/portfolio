import * as T from './three-core.js?v=1';

export function figure(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-2.4, 2.4, 2.4, -2.4, 0.1, 50);
  const light = (color, intensity, x, y, z) => {
    const dir = new T.DirectionalLight(color, intensity);
    dir.position.set(x, y, z);
    scene.add(dir);
  };
  scene.add(new T.HemisphereLight('#fffaff', '#9d9fc7', 1.55));
  light('#fff5e9', 2.05, -4, 7, 6);
  light('#b7dbff', 0.88, 4, 2, 3);
  light('#b9caff', 2.7, 3, 5, -4);
  const group = (parent, x = 0, y = 0, z = 0) => {
    const obj = new T.Group();
    obj.position.set(x, y, z);
    parent.add(obj);
    return obj;
  };
  const player = group(scene),
    headColor = '#201c37',
    snow = '#f6f6ff';
  let spine,
    head,
    arms = [],
    lower = [],
    legs = [],
    knees = [],
    dust,
    hover;
  const meshes = new Map(),
    mats = new Map();
  function mesh(parent, key, geometry, color, x = 0, y = 0, z = 0, metal = false) {
    const mk = color + String(metal);
    if (!mats.has(mk))
      mats.set(
        mk,
        new T.MeshStandardMaterial({ color, roughness: metal ? 0.29 : 0.64, metalness: metal ? 0.25 : 0 }),
      );
    if (!meshes.has(key)) meshes.set(key, geometry());
    const obj = new T.Mesh(meshes.get(key), mats.get(mk));
    parent.add(obj);
    obj.position.set(x, y, z);
    return obj;
  }
  function box(parent, col, x, y, z, w, h, d, r = 0.065, metal = false) {
    return mesh(parent, 'b' + [w, h, d, r], () => new T.RoundedBoxGeometry(w, h, d, 2, r), col, x, y, z, metal);
  }
  function orb(parent, col, x, y, z, w, h = w, d = w) {
    const o = mesh(parent, 'ball', () => new T.SphereGeometry(1, 24, 14), col, x, y, z);
    o.scale.set(w, h, d);
    return o;
  }
  function ring(parent, col, x, y, z, r, t) {
    return mesh(parent, 'o' + [r, t], () => new T.TorusGeometry(r, t, 10, 42), col, x, y, z, true);
  }
  function cyl(parent, col, x, y, z, r, h, r2 = r) {
    return mesh(parent, 'c' + [r, h, r2], () => new T.CylinderGeometry(r, r2, h, 36), col, x, y, z, true);
  }
  function gem(parent, col, x, y, z, s, h) {
    const o = mesh(parent, 'gem', () => new T.OctahedronGeometry(1, 0), col, x, y, z, true);
    o.scale.set(s, h, s);
    return o;
  }
  function cut(parent, col, xy, x, y, z, d = 0.03) {
    const k = 'poly' + xy + ',' + d;
    return mesh(
      parent,
      k,
      () => {
        const shape = new T.Shape();
        xy.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
        shape.closePath();
        return new T.ExtrudeGeometry(shape, {
          depth: d,
          bevelEnabled: true,
          bevelSegments: 2,
          steps: 1,
          bevelSize: 0.008,
          bevelThickness: 0.008,
        });
      },
      col,
      x,
      y,
      z,
      true,
    );
  }
  function line(parent, col, x, y, z, xy, r = 0.022) {
    return mesh(
      parent,
      'line' + xy + r,
      () => new T.TubeGeometry(new T.CatmullRomCurve3(xy.map(([u, v]) => new T.Vector3(u, v, 0))), 16, r, 8, false),
      col,
      x,
      y,
      z,
    );
  }
  function mark(parent, col, m, x, y, z, scale = 1) {
    const anchor = group(parent, x, y, z);
    anchor.scale.setScalar(scale);
    if (m === 0)
      cut(
        anchor,
        col,
        [
          [-0.015, 0.23],
          [-0.18, -0.035],
          [-0.024, -0.035],
          [-0.097, -0.22],
          [0.17, 0.065],
          [0.034, 0.065],
          [0.126, 0.23],
        ],
        0,
        0,
        0,
      );
    if (m === 1)
      cut(
        anchor,
        col,
        Array.from({ length: 10 }, (_, n) => {
          const a = (Math.PI * n) / 5,
            r = n % 2 ? 0.112 : 0.23;
          return [Math.sin(a) * r, Math.cos(a) * r];
        }),
        0,
        0,
        0,
      );
    if (m === 2) {
      orb(anchor, col, 0, 0, 0, 0.148, 0.148, 0.06);
      const r = ring(anchor, col, 0, 0, 0.04, 0.25, 0.025);
      r.scale.y = 0.33;
      r.rotation.z = 0.55;
    }
  }
  // Sombra de contacto y base de estudio. Los accesorios comparten geometría y materiales.
  const platform = group(scene);
  cyl(platform, '#6b68aa', 0, -0.1, 0, 1.48, 0.11);
  cyl(platform, '#9697dc', 0, -0.037, 0, 1.44, 0.027);
  ring(platform, '#d9eaff', 0, -0.01, 0, 1.34, 0.013).rotation.x = Math.PI / 2;
  const sh = orb(platform, '#615d9a', 0, -0.01, 0, 0.94, 0.015, 0.54);
  function update(v) {
    player.clear();
    arms = [];
    lower = [];
    legs = [];
    knees = [];
    dust = null;
    hover = null;
    const { suit: s, accent: a, legs: l, skin: k, hat, face, mark: m, cap, back, jacket, glasses: g } = v;
    spine = group(player, 0, 1.29, 0);
    box(spine, s, 0, 0.57, 0, 1.19, 1.22, 0.72, 0.19);
    box(spine, a, 0, 0.087, 0, 1.19, 0.137, 0.72, 0.06);
    box(spine, l, 0, 0.166, 0.365, 0.32, 0.127, 0.056, 0.028);
    box(spine, snow, 0, 0.167, 0.399, 0.17, 0.047, 0.018, 0.009);
    cyl(spine, k, 0, 1.22, 0, 0.32, 0.29);
    const collar = ring(spine, a, 0, 1.147, 0, 0.36, 0.086);
    collar.rotation.x = Math.PI / 2;
    collar.scale.y = 0.83;
    mark(spine, a, m, jacket ? 0.31 : 0, jacket ? 0.8 : 0.64, 0.375, jacket ? 0.52 : 1);
    if (jacket === 1) {
      box(spine, snow, 0, 0.639, 0.367, 0.068, 0.92, 0.024, 0.01);
      for (let i = 0; i < 4; i++) orb(spine, l, 0, 0.37 + i * 0.19, 0.39, 0.023);
    } else if (jacket === 2) {
      for (let i = 0; i < 2; i++)
        box(spine, i ? snow : a, 0, 0.65 - i * 0.177, 0.372, 1.18, i ? 0.042 : 0.19, 0.025, 0.011).rotation.z = 0.47;
    } else if (jacket === 3) {
      cut(
        spine,
        snow,
        [
          [-0.29, 1.12],
          [0.29, 1.12],
          [0, 0.43],
        ],
        0,
        0,
        0.362,
      );
      cut(
        spine,
        a,
        [
          [-0.092, 1.08],
          [0.092, 1.08],
          [0.04, 0.96],
          [0.09, 0.69],
          [0, 0.56],
          [-0.09, 0.69],
          [-0.04, 0.96],
        ],
        0,
        0,
        0.401,
      );
    }
    for (const side of [-1, 1]) {
      if (jacket === 4)
        line(
          spine,
          a,
          0,
          0,
          0.384,
          [
            [side * 0.41, 0.99],
            [side * 0.22, 0.79],
            [side * 0.22, 0.5],
            [side * 0.41, 0.31],
          ],
          0.045,
        );
      const shoulder = group(spine, side * 0.794, 0.969, 0),
        elbow = group(shoulder, 0, -0.46, 0);
      arms.push(shoulder);
      lower.push(elbow);
      box(shoulder, jacket === 1 ? a : s, 0, -0.128, 0, 0.46, 0.672, 0.635, 0.16);
      box(elbow, s, 0, -0.125, 0, 0.445, 0.425, 0.589, 0.12);
      box(elbow, a, 0, -0.254, 0, 0.458, 0.159, 0.605, 0.069);
      box(elbow, k, 0, -0.479, 0.018, 0.394, 0.39, 0.5, 0.147);
      orb(elbow, k, side * -0.133, -0.446, 0.234, 0.121, 0.134, 0.1);
      const hip = group(player, side * 0.317, 1.39, 0),
        knee = group(hip, 0, -0.54, 0);
      legs.push(hip);
      knees.push(knee);
      box(hip, l, 0, -0.25, 0, 0.575, 0.661, 0.606, 0.123);
      box(knee, l, 0, -0.174, 0, 0.548, 0.563, 0.6, 0.096);
      box(knee, a, 0, -0.497, 0.085, 0.581, 0.358, 0.838, 0.113);
      box(knee, snow, 0, -0.761, 0.093, 0.627, 0.17, 0.881, 0.07);
      box(knee, headColor, 0, -0.661, 0.091, 0.604, 0.083, 0.85, 0.034);
      for (const y of [-0.51, -0.41]) box(knee, snow, 0, y, 0.5, 0.29, 0.035, 0.022, 0.01);
      box(knee, snow, side * 0.295, -0.51, 0.09, 0.026, 0.084, 0.313, 0.012).rotation.x = 0.3;
    }
    head = group(spine, 0, 1.253, 0);
    box(head, k, 0, 0.632, 0, 1.404, 1.259, 1.2, 0.31);
    for (const side of [-1, 1]) {
      orb(head, k, side * 0.704, 0.537, 0, 0.121, 0.149, 0.115);
      if (face === 2 || (face === 1 && side === 1)) {
        line(
          head,
          headColor,
          side * 0.292,
          0.57,
          0.615,
          [
            [-0.11, 0],
            [0, 0.071],
            [0.11, 0],
          ],
          0.029,
        );
      } else {
        box(head, headColor, side * 0.285, 0.605, 0.612, 0.112, 0.225, 0.054, 0.05);
        orb(head, snow, side * 0.285 - 0.017, 0.661, 0.642, 0.024);
      }
    }
    if (face === 2) {
      cut(
        head,
        headColor,
        [
          [-0.161, 0.357],
          [0.161, 0.357],
          [0.113, 0.259],
          [0.04, 0.22],
          [-0.058, 0.22],
          [-0.115, 0.254],
        ],
        0,
        0,
        0.607,
      );
      orb(head, '#fb799b', 0, 0.251, 0.64, 0.075, 0.028, 0.02);
    } else
      line(
        head,
        headColor,
        0,
        0.328,
        0.609,
        [
          [-0.146, 0.035],
          [-0.078, -0.017],
          [0.015, -0.029],
          [0.103, 0],
          [0.154, 0.045],
        ],
        0.026,
      );
    if (g || face === 3) {
      for (const i of [-1, 1]) box(head, headColor, 0.69 * i, 0.67, 0.29, 0.042, 0.067, 0.79, 0.02);
      if (g === 1) {
        for (const i of [-1, 1]) ring(head, headColor, i * 0.316, 0.593, 0.689, 0.247, 0.028);
        box(head, headColor, 0, 0.609, 0.69, 0.15, 0.051, 0.05);
      } else if (g === 3) {
        box(head, headColor, 0, 0.696, 0.675, 1.39, 0.115, 0.067, 0.024);
        for (const i of [-1, 1]) {
          box(head, headColor, i * 0.322, 0.578, 0.674, 0.502, 0.242, 0.076, 0.03);
          for (const j of [0, 1])
            box(head, snow, i * 0.34 + j * 0.067, 0.648 - j * 0.075, 0.72, 0.071, 0.071, 0.025, 0.006);
        }
      } else {
        box(head, headColor, 0, 0.606, 0.674, 1.37, 0.411, 0.136, 0.111);
        box(head, g ? a : '#423e63', 0, 0.606, 0.747, 1.205, 0.249, 0.031, 0.023, true);
        for (const i of [-0.43, -0.32])
          box(head, snow, i, 0.61, 0.775, 0.041, 0.205, 0.027, 0.014).rotation.z = -0.53;
      }
    }
    if (hat === 1) {
      const crown = group(head, 0, 1.13, 0);
      cyl(crown, a, 0, 0, 0, 0.782, 0.161, 0.758);
      for (let j = 0; j < 9; j++) {
        const point = group(crown);
        point.rotation.y = (j * 2 * Math.PI) / 9;
        cut(
          point,
          a,
          [
            [-0.256, 0.045],
            [0, j ? 0.381 : 0.454],
            [0.256, 0.045],
          ],
          0,
          0,
          0.713,
          0.042,
        );
        gem(point, j ? s : snow, 0, 0.086, 0.77, 0.072, 0.105);
      }
    }
    if (hat === 2) {
      box(head, a, 0, 1.123, -0.05, 1.53, 0.478, 1.34, 0.208);
      for (let i = -2; i <= 2; i++)
        box(head, a, 0.25 * i, 1.109 - 0.032 * i, 0.497, 0.396, 0.519, 0.345, 0.109).rotation.z = -0.58;
      for (const i of [-1, 1]) box(head, a, i * 0.679, 0.924, 0.021, 0.177, 0.522, 0.94, 0.082);
    }
    if (hat === 3) {
      const staff = group(lower[1], 0, -0.469, 0.33);
      cyl(staff, a, 0, 0.5, 0, 0.053, 2.47);
      gem(staff, a, 0, 1.854, 0, 0.247, 0.361);
      gem(staff, snow, 0, 1.86, 0.173, 0.106, 0.15);
    }
    if (cap === 1 || cap === 6 || cap === 5) {
      const c = cap === 5 ? '#f43c53' : s;
      box(head, c, 0, 1.176, 0, 1.556, 0.482, 1.36, 0.223);
      box(head, cap === 5 ? l : a, 0, 1.01, 0, 1.59, 0.196, 1.42, 0.095);
      if (cap === 1) {
        box(head, a, 0, 1.016, 0.646, 1.362, 0.108, 0.814, 0.052);
        mark(head, snow, 0, 0, 1.223, 0.691, 0.54);
      }
      if (cap === 6) orb(head, a, 0, 1.5, 0, 0.19);
      if (cap === 5) {
        cyl(head, l, 0, 1.431, 0, 0.381, 0.088);
        cyl(head, '#fa3045', 0, 1.507, 0, 0.313, 0.12);
        box(head, snow, -0.175, 1.204, 0.682, 0.49, 0.06, 0.038);
      }
    } else if (cap === 2) {
      for (const i of [-1, 1]) {
        const ear = group(head, i * 0.454, 1.134, 0);
        ear.rotation.z = -0.27 * i;
        cut(
          ear,
          s,
          [
            [-0.279, 0],
            [0, 0.491],
            [0.279, 0],
          ],
          0,
          0,
          -0.196,
          0.39,
        );
        cut(
          ear,
          a,
          [
            [-0.166, 0.064],
            [0, 0.346],
            [0.166, 0.064],
          ],
          0,
          0,
          0.203,
        );
      }
    } else if (cap === 3) {
      line(
        head,
        a,
        0,
        0,
        0,
        [
          [-0.776, 0.552],
          [-0.771, 1.1],
          [-0.468, 1.364],
          [0.471, 1.364],
          [0.772, 1.1],
          [0.779, 0.56],
        ],
        0.071,
      );
      for (const i of [-1, 1]) {
        box(head, l, i * 0.753, 0.618, 0, 0.287, 0.672, 0.596, 0.138);
        cyl(head, a, i * 0.904, 0.62, 0, 0.226, 0.089).rotation.z = Math.PI / 2;
      }
    } else if (cap === 4) {
      hover = ring(head, a, 0, 1.521, 0, 0.841, 0.057);
      hover.rotation.x = 1.42;
    }
    if (back === 3) {
      box(spine, a, 0, 0.57, -0.547, 1.21, 1.104, 0.549, 0.193);
      box(spine, l, 0, 0.446, -0.825, 0.916, 0.556, 0.138, 0.059);
      for (const i of [-1, 1]) box(spine, l, i * 0.462, 0.681, 0, 0.121, 1.12, 0.806, 0.057);
    }
    if (back === 1 || back === 2 || back === 4) {
      dust = group(spine, 0, 0.571, -0.503);
      for (const side of [-1, 1]) {
        const mount = group(dust);
        mount.rotation.y = side === 1 ? 0 : Math.PI;
        if (back === 1) {
          cyl(mount, l, 0.664, 0, 0, 0.241, 1.22);
          cyl(mount, a, 0.664, 0.133, 0, 0.25, 0.51);
          gem(mount, '#ff9941', 0.664, -0.673, 0, 0.186, 0.359);
        }
        if (back === 2) {
          for (let k = 0; k < 3; k++) {
            const wing = group(mount, 0.17, 0.1 - 0.19 * k, 0);
            wing.rotation.z = 0.72 - 0.24 * k;
            box(wing, k === 1 ? a : snow, 0.77 - 0.094 * k, 0, 0, 1.649 - 0.192 * k, 0.281, 0.164, 0.082);
          }
        }
        if (back === 4) {
          for (const j of [0, 1, 2])
            gem(
              mount,
              j === 2 ? '#98ffff' : '#6ea4ff',
              0.51 + j * 0.3,
              0.578 - 0.19 * j,
              0,
              0.192,
              0.794,
            ).rotation.z = -0.29 - j * 0.21;
        }
      }
    }
  }
  let lastSize = '';
  function render(pose, yaw, zoom, t) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    if (lastSize !== w + 'x' + h) {
      renderer.setSize(w, h, false);
      lastSize = w + 'x' + h;
    }
    const view = Math.max(2.52, (2.13 * h) / w) / zoom;
    camera.left = (-view * w) / h;
    camera.right = -camera.left;
    camera.top = view;
    camera.bottom = -view;
    const y = 2.067 + (zoom - 1) * 1.25;
    camera.position.set(0, y + 1.56, 10);
    camera.lookAt(0, y, 0);
    camera.updateProjectionMatrix();
    player.rotation.y = yaw;
    spine.position.set(pose.side, 1.29 + pose.lift, 0);
    spine.rotation.set(0.01, pose.turn, pose.lean);
    head.rotation.set(0.036 * Math.sin(t * 2), -0.45 * pose.turn, pose.head);
    if (dust) dust.rotation.z = pose.head * 0.5;
    if (hover) hover.position.y = 1.521 + 0.044 * Math.sin(t * 2.75);
    sh.scale.x = 0.94 - 0.4 * pose.lift;
    for (const [idx, sign] of ['L', 'R'].entries()) {
      const i = 2 * idx - 1;
      arms[idx].rotation.set(pose['swing' + sign], 0, i * pose['arm' + sign]);
      lower[idx].rotation.set(-0.098, 0, i * pose['elbow' + sign]);
      legs[idx].rotation.x = pose['stride' + sign];
      knees[idx].rotation.x = pose['knee' + sign];
      legs[idx].position.y = 1.39 + pose['lift' + sign];
    }
    renderer.render(scene, camera);
  }
  return {
    update,
    render,
    dispose() {
      for (const m of meshes.values()) m.dispose();
      for (const m of mats.values()) m.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

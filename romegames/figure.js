import { builder, haircut, holidayHead, holidayBack } from './winter.js?v=4';
import { atelier, tint, hairstyle } from './atelier.js?v=1';
import * as T from './three-core.js?v=2';
import { limbPose, studioScale } from './motion.js?v=3';
import { fabrics, faceArt, hairColors } from './appearance.js?v=8';
import { studio } from './studio.js?v=1';
import { attachCreator, disposeItems } from './items.js?v=6';
import { zonas, zoneColors, wornPieces } from './zonas.js?v=1';
import { piece, fetchPieces, shape, perch, armTop } from './piezas.js?v=1';

export function figure(canvas, invalidate = () => {}, notify = () => {}, game = false) {
  const renderer =
    canvas && new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  if (renderer) renderer.outputColorSpace = T.SRGBColorSpace;
  if (renderer) renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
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
  // El último nodo proyecta al plano de la cámara después de la animación.
  const plane = group(scene),
    player = group(plane),
    headColor = '#201c37',
    snow = '#f6f6ff';
  const anchors = new Map();
  const anchor = (slot) => anchors.get(slot);
  let revision = 0,
    flat = false,
    skeleton = 15,
    classic = false,
    scale = 1,
    base = 1.29,
    edge = 2.13,
    top = 4.587,
    bottom = -0.453,
    pelvis,
    spine,
    head,
    arms = [],
    lower = [],
    hands = [],
    legs = [],
    knees = [],
    feet = [],
    dust,
    hover,
    rider,
    ready = Promise.resolve();
  const motion = [],
    exports = [];
  const art = atelier({ group, mesh, box, orb, ring, cyl, gem, cut, line, patch, stripe }, (fn) =>
    motion.push(fn),
  );
  let layer = 'platform';
  const meshes = new Map(),
    mats = new Map();
  function mesh(parent, key, geometry, color, x = 0, y = 0, z = 0, metal = false) {
    const mk = color + (flat ? ':flat' : String(metal));
    if (!mats.has(mk))
      mats.set(
        mk,
        flat
          ? new T.MeshBasicMaterial({ color })
          : new T.MeshStandardMaterial({ color, roughness: metal ? 0.29 : 0.64, metalness: metal ? 0.25 : 0 }),
      );
    if (!meshes.has(key)) meshes.set(key, geometry());
    const obj = new T.Mesh(meshes.get(key), mats.get(mk));
    obj.userData.layer = layer;
    parent.add(obj);
    obj.position.set(x, y, z);
    return obj;
  }
  // Una zona de una pieza: su color por la sombra que trae cada vértice
  function shaded(parent, key, color) {
    const mk = color + ':zone' + flat;
    if (!mats.has(mk))
      mats.set(mk, flat ? new T.MeshBasicMaterial({ color, vertexColors: true }) : new T.MeshStandardMaterial({ color, vertexColors: true, roughness: 0.66 }));
    const obj = new T.Mesh(meshes.get(key), mats.get(mk));
    obj.userData.layer = layer;
    parent.add(obj);
  }
  function box(parent, col, x, y, z, w, h, d, r = 0.065, metal = false) {
    return mesh(
      parent,
      'b' + [w, h, d, r],
      () => new T.RoundedBoxGeometry(w, h, d, game ? 1 : 2, r),
      col,
      x,
      y,
      z,
      metal,
    );
  }
  function orb(parent, col, x, y, z, w, h = w, d = w) {
    const o = mesh(parent, 'ball', () => new T.SphereGeometry(1, game ? 10 : 24, game ? 7 : 14), col, x, y, z);
    o.scale.set(w, h, d);
    return o;
  }
  function ring(parent, col, x, y, z, r, t) {
    return mesh(
      parent,
      'o' + [r, t],
      () => new T.TorusGeometry(r, t, game ? 6 : 10, game ? 20 : 42),
      col,
      x,
      y,
      z,
      true,
    );
  }
  function cyl(parent, col, x, y, z, r, h, r2 = r) {
    return mesh(
      parent,
      'c' + [r, h, r2],
      () => new T.CylinderGeometry(r, r2, h, game ? 16 : 36),
      col,
      x,
      y,
      z,
      true,
    );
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
      () =>
        new T.TubeGeometry(new T.CatmullRomCurve3(xy.map(([u, v]) => new T.Vector3(u, v, 0))), 16, r, 8, false),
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
  // Cada malla de Studio conserva su centro original. Solo desplazamos el origen hasta la articulación.
  function studioPart(node, part, color, x, y) {
    const data = studio[skeleton][part];
    const obj = mesh(
      node,
      'studio-' + skeleton + '-' + part,
      () => {
        const shape = new T.BufferGeometry();
        shape.setAttribute('position', new T.Float32BufferAttribute(data.v, 3));
        shape.setAttribute('normal', new T.Float32BufferAttribute(data.n, 3));
        shape.setIndex(data.i);
        return shape;
      },
      color,
      data.center[0] - x,
      data.center[1] - y,
      data.center[2],
    );
    obj.name = part;
  }

  // Los estampados se triangulan en un solo plano. No tienen cara posterior ni relieve lateral.
  function patch(node, color, points, z, indices = null) {
    return mesh(
      node,
      'print' + points,
      () => {
        const geometry = new T.BufferGeometry();
        geometry.setAttribute(
          'position',
          new T.Float32BufferAttribute(
            points.flatMap(([x, y]) => [x, y, 0]),
            3,
          ),
        );
        if (!indices) {
          const area = points.reduce((sum, [x, y], j) => {
            const [u, v] = points[(j + 1) % points.length];
            return sum + x * v - y * u;
          }, 0);
          indices = [];
          for (let j = 2; j < points.length; j++) indices.push(0, ...(area > 0 ? [j - 1, j] : [j, j - 1]));
        }
        geometry.setIndex(indices);
        geometry.computeVertexNormals();
        return geometry;
      },
      color,
      0,
      0,
      z,
    );
  }
  function stripe(node, col, x, y, z, w, h) {
    return mesh(node, 'stripe' + [w, h], () => new T.PlaneGeometry(w, h), col, x, y, z);
  }
  function orbit(node, trim) {
    patch(
      node,
      '#77b8ff',
      Array.from({ length: 40 }, (_, i) => [
        0.214 * Math.cos((i * Math.PI) / 20),
        0.685 + 0.214 * Math.sin((i * Math.PI) / 20),
      ]),
      0.369,
    );
    patch(
      node,
      trim,
      [
        [-0.184, 0.79],
        [-0.132, 0.852],
        [0.191, 0.773],
        [0.213, 0.713],
      ],
      0.373,
    );
    patch(
      node,
      '#487bdd',
      [
        [-0.178, 0.571],
        [0.191, 0.626],
        [0.157, 0.541],
        [0.074, 0.485],
        [-0.033, 0.475],
        [-0.127, 0.515],
      ],
      0.373,
    );
    for (const half of [0, 1]) {
      const vertices = [],
        index = [];
      for (let j = 0; j <= 24; j++) {
        const angle = Math.PI * (half + j / 24);
        for (const delta of [-0.022, 0.022]) {
          const x = (0.364 + delta) * Math.cos(angle),
            y = (0.102 + delta) * Math.sin(angle);
          vertices.push([
            x * Math.cos(0.38) - y * Math.sin(0.38),
            0.685 + x * Math.sin(0.38) + y * Math.cos(0.38),
          ]);
        }
        const i = 2 * j;
        if (j) index.push(i - 2, i - 1, i, i, i - 1, i + 1);
      }
      patch(node, '#ff8368', vertices, half ? 0.377 : 0.365, index);
    }
    for (const [x, y, r] of [
      [-0.337, 0.858, 0.053],
      [0.321, 0.511, 0.04],
      [-0.212, 0.942, 0.024],
      [0.255, 0.925, 0.027],
    ]) {
      const points = [[x, y]],
        index = [];
      for (let j = 0; j < 8; j++) {
        const a = (j * Math.PI) / 4,
          d = r * (j % 2 ? 0.33 : 1);
        points.push([x + d * Math.cos(a), y + 1.25 * d * Math.sin(a)]);
        index.push(0, j + 1, ((j + 1) % 8) + 1);
      }
      patch(node, '#fff4da', points, 0.367, index);
    }
  }
  function finishLine(node, trim) {
    patch(
      node,
      trim,
      [
        [-0.425, 0.458],
        [0.425, 0.853],
        [0.425, 0.997],
        [-0.425, 0.602],
      ],
      0.366,
    );
    patch(
      node,
      trim,
      [
        [-0.425, 0.373],
        [0.425, 0.768],
        [0.425, 0.806],
        [-0.425, 0.411],
      ],
      0.366,
    );
    stripe(node, '#1d2435', -0.216, 0.837, 0.37, 0.403, 0.253);
    for (let row = -1; row <= 1; row++)
      for (let col = -2; col <= 2; col++)
        if ((row + col + 1) % 2 === 0)
          stripe(node, trim, -0.216 + 0.075 * col, 0.837 + 0.075 * row, 0.374, 0.075, 0.075);
  }
  function hood(node, shirt, trim) {
    const border = '#6449b3';
    box(node, trim, 0, 0.961, -0.394, 0.94, 0.579, 0.38, 0.183);
    const hood = ring(node, shirt, 0, 1.154, -0.07, 0.421, 0.113);
    hood.rotation.x = Math.PI / 2;
    hood.scale.y = 0.922;
    box(node, trim, 0, 0.283, 0, 1.21, 0.116, 0.761, 0.056);
    cut(
      node,
      trim,
      [
        [-0.352, 0.345],
        [-0.352, 0.476],
        [-0.214, 0.633],
        [0.214, 0.633],
        [0.352, 0.476],
        [0.352, 0.345],
      ],
      0,
      0,
      0.348,
      0.099,
    );
    box(node, border, 0, 0.361, 0.443, 0.665, 0.025, 0.018, 0.009);
    for (const i of [-1, 1]) {
      line(
        node,
        border,
        0,
        0,
        0.449,
        [
          [i * 0.338, 0.463],
          [i * 0.276, 0.532],
          [i * 0.206, 0.612],
        ],
        0.019,
      );
      cyl(node, border, i * 0.147, 1.063, 0.402, 0.045, 0.046).rotation.x = Math.PI / 2;
      const end = i < 0 ? 0.731 : 0.816;
      line(
        node,
        '#f6f3ff',
        0,
        0,
        0.432,
        [
          [i * 0.147, 1.062],
          [i * 0.123, 0.922],
          [i * 0.145, end],
        ],
        0.022,
      );
      cyl(node, border, i * 0.145, end, 0.432, 0.028, 0.067);
    }
  }
  function vest(node, dye) {
    const base = dye || '#176462',
      panel = dye ? tint(dye, 0.16) : '#21827b',
      strap = dye ? tint(dye, -0.38) : '#123e45',
      buckle = '#ffb44d';
    box(node, base, 0, 0.702, -0.359, 1.174, 0.939, 0.161, 0.08);
    for (const i of [-1, 1]) {
      box(node, base, i * 0.278, 0.687, 0.351, 0.525, 0.914, 0.158, 0.076);
      for (let j = 0; j < 3; j++)
        box(node, panel, i * 0.281, 0.387 + j * 0.273, 0.411, 0.487, 0.268, 0.107, 0.05);
      box(node, strap, i * 0.35, 1.019, 0.403, 0.112, 0.338, 0.152, 0.047);
      box(node, strap, i * 0.35, 1.153, 0, 0.112, 0.11, 0.858, 0.042);
      box(node, buckle, i * 0.35, 0.909, 0.486, 0.142, 0.091, 0.038, 0.018);
      box(node, strap, i * 0.35, 0.909, 0.505, 0.077, 0.036, 0.011, 0.005);
      box(node, base, i * 0.281, 0.513, 0.485, 0.36, 0.275, 0.164, 0.047);
      box(node, panel, i * 0.281, 0.614, 0.558, 0.375, 0.12, 0.065, 0.03);
      box(node, buckle, i * 0.281, 0.553, 0.591, 0.058, 0.083, 0.021, 0.01);
    }
    box(node, strap, 0, 0.676, 0.437, 0.063, 0.833, 0.061, 0.027);
    box(node, buckle, 0, 1.007, 0.471, 0.067, 0.112, 0.038, 0.015);
  }
  function trousers(pants, side, hip, knee, base) {
    layer = 'pants';
    if (!pants) return;
    const block = skeleton === 6;
    const upper = group(hip);
    if (classic) {
      if (!block) upper.scale.set(0.993, 0.91, 0.973);
    } else if (block) upper.scale.set(0.6, 0.51, 0.628);
    else upper.scale.set(0.575, 0.48, 0.606);
    if (pants >= 3) {
      art.leg(upper, pants, side, block ? 1.9 : 0.91, false, base);
      if (!block) {
        const shin = group(knee);
        if (classic) shin.scale.set(0.963, 0.95, 0.973);
        else shin.scale.set(0.548, 0.4, 0.6);
        art.leg(shin, pants, side, 0.91, true, base);
      }
    } else if (pants === 1) {
      const seam = (leg, length, stitches) => {
        stripe(leg, '#6b95bc', side * 0.3, -length / 2, 0.501, 0.104, length);
        for (let j = 0; j < stitches; j++)
          stripe(leg, '#f6c980', side * 0.214, -0.18 - 0.14 * j, 0.503, 0.025, 0.068);
      };
      seam(upper, block ? 1.9 : 0.91, block ? 12 : 5);
      if (!block) {
        const shin = group(knee);
        if (classic) shin.scale.set(0.963, 0.95, 0.973);
        else shin.scale.set(0.548, 0.4, 0.6);
        seam(shin, 0.91, 5);
      }
    } else {
      for (const y of [-0.29, -0.746]) box(upper, '#303f3a', 0, y, 0, 1.016, 0.107, 1.018, 0.047);
      box(upper, base, side * 0.5, -0.55, 0.075, 0.235, 0.51, 0.675, 0.075);
      box(
        upper,
        base === '#596156' ? '#7e8774' : tint(base, 0.21),
        side * 0.545,
        -0.37,
        0.07,
        0.21,
        0.2,
        0.715,
        0.043,
      );
      box(upper, '#d9b161', side * 0.652, -0.435, 0.07, 0.047, 0.114, 0.142, 0.023);
    }
  }

  function studioLimbs(v, cloth, side, shoulder, hip, pivotX, pivotY) {
    const armColor = v.jacket === 1 ? v.accent : v.suit;
    const longSleeve = [9, 11, 12].includes(v.jacket);
    // La media vuelta de la exportación sitúa la izquierda del personaje en +X.
    const prefix = side > 0 ? 'Left' : 'Right';
    const x = 0.5 * side;
    if (skeleton === 6) {
      studioPart(shoulder, prefix + ' Arm', v.skin, pivotX, pivotY);
      if (cloth.hoodie || longSleeve) {
        box(shoulder, armColor, 0, -0.27, 0, 1.04, 1.57, 1.02, 0.085);
        box(shoulder, cloth.trim, 0, -1.11, 0, 1.05, 0.19, 1.025, 0.045);
      } else {
        box(shoulder, armColor, 0, 0.09, 0, 1.012, 0.84, 0.992, 0.04);
        if (cloth.print) box(shoulder, cloth.trim, 0, -0.29, 0, 1.03, 0.115, 1.012, 0.025);
      }
      studioPart(hip, prefix + ' Leg', v.legs, x, 2);
      return;
    }
    const elbow = group(shoulder, 0, -0.7738);
    const wrist = group(elbow, 0, -0.807);
    const knee = group(hip, 0, -0.9207);
    const ankle = group(knee, 0, -1.0098);
    lower.push(elbow);
    hands.push(wrist);
    knees.push(knee);
    feet.push(ankle);
    studioPart(shoulder, prefix + 'UpperArm', armColor, pivotX, pivotY);
    studioPart(elbow, prefix + 'LowerArm', cloth.short ? v.skin : v.suit, pivotX, pivotY - 0.7738);
    if (cloth.print) box(shoulder, cloth.trim, 0, -0.62, 0, 1.012, 0.11, 0.99, 0.034);
    if (cloth.hoodie) {
      box(shoulder, v.suit, 0, -0.405, 0, 1.035, 1.21, 1.015, 0.1);
      box(elbow, v.suit, 0, -0.253, 0, 1.005, 0.86, 1.033, 0.1);
      box(elbow, cloth.trim, 0, -0.716, 0, 1.022, 0.19, 1.041, 0.044);
    }
    if (longSleeve) box(elbow, cloth.trim, 0, -0.716, 0, 1.022, 0.186, 1.041, 0.04);
    studioPart(wrist, prefix + 'Hand', v.skin, pivotX, pivotY - 0.7738 - 0.807);
    studioPart(hip, prefix + 'UpperLeg', v.legs, x, 2.1925);
    studioPart(knee, prefix + 'LowerLeg', v.legs, x, 2.1925 - 0.9207);
    studioPart(ankle, prefix + 'Foot', v.accent, x, 0.262);
  }

  function drawFace(face) {
    const ink = '#171621';
    const gesture = face >= 4 && face <= 17;
    // La adaptación a la superficie se guarda una vez por gesto y estilo.
    const bend = (obj, key) => {
      if (!meshes.has(key)) {
        obj.updateMatrix();
        const shape = obj.geometry.clone().applyMatrix4(obj.matrix);
        if (gesture) {
          const unit = classic ? 0.008 : 0.01;
          shape.scale(unit, unit, unit).translate(0, classic ? 0.666 : 0.625, 0);
        }
        const { position, normal } = shape.attributes;
        const n = new T.Vector3();
        for (let i = 0; i < position.count; i++) {
          const x = position.getX(i),
            depth = classic ? Math.sqrt(0.36 - x * x) : 0.6;
          position.setZ(i, position.getZ(i) + depth + 0.004);
          if (!classic) continue;
          n.fromBufferAttribute(normal, i);
          n.x += (n.z * x) / depth;
          n.normalize();
          normal.setXYZ(i, n.x, n.y, n.z);
        }
        shape.computeBoundingSphere();
        meshes.set(key, shape);
      }
      obj.geometry = meshes.get(key);
      obj.position.setScalar(0);
      obj.scale.setScalar(1);
    };
    if (gesture) {
      let index = 0;
      const paint = (obj) => bend(obj, `face:${classic}:${face}:${index++}`);
      const pairs = (points) =>
        Array.from({ length: points.length / 2 }, (_, i) => [points[2 * i], points[2 * i + 1]]);
      faceArt(face, {
        oval(color, x, y, rx, ry, layer = 0) {
          paint(orb(head, color, x, y, 0.65 + layer * 1.55, rx, ry, 1.35));
        },
        line: (color, points, radius, layer = 0) =>
          paint(line(head, color, 0, 0, 0.35 + layer * 1.55, pairs(points), radius)),
        fill(color, points, layer = 0) {
          paint(cut(head, color, pairs(points), 0, 0, -0.5 + layer * 1.55, 2.3));
        },
      });
      return;
    }
    for (const side of [-1, 1]) {
      const x = 0.165 * side;
      if (face === 2 || (face === 1 && side === 1))
        bend(
          line(
            head,
            ink,
            x,
            0.69,
            0,
            [
              [-0.0725, 0],
              [0, 0.053],
              [0.0725, 0],
            ],
            0.017,
          ),
          'wink' + side,
        );
      else bend(orb(head, ink, x, 0.704, 0, 0.042, 0.086, 0.018), 'eye' + side);
    }
    if (face === 2)
      bend(
        cut(
          head,
          ink,
          [
            [-0.16, 0.548],
            [0.16, 0.548],
            [0.125, 0.458],
            [0.065, 0.413],
            [0, 0.401],
            [-0.065, 0.413],
            [-0.125, 0.458],
          ],
          0,
          0,
          0,
          0.018,
        ),
        'laugh',
      );
    else
      bend(
        line(
          head,
          ink,
          0,
          0,
          0,
          [
            [-0.225, 0.59],
            [-0.15, 0.543],
            [0, 0.525],
            [0.15, 0.543],
            [0.225, 0.59],
          ],
          0.017,
        ),
        'smile',
      );
  }

  // Sombra de contacto y base de estudio. Los accesorios comparten geometría y materiales.
  const platform = group(scene);
  cyl(platform, '#6b68aa', 0, -0.1, 0, 1.48, 0.11);
  cyl(platform, '#9697dc', 0, -0.037, 0, 1.44, 0.027);
  ring(platform, '#d9eaff', 0, -0.01, 0, 1.34, 0.013).rotation.x = Math.PI / 2;
  const sh = orb(platform, '#615d9a', 0, -0.01, 0, 0.94, 0.015, 0.54);
  // Calculamos el encuadre una vez cuando se incorpora una prenda de creador.
  // El radio horizontal deja margen para girarla incluso si sobresale por la espalda.
  function fitItem(mount) {
    mount.updateWorldMatrix(true, true);
    const inverse = mount.matrixWorld.clone().invert();
    const offsetY = base + (mount.parent === head ? head.position.y * scale : 0);
    const size = mount.parent.scale.clone().multiplyScalar(scale);
    const point = new T.Vector3();
    mount.traverse((node) => {
      const points = node.geometry?.attributes?.position;
      if (!points) return;
      const local = inverse.clone().multiply(node.matrixWorld);
      for (let i = 0; i < points.count; i++) {
        point.fromBufferAttribute(points, i).applyMatrix4(local).add(mount.position).multiply(size);
        const radius = 1.2 * Math.hypot(point.x, point.z);
        const margin = 0.28 + 0.29 * radius;
        edge = Math.max(edge, radius + 0.26 + 0.16 * Math.abs(point.y));
        top = Math.max(top, 1.15 * (offsetY + point.y) + margin);
        bottom = Math.min(bottom, 1.15 * (offsetY + point.y) - margin);
      }
    });
  }
  function resize(width = 100, height = 100) {
    // Escala a partir de la planta del pie. La cámara conserva el tamaño de referencia.
    const w = width / 100;
    player.scale.set(w, height / 100, w);
    plane.scale.z = flat ? 0.04 / w : 1;
    sh.scale.z = 0.54 * w;
  }
  function update(v, forced = !canvas) {
    const build = ++revision;
    // Se deja lo que ya se ve hasta tener las piezas, para que no aparezca calvo un momento
    if (!forced && wornPieces(v).some((sku) => !piece(sku))) {
      ready = fetchPieces(v)
        .catch(() => {
          if (build === revision) notify('Una pieza no se pudo cargar. Comprueba tu conexión.');
        })
        .then(() => {
          if (build !== revision) return;
          update(v, true);
          invalidate();
        });
      return;
    }
    disposeItems(player);
    player.clear();
    anchors.clear();
    motion.length = exports.length = 0;
    flat = v.dim === 2;
    skeleton = v.rig === 6 ? 6 : 15;
    const block = skeleton === 6;
    classic = v.style !== 1;
    scale = classic ? studioScale(skeleton) : 1;
    const origin = classic ? (block ? 2 : 2.1925) : 1.29;
    base = origin * scale;
    edge = v.hat === 3 ? 3.37 : classic ? 2.8 : 2.57;
    top = v.cap === 4 || v.hat === 3 ? 5.31 : 5.12;
    if (v.cap >= 7 || v.hair === 5) top = Math.max(top, classic ? 5.39 : 5.67);
    if (v.back === 7) edge = Math.max(edge, 2.88);
    if (v.hair >= 9 || v.extraWear?.length || v.cap >= 11) top = Math.max(top, classic ? 5.91 : 6.17);
    bottom = -0.453;
    // Conservamos solo un margen Z para ordenar la superficie visible (ojos, lentes y ropa).
    resize(v.width, v.height);
    platform.visible = !flat;
    camera.near = flat ? 9 : 0.1;
    camera.far = flat ? 11 : 50;
    arms = [];
    lower = [];
    hands = [];
    legs = [];
    knees = [];
    feet = [];
    dust = null;
    hover = rider = null;
    const worn = wornPieces(v);
    const made = (slot) => worn.includes(slot + v[slot]);
    const cloth = fabrics(v);
    if (made('jacket')) cloth.hoodie = false;
    const { trim, short, hoodie } = cloth;
    const body = v.bodyColors || {};
    const s = (!v.jacket && !v.custom?.jacket && body.torso) || cloth.shirt;
    const l = cloth.trousers;
    const { accent: a, hat, face, mark: m, back, jacket, glasses: g } = v;
    const k = body.head || v.skin;
    const puff = hoodie ? 0.025 : 0;
    layer = 'torso';
    spine = group(player, 0, base);
    pelvis = block ? spine : group(player, 0, base);
    const outfit = classic ? group(spine) : spine;
    if (classic) {
      spine.scale.setScalar(scale);
      pelvis.scale.setScalar(scale);
      // La ropa, mochilas y puntos de anclaje se ajustan al ancho, alto y fondo del torso.
      outfit.scale.set(2 / 1.19, (block ? 2 : 2.098) / 1.18, 1 / 0.72);
      if (block) studioPart(spine, 'Torso', s, 0, origin);
      else {
        studioPart(spine, 'UpperTorso', s, 0, origin);
        studioPart(pelvis, 'LowerTorso', l, 0, origin);
      }
    } else {
      if (block) {
        box(spine, s, 0, 0.57, 0, 1.19, 1.22, 0.72, 0.045);
      } else {
        box(spine, s, 0, 0.68, 0, 1.19, 1.0, 0.72, 0.17);
        box(pelvis, s, 0, 0.166, 0, 1.14, 0.441, 0.685, 0.112);
      }
      box(pelvis, trim, 0, 0.087, 0, 1.19, 0.137, 0.72, 0.06);
      box(pelvis, l, 0, 0.166, 0.365, 0.32, 0.127, 0.056, 0.028);
      box(pelvis, snow, 0, 0.167, 0.399, 0.17, 0.047, 0.018, 0.009);
      cyl(spine, k, 0, 1.22, 0, 0.32, 0.29);
      const collar = ring(spine, trim, 0, 1.147, 0, 0.36, 0.086);
      collar.rotation.x = Math.PI / 2;
      collar.scale.y = 0.83;
    }
    layer = 'details';
    if (made('jacket'));
    else if (jacket === 5) orbit(outfit, trim);
    else if (jacket === 6) finishLine(outfit, trim);
    else if (jacket === 7) hood(outfit, s, trim);
    else if (jacket === 8) vest(outfit, v.tints?.jacket8);
    else if (jacket >= 9) {
      const shell = group(outfit);
      art.coat(shell, v, s, trim);
      exports.push([shell, outfit, 'back']);
    } else mark(outfit, a, m, jacket ? 0.31 : 0, jacket ? 0.8 : 0.64, 0.375, jacket ? 0.52 : 1);
    if (jacket === 1) {
      box(outfit, snow, 0, 0.639, 0.367, 0.068, 0.92, 0.024, 0.01);
      for (let i = 0; i < 4; i++) orb(outfit, l, 0, 0.37 + i * 0.19, 0.39, 0.023);
    } else if (jacket === 2) {
      for (let i = 0; i < 2; i++)
        box(outfit, i ? snow : a, 0, 0.65 - i * 0.177, 0.372, 1.18, i ? 0.042 : 0.19, 0.025, 0.011).rotation.z =
          0.47;
    } else if (jacket === 3) {
      cut(
        outfit,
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
        outfit,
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
      layer = 'details';
      if (jacket === 4)
        line(
          outfit,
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
      const ax = side * (classic ? (block ? 1.5 : 1.4721) : block ? 0.872 : 0.794);
      const ay = classic ? (block ? 1.5 : 1.8465) : 0.969;
      layer = 'sleeves';
      const skin = body[side > 0 ? 'leftArm' : 'rightArm'] || v.skin;
      const armColor = (!jacket && body[side > 0 ? 'leftArm' : 'rightArm']) || cloth.sleeves || s;
      const legColor = (!v.pants && body[side > 0 ? 'leftLeg' : 'rightLeg']) || l;
      const shoulder = group(spine, ax, ay);
      const hip = group(player, side * (classic ? 0.5 * scale : 0.317), classic ? base : 1.39);
      arms.push(shoulder);
      legs.push(hip);
      if (classic) {
        hip.scale.setScalar(scale);
        studioLimbs(
          { ...v, skin, suit: armColor, legs: legColor },
          cloth,
          side,
          shoulder,
          hip,
          ax,
          origin + ay,
        );
        trousers(v.pants, side, hip, knees.at(-1), l);
        continue;
      }
      if (block) {
        // Las cuatro extremidades R6 permanecen rígidas, incluso al saludar.
        if (short) {
          box(shoulder, s, 0, -0.06, 0, 0.56, 0.55, 0.635, 0.045);
          box(shoulder, skin, 0, -0.57, 0, 0.55, 0.48, 0.62, 0.04);
          if (cloth.print) box(shoulder, trim, 0, -0.31, 0, 0.566, 0.08, 0.64, 0.02);
        } else {
          box(shoulder, jacket === 1 ? a : armColor, 0, -0.249, 0, 0.56 + puff, 0.926, 0.635 + puff, 0.043);
          box(shoulder, trim, 0, -0.716, 0, 0.566 + puff, 0.15, 0.64 + puff, 0.026);
        }
        box(shoulder, skin, 0, -0.947, 0, 0.549, 0.367, 0.618, 0.045);
        box(hip, legColor, 0, -0.463, 0, 0.6, 1.04, 0.628, 0.039);
      } else {
        const elbow = group(shoulder, 0, -0.46, 0);
        const wrist = group(elbow, 0, -0.32, 0);
        const knee = group(hip, 0, -0.54, 0);
        const ankle = group(knee, 0, -0.481, 0);
        lower.push(elbow);
        hands.push(wrist);
        knees.push(knee);
        feet.push(ankle);
        box(shoulder, jacket === 1 ? a : armColor, 0, -0.128, 0, 0.46 + puff, 0.672, 0.635 + puff, 0.16);
        box(elbow, short ? skin : armColor, 0, -0.125, 0, 0.445 + puff, 0.425, 0.589 + puff, 0.12);
        if (cloth.print) box(shoulder, trim, 0, -0.344, 0, 0.46, 0.08, 0.635, 0.035);
        if (!short) box(elbow, trim, 0, -0.254, 0, 0.458 + puff, 0.159, 0.605 + puff, 0.069);
        box(wrist, skin, 0, -0.159, 0.018, 0.394, 0.39, 0.5, 0.147);
        orb(wrist, skin, side * -0.133, -0.126, 0.234, 0.121, 0.134, 0.1);
        box(hip, legColor, 0, -0.25, 0, 0.575, 0.661, 0.606, 0.123);
        box(knee, legColor, 0, -0.174, 0, 0.548, 0.563, 0.6, 0.096);
      }
      trousers(v.pants, side, hip, knees.at(-1), l);
      layer = 'shoes';
      const shoe = block ? hip : feet.at(-1);
      const top = block ? -1.021 : 0;
      box(shoe, a, 0, top - 0.016, 0.085, 0.581, 0.358, 0.838, block ? 0.04 : 0.113);
      box(shoe, snow, 0, top - 0.28, 0.093, 0.627, 0.17, 0.881, block ? 0.028 : 0.07);
      box(shoe, headColor, 0, top - 0.18, 0.091, 0.604, 0.083, 0.85, 0.034);
      for (const y of [-0.029, 0.071]) box(shoe, snow, 0, top + y, 0.5, 0.29, 0.035, 0.022, 0.01);
      box(shoe, snow, side * 0.295, top - 0.029, 0.09, 0.026, 0.084, 0.313, 0.012).rotation.x = 0.3;
    }
    layer = 'face';
    if (classic) {
      const neck = studio[skeleton].Head.center[1] - 0.632;
      head = group(spine, 0, neck - origin);
      studioPart(head, 'Head', k, 0, neck);
      drawFace(face);
    } else {
      head = group(spine, 0, 1.253, 0);
      box(head, k, 0, 0.632, 0, 1.404, 1.259, 1.2, block ? 0.136 : 0.31);
      const gesture = face >= 4 && face <= 17;
      for (const side of [-1, 1]) {
        orb(head, k, side * 0.704, 0.537, 0, 0.121, 0.149, 0.115);
        if (gesture) continue;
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
      if (gesture) drawFace(face);
      else if (face === 2) {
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
    }
    layer = 'glasses';
    if (g >= 5) {
      const frames = group(head);
      art.eyewear(frames, g, v.tints?.['glasses' + g], classic);
      exports.push([frames, head, 'head']);
    } else if ((g && g !== 4) || (face === 3 && !v.custom?.glasses)) {
      const headColor = v.tints?.['glasses' + g] || '#201c37';
      const y = g === 1 ? (classic ? 0.686 : 0.648) : 0.67;
      const temple = classic && g === 1 ? 0.59 : 0.69;
      for (const i of [-1, 1]) box(head, headColor, temple * i, y, 0.29, 0.042, 0.067, 0.79, 0.02);
      if (g === 1) {
        const x = classic ? 0.224 : 0.266,
          radius = classic ? 0.19 : 0.226,
          span = temple - x - radius;
        for (const i of [-1, 1]) {
          ring(head, headColor, i * x, y, 0.689, radius, classic ? 0.021 : 0.024);
          box(head, headColor, i * (temple - span / 2), y, 0.68, span + 0.024, 0.042, 0.047, 0.017);
        }
        box(head, headColor, 0, y + 0.035, 0.69, 0.092, 0.041, 0.046, 0.019);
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
    // Separar cada pieza permite apilar y teñir un accesorio sin alterar
    // los colores ni el material compartido de sus vecinos.
    const dye = (slot, i = v[slot]) => v.tints?.[slot + i];
    const stack = (slot) =>
      [
        v[slot],
        ...(v.extraWear || []).filter((k) => k.startsWith(slot)).map((k) => Number(k.slice(slot.length))),
      ].filter(Boolean);
    const caps = stack('cap'),
      hair = stack('hair');
    function batches(target, parts, paint) {
      for (const part of parts) {
        const geom = new T.BufferGeometry();
        geom.setAttribute('position', new T.Float32BufferAttribute(part.v, 3));
        geom.setAttribute('normal', new T.Float32BufferAttribute(part.n, 3));
        geom.setIndex(part.i);
        const neutral = ['#fff7ec', '#ffba36', '#f6f6ff', '#ffffff', '#fafaff'].includes(part.color);
        const color =
          paint && !neutral
            ? tint(paint, Math.min(0.22, new T.Color(part.color).getHSL({}).l - 0.35))
            : part.color;
        const props = { color };
        const obj = new T.Mesh(
          geom,
          flat ? new T.MeshBasicMaterial(props) : new T.MeshStandardMaterial({ ...props, roughness: 0.69 }),
        );
        obj.userData.romeItem = true;
        obj.userData.layer = layer;
        target.add(obj);
      }
    }
    layer = 'hair';
    for (const [j, index] of hair.entries()) {
      if (zonas['hair' + index]) continue;
      const locks = group(head),
        b = builder();
      const look = {
        ...v,
        hair: index,
        hairTint: dye('hair', index),
        cap: caps.find((k) => [1, 5, 6, 7, 9, 10, 12, 13].includes(k)) || v.cap,
      };
      if (j) {
        locks.scale.set(1.046, 1.022, 1.038);
        locks.position.set(0.028, 0.002, -0.046);
        locks.rotation.y = 0.157;
      }
      if (index <= 8) haircut(b, look);
      else hairstyle(b, look, look.hairTint || hairColors[look.hairColor]);
      batches(locks, b.finish());
      exports.push([locks, head, 'head']);
    }
    if (g === 4) {
      layer = 'glasses';
      const glasses = group(head),
        b = builder();
      holidayHead(b, { ...v, cap: 0 });
      batches(glasses, b.finish(), dye('glasses'));
      exports.push([glasses, head, 'head']);
    }
    layer = 'hat';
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
      const staff = group(
        block ? arms[1] : hands[1],
        0,
        classic ? (block ? -1.25 : -0.13) : block ? -0.929 : -0.149,
        classic ? 0.51 : 0.33,
      );
      cyl(staff, a, 0, 0.5, 0, 0.053, 2.47);
      gem(staff, a, 0, 1.854, 0, 0.247, 0.361);
      gem(staff, snow, 0, 1.86, 0.173, 0.106, 0.15);
    }
    layer = 'cap';
    const capHost = head;
    for (const [j, cap] of caps.entries()) {
      const paint = dye('cap', cap),
        head = group(capHost),
        a = paint || v.accent,
        s = paint || cloth.shirt;
      if (j) {
        head.position.y = j * ([2, 3, 14].includes(cap) ? 0.098 : 0.232);
        head.scale.setScalar(1 + j * 0.037);
        head.rotation.y = 0.082 * j;
      }
      if (cap >= 7 || j) exports.push([head, capHost, 'head']);
      if (cap >= 11) art.headwear(head, cap, paint, v);
      else if (cap >= 7) {
        const b = builder();
        holidayHead(b, { ...v, cap, glasses: 0 });
        batches(head, b.finish(), paint);
      } else if (cap === 1 || cap === 6 || cap === 5) {
        const c = paint || (cap === 5 ? '#f43c53' : s);
        box(head, c, 0, 1.176, 0, 1.556, 0.482, 1.36, 0.223);
        box(head, cap === 5 ? l : a, 0, 1.01, 0, 1.59, 0.196, 1.42, 0.095);
        if (cap === 1) {
          box(head, a, 0, 1.016, 0.646, 1.362, 0.108, 0.814, 0.052);
          mark(head, snow, 0, 0, 1.223, 0.691, 0.54);
        }
        if (cap === 6) orb(head, a, 0, 1.5, 0, 0.19);
        if (cap === 5) {
          cyl(head, l, 0, 1.431, 0, 0.381, 0.088);
          cyl(head, paint || '#fa3045', 0, 1.507, 0, 0.313, 0.12);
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
    }
    layer = 'back';
    {
      const paint = dye('back'),
        a = paint || v.accent;
      if (back >= 7) {
        const wings = group(outfit);
        art.backpiece(wings, back, paint);
        exports.push([wings, outfit, 'back']);
      } else if (back >= 5) {
        const target = group(outfit),
          b = builder();
        holidayBack(b, back);
        batches(target, b.finish(), paint);
        exports.push([target, outfit, 'back']);
      }
      if (back === 3) {
        box(outfit, a, 0, 0.57, -0.547, 1.21, 1.104, 0.549, 0.193);
        box(outfit, l, 0, 0.446, -0.825, 0.916, 0.556, 0.138, 0.059);
        for (const i of [-1, 1]) box(outfit, l, i * 0.462, 0.681, 0, 0.121, 1.12, 0.806, 0.057);
      }
      if (back === 1 || back === 2 || back === 4) {
        dust = group(outfit, 0, 0.571, -0.503);
        for (const side of [-1, 1]) {
          const mount = group(dust);
          mount.rotation.y = side === 1 ? 0 : Math.PI;
          if (back === 1) {
            cyl(mount, paint ? tint(paint, -0.41) : l, 0.664, 0, 0, 0.241, 1.22);
            cyl(mount, a, 0.664, 0.133, 0, 0.25, 0.51);
            gem(mount, '#ff9941', 0.664, -0.673, 0, 0.186, 0.359);
          }
          if (back === 2) {
            for (let k = 0; k < 3; k++) {
              const wing = group(mount, 0.17, 0.1 - 0.19 * k, 0);
              wing.rotation.z = 0.72 - 0.24 * k;
              box(
                wing,
                k === 1 ? a : paint ? tint(paint, 0.59) : snow,
                0.77 - 0.094 * k,
                0,
                0,
                1.649 - 0.192 * k,
                0.281,
                0.164,
                0.082,
              );
            }
          }
          if (back === 4) {
            for (const j of [0, 1, 2])
              gem(
                mount,
                paint ? tint(paint, 0.18 * j) : j === 2 ? '#98ffff' : '#6ea4ff',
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

    const additions = [
      ['neck', outfit, art.necklace],
      ['front', outfit, art.front],
      ['shoulder', spine, (mount, index, color) => art.companion(mount, index, color, classic, block)],
      ['waist', pelvis, art.belt],
    ];
    for (const [slot, parent, draw] of additions) {
      if (!v[slot] || made(slot)) continue;
      layer = slot;
      const mount = group(parent);
      if (slot === 'waist' && classic) mount.scale.copy(outfit.scale);
      draw(mount, v[slot], dye(slot), v);
      exports.push([mount, outfit, 'back']);
      if (slot === 'shoulder') {
        const [x, y, z] = perch[(classic ? 0 : 1) + ':' + skeleton];
        rider = { node: mount, x, y: mount.position.y, z, top: y };
      }
    }
    // Piezas de Blender. Cada trozo cuelga de su hueso y cada zona lleva su color
    const closed = caps.some((k) => [1, 5, 6, 7, 9, 10, 12, 13].includes(k)) || hat === 1 || !!v.custom?.cap;
    const size = (classic ? 0 : 1) + ':' + skeleton;
    const limbs = { UpperArm: arms, LowerArm: block ? arms : lower, Hand: block ? arms : hands, UpperLeg: legs, LowerLeg: block ? legs : knees, Foot: block ? legs : feet };
    for (const sku of worn) {
      const parts = piece(sku);
      if (!parts) continue;
      const slot = sku.replace(/\d+$/, ''),
        paint = zoneColors(v, sku, hairColors[v.hairColor]);
      layer = slot === 'jacket' ? 'details' : slot;
      for (const [j, part] of parts.entries()) {
        const bone = part.hueso.replace(/^(Left|Right)/, '');
        const hosts =
          bone === 'Head' ? [[head, 1]]
          : bone === 'UpperTorso' ? [[spine, 1]]
          : bone === 'LowerTorso' ? [[pelvis, 1]]
          : bone === 'Hombro' ? [[spine, 1]]
          : part.hueso.startsWith('Left') && !parts.some((p) => p.hueso === 'Right' + bone) ? [[limbs[bone][1], 1], [limbs[bone][0], -1]]
          : [[limbs[bone][part.hueso.startsWith('Left') ? 1 : 0], 1]];
        const tucked = bone === 'Head' && closed;
        for (const [host, side] of hosts) {
          const node = group(host);
          const key = ['pz', sku, j, size, side, tucked].join(':');
          if (!meshes.has(key + ':0'))
            shape(part, side, classic ? 0 : 1, skeleton, tucked).forEach((g, z) => meshes.set(key + ':' + z, g));
          part.zonas.forEach(([name, color], z) => shaded(node, key + ':' + z, paint[name] || color));
          if (bone === 'Hombro') {
            const [x, y, z, scale] = perch[size];
            node.position.set(x, y, z);
            node.scale.setScalar(scale);
            rider = { node, x, y, z, top: y };
          }
          if (bone === 'Head') exports.push([node, head, 'head']);
          else if (['UpperTorso', 'LowerTorso', 'Hombro'].includes(bone)) exports.push([node, outfit, 'back']);
        }
      }
    }
    // Los puntos de ajuste están en coordenadas locales de cabeza y torso,
    // compartidas con el jugador Godot de ROME.
    anchors.set('cap', group(head, 0, 1.23, 0));
    anchors.set('glasses', group(head, 0, 0.6, 0.67));
    anchors.set('back', group(outfit, 0, 0.63, -0.36));
    anchors.set('jacket', group(outfit, 0, 0.6, 0));
    // El selector de color puede enviar cientos de tonos al arrastrarlo.
    // Mantener los que aún usa la figura y liberar los anteriores.
    if (mats.size > 128) {
      const live = new Set();
      for (const root of [platform, player])
        root.traverse((node) => {
          if (node.isMesh) live.add(node.material);
        });
      for (const [key, material] of mats)
        if (!live.has(material)) {
          material.dispose();
          mats.delete(key);
        }
    }
    if (game || !canvas) return;
    for (const [slot, sku] of Object.entries(v.custom || {})) {
      const mount = anchor(slot);
      if (!mount) continue;
      attachCreator(mount, sku, v.dim)
        .then(() => {
          if (build === revision) {
            fitItem(mount);
            invalidate();
          } else disposeItems(mount);
        })
        .catch(() => {
          if (build === revision)
            notify('Una prenda del creador no se pudo mostrar. Tu inventario sigue intacto.');
        });
    }
  }
  let lastSize = '';
  function render(pose, yaw, zoom) {
    if (!head) return;
    const w = canvas?.clientWidth ?? 480,
      h = canvas?.clientHeight ?? 480;
    if (!w || !h) return;
    if (lastSize !== w + 'x' + h) {
      renderer?.setSize(w, h, false);
      lastSize = w + 'x' + h;
    }
    const view = Math.max((top - bottom) / 2, (edge * h) / w) / zoom;
    camera.left = (-view * w) / h;
    camera.right = -camera.left;
    camera.top = view;
    camera.bottom = -view;
    const y = (top + bottom) / 2 + (zoom - 1) * 1.25;
    camera.position.set(0, y + (flat ? 0 : 1.56), 10);
    camera.lookAt(0, y, 0);
    camera.updateProjectionMatrix();
    player.rotation.y = yaw;
    spine.position.set(pose.side, base + pose.lift, 0);
    spine.rotation.set(0.01, pose.turn, pose.lean);
    if (skeleton === 15) {
      if (classic) {
        pelvis.position.copy(spine.position);
        pelvis.rotation.set(0.01, -0.3 * pose.turn, pose.lean);
      } else {
        pelvis.position.set(pose.side * 0.5, base + 0.65 * pose.lift, 0);
        pelvis.rotation.y = -0.3 * pose.turn;
      }
    }
    head.rotation.set(pose.nod, -0.45 * pose.turn, pose.head);
    if (dust) dust.rotation.z = pose.head * 0.5;
    for (const apply of motion) apply(pose);
    if (hover) hover.position.y = 1.521 + pose.halo;
    sh.scale.x = (0.94 - 0.4 * pose.lift) * player.scale.x;
    for (const [idx, sign] of ['L', 'R'].entries()) {
      const limb = limbPose(pose, skeleton, sign, classic);
      arms[idx].rotation.set(limb.swing, 0, limb.arm);
      if (classic) {
        // Mantiene el hombro unido al torso al levantar el brazo por encima de la cabeza.
        const reach =
          skeleton === 6
            ? 1.5 - Math.min(0.15, 0.08 * limb.arm ** 2)
            : 1.4721 - Math.min(0.42, 0.17 * limb.arm ** 2);
        arms[idx].position.x = idx === 0 ? -reach : reach;
      }
      legs[idx].rotation.x = limb.hip;
      legs[idx].position.y = limb.y;
      if (skeleton === 15) {
        lower[idx].rotation.set(-0.098, 0, limb.elbow);
        hands[idx].rotation.z = limb.wrist;
        knees[idx].rotation.x = limb.knee;
        feet[idx].rotation.x = limb.ankle;
      }
    }
    if (rider) {
      const top = armTop((classic ? 0 : 1) + ':' + skeleton, arms[1], skeleton === 15 && lower[1], rider.x, rider.z);
      rider.node.position.y = rider.y + Math.max(0, top - rider.top + 0.01);
      rider.node.rotation.z = -0.6 * pose.lean;
    }
    renderer?.render(scene, camera);
  }
  return {
    ready: () => ready,
    ...(!canvas && { player, exports }),
    get arms() {
      return arms;
    },
    get legs() {
      return legs;
    },
    update,
    resize,
    render,
    anchor,
    dispose() {
      revision++;
      disposeItems(player);
      anchors.clear();
      for (const m of meshes.values()) m.dispose();
      for (const m of mats.values()) m.dispose();
      renderer?.dispose();
      renderer?.forceContextLoss();
    },
  };
}

// El SDK acepta lotes en el espacio de cabeza y torso. Se usa la misma colección
// sin WebGL y con menos segmentos en las curvas, respetando el límite de cada anclaje.
export function gameCostume(look) {
  if (!look) return {};
  const source = figure(null, undefined, undefined, true);
  const output = {},
    batches = { head: new Map(), back: new Map() },
    remaining = { head: 16384, back: 16384 };
  const quantize = (n) => Math.round(n * 10000) / 10000;
  try {
    source.update(look);
    source.player.updateWorldMatrix(true, true);
    for (const [root, frame, target] of source.exports) {
      const inverse = frame.matrixWorld.clone().invert();
      root.traverse((obj) => {
        if (!obj.isMesh) return;
        const matrix = inverse.clone().multiply(obj.matrixWorld);
        const geo = obj.geometry.clone().applyMatrix4(matrix);
        const { position, normal } = geo.attributes;
        const vertices = [],
          normals = [],
          indices = [],
          index = [],
          seen = new Map();
        // Unificar costuras de las primitivas trianguladas para cabellos y gorros apilados.
        for (let j = 0; j < position.count; j++) {
          const x = quantize(position.getX(j)),
            y = quantize(position.getY(j)),
            z = quantize(position.getZ(j));
          const key = x + ',' + y + ',' + z;
          if (!seen.has(key)) {
            seen.set(key, seen.size);
            vertices.push(x, y, z);
            normals.push(quantize(normal.getX(j)), quantize(normal.getY(j)), quantize(normal.getZ(j)));
          }
          index.push(seen.get(key));
        }
        const flipped = matrix.determinant() < 0;
        const faces = geo.index?.array;
        for (let j = 0; j < (faces?.length ?? index.length); j += 3) {
          const a = index[faces ? faces[j] : j],
            b = index[faces ? faces[j + 1] : j + 1],
            c = index[faces ? faces[j + 2] : j + 2];
          if (a !== b && b !== c && a !== c) indices.push(a, flipped ? c : b, flipped ? b : c);
        }
        geo.dispose();
        if (!indices.length || indices.length > vertices.length * 3 || seen.size > remaining[target]) return;
        const color = '#' + obj.material.color.getHexString();
        if (!batches[target].has(color))
          batches[target].set(color, { color, center: [0, 0, 0], v: [], n: [], i: [] });
        const batch = batches[target].get(color),
          start = batch.v.length / 3;
        batch.v.push(...vertices);
        batch.n.push(...normals);
        for (const i of indices) batch.i.push(i + start);
        remaining[target] -= seen.size;
      });
    }
    for (const key of ['head', 'back']) if (batches[key].size) output[key] = [...batches[key].values()];
    return output;
  } finally {
    source.dispose();
  }
}

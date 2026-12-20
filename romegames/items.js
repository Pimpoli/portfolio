import { request } from './api.js?v=2';
import { creatorSku } from './appearance.js?v=4';
const engine = () => import('./three-core.js?v=2');
const assets = new Map();
const done = new WeakSet();

async function decode(sku) {
  const { sha, glb } = await request('social', { op: 'asset', sku });
  if (typeof glb !== 'string' || glb.length > 699052) throw Error('Modelo demasiado grande');
  const bytes = Uint8Array.from(atob(glb), (c) => c.charCodeAt(0));
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  if (Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('') !== sha)
    throw Error('Modelo incompleto');
  const dv = new DataView(bytes.buffer);
  const metadata = JSON.parse(new TextDecoder().decode(bytes.slice(20, 20 + dv.getUint32(12, true))));
  if (
    dv.getUint32(0, true) !== 0x46546c67 ||
    metadata.buffers?.length !== 1 ||
    metadata.buffers[0].uri != null ||
    metadata.images ||
    metadata.extensionsUsed ||
    metadata.extensionsRequired ||
    metadata.textures
  )
    throw Error('Modelo externo');
  const T = await engine();
  const gltf = await new T.GLTFLoader().parseAsync(bytes.buffer, '');
  const result = [];
  let count = 0;
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((obj) => {
    if (!obj.isMesh) return;
    const geo = obj.geometry.clone().applyMatrix4(obj.matrixWorld);
    if (!geo.attributes.normal) geo.computeVertexNormals();
    const { position: p, color: c, normal: n } = geo.attributes;
    count += p.count;
    if (count > 16384) throw Error('Presupuesto de vértices');
    const part = {
      v: [],
      n: [],
      c: [],
      i: geo.index ? Array.from(geo.index.array) : Array.from({ length: p.count }, (_, k) => k),
    };
    const color = obj.material.color;
    for (let k = 0; k < p.count; k++) {
      part.v.push(p.getX(k), p.getY(k), p.getZ(k));
      part.n.push(n.getX(k), n.getY(k), n.getZ(k));
      part.c.push(color.r * (c ? c.getX(k) : 1), color.g * (c ? c.getY(k) : 1), color.b * (c ? c.getZ(k) : 1));
    }
    result.push(part);
    geo.dispose();
    obj.geometry.dispose();
    obj.material.dispose();
  });
  if (!result.length) throw Error('Pieza vacía');
  return result;
}
function data(sku) {
  if (!creatorSku(sku)) return Promise.reject(Error('Artículo inválido'));
  if (!assets.has(sku)) {
    if (assets.size >= 20) assets.delete(assets.keys().next().value);
    assets.set(
      sku,
      decode(sku).catch((e) => {
        assets.delete(sku);
        throw e;
      }),
    );
  }
  return assets.get(sku);
}
export async function garments(avatar) {
  const result = {};
  await Promise.all(
    Object.entries(avatar?.custom || {}).map(async ([slot, sku]) => {
      result[slot] = await data(sku);
    }),
  );
  return result;
}
export async function attachCreator(mount, sku, dim) {
  const [T, parts] = await Promise.all([engine(), data(sku)]);
  if (done.has(mount)) return;
  for (const part of parts) {
    const g = new T.BufferGeometry();
    for (const [key, list] of [
      ['position', part.v],
      ['normal', part.n],
      ['color', part.c],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(list, 3));
    g.setIndex(part.i);
    const params = { vertexColors: true, side: T.DoubleSide };
    const mesh = new T.Mesh(
      g,
      dim === 2
        ? new T.MeshBasicMaterial(params)
        : new T.MeshStandardMaterial({ ...params, metalness: 0.08, roughness: 0.52 }),
    );
    mesh.userData.romeItem = true;
    mount.add(mesh);
  }
}
export function disposeItems(root) {
  root.traverse((node) => {
    if (!node.userData?.romeItem) return;
    node.geometry.dispose();
    node.material.dispose();
  });
  if (!root.parent) done.add(root);
}
// Todas las miniaturas comparten un solo contexto, sin mantener un visor 3D por casilla.
let renderer,
  queue = Promise.resolve();
async function preview(canvas) {
  const sku = canvas.dataset.pieceSku;
  const [T, parts] = await Promise.all([engine(), data(sku)]);
  if (!canvas.isConnected || !parts.length) return;
  if (!renderer) {
    renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.setSize(212, 212);
  }
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 50),
    model = new T.Group();
  await attachCreator(model, sku, 3);
  scene.add(model);
  const key = new T.DirectionalLight(0xfff3dc, 2.25);
  key.position.set(-2, 4, 5);
  scene.add(key, new T.HemisphereLight(0xffffff, 0xadaacc, 1.95));
  model.rotation.y = -0.32;
  const bounds = new T.Box3().setFromObject(model);
  const size = bounds.getSize(new T.Vector3());
  model.position.sub(bounds.getCenter(new T.Vector3()));
  camera.zoom = 1.73 / Math.max(size.x, size.y + size.z * 0.23, 0.01);
  camera.position.set(0, 3, 15);
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  canvas.width = canvas.height = 212;
  canvas.getContext('2d').drawImage(renderer.domElement, 0, 0);
  disposeItems(model);
}
const watching = new WeakMap();
export function paintItems(root) {
  watching.get(root)?.disconnect();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries)
        if (isIntersecting) {
          observer.unobserve(target);
          queue = queue
            .then(() => preview(target))
            .catch(() => {
              const note = document.createElement('small');
              note.textContent = 'Vista previa no disponible';
              target.replaceWith(note);
            });
        }
    },
    { rootMargin: '180px' },
  );
  watching.set(root, observer);
  for (const canvas of root.querySelectorAll('canvas[data-piece-sku]')) observer.observe(canvas);
}

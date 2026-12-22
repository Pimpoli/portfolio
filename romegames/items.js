import { request, objectImage } from './api.js?v=13';
import { imagen } from './imagen.js?v=2';
import { creatorSku } from './appearance.js?v=23';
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
export async function attachCreator(mount, sku, flatten) {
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
      flatten
        ? flatten(new T.MeshBasicMaterial(params))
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
// En el catálogo solo se transfiere la imagen. Cada imagen lleva la huella
// del encuadre publicado y se reutiliza entre mercado, inventario y perfil.
const images = new Map();
export function registerThumbnails(catalog) {
  images.clear();
  for (const item of catalog || []) {
    const src = objectImage(item.sku, item.thumbnail?.hash);
    if (src) images.set(item.sku, src);
  }
}
let renderer;
let current;
function disposePreview() {
  if (!current) return;
  disposeItems(current.model);
  current = null;
}
function draw(canvas, source) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
}
// Solo el editor y los artículos antiguos sin WebP usan el visor de mallas.
export async function previewProduct(canvas, sku, view) {
  if (!creatorSku(sku)) throw Error('Artículo inválido');
  try {
    const T = await engine();
    if (!canvas.isConnected) return;
    if (!renderer) {
      renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
      renderer.setSize(320, 320);
    }
    if (current?.sku !== sku) {
      const model = new T.Group();
      await attachCreator(model, sku);
      if (!canvas.isConnected) {
        disposeItems(model);
        return;
      }
      const scene = new T.Scene();
      const key = new T.DirectionalLight(0xfff3dc, 2.25);
      key.position.set(-2, 4, 5);
      scene.add(model, key, new T.HemisphereLight(0xffffff, 0xadaacc, 1.95));
      disposePreview();
      current = { sku, model, scene };
    }
    const { model, scene } = current;
    model.position.set(0, 0, 0);
    model.rotation.set((view.pitch * Math.PI) / 180, (view.yaw * Math.PI) / 180, 0, 'XYZ');
    const bounds = new T.Box3().setFromObject(model, true);
    const size = bounds.getSize(new T.Vector3());
    model.position.sub(bounds.getCenter(new T.Vector3()));
    const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 50);
    camera.zoom = (1.72 * view.zoom) / (100 * Math.max(size.x, size.y, 0.00001));
    camera.position.set(0, 0, 20);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    draw(canvas, renderer.domElement);
  } catch (err) {
    const src = images.get(sku);
    if (src && canvas.isConnected) {
      const saved = new Image();
      saved.src = src;
      await saved.decode();
      if (canvas.isConnected) draw(canvas, saved);
    }
    throw err;
  }
}
function unavailable(target) {
  const note = document.createElement('small');
  note.textContent = 'Vista previa no disponible';
  target.replaceWith(note);
}
let queue = Promise.resolve();
const watching = new WeakMap();
export function paintItems(root) {
  watching.get(root)?.disconnect();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        queue = queue
          .then(() => {
            if (!target.isConnected) return;
            target.width = target.height = 320;
            return previewProduct(target, target.dataset.pieceSku, { yaw: -20, pitch: 12, zoom: 100 });
          })
          .catch(() => unavailable(target));
      }
    },
    { rootMargin: '180px' },
  );
  watching.set(root, observer);
  for (const canvas of root.querySelectorAll('canvas[data-piece-sku]')) {
    const src = images.get(canvas.dataset.pieceSku);
    if (!src) {
      observer.observe(canvas);
      continue;
    }
    const caja = document.createElement('template');
    caja.innerHTML = imagen(src, { ancho: '212px', clase: 'character rome-product', mas: 'width="320" height="320"' });
    const image = caja.content.firstChild;
    // Si solo falla una copia, imagen.js pone la real
    image.addEventListener('error', () => image.currentSrc === src && unavailable(image));
    canvas.replaceWith(image);
  }
}

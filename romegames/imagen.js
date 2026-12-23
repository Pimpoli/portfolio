import { Api } from './direcciones.js?v=1';
import { medidas } from './medidas.js?v=1';

// Cada imagen se enseña con los pixeles justos de su caja. El navegador, al encogerla el, la ablanda
const escalera = [96, 160, 320, 480, 640, 960, 1280];
const servidor = Api + 'media/';
const deJuego = new RegExp('^(' + servidor.replaceAll('.', '\\.') + '(?:(?:objects|clubs)/)?[a-z0-9-]{1,64}/[a-f0-9]{64})\\.(?:png|webp)$');
// Ocupa como una foto grande, para que la caja mida lo mismo que tendra despues
const hueco = (forma) =>
  `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1000' height='${Math.round(1000 / forma)}'/%3E`;

// Direcciones de una imagen, de la copia mas chica a la real
function copias(src, forma) {
  const juego = deJuego.exec(src);
  if (juego) {
    const real = forma === 1 ? 1024 : 1920;
    return { forma, lista: [...escalera.filter((w) => w < real).map((w) => [juego[1] + '-' + w, w]), [src, real]] };
  }
  const [ruta, cola] = src.replace(/^\.\//, '').split('?');
  const dato = Object.hasOwn(medidas, ruta) ? medidas[ruta] : null;
  const fin = cola ? '?' + cola : '';
  if (typeof dato === 'string') return { svg: './' + dato + fin };
  if (!dato) return { forma, lista: [[src, 0]] };
  const [w, h, anchos] = dato;
  return {
    forma: w / h,
    lista: [...anchos.filter((a) => a < w).map((a) => ['./' + ruta.replace(/\.\w+$/, `-${a}$&`) + fin, a]), [src, w]],
  };
}

const limpio = (s) => String(s).replaceAll('&', '&amp;').replaceAll('"', '&quot;');

// El <img> como texto. ancho es lo que mide en pantalla, por si el navegador tiene que elegir solo la copia
export function imagen(src, { forma = 1, ancho = '100vw', clase = '', alt = '', mas = '' } = {}) {
  if (!src) return '';
  const { svg, lista } = copias(src, forma);
  const varias =
    lista?.length > 1
      ? ` sizes="auto, ${ancho}" srcset="${limpio(lista.map(([url, w]) => url + ' ' + w + 'w').join(', '))}"`
      : '';
  return `<img${clase && ` class="${clase}"`} loading="lazy" decoding="async"${mas && ' ' + mas} data-forma="${forma}"${varias} src="${limpio(svg || src)}" alt="${limpio(alt)}">`;
}

const fichas = new WeakMap();
const vivas = new Set();
const hechas = new Map();
const pedidas = new Map();
const encargos = new Map();
const obreros = [];
let numero = 0;
let apagado = false;
let limpieza;

function apagar() {
  if (apagado) return;
  apagado = true;
  obreros.forEach((o) => o.terminate());
  for (const [, falla] of encargos.values()) falla();
  encargos.clear();
  for (const el of vivas) if (!fichas.get(el).clave) normal(el);
  vigia?.disconnect();
}

function contratar() {
  const cuantos = Math.min(3, Math.max(1, (navigator.hardwareConcurrency || 2) >> 1));
  for (let i = 0; i < cuantos; i++) {
    const obrero = new Worker(new URL('./imagen-obrero.js?v=3', import.meta.url));
    const reloj = setTimeout(apagar, 8000);
    obrero.onerror = (e) => {
      e.preventDefault();
      apagar();
    };
    obrero.onmessage = ({ data }) => {
      if (!data.id) {
        clearTimeout(reloj);
        if (!data.sirve) apagar();
        return;
      }
      const encargo = encargos.get(data.id);
      encargos.delete(data.id);
      encargo?.[data.fallo ? 1 : 0](data);
    };
    obreros.push(obrero);
  }
}

// La misma direccion va siempre al mismo Worker, que guarda lo que ya bajo
function encargar(datos, a) {
  return new Promise((bien, mal) => {
    encargos.set(++numero, [bien, mal]);
    let n = 0;
    for (let i = 0; i < a.length; i += 7) n += a.charCodeAt(i);
    obreros[n % obreros.length].postMessage({ id: numero, ...datos });
  });
}

// La foto que se va a subir, sin perder nada. Si no se puede preparar aqui, va la original
export async function paraSubir(archivo, tipo) {
  if (apagado) return { archivo };
  return encargar({ archivo, tipo }, tipo).catch((e) => {
    if (e) throw Error('No se pudo abrir la imagen');
    return { archivo };
  });
}

const propiedad = (el) => (el.dataset.foto ? 'fondo' : el.localName === 'video' ? 'poster' : 'src');

function cambiar(el, url) {
  const que = propiedad(el);
  if (que === 'fondo') el.style.backgroundImage = url ? `url("${url}")` : '';
  else el.setAttribute(que, url);
}

// Dejarla como la pondria el navegador
function normal(el) {
  const f = fichas.get(el);
  if (f.fuera) return;
  soltar(el);
  f.fuera = true;
  el.style.objectFit = '';
  if (f.razon) el.style.width = el.style.aspectRatio = '';
  if (el.dataset.foto) el.style.backgroundSize = 'cover';
  if (f.sizes) el.setAttribute('sizes', f.sizes);
  if (f.srcset) el.setAttribute('srcset', f.srcset);
  cambiar(el, f.src);
}

function soltar(el) {
  vivas.delete(el);
  tamaños?.unobserve(el);
  cercanas?.unobserve(el);
  clearTimeout(fichas.get(el)?.espera);
}

function mirar(el) {
  let f = fichas.get(el);
  const src = el.dataset.foto || el.getAttribute(propiedad(el)) || '';
  // Si alguien le puso otra imagen, empezamos de nuevo
  if (f && src !== f.puesta && src !== f.src) f = null;
  if (!f) {
    const suelta = /^(data:image\/(webp|png|jpeg)|blob:)/.test(src);
    const { svg, lista, forma } = copias(src, Number(el.dataset.forma) || 16 / 9);
    if (svg) {
      if (src !== svg) cambiar(el, svg);
      return;
    }
    if (!src || (!suelta && (!/\.(webp|png|jpe?g)(\?|$)/.test(src) || (/^\w+:/.test(src) && !src.startsWith(servidor)))))
      return;
    f = { src, lista, forma, suelta, srcset: el.getAttribute('srcset'), sizes: el.getAttribute('sizes') };
    fichas.set(el, f);
    if (suelta && !el.complete) el.addEventListener('load', () => el.isConnected && mirar(el), { once: true });
    else if (!suelta) {
      // Mientras tanto no baja nada, para no pedir dos copias
      el.removeAttribute('srcset');
      el.removeAttribute('sizes');
      f.puesta = propiedad(el) === 'src' ? hueco(forma) : '';
      cambiar(el, f.puesta);
    }
  }
  if (f.fuera || (f.suelta && !el.complete)) return;
  if (!hechas.has(f.clave)) f.W = 0;
  vivas.add(el);
  vigilar(el);
}

function densidad(cambio) {
  matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener('change', densidad, { once: true });
  if (!cambio) return;
  vivas.forEach((el) => {
    tamaños.unobserve(el);
    vigilar(el);
  });
}

function vigilar(el) {
  try {
    tamaños.observe(el, { box: 'device-pixel-content-box' });
  } catch {
    tamaños.observe(el);
  }
}

function medir({ target: el, contentRect: { width, height }, devicePixelContentBoxSize: caja }) {
  const f = fichas.get(el);
  if (!f || f.fuera || !el.isConnected) return;
  // La caja se pinta desde el pixel redondeado de un borde al del otro
  const r = el.getBoundingClientRect();
  const k = devicePixelRatio;
  let W = Math.round((r.left + width) * k) - Math.round(r.left * k);
  let H = Math.round((r.top + height) * k) - Math.round(r.top * k);
  // Si el navegador la da ya medida, mejor la suya. En una pantalla simulada viene sin la densidad
  if (caja && Math.abs(caja[0].inlineSize - width * k) < 1 && Math.abs(caja[0].blockSize - height * k) < 1)
    [W, H] = [caja[0].inlineSize, caja[0].blockSize];
  if (W === f.W && H === f.H) return;
  f.W = W;
  f.H = H;
  clearTimeout(f.espera);
  if (!W || !H) return;
  if (f.clave) f.espera = setTimeout(pedir, 150, el);
  else pedir(el);
}

function pedir(el, cerca) {
  const f = fichas.get(el);
  if (!el.isConnected || f.fuera || !f.W || !f.H) return;
  el.style.objectFit = '';
  if (el.dataset.foto) el.style.imageRendering = '';
  const css = getComputedStyle(el);
  const modo = el.dataset.foto ? 'cover' : css.objectFit;
  if (!['cover', 'contain', 'fill'].includes(modo) || css.imageRendering === 'pixelated') return normal(el);
  if (f.clave && hechas.get(f.clave)?.exacta) el.style.objectFit = 'fill';
  const [px, py] = (css.objectPosition || '').split(' ').map((v) => (v.endsWith('%') ? parseFloat(v) / 100 : 0.5));
  const { W, H, forma, lista } = f;
  const clave = [f.src, W, H, modo, px, py].join('|');
  f.quiere = clave;
  if (hechas.has(clave)) return poner(el, clave);
  if (!cerca) {
    const r = el.getBoundingClientRect();
    const x = innerWidth / 2;
    const y = innerHeight / 2;
    if (r.bottom < -y || r.top > innerHeight + y || r.right < -x || r.left > innerWidth + x) return cercanas.observe(el);
  }
  const esperan = pedidas.get(clave);
  if (esperan) return esperan.add(el);
  // Con el ahorro de datos del telefono, la copia de una pantalla normal y ninguna mas grande
  const ahorro = !!navigator.connection?.saveData;
  const ancho = (modo === 'contain' ? Math.min(W, H * forma) : Math.max(W, H * forma)) / (ahorro ? Math.max(1, devicePixelRatio) : 1);
  const falta = Math.ceil(ancho - 0.01);
  const desde = lista.findIndex(([, w]) => w >= falta);
  const urls = lista.slice(desde < 0 ? -1 : desde, ahorro && desde >= 0 ? desde + 1 : undefined).map(([url, w]) => [new URL(url, document.baseURI).href, w]);
  const suyas = new Set([el]);
  pedidas.set(clave, suyas);
  encargar({ urls, W, H, modo, px, py }, f.src)
    .then(async ({ archivo, real }) => {
      const url = URL.createObjectURL(archivo || real);
      const foto = new Image();
      foto.src = url;
      await foto.decode().catch(() => {});
      hechas.set(clave, { url, foto, exacta: !!archivo, peso: (archivo || real).size });
      suyas.forEach((otro) => poner(otro, clave));
    })
    .catch(() => suyas.forEach(normal))
    .finally(() => {
      pedidas.delete(clave);
      barrer();
    });
}

function poner(el, clave) {
  const f = fichas.get(el);
  if (f.quiere !== clave || f.fuera || !el.isConnected) return;
  const { url, exacta } = hechas.get(clave);
  const que = propiedad(el);
  if (que === 'src') el.loading = 'eager';
  // Las que ya estaban a la vista pueden medir segun su imagen. Si al cambiarla se mueve algo, se queda la suya
  const antes = f.suelta && el.getBoundingClientRect();
  if (antes) {
    const css = el.computedStyleMap?.();
    if (!css) return normal(el);
    f.razon ||= el.naturalWidth + ' / ' + el.naturalHeight;
    if (String(css.get('width')) === 'auto') el.style.width = el.naturalWidth + 'px';
    if (String(css.get('aspect-ratio')).startsWith('auto')) el.style.aspectRatio = f.razon;
  }
  if (exacta && que !== 'fondo') el.style.objectFit = 'fill';
  if (que === 'fondo') {
    el.style.backgroundSize = exacta ? '100% 100%' : 'cover';
    // Los paisajes son de pixeles: mas grandes que el dibujo, que no salgan lavados
    el.style.imageRendering = exacta ? '' : 'pixelated';
  }
  cambiar(el, url);
  f.puesta = que === 'fondo' ? f.src : url;
  f.clave = clave;
  if (!antes) return;
  const r = el.getBoundingClientRect();
  if (Math.abs(r.width - antes.width) < 0.5 && Math.abs(r.height - antes.height) < 0.5) return;
  normal(el);
}

// Para los fondos de CSS. Sin src se quita
export function fondo(el, src) {
  if (fichas.has(el)) soltar(el);
  fichas.delete(el);
  if (src) el.dataset.foto = src;
  else delete el.dataset.foto;
  el.style.backgroundSize = src ? 'cover' : '';
  el.style.backgroundImage = src ? `url("${src}")` : '';
  if (src && !apagado) mirar(el);
}

// Olvidar las que ya no estan en la pagina y soltar sus copias
function barrer() {
  clearTimeout(limpieza);
  limpieza = setTimeout(() => {
    for (const el of vivas) if (!el.isConnected) soltar(el);
    const enUso = new Set([...vivas].map((el) => fichas.get(el).clave));
    let sobra = 0;
    for (const [clave, { url, peso }] of [...hechas].reverse()) {
      if (enUso.has(clave) || (sobra += peso) < 12e6) continue;
      URL.revokeObjectURL(url);
      hechas.delete(clave);
    }
  }, 1500);
}

// Lo mismo cuando la elige el navegador: si la copia falla, se queda con la real
addEventListener('error', ({ target }) => target.srcset && target.removeAttribute('srcset'), true);

const cuales = 'img, video[poster], [data-foto]';
let tamaños, cercanas, vigia;
try {
  if (!self.OffscreenCanvas) throw 0;
  tamaños = new ResizeObserver((lista) => lista.forEach(medir));
  cercanas = new IntersectionObserver(
    (lista) => {
      for (const e of lista) {
        if (!e.isIntersecting) continue;
        cercanas.unobserve(e.target);
        pedir(e.target, true);
      }
    },
    { rootMargin: '50%', scrollMargin: '50%' },
  );
  contratar();
  vigia = new MutationObserver((cambios) => {
    for (const { addedNodes } of cambios)
      for (const nodo of addedNodes) {
        if (nodo.nodeType !== 1) continue;
        if (nodo.matches(cuales)) mirar(nodo);
        nodo.querySelectorAll(cuales).forEach(mirar);
      }
    barrer();
  });
  vigia.observe(document.documentElement, { childList: true, subtree: true });
  document.querySelectorAll(cuales).forEach(mirar);
  // Al hacer zoom o pasar a otra pantalla la caja mide lo mismo en CSS pero no en pixeles
  densidad();
} catch {
  apagado = true;
}

import {
  baseLook,
  normalize,
  currentAvatar,
  character,
  resolve,
  items as builtins,
  equippedItem,
  creatorSku,
  names,
  slots,
  colors,
  hairColors,
  hairNames,
  hairStyles,
  skins,
  equip,
} from './appearance.js?v=5';
import { pose, mixPose } from './motion.js?v=3';
import { paintItems } from './items.js?v=2';
import { icon } from './icons.js?v=7';

const actions = ['Reposo', 'Caminar', 'Saludar', 'Bailar'];
const options = {
  hat: ['Sin accesorio', 'Corona', 'Cabello clásico', 'Báculo'],
  hair: hairStyles,
  face: [
    'Sonrisa',
    'Guiño',
    'Alegre',
    'Sombra',
    'Estrellitas',
    'Carcajada',
    'Asombro',
    'Sonrojo',
    'Decisión',
    'Somnolencia',
    'Corazones',
    'Reno de Navidad',
  ],
  mark: ['Rayo', 'Estrella', 'Órbita', 'Sin emblema'],
};
const palette = { suit: 'Camiseta', legs: 'Pantalón', accent: 'Detalles', skin: 'Tono de piel', hairColor: 'Tinte' };
const star = `<span class="star-coin" aria-hidden="true">${icon('star')}</span>`;
const button = (k, label, extra = '', pressed = null) =>
  `<button type="button" data-fit="${k}" class="${extra}" ${pressed === null ? '' : 'aria-pressed="' + pressed + '"'}>${label}</button>`;
const circle = (k, glyph, text) =>
  `<button type="button" class="viewport-btn" data-view="${k}" aria-label="${text}" title="${text}">${glyph}</button>`;
const article = (item, v) =>
  creatorSku(item.sku)
    ? `<canvas data-piece-sku="${item.sku}" aria-hidden="true"></canvas>`
    : character(
        equip({ ...v, custom: undefined, cap: 0, hat: 0, glasses: 0, back: 0, jacket: 0, pants: 0 }, item),
        false,
        item.slot,
      );
function segments(el) {
  return {
    torso: el.querySelector('[data-torso]'),
    head: el.querySelector('[data-head]'),
    arms: Array.from(el.querySelectorAll('[data-arm]')),
    legs: Array.from(el.querySelectorAll('[data-leg]')),
  };
}
function paint2({ torso, head, arms, legs }, p, style) {
  torso.setAttribute('transform', `translate(${p.side * 57} ${-p.lift * 52}) rotate(${-p.lean * 50} 110 165)`);
  head.setAttribute('transform', `rotate(${-p.head * 60} 110 109)`);
  for (const [i, sign] of ['L', 'R'].entries()) {
    const side = i * 2 - 1;
    const angle = -(p['arm' + sign] + p['elbow' + sign] * 0.58) * 57.3;
    arms[i].setAttribute(
      'transform',
      `rotate(${angle} ${style === 0 ? '60 128' : '45 134'}) translate(0 ${p['swing' + sign] * 9})`,
    );
    legs[i].setAttribute(
      'transform',
      `translate(0 ${-p['lift' + sign] * 62}) rotate(${side * p['stride' + sign] * 17} 22 190)`,
    );
  }
}
export function preview(root, initial, onMode = () => {}, notify = () => {}) {
  let v = normalize(initial),
    rig = null,
    lost = false,
    opening = false,
    paused = matchMedia('(prefers-reduced-motion: reduce)').matches,
    yaw = v.dim === 2 ? 0 : -0.34,
    zoom = 1,
    drag = null,
    spinning = false,
    from = null,
    nowPose = null,
    elapsed = 0,
    blending = 0,
    last = performance.now(),
    alive = true,
    frame = 0;
  root.innerHTML = `<div class="turntable"><div class="floor-halo"></div>
  <div class="flat-rig"></div><canvas tabindex="0" aria-label="Avatar 3D. Arrastra o usa las flechas para girarlo."></canvas>
  <div class="view-top"><div class="switch-flat" role="group" aria-label="Vista"><button type="button" data-view="3">3D</button><button type="button" data-view="2">2D</button></div>
  ${circle('pause', icon('pause'), 'Pausar animación')}</div>
  <div class="view-tools">${circle('spin', icon('orbit'), 'Giro automático')}${circle('minus', '−', 'Alejar')}${circle('plus', '+', 'Acercar')}${circle('home', icon('resetView'), 'Centrar')}</div>
  <span class="view-instruction" aria-live="polite"></span></div>
  <div class="rig-row">
    <div class="switch-flat" role="group" aria-label="Estilo de avatar">
      <button type="button" data-view="style-0">Clásico</button>
      <button type="button" data-view="style-1">ROME</button>
    </div>
    <div class="switch-flat" role="group" aria-label="Tipo de cuerpo">
      <button type="button" data-view="rig-6" title="Cuerpo de seis piezas">R6</button>
      <button type="button" data-view="rig-15" title="Cuerpo articulado de quince piezas">R15</button>
    </div></div>`;
  const $ = (s) => root.querySelector(s),
    canvas = $('canvas'),
    flat = $('.flat-rig');
  const at = (k) => $('[data-view="' + k + '"]');
  let dirty = true,
    inView = true;
  const watch = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    dirty = true;
  });
  watch.observe(root);
  const rate = matchMedia('(pointer:coarse)').matches ? 30 : 60;
  let parts;
  function render(time) {
    if (!alive) return;
    if (!root.isConnected) {
      dispose();
      return;
    }
    frame = requestAnimationFrame(render);
    if (!dirty && (!inView || (paused && !spinning) || time - last < 1000 / rate - 1)) return;
    dirty = false;
    const dt = Math.max(0, Math.min(0.06, (time - last) / 1000));
    last = time;
    if (!paused) {
      elapsed += dt;
      blending += dt;
    }
    if (spinning) yaw += dt * 0.64;
    nowPose = pose(v.motion, elapsed);
    if (from && blending < 0.25 && !paused) nowPose = mixPose(from, nowPose, blending * 4);
    if (rig && !lost) {
      try {
        rig.render(nowPose, yaw, zoom);
      } catch {
        fallback();
      }
    } else paint2(parts, nowPose, v.style);
  }
  function controls() {
    dirty = true;
    for (const dim of [2, 3]) at(dim).setAttribute('aria-pressed', v.dim === dim);
    at('spin').setAttribute('aria-pressed', spinning);
    for (const kind of [6, 15]) at('rig-' + kind).setAttribute('aria-pressed', v.rig === kind);
    for (const style of [0, 1]) at('style-' + style).setAttribute('aria-pressed', v.style === style);
    at('spin').hidden = lost;
    canvas.setAttribute(
      'aria-label',
      `Avatar ${v.style ? 'ROME' : 'Clásico'} R${v.rig} en ${v.dim}D. Arrastra o usa las flechas para girarlo.`,
    );
    at('3').disabled = lost;
    at('pause').innerHTML = icon(paused ? 'play' : 'pause');
    at('pause').title = paused ? 'Reproducir animación' : 'Pausar animación';
    at('pause').setAttribute('aria-label', at('pause').title);
    $('.view-instruction').removeAttribute('title');
    $('.view-instruction').dataset.error = String(lost);
    $('.view-instruction').textContent = lost
      ? 'Vista básica · WebGL no disponible'
      : !rig
        ? 'Preparando el avatar…'
        : v.dim === 3
          ? 'Arrastra para girar'
          : 'Vista plana';
    canvas.hidden = !rig || lost;
    flat.hidden = !canvas.hidden;
    flat.style.transformOrigin = zoom > 1 ? '50% 26%' : 'center';
    flat.style.transform = `scale(${zoom})`;
  }
  function fallback() {
    if (!alive || lost) return;
    lost = true;
    v.dim = 2;
    spinning = false;
    controls();
    onMode(2, v.rig, v.style);
    notify('El navegador no pudo iniciar WebGL. La vista básica muestra solo las prendas originales de ROME.');
  }
  async function load() {
    if (opening || lost || rig) return;
    opening = true;
    try {
      const { figure } = await import('./figure.js?v=4');
      if (!alive || !root.isConnected) return;
      rig = figure(
        canvas,
        () => {
          dirty = true;
        },
        (message) => {
          const note = $('.view-instruction');
          note.textContent = 'Prenda no disponible';
          note.title = message;
          notify(message);
        },
      );
      rig.update(resolve(v));
      controls();
    } catch {
      fallback();
    } finally {
      opening = false;
    }
  }
  function set(next) {
    const data = normalize(next);
    if (data.motion !== v.motion) {
      from = nowPose;
      blending = 0;
      elapsed = paused ? 1.25 : 0;
    }
    if (lost) data.dim = 2;
    if (data.dim !== v.dim) {
      spinning = false;
      yaw = data.dim === 2 ? 0 : -0.34;
    }
    const changed =
      Object.keys(baseLook).some((k) => !['motion', 'width', 'height'].includes(k) && v[k] !== data[k]) ||
      Object.keys(slots).some((slot) => v.custom?.[slot] !== data.custom?.[slot]);
    v = data;
    flat.innerHTML = character(v);
    parts = segments(flat);
    if (rig && !lost) {
      if (changed) rig.update(resolve(v));
      else rig.resize(v.width, v.height);
    }
    controls();
    load();
  }
  canvas.addEventListener('webglcontextlost', fallback);
  canvas.onpointerdown = (e) => {
    drag = { x: e.clientX, yaw };
    canvas.setPointerCapture(e.pointerId);
    spinning = false;
    controls();
  };
  canvas.onpointermove = (e) => {
    if (drag) {
      yaw = drag.yaw + (e.clientX - drag.x) * 0.016;
      dirty = true;
    }
  };
  canvas.onpointerup = canvas.onlostpointercapture = () => {
    drag = null;
  };
  canvas.onkeydown = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      dirty = true;
      yaw += e.key === 'ArrowLeft' ? -0.22 : 0.22;
    }
  };
  root.onclick = (e) => {
    const k = e.target.closest('[data-view]')?.dataset.view;
    if (!k) return;
    if (/^(?:[23]|rig-(?:6|15)|style-[01])$/.test(k)) {
      const [property, value] = k.includes('-') ? k.split('-') : ['dim', k];
      set({ ...v, [property]: Number(value) });
      onMode(v.dim, v.rig, v.style);
      return;
    }
    if (k === 'pause') paused = !paused;
    if (k === 'spin') spinning = !spinning;
    if (k === 'plus' || k === 'minus') zoom = Math.min(1.85, Math.max(0.75, zoom + (k === 'plus' ? 0.15 : -0.15)));
    if (k === 'home') {
      yaw = v.dim === 2 ? 0 : -0.34;
      zoom = 1;
      spinning = false;
    }
    controls();
  };
  function dispose() {
    alive = false;
    watch.disconnect();
    resize.disconnect();
    cancelAnimationFrame(frame);
    canvas.removeEventListener('webglcontextlost', fallback);
    rig?.dispose();
    rig = null;
  }
  const resize = new ResizeObserver(() => {
    dirty = true;
  });
  resize.observe(root);
  set(v);
  render(last);
  return {
    set,
    dispose,
    reveal(item) {
      const portrait = ['hair', 'hairColor', 'face', 'glasses', 'cap'].includes(item.slot);
      const angle = v.dim === 2 ? 0 : portrait ? (item.slot === 'face' ? 0 : -0.18) : -0.34;
      yaw = item.slot === 'back' ? Math.PI + (v.dim === 2 ? 0 : 0.48) : angle;
      spinning = false;
      const headroom = v.cap >= 7 || v.hair === 5;
      const closeUp = headroom
        ? v.style === 1
          ? 1.24
          : 1.34
        : item.slot === 'cap'
          ? 1.36
          : item.slot === 'face'
            ? 1.78
            : 1.6;
      zoom = portrait ? Math.max(1.12, closeUp - Math.max(0, v.height - 100) * 0.018) : 1;
      controls();
    },
    animate() {
      paused = false;
      controls();
    },
  };
}
// Las opciones básicas también forman parte del inventario, sin crear compras ni registros.
const basics = Object.entries(options).flatMap(([slot, labels]) =>
  labels
    .map((name, index) => ({ slot, index, name, sku: slot + index, basic: true, price: 0 }))
    .filter(({ index }) => slot === 'face' || (slot === 'mark' ? index !== 3 : index !== 0)),
);
const groupNames = { ...slots, hat: 'Complementos', hair: 'Pelo', mark: 'Emblemas', face: 'Expresiones' };
const categoryNames = {
  recent: 'Añadido recientemente',
  all: 'Todos',
  equipped: 'Equipados',
  holiday: 'Navidad',
  body: 'Tipos de cuerpo',
  skin: 'Tono de piel',
  size: 'Escala',
  saved: 'Mis conjuntos',
  moves: 'Animaciones',
  hairColor: 'Tinte',
  suit: 'Color de camiseta',
  legs: 'Color de pantalón',
  accent: 'Detalles',
  classic: 'Ropa clásica',
  layers: 'Ropa 3D',
  game: 'Premios de juegos',
  ...groupNames,
};
const editorMenus = [
  ['Recientes', [['recent', 'equipped', 'holiday', 'game']]],
  ['Avatares', [['saved', 'body']]],
  ['Cuerpo', [['skin', 'face', 'size', 'body']]],
  ['Pelo', [['hair', 'hairColor']]],
  [
    'Ropa',
    [
      ['Camisas y similares', 'jacket', 'suit'],
      ['Pantalones y similares', 'pants', 'legs'],
      ['Estilos', 'classic', 'layers'],
      ['Personalización', 'mark', 'accent'],
    ],
  ],
  ['Accesorios', [['cap', 'glasses', 'back', 'hat', 'holiday']]],
  ['Animaciones', [['moves']]],
];
const inventoryMenus = [
  ['Accesorios', ['cap', 'glasses', 'back', 'hat']],
  ['Animaciones', ['moves']],
  ['Camisas y similares', ['jacket', 'layers']],
  ['Conjuntos', ['saved']],
  ['Emblemas', ['mark']],
  ['Equipados', ['equipped']],
  ['Expresiones', ['face']],
  ['Navidad', ['holiday']],
  ['Pantalones', ['pants']],
  ['Pelo', ['hair']],
  ['Premios de juegos', ['game']],
  ['Ropa clásica', ['classic']],
  ['Todos', ['all']],
];
const clean = (text) => text.trim().toLocaleLowerCase('es').normalize('NFD').replace(/\p{M}/gu, '');
const plainIcon = (id, label, action) =>
  `<button type="button" aria-label="${label}" title="${label}" data-fit="${action}">${icon(id)}</button>`;
const crumbs = (first, second) =>
  `<span class="wd-path">${first} ${first !== second ? icon('next') + second : ''}</span>`;
const tick = `<i class="wd-tick">${icon('check')}</i>`;
const marketLink = `<div class="wd-more"><span>Explora el <a href="#mercado">Mercado</a> para encontrar más ropa.</span><a href="#mercado" class="wd-cta">Obtener más</a></div>`;
const searchBox = `<label class="wd-search">${icon('search')}<input type="search" placeholder="Buscar" autocomplete="off" maxlength="60" aria-label="Buscar artículos"></label>`;
const avatarButton = `<a class="wd-cta" href="#avatar">Editar avatar</a>`;
const defaultSlot = (slot) => ({ slot, index: slot === 'mark' ? 3 : 0 });
const marketTags = [
  'Navidad',
  'Gorro',
  'Pelo',
  'Camisetas',
  'Gafas',
  'Espalda',
  'Expresiones',
  'Pantalones',
  'Auriculares',
  'Sudadera',
  'Reno',
  'Halo',
  'Estrella',
  'Mochila',
  'Órbita',
  '3D',
  '2D',
  'Alas',
  'Gorra',
  'Corona',
  'Báculo',
  'Rizos',
  'Visor',
  'Chaleco',
];
function crop(i, v) {
  if (!i.basic) return article(i, v);
  const look = equip(
    {
      ...v,
      width: 100,
      height: 100,
      cap: 0,
      hat: 0,
      hair: 0,
      glasses: 0,
      face: 0,
      back: 0,
      jacket: 0,
      custom: undefined,
    },
    i,
  );
  return character(look, i.slot !== 'mark', i.slot);
}
function editView() {
  return `<div class="wd-heading"><h1>Editor de avatares</h1>${marketLink}</div>
  <div class="wd-studio">
    <aside class="wd-model"><div class="preview-root"></div>
      <div class="wd-row wd-actions">${button('apply', 'Guardar avatar', 'wd-cta')}${plainIcon('resetView', 'Deshacer cambios', 'undo')}${plainIcon('dice', 'Estilo al azar', 'random')}</div>
      <div class="wd-status" role="status"></div>
      <div class="wd-worn"></div>
      <div class="wd-motion"><label>Animación<select aria-label="Animación">${actions.map((name, i) => `<option value="${i}">${name}</option>`).join('')}</select></label></div>
    </aside>
    <div class="wd-library">
      <div class="wd-nav">
        <div class="wd-tabs">${editorMenus.map(([name], i) => `<button type="button" data-expand="${i}" aria-expanded="false" aria-controls="wd-options">${name}${icon('downchev')}</button>`).join('')}</div>
        <div class="wd-options" id="wd-options" hidden></div>
      </div>
      <div class="wd-browse"></div>
    </div>
  </div>`;
}
function inventoryView() {
  return `<div class="wd-heading"><h1>Mi inventario</h1><div class="wd-row">${searchBox}${avatarButton}</div></div>
  <div class="wd-storage"><aside><h2>Categoría</h2><div class="wd-nav">
    <div class="wd-tabs">${inventoryMenus.map(([name, keys], i) => (keys.length === 1 ? button('tab-' + keys[0], name) : `<button type="button" data-expand="${i}" aria-expanded="false" aria-controls="wd-options">${name}${icon('next')}</button>`)).join('')}</div>
    <div class="wd-options" id="wd-options" hidden></div>
  </div></aside><div class="wd-browse"></div></div>`;
}
function marketView() {
  return `<div class="wd-shopbar">
    <div class="wd-heading"><h1>Mercado</h1>
    <div class="wd-row">${searchBox}
       <select aria-label="Categoría del mercado" data-search-type>${['all', ...Object.keys(groupNames)].map((k) => `<option value="${k}">${categoryNames[k]}</option>`).join('')}</select>
       ${button('stars', 'Ganar estrellas', 'wd-cta')}
       <a class="wd-bag" title="Mi inventario" aria-label="Mi inventario" href="#inventario">${icon('inventory')}</a>
    </div></div>
    <div class="wd-filters"><div class="wd-filterrow"></div><div class="wd-pop" hidden></div></div>
    <div class="wd-strip">${plainIcon('prev', 'Ver etiquetas anteriores', 'prev')}
    <div class="wd-tags"></div>${plainIcon('next', 'Ver más etiquetas', 'next')}</div>
  </div>
  <div class="wd-browse"></div>`;
}
function bodySample(color) {
  return `<svg aria-hidden="true" viewBox="0 0 180 224" fill="${color}"><rect x="69" y="1" width="42" height="42" rx="10"/>
  <path d="M1 46h42v87H1zm45 0h88v87H46zm91 0h42v87h-42zM46 136h42v87H46zm46 0h42v87H92z"/></svg>`;
}
export function dressing(root, { get, api, login, refresh, toast, esc, handle }, page, slug, query = '') {
  const me = get().social.profile,
    market = page === 'mercado',
    inventory = page === 'inventario',
    editor = !market && !inventory;
  const games = new Map(get().games.map((g) => [g.id, g]));
  const catalog = (get().social.creatorItems || []).filter(
    (i) => creatorSku(i.sku) && i.slot !== 'pants' && Object.hasOwn(slots, i.slot) && typeof i.name === 'string',
  );
  const holiday = builtins.filter((i) => i.included === true);
  const items = [...holiday, ...builtins.filter((i) => !i.included), ...catalog, ...basics];
  const bySku = (sku) => items.find((i) => i.sku === sku);
  const owned = (i) => basics.includes(i) || holiday.includes(i) || !!me?.owned?.includes(i.sku);
  const author = (i) => games.get(i.game)?.author || (creatorSku(i.sku) ? 'Creador del juego' : 'ROME');
  const included = (i) => basics.includes(i) || holiday.includes(i);
  const price = (i) =>
    included(i)
      ? 'Incluido'
      : owned(i)
        ? 'En inventario'
        : i.game
          ? 'Premio del juego'
          : i.price
            ? star + ' ' + i.price
            : 'Gratis';
  const previous = new Map();
  let saved = normalize(currentAvatar(me)),
    v = { ...saved },
    cat = inventory ? 'cap' : market ? 'all' : 'recent',
    q = clean(query),
    selected = null,
    temp = null,
    viewport = null,
    folder = 0,
    expanded = null,
    pinned = false,
    activeFilter = null,
    pendingFilter = null,
    pageNo = 1;
  const equipped = (i) => equippedItem(v, i);
  const worn = () => items.filter((i) => equipped(i) && !(i.slot === 'mark' && v.jacket >= 5));
  const locked = () => worn().some((i) => !owned(i));
  const $ = (s) => root.querySelector(s);
  const $$ = (s) => [...root.querySelectorAll(s)];
  const currentTitle = () => categoryNames[cat];
  root.innerHTML = `<div class="wd wd-${market ? 'market' : inventory ? 'inventory' : 'avatar'}">
     ${editor ? editView() : inventory ? inventoryView() : marketView()}
     <section class="wd-rewards"></section>
     ${
       editor
         ? ''
         : `<dialog aria-labelledby="wd-product"><div class="wd-row wd-dtop"><h2 id="wd-product">Probador</h2>${plainIcon('close', 'Cerrar probador', 'end')}</div>
       <div class="wd-dialog-content"><div class="preview-root"></div><div class="wd-details"></div></div>
       <div role="status" class="wd-status"></div></dialog>`
     }
    </div>`;
  const dialog = $('dialog');
  function openPreview() {
    viewport = preview(
      $('.preview-root'),
      v,
      (dim, rig, style) => {
        v = { ...v, dim, rig, style };
        draw();
      },
      toast,
    );
  }
  function status(message = '') {
    if (!$('.wd-status')) return;
    const trial = locked();
    $('.wd-status').textContent =
      message ||
      (trial ? 'Consigue la pieza para guardar el avatar.' : me ? '' : 'Como invitado, guardas en este navegador.');
    const apply = $('[data-fit="apply"]');
    if (apply) apply.disabled = trial;
    if (editor) $('.wd-motion select').value = v.motion;
  }
  function wornPanel() {
    const wornItems = worn().filter((i) => i.sku !== 'face0');
    $('.wd-worn').innerHTML =
      `<div class="wd-row"><h2>Equipado</h2><a href="#inventario">Inventario ${icon('next')}</a></div>
      <div class="wd-equipped">${wornItems.map((i) => `<button type="button" data-fit="off-${i.sku}" aria-label="Quitar ${esc(i.name)}" title="Quitar ${esc(i.name)}">${crop(i, v)}${icon('close')}</button>`).join('')}
      <a href="#mercado" aria-label="Añadir artículos" title="Añadir artículos">+</a></div>`;
  }
  function rewards() {
    const cards = items
      .filter((i) => games.has(i.game))
      .map((i) => {
        const g = games.get(i.game);
        const label = owned(i)
          ? 'En inventario'
          : creatorSku(i.sku)
            ? esc(i.hint || 'Ver juego')
            : star + ' +20 · Jugar';
        return `<a href="#juego/${esc(g.gameId || g.id)}"><img alt="" src="${esc(g.icon)}"><span>${esc(g.title)}<strong>${esc(i.name)}</strong>${label}</span></a>`;
      });
    $('.wd-rewards').innerHTML =
      `<div class="wd-row"><h2>Premios de los juegos</h2><span>${star} ${me?.stars || 0} estrellas</span></div>
      <p>En Press the Button y Meteor Miner, juega unos 40 segundos seguidos para ganar 20 estrellas al día por juego y su accesorio la primera vez. El día cambia a medianoche UTC.${catalog.length ? ' Los premios de creadores tienen sus propios requisitos.' : ''}</p>
      <div>${cards.join('')}</div>`;
  }
  function swatch(key) {
    const swatches = key === 'skin' ? skins : key === 'hairColor' ? hairColors : colors;
    const labels = key === 'hairColor' ? hairNames : names;
    return `<div class="wd-colors wd-${key}">${key === 'skin' ? bodySample(skins[v.skin]) : `<h2>${palette[key]} · ${esc(labels[v[key]])}</h2>`}
      <div role="group" aria-label="${palette[key]}">${swatches
        .map((color, index) => {
          const label = palette[key] + ' ' + (key === 'skin' ? index + 1 : esc(labels[index]));
          return `<button type="button" data-fit="${key}-${index}" aria-label="${label}" title="${label}" aria-pressed="${v[key] === index}" style="background:${color}"></button>`;
        })
        .join('')}</div></div>`;
  }
  function grid(html, extra = '') {
    return `<div class="wd-grid ${extra}">${html}</div>`;
  }
  function tile(i, showPrice = !editor) {
    const active = equipped(i);
    return `<button type="button" class="wd-piece" data-fit="try-${i.sku}" aria-pressed="${active}" title="${esc(i.name)}">
      <span class="wd-art" aria-hidden="true">${crop(i, v)}${active ? tick : ''}${market ? '<span class="wd-try">Probar</span>' : ''}</span>
      <strong>${esc(i.name)}</strong>
      ${showPrice ? `<small>De ${esc(author(i))}</small><span>${price(i)}</span>` : ''}
      </button>`;
  }
  function choices(key) {
    return grid(
      options[key]
        .map((name, index) => {
          const i = { slot: key, index, basic: true };
          const active =
            index === v[key] && !(key === 'hat' && (v.cap || v.custom?.cap)) && !(key === 'hair' && v.hat === 2);
          return `<button type="button" class="wd-piece" data-fit="${key}-${index}" aria-pressed="${active}">
         <span class="wd-art" aria-hidden="true">${crop(i, v)}${active ? tick : ''}</span><strong>${esc(name)}</strong></button>`;
        })
        .join(''),
    );
  }
  function proportions() {
    return `<div class="wd-scale"><div class="wd-row"><h2>Tipo de cuerpo</h2>${button('restoreSize', 'Restablecer')}</div>
    <div class="wd-rigs">${[6, 15].map((n) => button('rig-' + n, 'R' + n, '', v.rig === n)).join('')}</div>
    ${[
      ['height', 'Altura', 85, 115],
      ['width', 'Anchura', 80, 120],
    ]
      .map(
        ([key, label, min, max]) => `<label>${label}<output>${v[key]} %</output>
       <input type="range" data-size="${key}" aria-label="${label}" value="${v[key]}" min="${min}" max="${max}" step="1" aria-valuetext="${v[key]} %"></label>`,
      )
      .join('')}</div>`;
  }
  function bodyTypes() {
    return grid(
      [0, 1]
        .flatMap((style) =>
          [6, 15].map((rig) => {
            const label = (style === 0 ? 'Clásico' : 'ROME') + ' R' + rig,
              active = v.rig === rig && v.style === style;
            return `<button type="button" class="wd-piece" data-fit="type-${style}-${rig}" aria-pressed="${active}">
       <span class="wd-art" aria-hidden="true">${character({ ...v, style, rig })}${active ? tick : ''}</span><strong>${label}</strong></button>`;
          }),
        )
        .join(''),
    );
  }
  function motions() {
    return grid(
      actions
        .map(
          (name, i) => `<button class="wd-piece" data-fit="pose-${i}" aria-pressed="${i === v.motion}">
    <span class="wd-art wd-action-${i}" aria-hidden="true">${character(v)}${v.motion === i ? tick : ''}</span><strong>${name}</strong></button>`,
        )
        .join(''),
    );
  }
  function outfits() {
    if (!me) return button('login', 'Inicia sesión para guardar conjuntos', 'wd-cta');
    return (
      (editor
        ? `<form data-outfit><input name="title" maxlength="26" required placeholder="Nombre del conjunto" aria-label="Nombre del conjunto"><button class="wd-cta">Guardar conjunto</button></form>`
        : '') +
      grid(
        (me.looks || [])
          .filter((l) => clean(l.name).includes(q))
          .map(
            (
              l,
            ) => `<div><button type="button" class="wd-piece" data-fit="outfit-${esc(l.id)}"><span class="wd-art">${character(l.avatar)}</span>
      <strong>${esc(l.name)}</strong></button>${button('remove-' + esc(l.id), 'Eliminar')}</div>`,
          )
          .join(''),
      ) +
      '<p>Guarda hasta 16 conjuntos en el editor de avatares.</p>'
    );
  }
  const filters = { category: 'all', creator: 'all', price: 'all', sort: 'relevance', sale: 'all', state: 'all' };
  const defaults = { ...filters };
  const vendors = [...new Set(items.map(author))];
  const filterOptions = {
    category: ['Categoría', { all: 'Todos', ...groupNames }],
    creator: ['Creador', { all: 'Todos los creadores', ...Object.fromEntries(vendors.map((n, i) => ['v' + i, n])) }],
    price: [
      'Precio',
      {
        all: 'Cualquier precio',
        free: 'Gratis',
        paid: 'Con estrellas',
        low: 'Hasta 10 estrellas',
        high: 'Más de 10 estrellas',
      },
    ],
    sort: [
      'Ordenar por',
      {
        relevance: 'Relevancia',
        cheap: 'Precio (de menor a mayor)',
        expensive: 'Precio (de mayor a menor)',
        name: 'Nombre (A a Z)',
      },
    ],
    sale: [
      'Tipo de venta',
      {
        all: 'Tipo de venta',
        included: 'Incluidos',
        store: 'En el mercado',
        game: 'En juegos',
        creator: 'De creadores',
      },
    ],
    state: [
      'Inventario',
      { all: 'Todos los objetos', new: 'Sin obtener', owned: 'En inventario', equipped: 'Equipados' },
    ],
  };
  function renderFilters() {
    if (!market) return;
    $('.wd-filterrow').innerHTML = Object.entries(filterOptions)
      .map(
        ([k, [title, list]]) =>
          `<button type="button" aria-expanded="false" data-filter="${k}">${k === 'sort' ? title + ' ' : ''}${esc(list[filters[k]])}${icon('downchev')}</button>`,
      )
      .join('');
    $('[data-search-type]').value = filters.category;
    $('.wd-tags').innerHTML = marketTags.map((tag, i) => button('tag-' + i, tag, '', q === clean(tag))).join('');
  }
  function openFilter(b) {
    const k = b.dataset.filter;
    if (activeFilter === k) return closeMenu();
    closeMenu();
    activeFilter = k;
    pendingFilter = filters[k];
    const [title, values] = filterOptions[k];
    const pop = $('.wd-pop');
    b.setAttribute('aria-expanded', 'true');
    pop.hidden = false;
    pop.innerHTML = `<div class="wd-row"><h2>${title}</h2>${plainIcon('close', 'Cerrar filtro', 'close')}</div><div class="wd-options-list">${Object.entries(
      values,
    )
      .map(
        ([key, label]) =>
          `<label>${esc(label)}<input name="wd-option" type="radio" value="${key}" ${pendingFilter === key ? 'checked' : ''}></label>`,
      )
      .join('')}</div><button type="button" class="wd-cta" data-fit="filter" disabled>Aplicar</button>`;
    const bounds = $('.wd-filters').getBoundingClientRect(),
      target = b.getBoundingClientRect();
    pop.style.left = Math.max(0, Math.min(target.left - bounds.left, bounds.width - pop.offsetWidth)) + 'px';
    pop.style.top = target.bottom - bounds.top + 4 + 'px';
  }
  const searchable = (i) =>
    clean(
      [
        i.name,
        groupNames[i.slot],
        holiday.includes(i) ? 'Navidad' : '',
        author(i),
        games.get(i.game)?.title || '',
      ].join(' '),
    );
  function shopList() {
    const { category, creator, price, sort, sale, state } = filters;
    const list = items.filter(
      (i) =>
        (category === 'all' || category === i.slot) &&
        (creator === 'all' || vendors[Number(creator.slice(1))] === author(i)) &&
        searchable(i).includes(q) &&
        (price === 'all' ||
          (price === 'free' && i.price === 0) ||
          (price === 'paid' && i.price > 0) ||
          (price === 'low' && i.price > 0 && i.price <= 10) ||
          (price === 'high' && i.price > 10)) &&
        (sale === 'all' ||
          (sale === 'included' && included(i)) ||
          (sale === 'game' && i.game) ||
          (sale === 'store' && !i.game && !included(i)) ||
          (sale === 'creator' && creatorSku(i.sku))) &&
        (state === 'all' ||
          (state === 'new' && !owned(i)) ||
          (state === 'owned' && owned(i)) ||
          (state === 'equipped' && equipped(i))),
    );
    if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'es'));
    if (sort === 'cheap' || sort === 'expensive')
      list.sort((a, b) =>
        a.price == null
          ? Number(b.price != null)
          : b.price == null
            ? -1
            : (a.price - b.price) * (sort === 'cheap' ? 1 : -1),
      );
    return list;
  }
  function inCategory(i) {
    if (!searchable(i).includes(q)) return false;
    if (cat === 'equipped') return equipped(i);
    if (cat === 'holiday') return holiday.includes(i);
    if (cat === 'game') return !!i.game;
    if (cat === 'classic') return ['jacket5', 'jacket6', 'pants1'].includes(i.sku);
    if (cat === 'layers')
      return ['jacket7', 'jacket8', 'pants2'].includes(i.sku) || (creatorSku(i.sku) && i.slot === 'jacket');
    return cat === 'all' || cat === 'recent' || cat === i.slot;
  }
  function listing(list) {
    const count = inventory ? 24 : market ? 60 : 42;
    const max = Math.max(1, Math.ceil(list.length / count));
    pageNo = Math.min(max, Math.max(pageNo, 1));
    const cards = list.slice((pageNo - 1) * count, pageNo * count);
    return (
      (cards.length
        ? grid(cards.map((i) => tile(i)).join(''))
        : `<div class="wd-empty"><p>${market ? 'No hay coincidencias.' : 'No tienes artículos en esta categoría.'}</p>${market ? button('all', 'Restablecer filtros', 'wd-cta') : '<a class="wd-cta" href="#mercado">Explorar mercado</a>'}</div>`) +
      ((max > 1 || inventory) && cards.length
        ? `<div class="wd-pager">
        <button type="button" aria-label="Anterior" data-fit="page-prev" ${pageNo === 1 ? 'disabled' : ''}>${icon('prev')}</button>
        Página ${pageNo}<button type="button" aria-label="Siguiente" data-fit="page-next" ${pageNo === max ? 'disabled' : ''}>${icon('next')}</button>
      </div>`
        : '')
    );
  }
  function section() {
    if (market) return listing(shopList());
    if (cat === 'moves') return motions();
    if (cat === 'saved') return outfits();
    if (editor) {
      if (cat === 'size') return proportions();
      if (cat === 'body') return bodyTypes();
      if (cat === 'hair' || cat === 'hairColor') {
        const hat = bySku('cap7');
        return (
          choices('hair') +
          swatch('hairColor') +
          (hat
            ? button(
                'try-cap7',
                equipped(hat) ? 'Quitar gorro navideño' : 'Probar gorro navideño',
                'wd-cta',
                equipped(hat),
              )
            : '')
        );
      }
      if (Object.hasOwn(palette, cat)) {
        const slot = { suit: 'jacket', legs: 'pants' }[cat];
        const garment = slot && worn().find((i) => i.slot === slot);
        return (garment ? button('off-' + garment.sku, 'Quitar ' + esc(garment.name), 'wd-cta') : '') + swatch(cat);
      }
      if (Object.hasOwn(options, cat)) return choices(cat);
    }
    const all = items.filter(inCategory);
    const list = all.filter(owned);
    if (cat === 'recent' && me?.owned?.length) {
      // Las prendas de la cuenta ya vienen ordenadas por fecha de obtención.
      const rank = new Map(me.owned.map((sku, n) => [sku, n]));
      list.sort((a, b) => (rank.get(a.sku) ?? rank.size) - (rank.get(b.sku) ?? rank.size));
    }
    const recommended = cat === 'equipped' || q ? [] : all.filter((i) => !owned(i)).slice(0, inventory ? 6 : 7);
    const html = listing(list);
    return (
      html +
      (recommended.length
        ? `<div class="wd-recommended"><div class="wd-row"><h2>Recomendado</h2><a href="#mercado">Ver todo ${icon('next')}</a></div>
      ${grid(recommended.map((i) => tile(i, true)).join(''))}</div>`
        : '')
    );
  }
  function details() {
    if (!selected) return '';
    const i = selected,
      g = games.get(i.game);
    const action = owned(i)
      ? button('apply', equipped(i) ? 'Guardar avatar' : 'Guardar sin esta pieza', 'wd-cta')
      : !me
        ? button('login', 'Inicia sesión para obtenerlo', 'wd-cta')
        : i.game || creatorSku(i.sku)
          ? g
            ? `<a class="wd-cta" href="#juego/${esc(g.gameId || g.id)}">Ir al juego</a>`
            : 'Juego no disponible'
          : me.stars < i.price
            ? button('stars', 'Ganar estrellas', 'wd-cta')
            : button('get', i.price ? 'Canjear por ' + i.price + ' ★' : 'Obtener gratis', 'wd-cta');
    const hint = creatorSku(i.sku) && !owned(i) ? esc(i.hint || 'Consigue el artículo en el juego.') : '';
    return `<div class="wd-panel">${editor ? plainIcon('close', 'Cerrar prueba', 'end') : ''}<div><small>${groupNames[i.slot]} · ${price(i)}</small>
      <h2>${esc(i.name)}</h2><small>De ${esc(author(i))}</small>
      ${g ? `<p>${esc(g.title)}</p>` : ''}${hint ? `<p>${hint}</p>` : ''}</div>
      ${owned(i) && i.sku !== 'face0' ? button('toggle', equipped(i) ? 'Quitar' : 'Equipar') : ''}${action}
      ${!editor && me ? `<span>${star} ${me.stars} estrellas</span>` : ''}</div>`;
  }
  function draw() {
    const focus = $('[data-fit]:focus')?.dataset.fit;
    const title = editor ? editorMenus[folder][0] : inventory ? inventoryMenus[folder][0] : '';
    const header = market
      ? ''
      : `<div class="wd-row wd-btitle">${crumbs(title, currentTitle())}${inventory ? marketLink : ''}</div>`;
    const modal = dialog?.open;
    if (!modal) {
      $('.wd-browse').innerHTML = header + (editor ? details() : '') + section();
      if (cat === 'moves')
        for (const [index, time] of [0.5, 0.16, 1.4, 0.5].entries())
          paint2(segments($('.wd-action-' + index)), pose(index, time), v.style);
      if (editor) wornPanel();
      if (!market)
        for (const [index, b] of $$('.wd-tabs>button').entries())
          b.setAttribute('aria-current', index === folder ? 'true' : 'false');
      if (focus && /^[a-zA-Z0-9-]+$/.test(focus)) $('[data-fit="' + focus + '"]')?.focus({ preventScroll: true });
    } else {
      $('.wd-details').innerHTML = selected ? details() : button('apply', 'Guardar avatar', 'wd-cta');
    }
    status();
    if (catalog.length) paintItems(root);
  }
  function closeMenu() {
    const b = $('[aria-expanded=true]');
    if (b) b.setAttribute('aria-expanded', 'false');
    const popup = market ? $('.wd-pop') : $('.wd-options');
    popup.hidden = true;
    popup.innerHTML = '';
    expanded = activeFilter = null;
    pinned = false;
  }
  function expand(b) {
    const index = Number(b.dataset.expand);
    if (expanded === index) return;
    closeMenu();
    expanded = index;
    b.setAttribute('aria-expanded', 'true');
    const popup = $('.wd-options');
    const rows = inventory ? [inventoryMenus[index][1]] : editorMenus[index][1];
    popup.innerHTML = rows
      .map(
        (row) =>
          `<div>${row
            .map((k) =>
              Object.hasOwn(categoryNames, k)
                ? button('tab-' + k, categoryNames[k], '', k === cat)
                : `<strong>${k}</strong>`,
            )
            .join('')}</div>`,
      )
      .join('');
    popup.hidden = false;
    if (inventory) {
      const offset = b.getBoundingClientRect().top - $('.wd-nav').getBoundingClientRect().top;
      popup.style.top = matchMedia('(max-width:670px)').matches ? '100%' : offset + 'px';
    }
  }
  function change(next, item) {
    v = normalize(next);
    if (dialog && !dialog.open) {
      dialog.showModal();
      openPreview();
    }
    viewport.set(v);
    if (item) viewport.reveal(item);
    draw();
  }
  function finishTry() {
    if (temp)
      v = { ...temp, width: v.width, height: v.height, dim: v.dim, rig: v.rig, style: v.style, motion: v.motion };
    selected = temp = null;
  }
  function closeDialog() {
    dialog?.close();
    if (!dialog) return;
    viewport?.dispose();
    viewport = null;
    selected = temp = null;
    v = { ...saved };
    $('.preview-root').replaceChildren();
    draw();
  }
  function chooseIncluded(item, toggle) {
    const { slot } = item;
    if (!holiday.some((i) => i.slot === slot && equipped(i)))
      previous.set(slot, { slot, index: v[slot], sku: v.custom?.[slot], hat: v.hat, face: v.face });
    if (!toggle || !equipped(item)) return equip(v, item);
    const before = previous.get(slot);
    previous.delete(slot);
    const restored = equip(v, before || { slot, index: 0 });
    if (slot === 'cap' && before?.hat) restored.hat = before.hat;
    if (slot === 'glasses' && before?.face === 3 && !v.face) restored.face = 3;
    return restored;
  }
  function tryItem(i, toggle = false) {
    if (!i) return;
    finishTry();
    if (!editor || !owned(i)) selected = i;
    if (!owned(i)) temp = { ...v };
    const remove = editor && toggle && equipped(i);
    const next = holiday.includes(i) ? chooseIncluded(i, remove) : equip(v, remove ? defaultSlot(i.slot) : i);
    change(next, i);
    if (editor && matchMedia('(max-width:670px)').matches) root.scrollIntoView({ block: 'start' });
  }
  function switchCategory(key, folderId) {
    const menus = inventory ? inventoryMenus : editorMenus;
    folder = folderId ?? menus.findIndex(([, keys]) => keys.flat().includes(key));
    cat = key;
    pageNo = 1;
    closeMenu();
    finishTry();
    if (editor) change(v, { slot: ['hair', 'hairColor', 'face', 'glasses'].includes(cat) ? cat : '' });
    else draw();
  }
  if (editor) openPreview();
  else {
    dialog.addEventListener('cancel', (e) => {
      e.preventDefault();
      closeDialog();
    });
    dialog.addEventListener('click', (e) => {
      if (e.target !== dialog) return;
      const b = dialog.getBoundingClientRect();
      if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) closeDialog();
    });
    $('.wd-search input').value = query;
  }
  if (!market) {
    const nav = $('.wd-nav');
    nav.addEventListener('pointerover', (e) => {
      if (e.pointerType === 'touch') return;
      const b = e.target.closest('[data-expand]');
      if (b) expand(b);
      else if (e.target.closest('.wd-tabs [data-fit]')) closeMenu();
    });
    nav.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'touch') closeMenu();
    });
  }
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && $('[aria-expanded=true]')) {
      e.preventDefault();
      $('[aria-expanded=true]').focus();
      closeMenu();
    }
    const b = e.target.closest('[data-expand],[data-filter]');
    if (b && ['ArrowDown', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
      if (market) {
        if (activeFilter !== b.dataset.filter) openFilter(b);
        $('.wd-pop input:checked')?.focus();
      } else {
        expand(b);
        $('.wd-options button')?.focus();
      }
    }
  });
  const outside = (e) => {
    if (!root.isConnected || !$('[aria-expanded=true]')) return;
    if (!root.contains(e.target) || !e.target.closest('.wd-nav,.wd-filters')) closeMenu();
  };
  document.addEventListener('pointerdown', outside);
  document.addEventListener('focusin', outside);
  const observer = new MutationObserver(() => {
    if (root.isConnected) return;
    document.removeEventListener('pointerdown', outside);
    document.removeEventListener('focusin', outside);
    observer.disconnect();
  });
  observer.observe(root.closest('main') || document.body, { childList: true, subtree: true });
  root.addEventListener('input', (e) => {
    if (e.target.matches('.wd-search input')) {
      q = clean(e.target.value);
      pageNo = 1;
      renderFilters();
      draw();
      return;
    }
    const slider = e.target.closest('[data-size]');
    if (!slider) return;
    const key = slider.dataset.size;
    if (!['height', 'width'].includes(key)) return;
    v = { ...v, [key]: slider.valueAsNumber };
    slider.previousElementSibling.textContent = slider.value + ' %';
    slider.setAttribute('aria-valuetext', slider.value + ' %');
    viewport.set(v);
    status();
  });
  root.addEventListener('change', (e) => {
    const t = e.target;
    if (t.matches('[data-search-type]')) {
      filters.category = t.value;
      pageNo = 1;
      closeMenu();
      renderFilters();
      draw();
    } else if (t.matches('.wd-pop input')) {
      pendingFilter = t.value;
      $('[data-fit=filter]').disabled = pendingFilter === filters[activeFilter];
    } else if (t.matches('.wd-motion select')) {
      viewport.animate();
      change({ ...v, motion: Number(t.value) });
    }
  });
  root.addEventListener('submit', (e) => {
    if (!e.target.matches('[data-outfit]')) return;
    e.preventDefault();
    e.stopPropagation();
    if (locked()) return toast('Consigue primero el artículo que estás probando.');
    const name = new FormData(e.target).get('title');
    handle(async () => {
      Object.assign(me, await api('look', { name, avatar: v }));
      draw();
      toast('Conjunto guardado');
    });
  });
  root.addEventListener('click', (e) => {
    const menu = e.target.closest('[data-expand]');
    if (menu) {
      if (pinned && expanded === Number(menu.dataset.expand)) return closeMenu();
      expand(menu);
      pinned = true;
      return;
    }
    const filter = e.target.closest('[data-filter]');
    if (filter) return openFilter(filter);
    const k = e.target.closest('[data-fit]')?.dataset.fit;
    if (!k) return;
    const [op, val, extra] = k.split('-');
    if (op === 'close') return closeMenu();
    if (op === 'tab') return switchCategory(val, e.target.closest('.wd-options') ? expanded : null);
    if (op === 'page') {
      pageNo += val === 'next' ? 1 : -1;
      draw();
      root.scrollIntoView({ block: 'start' });
      return;
    }
    if (op === 'prev' || op === 'next') {
      const track = $('.wd-tags');
      return track.scrollBy({ left: track.clientWidth * (op === 'next' ? 0.72 : -0.72), behavior: 'smooth' });
    }
    if (['tag', 'all', 'filter'].includes(op)) {
      if (op === 'filter' && activeFilter) filters[activeFilter] = pendingFilter;
      if (op === 'all') Object.assign(filters, defaults);
      if (op !== 'filter') {
        const tag = op === 'tag' ? marketTags[Number(val)] : '';
        $('.wd-search input').value = q === clean(tag) ? '' : tag;
        q = clean($('.wd-search input').value);
      }
      closeMenu();
      renderFilters();
      pageNo = 1;
      draw();
      root.scrollIntoView({ block: 'start' });
      return;
    }
    if (op === 'stars') {
      if (dialog?.open) closeDialog();
      return $('.wd-rewards').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (op === 'login') {
      if (dialog?.open) closeDialog();
      return login();
    }
    if (op === 'try') return tryItem(bySku(val), true);
    if (op === 'toggle' && selected) {
      const remove = equipped(selected);
      const next = holiday.includes(selected)
        ? chooseIncluded(selected, remove)
        : equip(v, remove ? defaultSlot(selected.slot) : selected);
      return change(next, selected);
    }
    if (op === 'get' && selected && !creatorSku(selected.sku) && me && !owned(selected) && !selected.game) {
      const item = selected;
      if (
        item.price &&
        !confirm(`¿Canjear ${item.price} estrellas por ${item.name}? Te quedarán ${me.stars - item.price} estrellas.`)
      )
        return;
      return handle(async () => {
        Object.assign(me, await api('getItem', { sku: item.sku, expectedPrice: item.price }));
        refresh();
        if (selected === item) {
          temp = null;
          if (editor) selected = null;
        }
        draw();
        rewards();
        const msg = 'Artículo añadido al inventario. Guarda el avatar para llevarlo puesto.';
        status(msg);
        toast(msg);
      });
    }
    if (op === 'apply') {
      if (locked()) return;
      const data = { ...v };
      return handle(async () => {
        if (me) {
          await api('avatar', { avatar: data });
          me.avatar = data;
        } else localStorage.setItem('rg.look', JSON.stringify(data));
        saved = data;
        refresh();
        if (dialog?.open) closeDialog();
        status('Avatar guardado');
        toast('Avatar guardado');
      });
    }
    if (op === 'end' && dialog) return closeDialog();
    if (op === 'pose') {
      change({ ...v, motion: Number(val) });
      viewport.animate();
      return;
    }
    if (op === 'restoreSize') return change({ ...v, width: 100, height: 100 });
    if (op === 'rig') return change({ ...v, rig: Number(val) });
    if (op === 'type') return change({ ...v, style: Number(val), rig: Number(extra) });
    if (op === 'off') {
      const item = bySku(val);
      if (!item) return;
      if (temp && selected === item) {
        finishTry();
        return change(v);
      }
      finishTry();
      return change(holiday.includes(item) ? chooseIncluded(item, true) : equip(v, defaultSlot(item.slot)));
    }
    finishTry();
    if (op === 'end') return change(v);
    if (['undo', 'outfit', 'random'].includes(op)) previous.clear();
    if (op === 'undo') return change(saved, {});
    if (op === 'outfit') return change(me.looks.find((l) => String(l.id) === k.slice(7))?.avatar);
    if (op === 'remove' && confirm('¿Eliminar este conjunto?'))
      return handle(async () => {
        Object.assign(me, await api('forgetLook', { id: k.slice(7) }));
        draw();
      });
    if (op === 'random') {
      let d = {
        ...baseLook,
        dim: v.dim,
        rig: v.rig,
        style: v.style,
        width: v.width,
        height: v.height,
        motion: v.motion,
      };
      for (const key of ['suit', 'accent', 'legs', 'face', 'mark', 'skin', 'hat', 'hair', 'hairColor']) {
        const max =
          options[key]?.length || (key === 'skin' ? skins : key === 'hairColor' ? hairColors : colors).length;
        d = equip(d, { slot: key, index: Math.floor(Math.random() * max) });
      }
      for (const slot of Object.keys(slots)) {
        const available = items.filter((i) => i.slot === slot && owned(i));
        if (available.length && Math.random() < 0.5)
          d = equip(d, available[Math.floor(Math.random() * available.length)]);
      }
      return change(d, {});
    }
    if (Object.hasOwn(options, op) || Object.hasOwn(palette, op)) {
      const item = { slot: op, index: Number(val) };
      const portrait = ['hair', 'hairColor', 'face'].includes(op);
      change(equip(v, item), portrait ? item : null);
      if (portrait && matchMedia('(max-width:670px)').matches) root.scrollIntoView({ block: 'start' });
    }
  });
  renderFilters();
  draw();
  rewards();
  if (slug && bySku(slug) && !query) tryItem(bySku(slug));
}

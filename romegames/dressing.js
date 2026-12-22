import { idioma, tr } from './idioma.js?v=1';
import { wear, quickTry, skinPanel, dye, dyesPanel, tintEditor, paintStage } from './personalizar.js?v=15';
import { sinTinte, pasaColores } from './zonas.js?v=12';
import {
  baseLook,
  faceNames,
  attachmentSlots,
  attachmentCount,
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
  hatNames,
  markNames,
  skins,
  equip,
} from './appearance.js?v=20';
import { pose, mixPose } from './motion.js?v=4';
import { paintItems } from './items.js?v=20';
import { icon } from './icons.js?v=9';
import { localLooks, stages } from './local-looks.js?v=17';
import { avatarEditor } from './avatar-save.js?v=17';
import { imagen } from './imagen.js?v=2';

const actions = [tr`Reposo`, tr`Caminar`, tr`Saludar`, tr`Bailar`];
const options = {
  hat: hatNames,
  hair: hairStyles,
  face: faceNames,
  mark: markNames,
};
const palette = {
  suit: tr`Camiseta`,
  legs: tr`Pantalón`,
  accent: tr`Detalles`,
  skin: tr`Tono de piel`,
  hairColor: tr`Tinte`,
};
const stars = (amount) =>
  Number.isSafeInteger(amount) && amount >= 0 ? `${amount} ${amount === 1 ? 'Star' : 'Stars'}` : '—';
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
function paint2({ torso, head, arms, legs }, p) {
  torso.setAttribute('transform', `translate(${p.side * 57} ${-p.lift * 52}) rotate(${-p.lean * 50} 110 165)`);
  head.setAttribute('transform', `rotate(${-p.head * 60} 110 109)`);
  for (const [i, sign] of ['L', 'R'].entries()) {
    const side = i * 2 - 1;
    const angle = -(p['arm' + sign] + p['elbow' + sign] * 0.58) * 57.3;
    arms[i].setAttribute(
      'transform',
      `rotate(${angle} 60 128) translate(0 ${p['swing' + sign] * 9})`,
    );
    legs[i].setAttribute(
      'transform',
      `translate(0 ${-p['lift' + sign] * 62}) rotate(${side * p['stride' + sign] * 17} 22 190)`,
    );
  }
}
const still = matchMedia('(prefers-reduced-motion: reduce)');
export function preview(root, initial, onMode = () => {}, notify = () => {}, wheel = false) {
  let v = normalize(initial),
    rig = null,
    lost = false,
    opening = false,
    paused = still.matches,
    yaw = -0.34,
    zoom = 1,
    goal = 1,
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
  <div class="flat-rig"></div><canvas tabindex="0" aria-label="${tr`Avatar 3D. Arrastra o usa las flechas para girarlo.`}"></canvas>
  <div class="view-top"><div class="switch-flat" role="group" aria-label="${tr`Vista`}"><button type="button" data-view="3">3D</button><button type="button" data-view="2">2D</button></div>
  ${circle('pause', icon('pause'), tr`Pausar animación`)}</div>
  <div class="view-tools">${circle('spin', icon('orbit'), tr`Giro automático`)}${circle('minus', '−', tr`Alejar`)}${circle('plus', '+', tr`Acercar`)}${circle('home', icon('resetView'), tr`Centrar`)}</div>
  <span class="view-instruction" aria-live="polite"></span></div>
  <div class="rig-row">
    <div class="switch-flat rig-body" role="group" aria-label="${tr`Tipo de cuerpo`}">
      <button type="button" data-view="rig-6" title="${tr`Cuerpo de seis piezas`}">R6</button>
      <button type="button" data-view="rig-15" title="${tr`Cuerpo articulado de quince piezas`}">R15</button>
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
    if (zoom !== goal) {
      const left = goal - zoom;
      zoom = still.matches || Math.abs(left) < 0.004 ? goal : zoom + left * Math.min(1, dt * 14);
      fitFlat();
      dirty = true;
    }
    nowPose = pose(v.motion, elapsed);
    if (from && blending < 0.25 && !paused) nowPose = mixPose(from, nowPose, blending * 4);
    if (rig && !lost) {
      try {
        rig.render(nowPose, yaw, zoom);
      } catch {
        fallback();
      }
    } else paint2(parts, nowPose);
  }
  function fitFlat() {
    flat.style.transformOrigin = zoom > 1 ? '50% 26%' : 'center';
    flat.style.transform = `scale(${zoom})`;
  }
  function zoomTo(value) {
    // En pausa el reloj esta parado: sin esto el primer cuadro da el salto entero
    if (zoom === goal) last = performance.now();
    goal = Math.min(1.85, Math.max(0.75, value));
    dirty = true;
  }
  function controls() {
    dirty = true;
    for (const dim of [2, 3]) at(dim).setAttribute('aria-pressed', v.dim === dim);
    at('spin').setAttribute('aria-pressed', spinning);
    for (const kind of [6, 15]) at('rig-' + kind).setAttribute('aria-pressed', v.rig === kind);
    at('spin').hidden = lost;
    canvas.setAttribute(
      'aria-label',
      wheel
        ? tr`Personaje R${v.rig} en ${v.dim}D. Arrastra o usa las flechas para girarlo; con la rueda o las teclas + y − lo acercas.`
        : tr`Personaje R${v.rig} en ${v.dim}D. Arrastra o usa las flechas para girarlo.`,
    );
    at('3').disabled = lost;
    at('pause').innerHTML = icon(paused ? 'play' : 'pause');
    at('pause').title = paused ? tr`Reproducir animación` : tr`Pausar animación`;
    at('pause').setAttribute('aria-label', at('pause').title);
    $('.view-instruction').removeAttribute('title');
    $('.view-instruction').dataset.error = String(lost);
    $('.view-instruction').textContent = lost
      ? tr`Vista básica · WebGL no disponible`
      : !rig
        ? tr`Preparando el avatar…`
        : tr`Arrastra para girar`;
    canvas.hidden = !rig || lost;
    flat.hidden = !canvas.hidden;
    fitFlat();
  }
  function fallback() {
    if (!alive || lost) return;
    lost = true;
    v.dim = 2;
    spinning = false;
    controls();
    onMode(2, v.rig);
    notify(tr`El navegador no pudo iniciar WebGL. La vista básica muestra solo las prendas originales de ROME.`);
  }
  async function load() {
    if (opening || lost || rig) return;
    opening = true;
    try {
      const { figure } = await import('./figure.js?v=22');
      if (!alive || !root.isConnected) return;
      rig = figure(
        canvas,
        () => {
          dirty = true;
        },
        (message) => {
          const note = $('.view-instruction');
          note.textContent = tr`Prenda no disponible`;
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
    const changed =
      JSON.stringify([v.bodyColors, v.tints, v.extraWear]) !==
        JSON.stringify([data.bodyColors, data.tints, data.extraWear]) ||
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
    if (wheel && !e.ctrlKey && !e.metaKey && /^[-+=]$/.test(e.key)) {
      e.preventDefault();
      zoomTo(goal + (e.key === '-' ? -0.15 : 0.15));
    }
  };
  if (wheel)
    $('.turntable').addEventListener(
      'wheel',
      (e) => {
        if (!e.deltaY) return;
        e.preventDefault();
        // Firefox cuenta en lineas y el pellizco del panel tactil llega con Ctrl y numeros muy chicos
        const step = e.deltaY * (e.deltaMode ? 33 : e.ctrlKey ? 8 : 1);
        zoomTo(goal * Math.exp(-Math.max(-120, Math.min(120, step)) * 0.0014));
      },
      { passive: false },
    );
  root.onclick = (e) => {
    const k = e.target.closest('[data-view]')?.dataset.view;
    if (!k) return;
    if (/^(?:[23]|rig-(?:6|15))$/.test(k)) {
      const [property, value] = k.includes('-') ? k.split('-') : ['dim', k];
      set({ ...v, [property]: Number(value) });
      onMode(v.dim, v.rig, property);
      return;
    }
    if (k === 'pause') paused = !paused;
    if (k === 'spin') spinning = !spinning;
    if (k === 'plus' || k === 'minus')
      zoomTo(goal + (k === 'plus' ? 0.15 : -0.15));
    if (k === 'home') {
      yaw = -0.34;
      zoomTo(1);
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
      const angle = portrait ? (item.slot === 'face' ? 0 : -0.18) : -0.34;
      yaw = item.slot === 'back' ? Math.PI + 0.48 : angle;
      spinning = false;
      const headroom = v.cap >= 7 || v.hair === 5;
      const closeUp = headroom
        ? 1.34
        : item.slot === 'cap'
          ? 1.36
          : item.slot === 'face'
            ? 1.78
            : 1.6;
      goal = zoom = portrait ? Math.max(1.12, closeUp - Math.max(0, v.height - 100) * 0.018) : 1;
      controls();
    },
    animate() {
      paused = false;
      controls();
    },
  };
}
const groupNames = { ...slots, hat: tr`Complementos`, hair: tr`Pelo`, mark: tr`Emblemas`, face: tr`Expresiones` };
const categoryNames = {
  recent: tr`Añadido recientemente`,
  all: tr`Todos`,
  equipped: tr`Equipados`,
  holiday: tr`Navidad`,
  body: tr`Tipos de cuerpo`,
  skin: tr`Color del cuerpo`,
  tints: tr`Color de las prendas`,
  size: tr`Escala`,
  saved: tr`Mis conjuntos`,
  moves: tr`Animaciones`,
  hairColor: tr`Tinte`,
  suit: tr`Color de camiseta`,
  legs: tr`Color de pantalón`,
  accent: tr`Detalles`,
  classic: tr`Ropa clásica`,
  layers: tr`Ropa 3D`,
  game: tr`Premios de juegos`,
  ...groupNames,
};
Object.assign(categoryNames, {
  worn: tr`Vestido recientemente`,
  accessories: tr`Accesorios`,
  clothing: tr`Ropa`,
  parts: tr`Partes del cuerpo`,
  characters: tr`Personajes`,
  saved: tr`Creaciones`,
  body: tr`Tipos de cuerpo`,
  size: tr`Escalado`,
  torso: tr`Torso`,
  arms: tr`Brazos`,
  lower: tr`Piernas`,
  backgrounds: tr`Fondos`,
  shirts: tr`Camisas`,
  sweaters: tr`Suéteres`,
  coats: tr`Abrigos y similares`,
  classicTops: tr`Camisetas clásicas`,
  classicLegs: tr`Pantalones clásicos`,
  back: tr`Espalda`,
  costumes: tr`Conjuntos del Sandbox`,
  mygames: tr`Creados por mí`,
  history: tr`Recientes`,
  emotes: tr`Emotes`,
});
const wardrobe = [
  tr`Accesorios`,
  ['cap', 'glasses', 'neck', 'shoulder', 'front', 'back', 'waist', 'hat', 'holiday'],
];
const editorMenus = [
  [tr`Recientes`, [['recent', 'worn', 'accessories', 'clothing', 'parts', 'moves', 'characters', 'equipped']]],
  [tr`Avatares`, [['body', 'saved', 'costumes']]],
  [tr`Cuerpo`, [['face', 'skin', 'hair', 'torso', 'arms', 'lower', 'size']]],
  [tr`Pelo`, [['hair', 'hairColor']]],
  [
    tr`Ropa`,
    [
      [tr`Camisas y similares`, 'jacket', 'shirts', 'sweaters', 'suit'],
      [tr`Abrigos`, 'coats', 'layers'],
      [tr`Pantalones y similares`, 'pants', 'legs'],
      [tr`Personalización`, 'mark', 'accent'],
      [tr`Clásico`, 'classicTops', 'classicLegs'],
    ],
  ],
  [wardrobe[0], [[...wardrobe[1], 'tints']]],
  [tr`Fondos`, [['backgrounds']]],
  [tr`Animaciones`, [['moves']]],
];
const inventoryMenus = [
  wardrobe,
  [tr`Animaciones`, ['moves']],
  [tr`Avatares`, ['body', 'saved', 'costumes']],
  [groupNames.face, ['face']],
  [tr`Camisas y similares`, ['jacket', 'shirts', 'sweaters', 'coats']],
  [tr`Complementos`, ['hat']],
  [tr`Conjuntos`, ['saved']],
  [tr`Emblemas`, ['mark']],
  [tr`Emotes`, ['emotes']],
  [tr`Equipados`, ['equipped']],
  [tr`Fondos`, ['backgrounds']],
  [tr`Lugares`, ['mygames', 'history']],
  [tr`Navidad`, ['holiday']],
  [tr`Pantalones y similares`, ['pants', 'classicLegs']],
  [tr`Pelo`, ['hair']],
  [tr`Premios de juegos`, ['game']],
  [tr`Ropa clásica`, ['classicTops', 'classicLegs']],
  [tr`Ropa 3D`, ['layers']],
  [tr`Sandbox`, ['costumes']],
  [tr`Todos`, ['all']],
];
const stageName = (stage) => 'wd-scene-' + stage;
const sandboxLink = `<a class="wd-sandbox-link" href="#avatar/sandbox" title="${tr`Probar sin comprar`}">${icon('build')} ${tr`Sandbox`}</a>`;
const clean = (text) => text.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
const plainIcon = (id, label, action) =>
  `<button type="button" class="wd-icon-button" aria-label="${label}" title="${label}" data-fit="${action}">${icon(id)}</button>`;
const crumbs = (first, second) =>
  `<span class="wd-path">${first} ${first !== second ? icon('next') + second : ''}</span>`;
const tick = `<i class="wd-tick">${icon('check')}</i>`;
const marketLink = `<div class="wd-more"><span>${tr`Explora el <a href="#mercado">Mercado</a> para encontrar más ropa.`}</span><a href="#mercado" class="wd-cta">${tr`Obtener más`}</a></div>`;
const searchBox = `<label class="wd-search">${icon('search')}<input type="search" placeholder="${tr`Buscar`}" autocomplete="off" maxlength="60" aria-label="${tr`Buscar artículos`}"></label>`;
const avatarButton = `<a class="wd-cta" href="#avatar">${tr`Editar avatar`}</a>`;
const marketTags = [
  tr`Navidad`,
  tr`Gorro`,
  tr`Pelo`,
  tr`Camisetas`,
  tr`Gafas`,
  tr`Espalda`,
  tr`Expresiones`,
  tr`Pantalones`,
  tr`Auriculares`,
  tr`Sudadera`,
  tr`Reno`,
  tr`Halo`,
  tr`Estrella`,
  tr`Mochila`,
  tr`Órbita`,
  '3D',
  '2D',
  tr`Alas`,
  tr`Gorra`,
  tr`Corona`,
  tr`Báculo`,
  tr`Rizos`,
  tr`Visor`,
  tr`Chaleco`,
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
function editView(sandbox) {
  return `<div class="wd-heading">${sandbox ? `<h1>${tr`Sandbox de avatares`}</h1>${avatarButton}` : `<h1>${tr`Editor de avatares`}</h1>${marketLink}`}</div>
  ${sandbox ? `<p class="wd-intro">${tr`Combina prendas de todo el catálogo sin comprarlas. Tus conjuntos de prueba se guardan en este navegador y tu avatar público se mantiene igual.`}</p>` : ''}
  <div class="wd-studio">
    <aside class="wd-model"><div class="preview-root"></div>
      ${sandbox ? '<div class="wd-total"></div>' : ''}
      ${sandbox ? `<div class="wd-history" role="group" aria-label="${tr`Historial del Sandbox`}">${button('stepBack', tr`Deshacer`)}${button('stepForward', tr`Rehacer`)}${button('compare', tr`Comparar`, '', false)}</div>` : ''}
      ${sandbox ? `<form data-local><label>${tr`Nombre del conjunto`}<input required autocomplete="off" name="name" maxlength="32" placeholder="${tr`Mi conjunto`}"></label><button class="wd-cta">${tr`Guardar en este navegador`}</button></form>` : ''}
      ${sandbox ? `<div class="wd-row wd-actions">${button('tab-costumes', tr`Mis conjuntos`, 'wd-cta')}${plainIcon('resetView', tr`Restaurar mi avatar`, 'undo')}${plainIcon('dice', tr`Estilo al azar`, 'random')}</div>` : ''}
      <div class="wd-status" role="status"></div>
      <div class="wd-worn"></div>
      <div class="wd-quickbody"></div>
      ${sandbox ? `<div class="wd-motion"><label>${tr`Animación`}<select aria-label="${tr`Animación`}">${actions.map((name, i) => `<option value="${i}">${name}</option>`).join('')}</select></label></div>
      <div class="wd-prolinks">${button('tab-backgrounds', tr`${icon('favorite')} Cambiar fondo`)}${button('tab-all', tr`${icon('store')} Catálogo`)}</div>` : ''}
      ${button('controls', tr`Ocultar controles`, 'wd-show-controls', false)}
    </aside>
    <div class="wd-library">
      ${sandbox ? `<div class="wd-sandboxbar">${button('tab-all', tr`Catálogo`)}${button('tab-equipped', tr`Equipado`)}${button('tab-costumes', tr`Mis conjuntos`)}${searchBox}</div>` : ''}
      <div class="wd-nav">
        ${plainIcon('prev', tr`Categorías anteriores`, 'leftTabs')}
        <div class="wd-tabs">${editorMenus.map(([name], i) => `<button type="button" data-expand="${i}" aria-expanded="false" aria-controls="wd-options">${name}${icon('downchev')}</button>`).join('')}</div>
        ${plainIcon('next', tr`Más categorías`, 'rightTabs')}<div class="wd-options" id="wd-options" hidden></div>
      </div>
      <div class="wd-browse"></div>
    </div>
  </div>`;
}
function inventoryView() {
  return `<div class="wd-heading"><h1>${tr`Mi inventario`}</h1><div class="wd-row">${searchBox}${avatarButton}</div></div>
  <div class="wd-storage"><aside><h2>${tr`Categoría`}</h2><div class="wd-nav">
    <div class="wd-tabs">${inventoryMenus.map(([name, keys], i) => (keys.length === 1 ? button('tab-' + keys[0], name) : `<button type="button" data-expand="${i}" aria-expanded="false" aria-controls="wd-options">${name}${icon('next')}</button>`)).join('')}</div>
    <div class="wd-options" id="wd-options" hidden></div>
  </div></aside><div class="wd-browse"></div></div>`;
}
function marketView() {
  return `<div class="wd-shopbar">
    <div class="wd-heading"><h1>${tr`Mercado`}</h1>
    <div class="wd-row">${searchBox}
       <select aria-label="${tr`Categoría del mercado`}" data-search-type>${['all', 'parts', 'clothing', 'accessories', 'backgrounds', 'moves', ...Object.keys(groupNames)].map((k) => `<option value="${k}">${k === 'parts' ? tr`Cuerpo` : categoryNames[k]}</option>`).join('')}</select>
       ${button('stars', tr`Ganar Stars`, 'wd-cta')}
       <button class="wd-bag" type="button" data-fit="basket" title="${tr`Probar mi selección`}" aria-label="${tr`Probar mi selección`}">
         <svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M2 4h3l3 11h11M6 7h16l-3 5H7"/><circle cx="10" cy="19" r="2"/><circle cx="18" cy="19" r="2"/></svg>
         <span data-bag>0</span>
       </button>
    </div></div>
    <div class="wd-filters"><div class="wd-filterrow"></div><div class="wd-pop" hidden></div></div>
    <div class="wd-strip">${plainIcon('prev', tr`Ver etiquetas anteriores`, 'prev')}
    <div class="wd-tags"></div>${plainIcon('next', tr`Ver más etiquetas`, 'next')}</div>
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
    editor = !market && !inventory,
    sandbox = editor && slug === 'sandbox';
  const local = localLooks(me);
  const autosave = !sandbox && !market;
  const account = sandbox ? null : avatarEditor({
    get, refresh, toast, report: () => { if (root.isConnected) status(); },
  });
  const incoming = sandbox && local.receive();
  let stage = incoming?.stage ?? local.stage,
    localTrial = false,
    watchTabs;
  let trialName = tr`Conjunto del Sandbox`;
  const basket = [];
  const noStorage = tr`No se pudo guardar en este navegador. Comprueba el espacio y los permisos del sitio.`;
  const games = new Map(get().games.map((g) => [g.id, g]));
  const catalog = (get().social.creatorItems || []).filter(
    (i) =>
      creatorSku(i.sku) && i.slot !== 'pants' && Object.hasOwn(slots, i.slot) && typeof i.name === 'string',
  );
  const holiday = builtins.filter((i) => /^(cap(7|8|9|10)|back[56]|glasses4)$/.test(i.sku));
  const items = [...builtins.filter((i) => !i.basic), ...catalog, ...builtins.filter((i) => i.basic)];
  const bySku = (sku) => items.find((i) => i.sku === sku);
  const owned = (i) => !!i.included || !!me?.owned?.includes(i.sku);
  const author = (i) => games.get(i.game)?.author || (creatorSku(i.sku) ? tr`Creador del juego` : 'ROME');
  const price = (i) =>
    i.included
      ? tr`Gratis`
      : owned(i)
        ? tr`En inventario`
        : i.game
          ? tr`Premio del juego`
          : i.price
            ? star + ' ' + stars(i.price)
            : tr`Gratis`;
  let part = 'all';
  let saved = account?.value || normalize(currentAvatar(me)),
    v = incoming?.avatar || normalize(saved),
    cat = inventory ? 'cap' : market || sandbox ? 'all' : 'recent',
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
  root.innerHTML = `<div class="wd wd-${market ? 'market' : inventory ? 'inventory' : 'avatar'}${sandbox ? ' wd-sandbox' : ''}">
     ${editor ? editView(sandbox) : inventory ? inventoryView() : marketView()}
     ${sandbox ? '' : '<section class="wd-rewards" aria-labelledby="wd-earn-title"></section>'}
     ${
       editor
         ? ''
         : `<dialog aria-labelledby="wd-product"><div class="wd-row wd-dtop"><h2 id="wd-product">${tr`Probador`}</h2>${plainIcon('close', tr`Cerrar probador`, 'end')}</div>
       <div class="wd-dialog-content"><div class="preview-root"></div><div class="wd-details"></div></div>
       <div class="wd-dialog-local"></div><div role="status" class="wd-status"></div></dialog>`
     }
    </div>`;
  const dialog = $('dialog');
  const fitting = editor
    ? null
    : quickTry(
        root,
        preview,
        bySku,
        () => v,
        () => stage,
      );
  // Solo este Sandbox y esta visita. No se conservan los pasos al cambiar de cuenta.
  let comparing = false,
    cursor = -1;
  const steps = [];
  function snapshot() {
    if (!sandbox) return;
    const key = JSON.stringify([v, stage]);
    if (steps[cursor]?.key !== key) {
      steps.splice(cursor + 1);
      steps.push({ key, avatar: normalize(v), stage });
      if (steps.length > 60) steps.shift();
      cursor = steps.length - 1;
    }
    $('[data-fit=stepBack]').disabled = cursor <= 0;
    $('[data-fit=stepForward]').disabled = cursor >= steps.length - 1;
  }
  function step(n) {
    const entry = steps[cursor + n];
    if (!entry) return;
    cursor += n;
    stage = entry.stage;
    change(entry.avatar, {});
  }
  function compare(value) {
    if (!sandbox || value === comparing) return;
    comparing = value;
    viewport.set(value ? { ...saved } : v);
    viewport.reveal({});
    paintStage($('.turntable'), value ? local.stage : stage);
    const b = $('[data-fit=compare]');
    b.setAttribute('aria-pressed', value);
    b.textContent = value ? tr`Volver` : tr`Comparar`;
    status(value ? tr`Viendo mi avatar actual.` : '');
  }
  if (sandbox) {
    root.addEventListener(
      'click',
      (e) => {
        if (comparing && !e.target.closest('[data-fit=compare], .turntable canvas')) compare(false);
      },
      true,
    );
    root.addEventListener('input', () => compare(false), true);
  }

  function openPreview() {
    viewport = preview(
      $('.preview-root'),
      v,
      (dim, rig, property) => {
        // Una caída a la vista básica del navegador no es una edición del usuario.
        if (!property) return;
        const patch = { [property]: {dim, rig}[property] };
        v = { ...v, ...patch };
        if (autosave && !localTrial) {
          if (temp) temp = { ...temp, ...patch };
          persist({ ...saved, ...patch });
        }
        draw();
      },
      toast,
      true,
    );
  }
  function status(message = '') {
    if (!$('.wd-status')) return;
    if (sandbox || localTrial) {
      $('.wd-status').textContent = message || (localTrial ? tr`Prueba local. El avatar público no cambia.` : '');
      if (sandbox) $('.wd-motion select').value = v.motion;
      return;
    }
    const trial = locked();
    $('.wd-status').textContent =
      message ||
      (trial
        ? tr`Consigue la pieza para guardar el avatar.`
        : account
          ? account.message
          : get().token ? tr`Reconectando con tu cuenta…` : tr`Como invitado, guardas en este navegador.`);
    const apply = $('[data-fit="apply"]');
    if (apply) apply.disabled = trial;
  }
  function wornPanel() {
    const wornItems = worn().filter((i) => i.sku !== 'face0');
    const outfitCost = wornItems.reduce((sum, i) => sum + (i.price || 0), 0);
    const awards = wornItems.filter((i) => i.game).length;
    if (sandbox) $('.wd-total').innerHTML =
      tr`Valor del conjunto · ${star} ${stars(outfitCost)}${awards ? ' + ' + awards + (awards === 1 ? tr` premio` : tr` premios`) : ''}`;
    $('.wd-worn').innerHTML =
      `<div class="wd-row"><h2>${tr`Equipado`}</h2>${sandbox ? button('tab-all', tr`Catálogo ${icon('next')}`) : `<a href="#inventario">${tr`Inventario ${icon('next')}`}</a>`}</div>
      <small>${tr`Pulsa una pieza para quitarla.`}</small>
      ${sandbox ? button('redraw', tr`Redibujar avatar`, 'wd-redraw') : ''}
      <div class="wd-equipped">${wornItems.map((i) => `<button type="button" data-fit="off-${i.sku}" aria-label="${tr`Quitar ${esc(i.name)}`}" title="${tr`Quitar ${esc(i.name)}`}">${crop(i, v)}${icon('close')}</button>`).join('')}
      ${sandbox ? `<button type="button" data-fit="tab-all" aria-label="${tr`Añadir artículos`}">+</button>` : `<a href="#mercado" aria-label="${tr`Añadir artículos`}" title="${tr`Añadir artículos`}">+</a>`}</div>`;
    $('.wd-worn').insertAdjacentHTML(
      'beforeend',
      `<div class="wd-colorlinks">${button('tab-skin', tr`Color del cuerpo`)}${button('tab-tints', tr`Teñir prendas`)}</div>
      <small>${tr`${attachmentCount(v)} de 10 accesorios · Hasta 3 de cabeza y 2 peinados`}</small>`,
    );
    quickBody();
  }
  function quickBody() {
    $('.wd-quickbody').innerHTML =
      `<div class="wd-row"><h2>${tr`Cuerpo`}</h2><div class="wd-rigs">${[6, 15].map((n) => button('rig-' + n, 'R' + n, '', v.rig === n)).join('')}</div>${button('restoreSize', tr`Reiniciar`)}</div>
    <div class="wd-shape">
       <button type="button" data-fit="tab-size" title="${tr`Editar escalado`}" aria-label="${tr`Editar escalado`}">${bodySample(skins[v.skin])}</button>
       <button type="button" class="wd-body-pad" aria-label="${tr`Ancho y altura. Arrastra o usa las flechas`}" title="${tr`Ajusta ancho y altura`}"><i></i></button>
    </div>
    ${sandbox ? `<label>${tr`Anchura`} <output>${v.width} %</output><input type="range" data-size="width" min="80" max="120" step="1" value="${v.width}" aria-label="${tr`Anchura del avatar`}"></label>` : ''}`;
    updateBody();
  }
  function updateBody() {
    const y = (115 - v.height) / 30;
    const marker = $('.wd-body-pad i');
    marker.style.top = 10 + 75 * y + '%';
    marker.style.left = 50 + (v.width - 100) * 2 * (1 - 0.76 * y) + '%';
    marker.parentElement.setAttribute('title', tr`Anchura ${v.width} %, altura ${v.height} %`);
    const shape = $('.wd-shape svg');
    shape.style.transform = 'scale(' + v.width / 100 + ',' + v.height / 100 + ')';
    for (const slider of $$('[data-size]')) {
      const n = v[slider.dataset.size];
      slider.value = n;
      slider.previousElementSibling.textContent = n + ' %';
      slider.setAttribute('aria-valuetext', n + ' %');
    }
  }
  function resizeBody(width, height) {
    v = {
      ...v,
      width: Math.max(80, Math.min(120, Math.round(width))),
      height: Math.max(85, Math.min(115, Math.round(height))),
    };
    updateBody();
    viewport.set(v);
    if (autosave && !localTrial) persist({ ...saved, width: v.width, height: v.height });
    status();
  }
  function scene() {
    const table = $('.turntable');
    if (table) paintStage(table, stage);
    for (const el of $$('.wd-art[data-scene]')) paintStage(el, +el.dataset.scene);
  }
  function includedGrid(labels, kind, render) {
    const html = labels
      .map((name, i) => {
        if (!clean(kind + ' ' + name).includes(q)) return '';
        if (market) {
          const f = filters;
          if (!['all', 'included'].includes(f.sale) || f.state === 'new') return '';
          if (f.price === 'custom' ? +fields.low > 0 : !['all', 'free'].includes(f.price)) return '';
          if (
            f.creator !== 'all' &&
            (f.creator === 'custom'
              ? !clean('ROME').includes(clean(fields.creator))
              : vendors[Number(f.creator.slice(1))] !== 'ROME')
          )
            return '';
          if (f.state === 'equipped' && i !== (f.category === 'moves' ? v.motion : stage)) return '';
        }
        return render(name, i);
      })
      .join('');
    return html ? grid(html) : listing([]);
  }
  function backgrounds() {
    return (
      includedGrid(
        stages,
        tr`Fondos`,
        (
          name,
          i,
        ) => `<button type="button" class="wd-piece" data-fit="scene-${i}" aria-pressed="${stage === i}">
      <span aria-hidden="true" class="wd-art" data-scene="${i}">${stage === i ? tick : ''}</span><strong>${name}</strong></button>`,
      ) + `<p>${tr`El fondo se usa en este navegador, en el editor y el probador.`}</p>`
    );
  }
  function costumes() {
    if (!local.saved.length)
      return `<div class="wd-empty"><p>${tr`Aún no has guardado conjuntos de prueba en este navegador.`}</p>${sandbox ? button('tab-all', tr`Explorar catálogo`, 'wd-cta') : sandboxLink}</div>`;
    return (
      grid(
        local.saved
          .map(
            (
              look,
              i,
            ) => `<div><button type="button" class="wd-piece" data-fit="local-${i}"><span class="wd-art" data-scene="${look.stage}">${character(look.avatar)}</span><strong>${esc(look.name)}</strong></button>
      ${sandbox ? button('forget-' + i, tr`Eliminar`) : ''}</div>`,
          )
          .join(''),
      ) + (sandbox ? '' : `<p>${tr`Conjuntos guardados en este navegador. ${sandboxLink}`}</p>`)
    );
  }
  function localPreview(index) {
    const look = local.saved[index];
    if (!look) return;
    if (editor && !sandbox) {
      if (local.sendToSandbox(look.avatar, look.stage)) location.hash = '#avatar/sandbox';
      else toast(noStorage);
      return;
    }
    finishTry();
    localTrial = !sandbox;
    trialName = look.name;
    stage = look.stage;
    change(look.avatar, {});
    status(tr`Prueba local · ${look.name}`);
  }
  function places() {
    let recent = [];
    try {
      recent = JSON.parse(localStorage.getItem('rg.recent') || '[]');
    } catch {}
    const list = [...games.values()].filter(
      (g) =>
        clean(g.title).includes(q) &&
        (cat === 'mygames'
          ? get().social.plays?.[g.id]?.canManage === true
          : Array.isArray(recent) && recent.includes(g.id)),
    );
    return list.length
      ? grid(
          list
            .map(
              (
                g,
              ) => `<a class="wd-piece" href="#juego/${esc(g.gameId || g.id)}"><span class="wd-art">${imagen(g.icon, { ancho: '150px' })}</span>
       <strong>${esc(g.title)}</strong><small>${tr`De ${esc(g.author)}`}</small></a>`,
            )
            .join(''),
        )
      : `<p>${tr`No hay juegos en esta categoría.`}</p>`;
  }
  function setTabEdges() {
    if (!editor) return;
    const bar = $('.wd-tabs');
    $('[data-fit=leftTabs]').hidden = bar.scrollLeft < 2;
    $('[data-fit=rightTabs]').hidden = bar.scrollWidth - bar.clientWidth - bar.scrollLeft < 2;
  }
  function rewards() {
    if (sandbox) return;
    const seconds = me?.starStats?.seconds;
    const hasProgress = Number.isInteger(seconds) && seconds >= 0 && seconds < 60;
    const progress = hasProgress
      ? `<div class="wd-star-progress">
        <div><b>${tr`${seconds} / 60 s`}</b><span>${seconds === 59 ? tr`Falta 1 segundo` : tr`Faltan ${60 - seconds} segundos`}</span></div>
        <progress value="${seconds}" max="60" aria-label="${tr`Progreso para tu próxima Star`}" aria-valuetext="${tr`${seconds} de 60 segundos`}"></progress>
      </div>`
      : '';
    const cards = items
      .filter((i) => games.has(i.game))
      .map((i) => {
        const g = games.get(i.game);
        const label = owned(i)
          ? tr`${icon('check')} En inventario`
          : creatorSku(i.sku)
            ? esc(i.hint || tr`Ver juego`)
            : tr`Juega 1 minuto`;
        return `<a href="#juego/${esc(g.gameId || g.id)}">${imagen(g.icon, { ancho: '96px' })}
          <span>${esc(g.title)}<strong>${esc(i.name)}</strong><span>${label}</span></span>${icon('next')}</a>`;
      });
    $('.wd-rewards').innerHTML = `
      <div class="wd-earn">
        <div class="wd-row wd-earn-top">
          <h2 id="wd-earn-title" tabindex="-1">${tr`Ganar Stars`}</h2>
          ${me ? `<a href="#configuracion/estrellas" class="wd-balance" title="${tr`Ver mi saldo de Stars`}">${tr`Mi saldo ${star} <strong>${stars(me.stars)}</strong>${icon('next')}`}</a>` : button('login', tr`Iniciar sesión`, 'wd-cta')}
        </div>
        <div class="wd-earn-body">
          <div class="wd-earn-player">
            <div class="wd-coin" aria-hidden="true">${icon('star')}</div>
            <div><h3>${tr`1 Star por cada 60 segundos`}</h3>
              <p>${tr`Juega con la sesión iniciada y el juego visible. Si sales antes de completar el minuto, conservas los segundos acumulados.`}</p>
              ${progress}
            </div>
          </div>
          <div class="wd-earn-owner">
            <h3>${icon('build')} ${tr`Si creas juegos`}</h3>
            <p>${tr`También recibes <strong>1 Star</strong> por cada minuto que juegue cada persona en tus juegos.`}</p>
          </div>
        </div>
        <div class="wd-earn-foot">${icon('bolt')}<span>${tr`Las cuentas nuevas empiezan con <strong>20 Stars</strong>`}.</span></div>
      </div>
      ${
        cards.length
          ? `<div class="wd-game-prizes"><h2>${tr`Premios de los juegos`}</h2>
        <p>${tr`Al completar tu primer minuto en Press the Button o Meteor Miner, desbloqueas el accesorio de ese juego.${catalog.length ? tr` Cada creador elige cómo conseguir sus premios.` : ''}`}</p>
        <div>${cards.join('')}</div></div>`
          : ''
      }`;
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
    const item = `<button type="button" class="wd-piece" data-fit="try-${i.sku}" aria-pressed="${active}">
      <span class="wd-art" aria-hidden="true">${crop(i, v)}${active ? tick : ''}</span>
      <strong>${esc(i.name)}</strong>
      ${showPrice ? `<small>${tr`De ${esc(author(i))}`}</small><span>${price(i)}</span>` : ''}
      </button>`;
    if (!market) return item;
    const added = basket.includes(i);
    return `<div class="wd-cart-tile">${item}<div class="wd-cart-anchor"><button type="button" data-fit="bag-${i.sku}" aria-pressed="${added}" aria-label="${added ? tr`Quitar ${esc(i.name)} de la selección` : tr`Añadir ${esc(i.name)} a la selección`}">${added ? tr`Quitar` : tr`Añadir`}</button></div></div>`;
  }
  const combine = (look, item) => look && wear(look, item, false, toast);
  function inBasket(i) {
    const index = basket.indexOf(i);
    if (index !== -1) basket.splice(index, 1);
    else {
      const next = basket.concat(i).reduce(combine, { ...saved });
      if (!next) return;
      for (let j = basket.length - 1; j >= 0; j--) if (!equippedItem(next, basket[j])) basket.splice(j, 1);
      basket.push(i);
    }
    $('[data-bag]').textContent = basket.length;
    $('[data-fit=basket]').setAttribute('aria-label', tr`Probar mi selección, ${basket.length} artículos`);
    if (dialog.open) showBasket();
    else draw();
  }
  function showBasket() {
    finishTry();
    trialName = '';
    localTrial = true;
    change(basket.reduce(combine, { ...saved }) || saved, {});
  }
  function basketDetails() {
    return `<h2>${tr`Mi selección`}</h2><div class="wd-chosen">${basket.map((i) => `<div>${esc(i.name)}${plainIcon('close', tr`Quitar ${esc(i.name)}`, 'bag-' + i.sku)}</div>`).join('') || `<p>${tr`Pulsa Añadir en las prendas que quieras combinar.`}</p>`}</div>
      ${basket.length ? button('send', tr`Probar en el Sandbox`, 'wd-cta') : button('end', tr`Ver catálogo`, 'wd-cta')}
      <a href="#inventario">${tr`Mi inventario ${icon('next')}`}</a>`;
  }
  function choices(key) {
    return grid(
      options[key]
        .map((name, index) => {
          const pieza = bySku(key + index);
          if (pieza && (key === 'hair' || !owned(pieza))) return tile(pieza, !owned(pieza));
          const i = { slot: key, index, basic: true };
          const active =
            index === v[key] &&
            !(key === 'hat' && (v.cap || v.custom?.cap)) &&
            !(key === 'hair' && v.hat === 2);
          return `<button type="button" class="wd-piece" data-fit="${key}-${index}" aria-pressed="${active}">
         <span class="wd-art" aria-hidden="true">${crop(i, v)}${active ? tick : ''}</span><strong>${esc(name)}</strong></button>`;
        })
        .join(''),
    );
  }
  function proportions() {
    return `<div class="wd-scale"><div class="wd-row"><h2>${tr`Tipo de cuerpo`}</h2>${button('restoreSize', tr`Restablecer`)}</div>
    <div class="wd-rigs">${[6, 15].map((n) => button('rig-' + n, 'R' + n, '', v.rig === n)).join('')}</div>
    ${[
      ['height', tr`Altura`, 85, 115],
      ['width', tr`Anchura`, 80, 120],
    ]
      .map(
        ([key, label, min, max]) => `<label>${label}<output>${v[key]} %</output>
       <input type="range" data-size="${key}" aria-label="${label}" value="${v[key]}" min="${min}" max="${max}" step="1" aria-valuetext="${v[key]} %"></label>`,
      )
      .join('')}</div>`;
  }
  function bodyTypes() {
    return grid(
      [6, 15]
        .map((rig) => {
          const active = v.rig === rig;
          return `<button type="button" class="wd-piece" data-fit="rig-${rig}" aria-pressed="${active}">
       <span class="wd-art" aria-hidden="true">${character({ ...v, rig })}${active ? tick : ''}</span><strong>${tr`Clásico R${rig}`}</strong></button>`;
        })
        .join(''),
    );
  }
  function motions() {
    return includedGrid(
      actions,
      tr`Animaciones Emotes`,
      (name, i) => `<button class="wd-piece" data-fit="pose-${i}" aria-pressed="${i === v.motion}">
    <span class="wd-art wd-action-${i}" aria-hidden="true">${character(v)}${v.motion === i ? tick : ''}</span><strong>${name}</strong></button>`,
    );
  }
  function outfits() {
    if (sandbox) return costumes();
    if (!me) return button('login', tr`Inicia sesión para guardar conjuntos`, 'wd-cta');
    return (
      (editor
        ? `<form data-outfit><input name="title" maxlength="26" required placeholder="${tr`Nombre del conjunto`}" aria-label="${tr`Nombre del conjunto`}"><button class="wd-cta">${tr`Guardar conjunto`}</button></form>`
        : '') +
      grid(
        (me.looks || [])
          .filter((l) => clean(l.name).includes(q))
          .map(
            (
              l,
            ) => `<div><button type="button" class="wd-piece" data-fit="outfit-${esc(l.id)}"><span class="wd-art">${character(l.avatar)}</span>
      <strong>${esc(l.name)}</strong></button><details class="wd-edit-look"><summary aria-label="${tr`Opciones de ${esc(l.name)}`}">${icon('settings')}</summary>${button('remove-' + esc(l.id), tr`Eliminar`)}</details></div>`,
          )
          .join(''),
      ) +
      `<p>${tr`Guarda hasta 16 conjuntos en el editor de avatares.`}</p>`
    );
  }
  const filters = {
    category: 'all',
    creator: 'all',
    price: 'all',
    sort: 'relevance',
    sale: 'all',
    state: 'all',
    availability: 'hide',
  };
  const fields = { creator: '', low: '', high: '' };
  const defaults = { ...filters };
  const vendors = [...new Set(items.map(author))];
  const filterOptions = {
    category: [
      tr`Categoría`,
      {
        all: tr`Todos`,
        parts: tr`Cuerpo`,
        clothing: tr`Ropa`,
        accessories: tr`Accesorios`,
        backgrounds: tr`Fondos`,
        moves: tr`Animaciones`,
        ...groupNames,
      },
    ],
    creator: [
      tr`Creador`,
      { all: tr`Todos los creadores`, ...Object.fromEntries(vendors.map((n, i) => ['v' + i, n])) },
    ],
    price: [
      tr`Precio`,
      {
        all: tr`Cualquier precio`,
        free: tr`Gratis`,
        paid: tr`Con Stars`,
        low: tr`Hasta 10 Stars`,
        high: tr`Más de 10 Stars`,
      },
    ],
    sort: [
      tr`Ordenar por`,
      {
        relevance: tr`Relevancia`,
        cheap: tr`Precio (de menor a mayor)`,
        expensive: tr`Precio (de mayor a menor)`,
        name: tr`Nombre (A a Z)`,
      },
    ],
    sale: [
      tr`Tipo de venta`,
      {
        all: tr`Tipo de venta`,
        included: tr`Gratis para todos`,
        store: tr`En el mercado`,
        game: tr`En juegos`,
        creator: tr`De creadores`,
      },
    ],
    availability: [tr`Objetos no disponibles`, { hide: tr`Ocultar`, show: tr`Mostrar` }],
    state: [
      tr`Inventario`,
      { all: tr`Todos los objetos`, new: tr`Sin obtener`, owned: tr`En inventario`, equipped: tr`Equipados` },
    ],
  };
  function filterLabel(k, list) {
    if (k === 'availability') return tr`Objetos no disponibles${filters[k] === 'show' ? tr` · Mostrar` : ''}`;
    if (filters[k] === 'custom') {
      if (k === 'creator') return fields.creator;
      if (!fields.high) return tr`Desde ${stars(Number(fields.low))}`;
      if (Number(fields.low || 0) === Number(fields.high)) return stars(Number(fields.high));
      return `${fields.low || '0'} – ${fields.high} Stars`;
    }
    return list[filters[k]];
  }
  function extraFields(k) {
    let html = '';
    if (k === 'creator')
      html = `<input type="search" aria-label="${tr`Nombre del creador`}" data-criterion="creator" value="${esc(fields.creator)}" placeholder="${tr`Nombre del creador`}" maxlength="60">`;
    if (k === 'price')
      html = `<input type="number" aria-label="${tr`Mínimo de Stars`}" data-criterion="low" value="${fields.low}" placeholder="${tr`Mín.`}" min="0" step="1" inputmode="numeric"><input type="number" aria-label="${tr`Máximo de Stars`}" data-criterion="high" value="${fields.high}" placeholder="${tr`Máx.`}" min="0" step="1" inputmode="numeric">`;
    return html
      ? `<div class="wd-bounds">${html}<input type="radio" name="wd-option" value="custom" aria-label="${tr`Personalizar filtro`}" ${pendingFilter === 'custom' ? 'checked' : ''}></div>`
      : '';
  }
  function proposed() {
    const value = (name) => $('[data-criterion="' + name + '"]')?.value.trim() || '';
    if (activeFilter === 'creator') return { creator: value('creator') };
    if (activeFilter === 'price') return { low: value('low'), high: value('high') };
    return {};
  }
  function validateFilter() {
    const d = proposed();
    let valid = true;
    if (pendingFilter === 'custom') {
      if (activeFilter === 'creator') valid = !!d.creator;
      if (activeFilter === 'price')
        valid =
          !!(d.low || d.high) &&
          [d.low, d.high].every((n) => !n || /^\d{1,9}$/.test(n)) &&
          (!d.high || +d.high >= +d.low);
    }
    const changed =
      pendingFilter !== filters[activeFilter] ||
      (pendingFilter === 'custom' && Object.keys(d).some((k) => d[k] !== fields[k]));
    $('[data-fit=filter]').disabled = !valid || !changed;
    $('.wd-pop [role=status]').textContent = valid
      ? ''
      : activeFilter === 'creator'
        ? tr`Escribe un nombre.`
        : tr`Revisa los límites de Stars.`;
  }
  function renderFilters() {
    if (!market) return;
    $('.wd-filterrow').innerHTML = Object.entries(filterOptions)
      .map(
        ([k, [title, list]]) =>
          `<button type="button" aria-expanded="false" data-filter="${k}">${k === 'sort' ? title + ' ' : ''}${esc(filterLabel(k, list))}${icon('downchev')}</button>`,
      )
      .join('');
    $('[data-search-type]').value = filters.category;
    $('.wd-tags').innerHTML = marketTags
      .map((tag, i) => button('tag-' + i, tag, '', q === clean(tag)))
      .join('');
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
    const option = ([key, label]) =>
      `<label>${esc(label)}<input name="wd-option" type="radio" value="${key}" ${pendingFilter === key ? 'checked' : ''}></label>`;
    const custom = k === 'creator' || k === 'price';
    const valuesList = Object.entries(values);
    const compact = custom ? valuesList.slice(0, 1) : valuesList;
    const more = custom
      ? `<details ${pendingFilter !== 'all' && pendingFilter !== 'custom' ? 'open' : ''}><summary>${k === 'creator' ? tr`Ver creadores` : tr`Rangos rápidos`}</summary>${valuesList.slice(1).map(option).join('')}</details>`
      : '';
    pop.innerHTML = `<div class="wd-row"><h2>${title}</h2>${plainIcon('close', tr`Cerrar filtro`, 'close')}</div>
      <div class="wd-options-list">${compact.map(option).join('')}${extraFields(k)}${more}</div>
      <small role="status"></small><button type="button" class="wd-cta" data-fit="filter" disabled>${tr`Aplicar`}</button>`;
    pop.dataset.kind = k;
    placeMenu();
  }
  function placeMenu() {
    // Los botones crecen al aplicar filtros. Los desplazamientos pertenecen al carril, no a la ventana.
    if (activeFilter) {
      const pop = $('.wd-pop'),
        bar = $('.wd-filterrow'),
        b = $('[data-filter][aria-expanded=true]');
      if (!b) return closeMenu();
      const x = b.offsetLeft - bar.scrollLeft;
      if (bar.clientWidth && (x + b.offsetWidth <= 0 || x >= bar.clientWidth)) return closeMenu();
      pop.style.left = Math.max(0, Math.min(x, bar.clientWidth - pop.offsetWidth)) + 'px';
      pop.style.top = b.offsetTop + b.offsetHeight + 4 + 'px';
      const bottom = b.getBoundingClientRect().bottom;
      pop.style.setProperty('--wd-free-height', Math.max(170, window.innerHeight - bottom - 18) + 'px');
    } else if (inventory && expanded !== null) {
      const b = $('[data-expand][aria-expanded=true]'),
        popup = $('.wd-options');
      if (!b) return;
      const top = b.offsetTop - $('.wd-tabs').scrollTop;
      const free = window.innerHeight - b.getBoundingClientRect().top - 12;
      popup.style.top =
        Math.max(
          0,
          top -
            Math.min(Math.max(0, popup.offsetHeight - free), Math.max(0, popup.offsetHeight - b.offsetHeight)),
        ) + 'px';
    }
  }
  function adjustLibrary() {
    if (!root.isConnected) return;
    if (editor) {
      setTabEdges();
      const model = $('.wd-model');
      model.toggleAttribute('data-tall', model.offsetHeight + 65 > window.innerHeight);
    }
    if (market) {
      const track = $('.wd-tags');
      $('[data-fit=prev]').hidden = track.scrollLeft < 2;
      $('[data-fit=next]').hidden = track.scrollWidth - track.clientWidth - track.scrollLeft < 2;
    }
    placeMenu();
  }
  const searchable = (i) =>
    clean(
      [
        i.name,
        i.sku,
        groupNames[i.slot],
        i.slot === 'face' ? tr`Cara Caras Cabezas` : '',
        holiday.includes(i) ? tr`Navidad` : '',
        author(i),
        games.get(i.game)?.title || '',
      ].join(' '),
    );
  function shopList() {
    const { category, creator, price, sort, sale, state } = filters;
    const list = items.filter(
      (i) =>
        (category === 'all' ||
          category === i.slot ||
          (category === 'parts' && ['face', 'hair'].includes(i.slot)) ||
          (category === 'clothing' && ['pants', 'jacket', 'mark'].includes(i.slot)) ||
          (category === 'accessories' && attachmentSlots.includes(i.slot))) &&
        (filters.availability === 'show' || !i.game || games.has(i.game) || owned(i)) &&
        (creator === 'all' ||
          (creator === 'custom' && clean(author(i)).includes(clean(fields.creator))) ||
          vendors[Number(creator.slice(1))] === author(i)) &&
        searchable(i).includes(q) &&
        (price === 'all' ||
          (price === 'custom' &&
            Number.isFinite(i.price) &&
            i.price >= +fields.low &&
            (!fields.high || i.price <= +fields.high)) ||
          (price === 'free' && i.price === 0) ||
          (price === 'paid' && i.price > 0) ||
          (price === 'low' && i.price > 0 && i.price <= 10) ||
          (price === 'high' && i.price > 10)) &&
        (sale === 'all' ||
          (sale === 'included' && i.included) ||
          (sale === 'game' && i.game) ||
          (sale === 'store' && !i.game && !i.included) ||
          (sale === 'creator' && creatorSku(i.sku))) &&
        (state === 'all' ||
          (state === 'new' && !owned(i)) ||
          (state === 'owned' && owned(i)) ||
          (state === 'equipped' && equipped(i))),
    );
    if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name, idioma));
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
    if (cat === 'worn') return true;
    if (cat === 'accessories') return attachmentSlots.includes(i.slot);
    if (cat === 'clothing') return ['jacket', 'pants', 'mark'].includes(i.slot);
    if (cat === 'parts') return ['hair', 'face'].includes(i.slot);
    if (cat === 'classicTops') return ['jacket5', 'jacket6', 'jacket10'].includes(i.sku);
    if (cat === 'classicLegs') return ['pants1', 'pants4'].includes(i.sku);
    if (cat === 'shirts')
      return (
        ['jacket1', 'jacket2', 'jacket3', 'jacket4', 'jacket15'].includes(i.sku) ||
        (creatorSku(i.sku) && i.slot === 'jacket')
      );
    if (cat === 'sweaters') return ['jacket7', 'jacket14'].includes(i.sku);
    if (cat === 'coats') return ['jacket8', 'jacket9', 'jacket11', 'jacket12', 'jacket13', 'jacket16'].includes(i.sku);
    if (cat === 'torso' || cat === 'arms') return i.slot === 'jacket';
    if (cat === 'lower') return i.slot === 'pants';
    if (cat === 'holiday') return holiday.includes(i);
    if (cat === 'game') return !!i.game;
    if (cat === 'classic') return ['jacket5', 'jacket6', 'jacket10', 'pants1', 'pants4'].includes(i.sku);
    if (cat === 'layers')
      return (
        ['jacket7', 'jacket8', 'jacket9', 'jacket11', 'jacket12', 'jacket13', 'jacket14', 'jacket15', 'jacket16', 'pants3', 'pants2', 'pants5', 'pants6'].includes(i.sku) ||
        (creatorSku(i.sku) && i.slot === 'jacket')
      );
    return cat === 'all' || cat === 'recent' || cat === i.slot;
  }
  function listing(list) {
    const count = inventory ? 24 : market ? 60 : 42;
    const max = Math.max(1, Math.ceil(list.length / count));
    pageNo = Math.min(max, Math.max(pageNo, 1));
    const cards = list.slice((pageNo - 1) * count, pageNo * count);
    if (!cards.length && sandbox) {
      return `<div class="wd-empty"><p>${q ? tr`No hay coincidencias en el catálogo.` : tr`Todavía no hay prendas en esta categoría.`}</p>${button('catalog', q ? tr`Limpiar búsqueda` : tr`Ver catálogo`, 'wd-cta')}</div>`;
    }
    return (
      (cards.length
        ? grid(cards.map((i) => tile(i)).join(''))
        : `<div class="wd-empty"><p>${market ? tr`No hay coincidencias.` : tr`No tienes artículos en esta categoría.`}</p>${market ? button('all', tr`Restablecer filtros`, 'wd-cta') : `<a class="wd-cta" href="#mercado">${tr`Explorar mercado`}</a>`}</div>`) +
      ((max > 1 || inventory) && cards.length
        ? `<div class="wd-pager">
        <button type="button" aria-label="${tr`Anterior`}" data-fit="page-prev" ${pageNo === 1 ? 'disabled' : ''}>${icon('prev')}</button>
        ${tr`Página ${pageNo}`}<button type="button" aria-label="${tr`Siguiente`}" data-fit="page-next" ${pageNo === max ? 'disabled' : ''}>${icon('next')}</button>
      </div>`
        : '')
    );
  }
  function section() {
    if (market) {
      if (filters.category === 'backgrounds') return backgrounds();
      if (filters.category === 'moves') return motions();
      return listing(shopList());
    }
    if (cat === 'moves' || cat === 'emotes') return motions();
    if (cat === 'saved' || cat === 'characters') return outfits();
    if (cat === 'costumes') return costumes();
    if (cat === 'backgrounds') return backgrounds();
    if (cat === 'mygames' || cat === 'history') return places();
    if (cat === 'body') return bodyTypes();
    if (editor) {
      if (cat === 'size') return proportions();
      if (['skin', 'torso', 'arms', 'lower'].includes(cat)) return skinPanel(v, part);
      if (cat === 'tints') return dyesPanel(v, worn(), crop);
      if (cat === 'hair' || cat === 'hairColor') {
        return (
          `<p>${tr`Combina hasta dos peinados. Pulsa uno que lleves puesto para quitarlo.`}</p>` +
          choices('hair') +
          swatch('hairColor')
        );
      }
      if (Object.hasOwn(palette, cat)) {
        const slot = { suit: 'jacket', legs: 'pants' }[cat];
        const garment = slot && worn().find((i) => i.slot === slot);
        return (
          (garment ? button('off-' + garment.sku, tr`Quitar ${esc(garment.name)}`, 'wd-cta') : '') + swatch(cat)
        );
      }
      if (Object.hasOwn(options, cat)) return choices(cat);
    }
    const all = items.filter(inCategory);
    let list = sandbox ? all.slice() : all.filter(owned);
    if (cat === 'worn') {
      const history = local.history();
      list = [...new Set([...worn(), ...history.map(bySku)])].filter((i) => i && list.includes(i));
    }
    if (cat === 'recent' && me?.owned?.length) {
      // Las prendas de la cuenta ya vienen ordenadas por fecha de obtención.
      const rank = new Map(me.owned.map((sku, n) => [sku, n]));
      list.sort((a, b) => (rank.get(a.sku) ?? rank.size) - (rank.get(b.sku) ?? rank.size));
    }
    const recommended =
      sandbox || ['equipped', 'worn'].includes(cat) || q
        ? []
        : all.filter((i) => !owned(i)).slice(0, inventory ? 6 : 7);
    const html =
      (editor && attachmentSlots.includes(cat)
        ? `<p>${tr`${categoryNames[cat]} · ${worn().filter((i) => i.slot === cat).length} de ${cat === 'cap' ? 3 : 1} · ${attachmentCount(v)} de 10 accesorios`}</p>`
        : '') + listing(list);
    return (
      html +
      (recommended.length
        ? `<div class="wd-recommended"><div class="wd-row"><h2>${tr`Recomendado`}</h2><a href="#mercado">${tr`Ver todo ${icon('next')}`}</a></div>
      ${grid(recommended.map((i) => tile(i, true)).join(''))}</div>`
        : '')
    );
  }
  function details() {
    if (!selected) return '';
    const i = selected,
      g = games.get(i.game);
    const active = autosave ? equippedItem(saved, i) : equipped(i);
    const action = owned(i)
      ? market ? button('apply', equipped(i) ? tr`Guardar avatar` : tr`Guardar sin esta pieza`, 'wd-cta') : ''
      : !me
        ? button('login', tr`Inicia sesión para obtenerlo`, 'wd-cta')
        : i.game || creatorSku(i.sku)
          ? g
            ? `<a class="wd-cta" href="#juego/${esc(g.gameId || g.id)}">${tr`Ir al juego`}</a>`
            : tr`Juego no disponible`
          : me.stars < i.price
            ? button('stars', tr`Ganar Stars`, 'wd-cta')
            : button('get', i.price ? tr`Canjear por ${stars(i.price)}` : tr`Obtener gratis`, 'wd-cta');
    const hint = creatorSku(i.sku) && !owned(i) ? esc(i.hint || tr`Consigue el artículo en el juego.`) : '';
    return `<div class="wd-panel">${editor ? plainIcon('close', tr`Cerrar prueba`, 'end') : ''}<div><small>${groupNames[i.slot]} · ${price(i)}</small>
      <h2>${esc(i.name)}</h2><small>${tr`De ${esc(author(i))}`}</small>
      ${g ? `<p>${esc(g.title)}</p>` : ''}${hint ? `<p>${hint}</p>` : ''}</div>
      ${tintEditor(v, i)}
      ${owned(i) && (i.sku !== 'face0' || !active) ? button('toggle', active ? tr`Quitar` : tr`Equipar`, autosave ? 'wd-cta' : '') : ''}${action}
      ${!editor && me ? `<span>${star} ${stars(me.stars)}</span>` : ''}</div>`;
  }
  function draw() {
    fitting?.hide();
    const focus = $('[data-fit]:focus')?.dataset.fit;
    const title =
      sandbox && cat === 'all'
        ? tr`Catálogo`
        : editor
          ? editorMenus[folder][0]
          : inventory
            ? inventoryMenus[folder][0]
            : '';
    const header = market
      ? ''
      : `<div class="wd-row wd-btitle">${crumbs(title, currentTitle())}${inventory ? marketLink : ''}</div>`;
    const modal = dialog?.open;
    if (!modal) {
      $('.wd-browse').innerHTML = header + (editor ? details() : '') + section();
      if (cat === 'moves' || cat === 'emotes' || (market && filters.category === 'moves'))
        for (const [index, time] of [0.5, 0.16, 1.4, 0.5].entries())
          if ($('.wd-action-' + index)) paint2(segments($('.wd-action-' + index)), pose(index, time));
      if (editor) wornPanel();
      if (sandbox)
        for (const b of $$('.wd-sandboxbar button'))
          b.setAttribute('aria-current', b.dataset.fit === 'tab-' + cat);
      if (!market)
        for (const [index, b] of $$('.wd-tabs>button').entries())
          b.setAttribute('aria-current', index === folder ? 'true' : 'false');
      if (focus && /^[a-zA-Z0-9-]+$/.test(focus))
        $('[data-fit="' + focus + '"]')?.focus({ preventScroll: true });
    } else {
      $('.wd-details').innerHTML = localTrial
        ? trialName
          ? `<h2>${esc(trialName)}</h2><p>${tr`Prueba local sin compras.`}</p>${button('return', tr`Volver a mi avatar`, 'wd-cta')}`
          : basketDetails()
        : selected
          ? details()
          : market ? button('apply', tr`Guardar avatar`, 'wd-cta') : button('close', tr`Listo`, 'wd-cta');
      $('.wd-dialog-local').innerHTML = local.saved.length
        ? `<label>${tr`Probar conjunto local`}<select data-probe><option value="">${tr`Elige un conjunto`}</option>${local.saved.map((l, i) => `<option value="${i}">${esc(l.name)}</option>`).join('')}</select></label>`
        : '';
      if (!localTrial && selected)
        $('.wd-dialog-local').innerHTML += button('send', tr`Combinar en el Sandbox`, 'wd-sandbox-link');
    }
    scene();
    snapshot();
    status();
    if (editor || market) adjustLibrary();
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
    if (inventory) placeMenu();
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
  function persist(next) {
    if (sandbox || localTrial || !root.isConnected) return;
    const data = normalize(next);
    if (JSON.stringify(saved) === JSON.stringify(data)) return;
    if (account) account.edit(data);
    else {
      if (me || get().token) return;
      try {
        localStorage.setItem('rg.look', JSON.stringify(data));
      } catch {
        return toast(noStorage);
      }
      refresh();
    }
    saved = data;
    local.record(items.filter((i) => equippedItem(data, i)).map((i) => i.sku));
  }
  function edit(next, item) {
    if (!next) return;
    if (autosave && !temp && !localTrial) persist(next);
    change(next, item);
  }
  function editBody(fields) {
    if (autosave && !localTrial) persist({ ...saved, ...fields });
    change({ ...v, ...fields });
  }
  function finishTry() {
    if (temp)
      v = {
        ...temp,
        width: v.width,
        height: v.height,
        dim: v.dim,
        rig: v.rig,
        motion: v.motion,
      };
    selected = temp = null;
  }
  function closeDialog() {
    dialog?.close();
    if (!dialog) return;
    viewport?.dispose();
    viewport = null;
    selected = temp = null;
    localTrial = false;
    stage = local.stage;
    v = normalize(saved);
    $('.preview-root').replaceChildren();
    draw();
  }
  function tryItem(i, toggle = false) {
    if (!i) return;
    finishTry();
    // Abrir una ficha del inventario o un enlace de prueba no equipa la prenda.
    const trial = !sandbox && (!owned(i) || !editor || !toggle);
    if (trial) selected = i;
    if (trial && (!owned(i) || (autosave && !equipped(i)))) temp = normalize(v);
    const remove = editor && toggle && equipped(i);
    let next = wear(v, i, remove, toast);
    if (!next && editor) {
      finishTry();
      return change(v);
    }
    if (!next) {
      next = equip(v, i);
      toast(tr`Vista previa con sustitución. Para conservar tus capas, quita una pieza antes de guardar.`);
    }
    if (trial) change(next, i);
    else edit(next, i);
    if (editor && matchMedia('(max-width:670px)').matches) root.scrollIntoView({ block: 'start' });
  }
  function switchCategory(key, folderId) {
    const menus = inventory ? inventoryMenus : editorMenus;
    folder = folderId ?? menus.findIndex(([, keys]) => keys.flat().includes(key));
    if (folder < 0) folder = 0;
    cat = key;
    part = { torso: 'torso', arms: 'leftArm', lower: 'leftLeg' }[key] || 'all';
    if (sandbox && cat !== 'all') {
      q = '';
      $('.wd-search input').value = '';
    }
    pageNo = 1;
    closeMenu();
    finishTry();
    if (editor) {
      change(v, { slot: ['hair', 'hairColor', 'face', 'glasses'].includes(cat) ? cat : '' });
      const area = $('.wd-browse');
      if (area && area.getBoundingClientRect().top < 48) root.scrollIntoView({ block: 'start' });
    } else draw();
  }
  watchTabs = new ResizeObserver(adjustLibrary);
  watchTabs.observe($('.wd'));
  window.addEventListener('resize', adjustLibrary);
  if (market) {
    $('.wd-tags').addEventListener('scroll', adjustLibrary, { passive: true });
    $('.wd-filterrow').addEventListener('scroll', placeMenu, { passive: true });
    watchTabs.observe($('.wd-tags'));
  } else if (inventory) $('.wd-tabs').addEventListener('scroll', closeMenu, { passive: true });
  if (editor) {
    openPreview();
    $('.wd-tabs').addEventListener('scroll', setTabEdges, { passive: true });
    watchTabs.observe($('.wd-tabs'));
    watchTabs.observe($('.wd-model'));
    root.addEventListener('pointerdown', (e) => {
      const pad = e.target.closest('.wd-body-pad');
      if (!pad) return;
      pad.setPointerCapture(e.pointerId);
      movePad(e, pad);
    });
    root.addEventListener('pointermove', (e) => {
      const pad = e.target.closest('.wd-body-pad');
      if (pad && pad.hasPointerCapture(e.pointerId)) movePad(e, pad);
    });
    root.addEventListener('lostpointercapture', (e) => {
      if (sandbox && e.target.matches('.wd-body-pad')) snapshot();
    });
    function movePad(e, pad) {
      compare(false);
      const b = pad.getBoundingClientRect();
      const y = Math.max(0, Math.min(1, ((e.clientY - b.top) / b.height - 0.1) / 0.75));
      resizeBody(100 + (50 * ((e.clientX - b.left) / b.width - 0.5)) / (1 - 0.76 * y), 115 - y * 30);
    }
  } else {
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
      if (b && editor && Number(b.dataset.expand) === 6) closeMenu();
      else if (b) expand(b);
      else if (e.target.closest('.wd-tabs [data-fit]')) closeMenu();
    });
    nav.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'touch') closeMenu();
    });
  }
  root.addEventListener('keydown', (e) => {
    if (sandbox && comparing && e.key === 'Escape') return compare(false);
    if (
      sandbox &&
      (e.ctrlKey || e.metaKey) &&
      e.key.toLowerCase() === 'z' &&
      !e.target.closest('input,select,textarea')
    ) {
      e.preventDefault();
      compare(false);
      return step(e.shiftKey ? 1 : -1);
    }
    if (e.key === 'Enter' && e.target.matches('[data-criterion]')) {
      e.preventDefault();
      $('[data-fit=filter]').click();
      return;
    }
    if (e.key === 'Escape' && $('[aria-expanded=true]')) {
      e.preventDefault();
      $('[aria-expanded=true]').focus();
      closeMenu();
    }
    if (e.target.closest('.wd-body-pad') && e.key.startsWith('Arrow')) {
      e.preventDefault();
      compare(false);
      resizeBody(
        v.width + Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft'),
        v.height + Number(e.key === 'ArrowUp') - Number(e.key === 'ArrowDown'),
      );
      return snapshot();
    }
    const option = e.target.closest('.wd-options button');
    if (option && ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown', 'Home', 'End'].includes(e.key)) {
      e.preventDefault();
      const choices = $$('.wd-options button');
      const delta = ['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : 1;
      const index =
        e.key === 'Home'
          ? 0
          : e.key === 'End'
            ? choices.length - 1
            : (choices.indexOf(option) + delta + choices.length) % choices.length;
      choices[index].focus();
      return;
    }
    const b = e.target.closest('[data-expand],[data-filter]');
    const group = e.target.closest('.wd-tabs>button,.wd-filterrow>button');
    if (!group) return;
    const horizontal = market || editor || window.getComputedStyle($('.wd-tabs')).flexDirection === 'row';
    const axis = horizontal ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown'];
    if (axis.includes(e.key) || e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      const siblings = [...group.parentElement.children];
      const shift = e.key === axis[0] ? -1 : 1;
      const pos =
        e.key === 'Home'
          ? 0
          : e.key === 'End'
            ? siblings.length - 1
            : (siblings.indexOf(group) + shift + siblings.length) % siblings.length;
      closeMenu();
      siblings[pos].focus();
      return;
    }
    if (b && e.key === (horizontal ? 'ArrowDown' : 'ArrowRight')) {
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
    account?.detach();
    viewport?.dispose();
    fitting?.dispose();
    watchTabs?.disconnect();
    window.removeEventListener('resize', adjustLibrary);
    document.removeEventListener('pointerdown', outside);
    document.removeEventListener('focusin', outside);
    observer.disconnect();
  });
  observer.observe(root.closest('main') || document.body, { childList: true, subtree: true });
  function applyColor(input, commit) {
    const id = input.dataset.dye || input.dataset.hex;
    let color = input.value.trim();
    if (!color.startsWith('#')) color = '#' + color;
    if (!/^#[0-9a-f]{6}$/i.test(color)) {
      if (commit) {
        input.value = input.defaultValue;
        viewport?.set(v);
        toast(tr`Usa seis dígitos hexadecimales, por ejemplo #8158FF.`);
      }
      return;
    }
    const next = dye(v, id, color);
    if (commit) return edit(next);
    const row = input.closest('.wd-dye');
    if (input.dataset.dye) row.querySelector('[data-hex]').value = color.toUpperCase();
    else row.querySelector('[data-dye]').value = color;
    viewport?.set(next);
  }
  root.addEventListener('input', (e) => {
    if (e.target.matches('[data-dye],[data-hex]')) return applyColor(e.target, false);
    if (e.target.matches('[data-criterion]')) {
      pendingFilter = 'custom';
      $('.wd-pop [value=custom]').checked = true;
      validateFilter();
      return;
    }
    if (e.target.matches('.wd-search input')) {
      q = clean(e.target.value);
      if (sandbox) {
        cat = 'all';
        folder = 0;
      }
      pageNo = 1;
      renderFilters();
      draw();
      return;
    }
    const slider = e.target.closest('[data-size]');
    if (!slider) return;
    const key = slider.dataset.size;
    if (!['height', 'width'].includes(key)) return;
    resizeBody(
      key === 'width' ? slider.valueAsNumber : v.width,
      key === 'height' ? slider.valueAsNumber : v.height,
    );
  });
  root.addEventListener('change', (e) => {
    if (e.target.matches('[data-dye],[data-hex]')) return applyColor(e.target, true);
    const t = e.target;
    if (sandbox && t.matches('[data-size]')) snapshot();
    if (t.matches('[data-probe]') && t.value !== '') return localPreview(Number(t.value));
    if (t.matches('[data-search-type]')) {
      filters.category = t.value;
      pageNo = 1;
      closeMenu();
      renderFilters();
      draw();
    } else if (t.matches('.wd-pop input[type=radio]')) {
      pendingFilter = t.value;
      validateFilter();
    } else if (t.matches('.wd-motion select')) {
      viewport.animate();
      change({ ...v, motion: Number(t.value) });
    }
  });
  root.addEventListener('submit', (e) => {
    if (sandbox) {
      e.preventDefault();
      e.stopPropagation();
      if (!e.target.matches('[data-local]')) return;
      const input = e.target.elements.namedItem('name');
      const name = input.value.trim().slice(0, 32);
      if (!name) {
        input.focus();
        return status(tr`Elige un nombre para tu conjunto.`);
      }
      if (
        local.saved.some((entry) => entry.name === name) &&
        !confirm(tr`¿Reemplazar el conjunto «${name}»?`)
      )
        return;
      if (!local.save(name, v, stage)) return status(noStorage);
      input.value = '';
      switchCategory('costumes');
      status(tr`Guardado en este navegador · ${name}`);
      return;
    }
    if (!e.target.matches('[data-outfit]')) return;
    e.preventDefault();
    e.stopPropagation();
    if (locked()) return toast(tr`Consigue primero el artículo que estás probando.`);
    const name = new FormData(e.target).get('title');
    handle(async () => {
      Object.assign(me, await api('look', { name, avatar: v }));
      draw();
      toast(tr`Conjunto guardado`);
    });
  });
  root.addEventListener('click', (e) => {
    const menu = e.target.closest('[data-expand]');
    if (menu) {
      if (editor && Number(menu.dataset.expand) === 6) return switchCategory('backgrounds', 6);
      if (pinned && expanded === Number(menu.dataset.expand)) return closeMenu();
      expand(menu);
      pinned = true;
      return;
    }
    const filter = e.target.closest('[data-filter]');
    if (filter) return openFilter(filter);
    const k = e.target.closest('[data-fit]')?.dataset.fit;
    if (!k) return;
    const [op, val] = k.split('-');
    if (op === 'part') {
      part = val;
      return draw();
    }
    if (op === 'color') return edit(dye(v, part, '#' + val));
    if (op === 'natural') return edit(dye(v, val, null));
    if (
      (sandbox || localTrial) &&
      ['apply', 'login', 'outfit', 'remove', 'get', 'toggle', 'stars'].includes(op)
    )
      return;
    if (op === 'leftTabs' || op === 'rightTabs') {
      closeMenu();
      return $('.wd-tabs').scrollBy({
        left: (op === 'leftTabs' ? -1 : 1) * Math.max(150, $('.wd-tabs').clientWidth * 0.72),
        behavior: 'smooth',
      });
    }
    if (op === 'local') return localPreview(Number(val));
    if (op === 'return') return closeDialog();
    if (op === 'forget' && sandbox && confirm(tr`¿Eliminar el conjunto de este navegador?`)) {
      if (!local.remove(Number(val))) return status(noStorage);
      return draw();
    }
    if (sandbox && op === 'compare') return compare(!comparing);
    if (sandbox && ['stepBack', 'stepForward'].includes(op)) return step(op === 'stepBack' ? -1 : 1);
    if (sandbox && op === 'catalog') {
      q = '';
      $('.wd-search input').value = '';
      return switchCategory('all');
    }
    if (op === 'controls') {
      const hidden = $('.wd-model').classList.toggle('wd-compact');
      const b = $('[data-fit=controls]');
      b.textContent = hidden ? tr`Mostrar controles` : tr`Ocultar controles`;
      b.setAttribute('aria-pressed', hidden);
      return;
    }
    if (op === 'redraw') {
      viewport.dispose();
      openPreview();
      scene();
      return;
    }
    if (op === 'scene') {
      stage = Number(val);
      if (!sandbox) {
        local.stage = stage;
        if (!local.setStage(stage)) toast(noStorage);
      }
      if (!editor) {
        localTrial = true;
        trialName = stages[stage];
        return change(v);
      }
      draw();
      status(tr`Fondo · ${stages[stage]}`);
      return;
    }
    if (op === 'basket') return showBasket();
    if (op === 'bag' && bySku(val)) return inBasket(bySku(val));
    if (op === 'send') {
      if (local.sendToSandbox(v, stage)) location.hash = '#avatar/sandbox';
      else status(noStorage);
      return;
    }
    if (op === 'close') return closeMenu();
    if (op === 'tab') {
      const active = e.target.closest('.wd-options')
        ? expanded
        : e.target.closest('.wd-tabs')
          ? $$('.wd-tabs>button').indexOf(e.target.closest('button'))
          : null;
      return switchCategory(val, active);
    }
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
      if (op === 'filter' && activeFilter) {
        if (pendingFilter === 'custom') Object.assign(fields, proposed());
        filters[activeFilter] = pendingFilter;
      }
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
      $('#wd-earn-title').focus({ preventScroll: true });
      return $('.wd-earn').scrollIntoView({
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'center',
      });
    }
    if (op === 'login') {
      if (dialog?.open) closeDialog();
      return login();
    }
    if (op === 'try') return tryItem(bySku(val), true);
    if (op === 'toggle' && selected) {
      if (autosave && owned(selected)) {
        const next = wear(saved, selected, equippedItem(saved, selected), toast);
        if (!next) return;
        const dyed = pasaColores(next, v, selected.sku);
        temp = null;
        return edit(dyed, selected);
      }
      const remove = equipped(selected);
      const next = wear(v, selected, remove, toast) || v;
      return change(next, selected);
    }
    if (op === 'get' && selected && !creatorSku(selected.sku) && me && !owned(selected) && !selected.game) {
      const item = selected;
      if (
        item.price &&
        !confirm(
          tr`¿Canjear ${stars(item.price)} por ${item.name}? Te quedará${me.stars - item.price === 1 ? '' : 'n'} ${stars(me.stars - item.price)}.`,
        )
      )
        return;
      return handle(async () => {
        Object.assign(me, await api('getItem', { sku: item.sku, expectedPrice: item.price }));
        refresh();
        if (selected === item && market) temp = null;
        draw();
        rewards();
        const msg = market ? tr`Artículo añadido al inventario. Guarda el avatar para llevarlo puesto.`
          : tr`Artículo añadido al inventario. Pulsa Equipar para llevarlo puesto.`;
        status(msg);
        toast(msg);
      });
    }
    if (op === 'apply' && market) {
      if (locked()) return;
      persist(v);
      return closeDialog();
    }
    if (op === 'end' && dialog) return closeDialog();
    if (op === 'pose') {
      if (editor) editBody({ motion: Number(val) });
      else change({ ...v, motion: Number(val) });
      viewport.animate();
      return;
    }
    if (op === 'restoreSize') return editBody({ width: 100, height: 100 });
    if (op === 'rig') return editBody({ rig: Number(val) });
    if (op === 'off') {
      const item = bySku(val);
      if (!item) return;
      if (temp && selected === item) {
        finishTry();
        return change(v);
      }
      finishTry();
      return edit(wear(v, item, true));
    }
    finishTry();
    if (op === 'end') return change(v);
    if (op === 'undo') {
      stage = local.stage;
      return change(saved, {});
    }
    if (op === 'outfit') return edit(me.looks.find((l) => String(l.id) === k.slice(7))?.avatar);
    if (op === 'remove' && confirm(tr`¿Eliminar este conjunto?`))
      return handle(async () => {
        Object.assign(me, await api('forgetLook', { id: k.slice(7) }));
        draw();
      });
    if (op === 'random') {
      let d = {
        ...baseLook,
        dim: v.dim,
        rig: v.rig,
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
        const available = items.filter((i) => i.slot === slot && (sandbox || owned(i)));
        if (available.length && Math.random() < 0.5)
          d = equip(d, available[Math.floor(Math.random() * available.length)]);
      }
      return change(d, {});
    }
    if (Object.hasOwn(options, op) || Object.hasOwn(palette, op)) {
      const item = { slot: op, index: Number(val) };
      const portrait = ['hair', 'hairColor', 'face'].includes(op);
      const next = equip(v, item);
      if (op === 'hairColor' && next.tints) next.tints = sinTinte(next.tints);
      if (op === 'skin') delete next.bodyColors;
      edit(next, portrait ? item : null);
      if (portrait && matchMedia('(max-width:670px)').matches) root.scrollIntoView({ block: 'start' });
    }
  });
  renderFilters();
  draw();
  rewards();
  if (slug && bySku(slug) && !query) tryItem(bySku(slug));
}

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
  skins,
  equip,
} from './appearance.js?v=4';
import { pose, mixPose } from './motion.js?v=3';
import { paintItems } from './items.js?v=1';
import { icon } from './icons.js?v=7';

const actions = ['Reposo', 'Caminar', 'Saludar', 'Bailar'];
const tags = { all: 'Todo', ...slots };
const options = {
  hat: ['Sin accesorio', 'Corona', 'Cabello', 'Báculo'],
  face: ['Sonrisa', 'Guiño', 'Alegre', 'Sombra'],
  mark: ['Rayo', 'Estrella', 'Órbita', 'Sin emblema'],
};
const categories = {
  top: 'Accesorios',
  clothes: 'Ropa',
  body: 'Cuerpo y cara',
  moves: 'Animaciones',
  saved: 'Conjuntos',
};
const palette = { suit: 'Camiseta', legs: 'Pantalón', accent: 'Detalles', skin: 'Tono de piel' };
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
    $('.view-instruction').textContent = lost
      ? 'Vista básica · WebGL no disponible'
      : !rig
        ? 'Preparando el avatar…'
        : v.dim === 3
          ? 'Arrastra para girar'
          : 'Vista plana';
    canvas.hidden = !rig || lost;
    flat.hidden = !canvas.hidden;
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
      const { figure } = await import('./figure.js?v=3');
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
      yaw = item.slot === 'back' ? Math.PI + (v.dim === 2 ? 0 : 0.48) : v.dim === 2 ? 0 : -0.34;
      spinning = false;
      zoom = 1;
      controls();
    },
    animate() {
      paused = false;
      controls();
    },
  };
}
export function dressing(root, { get, api, login, refresh, toast, esc, handle }, page, slug, query = '') {
  const me = get().social.profile,
    market = page === 'mercado',
    inventory = page === 'inventario';
  const games = new Map(get().games.map((g) => [g.id, g]));
  const catalog = (get().social.creatorItems || []).filter(
    (i) => creatorSku(i.sku) && i.slot !== 'pants' && Object.hasOwn(slots, i.slot) && typeof i.name === 'string',
  );
  const items = [...builtins, ...catalog];
  const gameName = (id) => esc(games.get(id)?.title || 'Premio de juego');
  const owned = (item) => me?.owned?.includes(item.sku);
  const unlocked = (item) => !item || item.index === 0 || !Object.hasOwn(slots, item.slot) || owned(item);
  const initial = normalize(currentAvatar(me));
  let v = { ...initial },
    saved = { ...initial },
    cat = market || inventory ? 'all' : 'body',
    filter = 'all',
    q = '',
    selected = items.find((i) => i.sku === slug),
    temp = null;
  const equipped = (i) => equippedItem(v, i);
  const worn = () => items.filter(equipped);
  const price = (i) =>
    owned(i) ? 'En inventario' : i.game ? gameName(i.game) : i.price ? star + ' ' + i.price : 'Gratis';
  root.innerHTML = `<div class="style-head"><div class="subnav">
 ${[
   ['avatar', 'Personalizar'],
   ['mercado', 'Mercado'],
   ['inventario', 'Inventario'],
 ]
   .map(([p, name]) => `<a href="#${p}" ${page === p ? 'aria-current="page"' : ''}>${name}</a>`)
   .join('')}</div>
 <button class="balance" data-fit="stars" title="Cómo conseguir estrellas">${star}<b>${me?.stars || 0}</b><span>Estrellas</span></button></div>
 <div class="dressing-room ${market ? 'shopping' : ''}"><section class="avatar-column"><div class="preview-root"></div><div class="poses"></div>
 <div class="model-actions">${button('undo', icon('resetView') + ' Deshacer', 'btn')}${button('random', icon('dice') + ' Azar', 'btn')}${button('apply', 'Guardar avatar', 'btn primary')}</div>
 <div class="fit-info" role="status"></div></section>
 <section class="pieces"><div class="piece-tabs"></div><div class="piece-search" ${!market && !inventory ? 'hidden' : ''}>
  <label>${icon('search')}<input type="search" placeholder="Buscar artículos" aria-label="Buscar artículos" maxlength="40"></label>
  <select aria-label="Filtrar objetos">${(inventory
    ? [
        ['all', 'Todos'],
        ['equipped', 'Equipados'],
      ]
    : [
        ['all', 'Todos'],
        ['free', 'Gratis'],
        ['star', 'Con estrellas'],
        ['game', 'En juegos'],
        ['creator', 'De creadores'],
        ['new', 'Sin obtener'],
      ]
  )
    .map(([k, n]) => `<option value="${k}">${n}</option>`)
    .join('')}</select></div>
  <div class="pieces-list"></div></section></div>
  <section class="more-rewards"></section>`;
  const $ = (s) => root.querySelector(s);
  const viewport = preview(
    $('.preview-root'),
    v,
    (mode, skeleton, style) => {
      const redraw = v.rig !== skeleton || v.style !== style;
      v.dim = mode;
      v.rig = skeleton;
      v.style = style;
      if (redraw) draw();
      else info();
    },
    toast,
  );
  function info(msg = '') {
    const locked = worn().filter((i) => !owned(i));
    const apply = $('[data-fit=apply]');
    apply.textContent = locked.length ? 'Solo prueba' : 'Guardar avatar';
    apply.disabled = !!locked.length;
    $('.fit-info').innerHTML =
      msg ||
      (locked.length
        ? 'Prueba en curso. Consigue el artículo para guardar este estilo.'
        : me
          ? 'El avatar se guarda en tu cuenta.'
          : 'Como invitado, tu avatar se guarda en este navegador.');
    $('.balance b').textContent = me?.stars || 0;
    $('.poses').innerHTML = actions.map((label, i) => button('pose-' + i, label, '', i === v.motion)).join('');
  }
  function rewards() {
    $('.more-rewards').innerHTML =
      `<div class="split-head"><h2>Premios de los juegos</h2><a href="#mercado">Ir al mercado ›</a></div>
    <p>Tu cuenta empieza con 20 estrellas. En Press the Button y Meteor Miner, juega unos 40 segundos seguidos para ganar 20 más al día por juego y su accesorio la primera vez. El día cambia a medianoche UTC.${catalog.length ? ' Los premios de creadores tienen sus propios requisitos.' : ''}</p>
    <div class="rewards-list">${items
      .filter((i) => i.game)
      .map((i) => {
        const g = games.get(i.game);
        const label = owned(i)
          ? 'En inventario'
          : creatorSku(i.sku)
            ? esc(i.hint || 'Ver juego')
            : star + ' +20 · Jugar';
        return g
          ? `<a class="prize" href="#juego/${g.gameId || g.id}"><img src="${esc(g.icon)}" alt=""><div><small>${esc(g.title)}</small><strong>${esc(i.name)}</strong><span>${label}</span></div>${article(i, v)}</a>`
          : '';
      })
      .join('')}</div>`;
  }
  function swatch(key) {
    return `<div class="swatch-row"><h3>${palette[key]}</h3><div>${(key === 'skin' ? skins : colors).map((color, i) => `<button type="button" data-fit="${key}-${i}" class="dot-color" style="--tint:${color}" aria-label="${palette[key]} · ${key === 'skin' ? i + 1 : names[i]}" aria-pressed="${v[key] === i}">${v[key] === i ? icon('check') : ''}</button>`).join('')}</div></div>`;
  }
  function tile(i) {
    const active = equipped(i);
    return `<button type="button" class="piece" data-fit="try-${i.sku}" aria-pressed="${active}"><span class="piece-art">${article(i, v)}${active ? '<i>' + icon('check') + '</i>' : ''}</span>
     <strong>${esc(i.name)}</strong><small>${price(i)}</small></button>`;
  }
  const grid = (html) => `<div class="piece-grid">${html}</div>`;
  function choices(key) {
    return grid(
      options[key]
        .map((label, index) => {
          const d = equip(v, { slot: key, index });
          if (key === 'mark') {
            d.jacket = 0;
          }
          if (key === 'face') {
            d.glasses = 0;
          }
          return `<button type="button" class="piece" data-fit="${key}-${index}" aria-pressed="${d[key] === v[key] && !(key === 'hat' && (v.cap || v.custom?.cap))}">
       <span class="piece-art">${character(d, key !== 'mark', key)}</span><strong>${label}</strong></button>`;
        })
        .join(''),
    );
  }
  function card() {
    if (!selected) return '';
    const i = selected;
    const action = owned(i)
      ? button('toggle', equipped(i) ? 'Quitar' : 'Equipar', 'btn primary')
      : !me
        ? button('login', 'Inicia sesión para obtenerlo', 'btn primary')
        : i.game || creatorSku(i.sku)
          ? games.has(i.game)
            ? `<a class="btn primary" href="#juego/${games.get(i.game)?.gameId ?? esc(i.game)}">Ir al juego</a>`
            : '<small>Juego no disponible</small>'
          : me.stars < i.price
            ? button('stars', 'Ganar estrellas', 'btn')
            : button('get', i.price ? 'Canjear por ' + i.price + ' ★' : 'Obtener gratis', 'btn primary');
    const requirement =
      creatorSku(i.sku) && !owned(i)
        ? `<small class="fit-requirement">${esc(i.hint || 'Consigue este artículo en su juego.')}</small>`
        : '';
    return `<div class="fit-card"><div><small>${slots[i.slot]} · ${price(i)}</small><h3>${esc(i.name)}</h3>${requirement}</div>
    ${action}${button('end', icon('close') + '<span class="sr-fit">Cerrar vista previa</span>', 'square')}</div>`;
  }
  function proportions() {
    const control = (key, label, min, max) => `<label>
      <span>${label}</span>
      <input type="range" data-size="${key}" aria-label="${label}" value="${v[key] ?? 100}" step="1" min="${min}" max="${max}" aria-valuetext="${v[key] ?? 100} %">
      <output>${v[key] ?? 100} %</output></label>`;
    return `<div class="body-scale"><div><h3>Proporciones</h3>
      ${button('restoreSize', 'Restablecer', 'text-link')}</div>
      ${control('height', 'Altura', 85, 115)}${control('width', 'Ancho', 80, 120)}</div>`;
  }
  root.addEventListener('input', (e) => {
    const slider = e.target.closest('[data-size]');
    if (!slider) return;
    const key = slider.dataset.size;
    if (!['height', 'width'].includes(key)) return;
    v = { ...v, [key]: slider.valueAsNumber };
    slider.nextElementSibling.textContent = slider.value + ' %';
    slider.setAttribute('aria-valuetext', slider.value + ' %');
    viewport.set(v);
    info();
  });
  function draw() {
    $('.piece-tabs').innerHTML = Object.entries(market || inventory ? tags : categories)
      .map(([k, name]) => button('tab-' + k, name, '', cat === k))
      .join('');
    let html = card();
    if (market || inventory) {
      const list = items.filter(
        (i) =>
          (!inventory || owned(i)) &&
          (cat === 'all' || i.slot === cat) &&
          (i.name + ' ' + slots[i.slot] + ' ' + (games.get(i.game)?.title || ''))
            .toLocaleLowerCase()
            .normalize('NFD')
            .replace(/\p{M}/gu, '')
            .includes(q) &&
          (filter === 'all' ||
            (filter === 'free' && i.price === 0) ||
            (filter === 'star' && i.price > 0) ||
            (filter === 'game' && i.game) ||
            (filter === 'creator' && creatorSku(i.sku)) ||
            (filter === 'new' && !owned(i)) ||
            (filter === 'equipped' && equipped(i))),
      );
      html += list.length
        ? grid(list.map(tile).join(''))
        : `<div class="blank-state"><h3>${inventory ? 'Sin artículos en esta selección' : 'No hay coincidencias'}</h3><p>${inventory ? 'Explora el mercado para ampliar tu inventario.' : 'Prueba otra categoría o cambia el filtro.'}</p>${inventory ? '<a class="btn" href="#mercado">Explorar mercado</a>' : button('all', 'Restablecer filtros', 'btn')}</div>`;
    } else {
      const extra = items.filter(
        (i) =>
          owned(i) &&
          ({ top: ['cap', 'back'], clothes: ['jacket', 'pants'], body: ['glasses'] }[cat] || []).includes(i.slot),
      );
      if (cat === 'top') html += '<h3>Accesorios básicos</h3>' + choices('hat');
      if (cat === 'body') html += proportions() + swatch('skin') + '<h3>Expresión</h3>' + choices('face');
      if (cat === 'clothes') {
        const garment = (slot) => {
          const item = items.find((i) => i.slot === slot && equipped(i));
          if (!item) return '';
          return `<div class="split-head"><h3>${esc(item.name)}</h3>${
            selected === item && temp
              ? button('end', 'Cerrar prueba', 'text-link')
              : button('basic-' + slot, 'Quitar', 'text-link')
          }</div>`;
        };
        html +=
          (v.jacket >= 5 ? garment('jacket') : swatch('suit')) +
          (v.pants ? garment('pants') : swatch('legs')) +
          swatch('accent');
        if (v.jacket < 5) html += '<h3>Emblema</h3>' + choices('mark');
      }
      if (cat === 'moves')
        html +=
          grid(
            actions
              .map(
                (n, i) =>
                  `<button class="piece" data-fit="pose-${i}" aria-pressed="${v.motion === i}"><span class="piece-art action-${i}">${character(v)}<i>${icon('play')}</i></span><strong>${n}</strong></button>`,
              )
              .join(''),
          ) + '<p>Guarda un movimiento para mostrarlo en tu perfil, tanto en 3D como en 2D.</p>';
      if (cat === 'saved')
        html += me
          ? `<form class="finder" data-outfit><input name="title" maxlength="26" required placeholder="Nombre del conjunto" aria-label="Nombre del conjunto"><button class="btn primary">Guardar conjunto</button></form>
       ${grid(me.looks.map((l) => `<div><button type="button" data-fit="outfit-${l.id}" class="piece"><span class="piece-art">${character(l.avatar)}</span><strong>${esc(l.name)}</strong></button>${button('remove-' + l.id, 'Eliminar', 'text-link')}</div>`).join(''))}
       <p>Guarda hasta 16 conjuntos y cambia de estilo en un toque.</p>`
          : button('login', 'Inicia sesión para guardar conjuntos', 'btn primary');
      if (extra.length) html += '<h3>Tu inventario</h3>' + grid(extra.map(tile).join(''));
      if (!['saved', 'moves'].includes(cat))
        html += `<div class="split-head"><h3>Para probar</h3><a href="#mercado">Ver todo ›</a></div>${grid(
          items
            .filter(
              (i) =>
                !owned(i) &&
                (cat === 'top'
                  ? ['cap', 'back'].includes(i.slot)
                  : cat === 'body'
                    ? i.slot === 'glasses'
                    : ['jacket', 'pants'].includes(i.slot)),
            )
            .slice(0, cat === 'clothes' ? 10 : 4)
            .map(tile)
            .join(''),
        )}`;
    }
    $('.pieces-list').innerHTML = html;
    if (cat === 'moves')
      for (const [i, t] of [0.5, 0.16, 1.4, 0.5].entries()) paint2(segments($('.action-' + i)), pose(i, t));
    const current = $('.piece-tabs [aria-pressed=true]');
    if (current)
      current.parentElement.scrollLeft = Math.max(0, current.offsetLeft - current.parentElement.clientWidth / 3);
    info();
    rewards();
    if (catalog.length) paintItems(root);
  }
  function change(next, item) {
    v = normalize(next);
    viewport.set(v);
    if (item) viewport.reveal(item);
    draw();
  }
  function finishTry() {
    if (temp)
      v = { ...temp, width: v.width, height: v.height, dim: v.dim, rig: v.rig, style: v.style, motion: v.motion };
    selected = null;
    temp = null;
  }
  function tryItem(i) {
    if (!i) return;
    finishTry();
    selected = i;
    if (!owned(i)) temp = { ...v };
    change(equip(v, i), i);
    if (matchMedia('(max-width:840px)').matches) root.scrollIntoView({ behavior: 'instant', block: 'start' });
  }
  root.querySelector('.piece-search input').oninput = (e) => {
    q = e.target.value.trim().toLocaleLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
    draw();
  };
  root.querySelector('.piece-search select').onchange = (e) => {
    filter = e.target.value;
    draw();
  };
  root.addEventListener('submit', (e) => {
    if (!e.target.matches('[data-outfit]')) return;
    e.preventDefault();
    e.stopPropagation();
    if (temp) return toast('Consigue primero el artículo que estás probando.');
    const name = new FormData(e.target).get('title');
    handle(async () => {
      Object.assign(me, await api('look', { name, avatar: v }));
      draw();
      toast('Conjunto guardado');
    });
  });
  root.addEventListener('click', (e) => {
    const k = e.target.closest('[data-fit]')?.dataset.fit;
    if (!k) return;
    const [op, val] = k.split('-');
    if (op === 'restoreSize') {
      change({ ...v, width: 100, height: 100 });
      $('[data-fit=restoreSize]')?.focus({ preventScroll: true });
      return;
    }
    if (op === 'stars') return $('.more-rewards').scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (op === 'login') return login();
    if (op === 'all') {
      q = '';
      filter = 'all';
      cat = 'all';
      $('.piece-search input').value = '';
      $('.piece-search select').value = 'all';
      return draw();
    }
    if (op === 'tab') {
      cat = val;
      finishTry();
      viewport.reveal({});
      return change(v);
    }
    if (op === 'try') return tryItem(items.find((i) => i.sku === val));
    if (op === 'pose') {
      v.motion = Number(val);
      viewport.animate();
      change(v);
      if (e.target.closest('.piece') && matchMedia('(max-width:840px)').matches)
        root.scrollIntoView({ block: 'start' });
      return;
    }
    if (op === 'toggle' && selected)
      return change(equipped(selected) ? equip(v, { slot: selected.slot, index: 0 }) : equip(v, selected), selected);
    if (op === 'get' && selected && !creatorSku(selected.sku)) {
      const item = selected;
      if (
        item.price &&
        !confirm(`¿Canjear ${item.price} estrellas por ${item.name}? Te quedarán ${me.stars - item.price} estrellas.`)
      )
        return;
      return handle(async () => {
        Object.assign(me, await api('getItem', { sku: item.sku, expectedPrice: item.price }));
        refresh();
        if (selected === item) temp = null;
        draw();
        toast('Artículo añadido al inventario. Guarda el avatar para llevarlo puesto.');
      });
    }
    if (op === 'apply') {
      const data = { ...v };
      if (worn().some((i) => !unlocked(i))) return;
      return handle(async () => {
        if (me) {
          await api('avatar', { avatar: data });
          me.avatar = data;
        } else localStorage.setItem('rg.look', JSON.stringify(data));
        saved = data;
        refresh();
        info('Avatar guardado');
        toast('Avatar guardado');
      });
    }
    finishTry();
    if (op === 'end') return change(v);
    if (op === 'basic' && (val === 'jacket' || val === 'pants')) return change(equip(v, { slot: val, index: 0 }));
    if (op === 'undo') {
      viewport.reveal({});
      return change(saved);
    }
    if (op === 'outfit') return change(me.looks.find((l) => l.id === val)?.avatar);
    if (op === 'remove' && confirm('¿Eliminar este conjunto?'))
      return handle(async () => {
        Object.assign(me, await api('forgetLook', { id: val }));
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
      for (const key of ['suit', 'accent', 'legs', 'face', 'mark', 'skin', 'hat'])
        d[key] = Math.floor(Math.random() * (options[key]?.length || (key === 'skin' ? 6 : 12)));
      for (const item of items.filter(owned)) if (Math.random() < 0.33) d = equip(d, item);
      return change(d);
    }
    if (Object.hasOwn(options, op) || Object.hasOwn(palette, op)) {
      if (op === 'face') v = equip(v, { slot: 'glasses', index: 0 });
      return change(equip(v, { slot: op, index: Number(val) }));
    }
  });
  const activeLink = $('.style-head .subnav [aria-current]');
  if (activeLink) activeLink.parentElement.scrollLeft = activeLink.offsetLeft - 16;
  if (market && query) {
    $('.piece-search input').value = query;
    $('.piece-search input').dispatchEvent(new Event('input'));
  } else if (selected) tryItem(selected);
  else draw();
}

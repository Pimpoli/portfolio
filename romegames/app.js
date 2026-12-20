import { chooseMode, modes, playMode, preference } from './graphics.js?v=1';
import {socialPages} from './social-ui.js?v=7-meteor4';
import {character,currentAvatar,items,equip,baseLook} from './appearance.js?v=5';
import { access, markedName, escapeHtml as escape } from './accounts.js?v=2';
import {cloudOn} from './launch.js?v=7-meteor4';
import { request, authorize, mediaUrl } from './api.js?v=4';
import { icon } from './icons.js?v=7';

const $ = (s) => document.querySelector(s);
const main = $('#main'),
  search = $('input[type=search]'),
  account = $('#account'),
  modal = $('dialog');
document.querySelectorAll('[data-icon]').forEach((el) => (el.outerHTML = icon(el.dataset.icon)));
const date = (s) =>
  new Date(s + 'T12:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
const plain = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
const recent = () => {
  try {
    return JSON.parse(localStorage.getItem('rg.recent') || '[]')
      .map((id) => find(id))
      .filter(Boolean);
  } catch {
    return [];
  }
};
let games = [],
  social = {},
  token = '',
  busy = false,
  toastTimer,
  current,
  sortBy = 'orden',
  stop,
  revision = 0,
  view = 'filas',
  sheet = false,
  lastPage = '#inicio',
  wantSearch = false;
const filters = { device: 'todos', weight: 0, save: 'todos' };
const find = (id) => games.find((g) => g.gameId && String(g.gameId) === String(id)) || games.find((g) => g.id === id);
const logged = () => Boolean(token && social.name);
const likes = (g) => social.stats?.[g.id] || { up: 0, down: 0, favorites: 0 };
const pref = (g) => social.prefs?.[g.id] || {};
const follows = (g) => social.following?.includes(g.creator) ?? false;
const link = (g) => '#juego/' + (g.gameId || g.id);
const rate = (g) => {
  if (social.offline) return 'Sin conexión';
  const { up, down } = likes(g);
  return up + down ? Math.round((100 * up) / (up + down)) + ' %' : 'Sin votos';
};
const control = (action, key, label) =>
  `<button class="square" data-act="${action}" aria-label="${label}" title="${label}">${icon(key)}</button>`;

function toast(text) {
  if (modal.open) {
    const error = modal.querySelector('.error') || modal.appendChild(document.createElement('p'));
    error.className = 'error';
    error.setAttribute('role', 'alert');
    error.textContent = text;
    return;
  }
  $('#toast').textContent = text;
  $('#toast').classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').classList.remove('on'), 4100);
}
function dialog(title, content) {
  modal.innerHTML = `<div class="dialog-title"><h2 id="modal-title">${title}</h2>${control('close', 'close', 'Cerrar')}</div>${content}`;
  if (!modal.open) modal.showModal();
}
const best = (g) => {
  try {
    return Math.max(0, Math.trunc(Number(localStorage.getItem('rg.best.' + g.id))) || 0);
  } catch {
    return 0;
  }
};
const num = (n) => n.toLocaleString('es-MX');
const origin = (g) => '#creador/' + g.creator;
const authorImg = '<img width="26" height="26" src="../img/RocketMeteor.webp" alt="">';
const genreNames = () => Object.keys(categories).filter((name) => games.some((g) => g.genre === name));
const more = (href, extra = '') => `<a class="more" href="${href}"${extra}>Ver todo</a>`;
const loginButton = `<button class="btn primary" data-act="account">Iniciar sesión</button>`;
const categories = { Arcade: 'arcade', Carreras: 'carreras', Puzles: 'puzles', Habilidad: 'habilidad', Idle: 'idle' };
const MB = 1000000;
const size = (g) =>
  g.bytes >= 10 * MB
    ? Math.round(g.bytes / MB) + ' MB'
    : g.bytes >= MB
      ? (g.bytes / MB).toFixed(1) + ' MB'
      : Math.ceil(g.bytes / 1024) + ' KB';
const devices = (g) => (g.keyboard && g.touch ? 'PC y móvil' : g.touch ? 'Móvil' : 'PC');
const screens = { landscape: 'Horizontal', portrait: 'Vertical', any: 'Vertical u horizontal' };
// La inicial de Discord si hay sesion, si no el icono
const face = () => currentAvatar(social.profile)?character(currentAvatar(social.profile),true):(logged() ? escape(Array.from(social.name)[0] || '?').toUpperCase() : icon('user'));

// En los cuadrados va el icono como en Roblox; si el juego no trae, la portada recortada al centro
function art(g, square = false) {
  const src = square && g.icon ? g.icon : g.cover;
  return '<div aria-hidden="true" class="art" style="background-image:url(' + src + ')"></div>';
}
const covers = (g) => (g.covers?.length ? g.covers : [g.cover]);
// Portadas y video de la ficha. El video va segundo y no baja nada hasta que se ve su hoja
function gallery(g) {
  const list = covers(g).map((c, i) => `<div class="slide"><img src="${c}" alt="${escape(g.title)}, imagen ${i + 1}"${i ? ' loading="lazy"' : ''}></div>`);
  if (g.video)
    list.splice(1, 0, `<div class="slide"><video src="${g.video}" poster="${covers(g)[1] || g.cover}" muted loop playsinline preload="none" aria-label="Video de ${escape(g.title)}"></video></div>`);
  if (list.length < 2) return `<a class="shot" href="#jugar/${g.gameId || g.id}" aria-label="Jugar a ${escape(g.title)}">${art(g)}</a>`;
  return `<div class="shot gallery">
      <div class="slides">${list.join('')}</div>
      <button class="slide-arrow" data-act="slide-prev" aria-label="Imagen anterior">‹</button>
      <button class="slide-arrow next" data-act="slide-next" aria-label="Imagen siguiente">›</button>
      <div class="dots">${list.map((_, i) => `<span${i ? '' : ' class="on"'}></span>`).join('')}</div>
    </div>`;
}
// Marca el punto de la hoja que se ve y solo reproduce el video si esta a la vista
function slideShown(slides) {
  const i = Math.round(slides.scrollLeft / slides.clientWidth);
  if (String(i) === slides.dataset.to && Math.abs(slides.scrollLeft - i * slides.clientWidth) < 2) delete slides.dataset.to;
  slides.parentElement.querySelectorAll('.dots span').forEach((d, n) => d.classList.toggle('on', n === i));
  slides.querySelectorAll('video').forEach((v) => {
    if (v.closest('.slide') === slides.children[i]) v.play().catch(() => {});
    else v.pause();
  });
}
function cardStats(g) {
  const s = likes(g);
  const score = best(g);
  const record = score
    ? `<span class="high-score" title="Tu récord en este dispositivo">${icon('trophy')}${num(score)} pts</span>`
    : '';
  const rating =
    !social.offline && s.up + s.down
      ? `<span title="${s.up} a favor, ${s.down} en contra">${icon('up')}${rate(g)}</span>`
      : '';
  return `${record}${rating}<span class="weight" title="Descarga">${icon('download')}${size(g)}</span>`;
}
// kind: '' normal, 'size' con el peso encima de la portada, 'simple' solo portada y nombre
function tile(g, kind = '') {
  return `<article class="tile ${kind}">
      <a class="tile-link" href="${link(g)}">
        <div class="thumb">${art(g, kind !== 'wide')}${kind === 'size' ? `<span class="mb">${size(g)}</span>` : ''}<span data-saved="${g.id}" ${pref(g).favorite ? '' : 'hidden'}>${icon('star')}</span></div>
        <h3>${escape(g.title)}</h3>
        ${kind === 'simple' ? '' : `<div class="meta" data-stats="${g.id}">${cardStats(g)}</div>`}
      </a>
      <a href="#jugar/${g.gameId || g.id}" class="quick" aria-label="Jugar a ${escape(g.title)}" title="Jugar a ${escape(g.title)}">${icon('play')}</a>
    </article>`;
}
function grid(list, kind = '') {
  return `<div class="grid">${list.map((g) => tile(g, kind)).join('')}</div>`;
}
// Fila con flechas que la desplazan; si no hay juegos no sale
function shelf(title, list, see, { hint = '', kind = '', cls = '' } = {}) {
  if (!list.length) return '';
  return `<section class="shelf ${cls}">
    <div class="shelf-head"><h2>${title}</h2>${hint ? `<span class="info-dot" title="${hint}" aria-label="${hint}">i</span>` : ''}${see}
      <button class="arrow" data-act="prev" aria-label="Anteriores" hidden>‹</button>
      <button class="arrow" data-act="next" aria-label="Siguientes" hidden>›</button></div>
    <div class="track">${list.map((g) => tile(g, kind)).join('')}</div>
  </section>`;
}
function arrows() {
  main.querySelectorAll('.shelf').forEach((s) => {
    const track = s.querySelector('.track'),
      [prev, next] = s.querySelectorAll('.arrow');
    const sobra = track.scrollWidth > track.clientWidth + 2;
    prev.hidden = next.hidden = !sobra;
    prev.disabled = track.scrollLeft < 2;
    next.disabled = track.scrollLeft + track.clientWidth > track.scrollWidth - 2;
  });
}
function sorted(list, by) {
  list = [...list];
  if (by === 'nombre') list.sort((a, b) => a.title.localeCompare(b.title, 'es'));
  if (by === 'votos') list.sort((a, b) => likes(b).up - likes(a).up);
  if (by === 'peso') list.sort((a, b) => a.bytes - b.bytes);
  if (by === 'nuevos') list.sort((a, b) => b.created.localeCompare(a.created));
  return list;
}

function home() {
  const history = [...new Set(recent())];
  const genre = history[0]?.genre;
  const picks = [...games].sort(
    (a, b) => history.includes(a) - history.includes(b) || (b.genre === genre) - (a.genre === genre)
  );
  main.innerHTML = `<div class="inicio">
    <h1>Inicio</h1>
    <section id="friends-home" aria-label="Amigos"></section>
    <section class="recs">
      <div class="shelf-head"><h2>Recomendados para ti</h2>${more('#descubrir')}</div>
      <div class="grid wide-grid">${picks.map((g) => tile(g, 'wide')).join('')}</div>
    </section>
    ${shelf('Continuar', history, more('#biblioteca'), { kind: 'simple', cls: 'squares' })}
    <details id="home-chat" hidden>
      <summary>${icon('message')} Chat <span data-unread hidden></span>${icon('downchev')}</summary>
      <div class="chat-shortcuts"></div>
      <a href="#mensajes">Abrir mensajes <span aria-hidden="true">›</span></a>
    </details>
  </div>`;
  const el = $('#friends-home');
  const chat = $('#home-chat');
  chat.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      chat.open = false;
      chat.querySelector('summary').focus();
    }
  });
  initialState.then(() => {
    if (!el.isConnected) return;
    counts();
    community.home(el);
  });
  arrows();
}

const deviceNames = { todos: 'Todos', pc: 'PC', movil: 'Móvil' };
const saveNames = { todos: 'Cualquiera', guarda: 'Se guarda sola' };
const sorts = { orden: 'Sugeridos', nombre: 'Nombre', votos: 'Más me gusta', peso: 'Menor tamaño', nuevos: 'Más nuevos' };
// Solo los pesos que dejan algun juego
const weights = () => [10, 30, 50, 100].filter((n) => games.some((g) => g.bytes <= n * MB));
function fits(g) {
  if (filters.device === 'pc' && !g.keyboard) return false;
  if (filters.device === 'movil' && !g.touch) return false;
  if (filters.weight && g.bytes > filters.weight * MB) return false;
  // Los juegos web guardan la partida en el navegador
  if (filters.save === 'guarda' && !g.web) return false;
  return true;
}
function pill(name, key, options, value) {
  return `<label class="pill">${name}: <select data-filter="${key}" aria-label="${name}">${Object.entries(options)
    .map(([v, t]) => `<option value="${v}" ${String(value) === v ? 'selected' : ''}>${t}</option>`)
    .join('')}</select><span aria-hidden="true">▾</span></label>`;
}
function sortPill() {
  return `<label class="pill sort">Orden: <select aria-label="Ordenar juegos">${Object.entries(sorts)
    .map(([v, t]) => `<option value="${v}" ${sortBy === v ? 'selected' : ''}>${t}</option>`)
    .join('')}</select><span aria-hidden="true">▾</span></label>`;
}
function choices(title, key, options, value) {
  return `<div class="choice"><span>${title}</span><div>${Object.entries(options)
    .map(
      ([v, t]) =>
        `<button class="pill" data-act="pick" data-filter="${key}" data-value="${v}" aria-pressed="${String(value) === v}">${t}</button>`
    )
    .join('')}</div></div>`;
}
function discover(category = '') {
  const tags = genreNames(),
    genre = tags.find((g) => categories[g] === category),
    slug = genre ? categories[genre] : '';
  const query = search.value.trim();
  if (query) {
    const list = games.filter((g) =>
      plain([g.title, g.genre, g.subgenre, g.author].join(' ')).includes(plain(query))
    );
    main.innerHTML = `<div class="discover">
      <div class="discover-top"><h1>Resultados para “${escape(query)}”</h1>
      <div class="pills"><button class="pill" data-act="clear">${icon('back')}Cerrar búsqueda</button>${sortPill()}</div></div>
      <div class="subnav search-types"><a aria-current="page" href="#buscar/${encodeURIComponent(query)}">Juegos</a><a href="#personas/${encodeURIComponent(query.slice(0,26))}">Personas</a><a href="#comunidades/buscar/${encodeURIComponent(query.slice(0,40))}">Comunidades</a><a href="#mercado/buscar/${encodeURIComponent(query.slice(0,40))}">Mercado</a></div>
      ${list.length ? grid(sorted(list, sortBy), 'size') : empty('search', 'Sin coincidencias', 'Prueba el nombre del juego, su género o su creador.', '<button class="btn" data-act="clear">Ver los juegos</button>')}
    </div>`;
    return;
  }
  const list = games.filter((g) => (!genre || genre === g.genre) && fits(g));
  const genreOptions = { '': 'Todos', ...Object.fromEntries(tags.map((t) => [categories[t], t])) };
  const weightOptions = { 0: 'cualquiera', ...Object.fromEntries(weights().map((n) => [n, 'hasta ' + n + ' MB'])) };
  const active = [filters.device !== 'todos', !!filters.weight, filters.save !== 'todos', !!genre].filter(Boolean).length;
  if(games.length<5)view='rejilla';
  const viewButton = games.length<5?'':`<button class="pill view" data-act="view">${view === 'filas' ? 'Ver en rejilla' : 'Ver en filas'}</button>`;
  const seeAll = (by) => `<button class="more" data-act="grid" data-sort="${by}">Ver todo</button>`;
  let body = '';
  if (!list.length)
    body = empty('search', 'Sin juegos con estos filtros', 'Prueba con otro dispositivo, género o peso.', '<button class="btn" data-act="reset">Quitar filtros</button>');
  else if (view === 'rejilla') body = grid(sorted(list, sortBy), 'size');
  else {
    // Solo las listas que salen de los datos que hay: votos, fecha, peso y genero
    const voted = list.filter((g) => likes(g).up);
    if (!social.offline && voted.length)
      body += shelf('Más me gusta', sorted(voted, 'votos'), seeAll('votos'), { hint: 'Los que tienen más votos a favor', kind: 'size' });
    body += shelf('Nuevos en ROME Games', sorted(list, 'nuevos'), seeAll('nuevos'), { hint: 'Los últimos juegos en llegar', kind: 'size' });
    body += shelf('Más ligeros', sorted(list, 'peso'), seeAll('peso'), { hint: 'Los de menor descarga, para jugar con datos', kind: 'size' });
    if (!genre)
      for (const name of tags)
        body += shelf(name, list.filter((g) => g.genre === name), more('#descubrir/' + categories[name], ' data-act="grid"'), { hint: 'Juegos de ' + name, kind: 'size' });
  }
  main.innerHTML = `<div class="discover">
    <div class="discover-top"><h1>Descubrir</h1>
      <div class="pills desk">
        ${pill('Dispositivo', 'device', deviceNames, filters.device)}
        ${pill('Género', 'genre', genreOptions, slug)}
        ${pill('Peso', 'weight', weightOptions, filters.weight)}
        ${pill('Partida', 'save', { todos: 'cualquiera', guarda: 'se guarda sola' }, filters.save)}
        ${view === 'rejilla' ? sortPill() : ''}${viewButton}
      </div>
      <div class="pills phone">
        <button class="pill on" data-act="sheet">Filtros${active ? ' (' + active + ')' : ''}</button>
        <button class="pill" data-act="sheet">${filters.device === 'todos' ? 'Dispositivo' : deviceNames[filters.device]} ▾</button>
        <button class="pill" data-act="sheet">${genre || 'Género'} ▾</button>
        <button class="pill" data-act="sheet">${filters.weight ? 'Hasta ' + filters.weight + ' MB' : 'Peso'} ▾</button>
        ${view === 'rejilla' ? sortPill() : ''}${viewButton}
      </div>
    </div>
    ${body}
    <button class="sheet-scrim" data-act="sheet" aria-label="Cerrar filtros" ${sheet ? '' : 'hidden'}></button>
    <div class="sheet" role="dialog" aria-label="Filtros" ${sheet ? '' : 'hidden'}>
      <span class="grip"></span>
      <strong>Filtros</strong>
      ${choices('Dispositivo', 'device', deviceNames, filters.device)}
      ${choices('Género', 'genre', genreOptions, slug)}
      ${choices('Peso máximo', 'weight', { 0: 'Cualquiera', ...Object.fromEntries(weights().map((n) => [n, n + ' MB'])) }, filters.weight)}
      ${choices('Partida', 'save', saveNames, filters.save)}
      <button class="go" data-act="sheet">Ver juegos</button>
    </div>
  </div>`;
  document.body.classList.toggle('sheet-open', sheet);
  arrows();
}
function empty(ic, title, body, button = '') {
  return `<div class="empty">${icon(ic)}<h2>${title}</h2><p>${body}</p>${button}</div>`;
}
function followButton(g) {
  return `<button class="btn follow-btn" data-act="follow" data-game="${g.id}" aria-pressed="${follows(g)}">${follows(g) ? icon('check') + 'Siguiendo' : 'Seguir'}</button>`;
}
function author(g) {
  return `<div class="author"><a href="${origin(g)}">${authorImg}<strong>${g.author}</strong></a>${followButton(g)}</div>`;
}
function creator(g) {
  const list = games.filter((x) => x.creator === g.creator);
  main.innerHTML = `<div class="creator-line">${authorImg}<h1>${g.author}</h1>
    <span data-follow>${followButton(g)}</span></div>
    <section class="plain"><h2>Juegos publicados</h2>${grid(list)}</section>`;
}
const libraryTabs = {
  recientes: 'Recientes',
  favoritos: 'Favoritos',
  avisos: 'Avisos',
  siguiendo: 'Siguiendo',
  insignias: 'Insignias',
};
const libLink = (k) => '#biblioteca' + (k === 'recientes' ? '' : '/' + k);
function tabs(items, key, url, cls = '') {
  return `<nav class="tabs ${cls}" aria-label="Secciones" style="--tabs:${Object.keys(items).length}">${Object.entries(items)
    .map(([id, title]) => `<a href="${url(id)}" ${id === key ? 'aria-current="page"' : ''}>${title}</a>`)
    .join('')}</nav>`;
}
function library(key) {
  if (!Object.hasOwn(libraryTabs, key)) key = 'recientes';
  const toGames = '<a class="btn" href="#descubrir">Descubrir juegos</a>';
  const gate = {
    favoritos: [
      'favorite',
      'Guarda tus favoritos',
      'Inicia sesión para guardar juegos y encontrarlos en otros dispositivos.',
    ],
    avisos: [
      'bell',
      'Avisos de juegos',
      'Entra con Discord para elegir qué actualizaciones y eventos quieres recibir por privado.',
    ],
    siguiendo: [
      'group',
      'Sigue a tus creadores',
      'Entra con Discord para recibir un aviso cuando publiquen un juego nuevo.',
    ],
  };
  function body() {
    if (key === 'insignias') return badges(games);
    if (key === 'recientes')
      return recent().length
        ? grid([...new Set(recent())])
        : empty(
            'recent',
            'Aún no has jugado',
            'Aquí encontrarás los últimos juegos que abras en este dispositivo.',
            toGames
          );
    if (social.offline)
      return empty(
        'info',
        'Sin conexión',
        'La comunidad no está disponible en este momento.',
        '<button class="btn" data-act="reload">Reintentar</button>'
      );
    if (!logged()) return empty(...gate[key], loginButton);
    if (key === 'siguiendo') {
      const authors = games.filter(
        (g, i) => follows(g) && games.findIndex((x) => x.creator === g.creator) === i
      );
      return authors.length
        ? `${social.provider==='discord'?'<p>Recibirás un mensaje en Discord cuando estos creadores publiquen un juego nuevo.</p>':''}${authors.map(author).join('')}`
        : empty(
            'group',
            'Todavía no sigues a nadie',
            'Pulsa Seguir junto al creador de un juego para enterarte de sus próximos lanzamientos.',
            toGames
          );
    }
    if (key === 'avisos') {
      if (social.provider!=='discord')return empty('bell','Avisos de Discord','Para recibir avisos por mensaje privado necesitas entrar con Discord. Puedes seguir a creadores y guardar favoritos con tu cuenta actual.',toGames);
      const list = games.filter((g) => pref(g).alerts);
      return list.length
        ? `<p>Rocket Meteor te avisará por Discord de las actualizaciones y eventos de estos juegos.</p>${list
            .map(
              (g) => `<div class="author">
       <a href="${link(g)}"><div class="mini-cover">${art(g, true)}</div>${escape(g.title)}</a>
       <button class="btn" data-act="alerts" data-game="${g.id}">Silenciar</button></div>`
            )
            .join('')}`
        : empty(
            'bell',
            'Sin avisos activos',
            'Activa la campana de un juego para recibir sus novedades por Discord.',
            toGames
          );
    }
    const list = games.filter((g) => pref(g).favorite);
    return list.length
      ? grid(list)
      : empty(
          'favorite',
          'Aún no tienes favoritos',
          'Marca la estrella en la página de un juego para guardarlo aquí.',
          toGames
        );
  }
  main.innerHTML = `<h1>Mis juegos</h1>${tabs(libraryTabs, key, libLink)}<section class="library">${body()}</section>`;
  const active = $('.tabs a[aria-current]');
  if (active) active.parentElement.scrollLeft = active.offsetLeft - active.parentElement.offsetLeft - 18;
}
// Each game persists its best finished score on this device.
function badges(list) {
  const entries = list.flatMap((g) =>
    (g.badges || []).map(({ score, title }, i) => ({ g, score, title, i, best: best(g) }))
  );
  if (!entries.length)
    return empty('medal', 'Todavía no hay insignias', 'Los juegos que den insignias aparecerán aquí.', '<a class="btn" href="#descubrir">Descubrir juegos</a>');
  const won = entries.filter((x) => x.best >= x.score).length;
  return `<div class="badge-title"><h2>Insignias</h2><strong>${won} de ${entries.length}</strong></div>
    <p>Alcanza los objetivos en una sola partida. Los récords y las insignias se guardan en este dispositivo.</p>
    <div class="badges">${entries
      .map(
        ({
          g,
          score,
          title,
          i,
          best,
        }) => `<${list.length > 1 ? `a href="${link(g)}/insignias"` : 'div'} class="award ${best >= score ? 'won' : ''}">
      <div class="badge tier-${i}">${art(g)}<span>${icon(best >= score ? 'check' : 'lock')}</span></div>
      <div><h3>${title}</h3><small>${list.length > 1 ? g.title + ' · ' : ''}${num(score)} puntos</small>
      <progress max="${score}" value="${Math.min(best, score)}" aria-label="${title}"></progress>
      <small>${best >= score ? 'Conseguida' : num(best) + ' de ' + num(score)}</small></div></${list.length > 1 ? 'a' : 'div'}>`
      )
      .join('')}</div>`;
}
function actions(g) {
  const share = `<button class="ghost share-btn" data-act="share" aria-label="Compartir juego" title="Compartir">${icon('share')}</button>`;
  if (social.offline)
    return `<div class="ghosts">${share}</div><div class="unavailable">Sin conexión con la comunidad. <button data-act="reload">Reintentar</button></div>`;
  const { up, down, favorites } = likes(g),
    total = up + down,
    s = pref(g);
  return `<div class="ghosts">
    <button class="ghost" data-act="favorite" aria-pressed="${!!s.favorite}" title="${s.favorite ? 'Quitar de favoritos' : 'Guardar en favoritos'}">${icon('favorite')}<span class="count" title="${num(favorites)} favoritos">${num(favorites)}</span><span class="label">${s.favorite ? 'En favoritos' : 'Favorito'}</span></button>
    <button class="ghost" ${logged()&&social.provider!=='discord'?'hidden':''} data-act="alerts"  aria-pressed="${!!s.alerts}">${icon('bell')}${s.alerts ? 'Avisos activos' : 'Avisarme'}</button>
    ${share}
  </div>
  <div class="votes">
    <button class="ghost" data-act="up" aria-label="Me gusta" aria-pressed="${s.vote === 1}">${icon('up')}${num(up)}</button>
    <div class="ratio" title="${total ? num(total) + ' votos' : 'Todavía no hay votos'}">
      <div class="bar"><i style="width:${total ? (100 * up) / total : 0}%"></i></div>
      <span>${total ? rate(g) + ' me gusta' : 'Sin votos'}</span>
    </div>
    <button class="ghost" data-act="down" aria-label="No me gusta" aria-pressed="${s.vote === -1}">${icon('down')}${num(down)}</button>
  </div>`;
}
function facts(g) {
  const rows = [
    ['Favoritos', social.offline ? '' : num(likes(g).favorites)],
    ['ID de juego', g.gameId ? String(g.gameId) : ''],
    ['Creado', date(g.created)],
    ['Actualizado', date(g.updated)],
    ['Género', `<a href="#descubrir/${categories[g.genre]}">${g.genre}</a>`],
    ['Descarga', size(g)+(g.gpuBytes?' · '+size({bytes:g.gpuBytes})+' con WebGPU':'')],
    ['Jugando ahora',social.plays?.[g.id]?num(social.plays[g.id].live):''],
    ['Visitas',social.plays?.[g.id]?num(social.plays[g.id].visits):''],
    ['Acceso',({public:'Público',private:'Privado',invite:'Por invitación',suspended:'En revisión'})[social.plays?.[g.id]?.mode]],
    ['Dispositivos', devices(g)],
    ['Pantalla', screens[g.orientation] || ''],
    ['Premio de avatar',[...items,...(social.creatorItems || [])].filter(i=>i.game===g.id).map(i=>`<a href="#mercado/${encodeURIComponent(i.sku)}">${escape(i.name)} · Ver en el mercado</a>`).join('<br>')],
    ['Partida guardada', `<a href="#partida/${g.id}">${cloudOn(social.profile,g)?'Nube y dispositivo':'Configurar la nube'}</a>`],
  ];
  return rows
    .filter(([, value]) => value)
    .map(([title, value]) => `<div><dt>${title}</dt><dd>${value}</dd></div>`)
    .join('');
}
const panels = { info: 'Información', insignias: 'Insignias', controles: 'Controles' };
function detailPanel(g, key) {
  // La pestaña de Insignias solo sale si el juego tiene alguna
  const list = { ...panels };
  if (!g.badges?.length) delete list.insignias;
  if (!Object.hasOwn(list, key)) key = 'info';
  const content = {
    info: () => `<h2 class="desc-title">Descripción</h2><p>${escape(g.description)}</p>
      <h3>Versión ${g.version}</h3><p>${escape(g.notes||'')}</p>
      <div class="cluster">${g.avatar?'<a class="btn" href="#avatar">Editar mi avatar</a>':''}<a class="btn" href="#partida/${g.id}">Mi partida</a><a class="btn" href="#comunidades/juego/${g.id}">Comunidades del juego</a>
      <a class="btn minor" href="#reportar/game/${g.id}">Denunciar una copia o problema</a></div>`,
    controles: () => `<h2>Cómo jugar</h2>
      <div class="instructions"><div>${icon('keyboard')}<div><h3>Teclado</h3><p>${g.keyboard}</p></div></div>
      <div>${icon('mobile')}<div><h3>Pantalla táctil</h3><p>${g.touch}</p></div></div></div>
      <p><strong>Consejo</strong> ${g.tip}</p>`,
    insignias: () => badges([g]),
  };
  $('#panel').innerHTML = `${tabs(list, key, (id) => link(g) + (id === 'info' ? '' : '/' + id), 'panel-tabs')}
    <div class="about">${content[key]()}</div>`;
}
// Los permisos y la ficha pública proceden del servidor. La descarga y el ID
// conservan siempre los datos del catálogo publicado.
const originals = new Map();
const canEdit = (g) => logged() && social.plays?.[g.id]?.canManage === true;
function applyListings() {
  let changed = false;
  for (const g of games) {
    const base = originals.get(g.id);
    const state = social.plays?.[g.id];
    if (!base || !state) continue;
    if (Number.isSafeInteger(state.gameId) && state.gameId > 0) g.gameId = state.gameId;
    const listing = state.listing || {};
    const photos = Array.isArray(listing.covers)
      ? listing.covers.slice(0, 5).map((url) => mediaUrl(url, g.id)).filter((url) => url.endsWith('.webp'))
      : [];
    const next = {
      title: typeof listing.title === 'string' && listing.title || base.title,
      description: typeof listing.description === 'string' && listing.description || base.description,
      icon: mediaUrl(listing.icon, g.id) || base.icon,
      video: mediaUrl(listing.video, g.id) || base.video,
      cover: photos[0] || base.cover,
      covers: photos.length ? photos : base.covers,
    };
    if (Object.keys(next).some((k) => String(g[k]) !== String(next[k]))) changed = true;
    Object.assign(g, next);
  }
  return changed;
}
function gameMenu(g) {
  if (!canEdit(g)) return '';
  const path = '#gestionar/' + (g.gameId || g.id) + '/';
  return `<details class="manage-game">
    <summary aria-label="Opciones del creador" title="Opciones del creador"><svg viewBox="0 0 24 24" fill="currentColor" width="24" height="24" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></summary>
    <div><a href="${path}ficha">${icon('settings')}Configurar juego</a>
    <a href="${path}estadisticas"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 4v16h16M9 15v-4m5 4V5m5 10V9"/></svg>Estadísticas</a></div>
  </details>`;
}
function syncGameMenu() {
  const slot = document.querySelector('.game-heading');
  if (!slot || !current) return;
  const menu = slot.querySelector('.manage-game');
  if (!canEdit(current)) menu?.remove();
  else if (!menu) slot.insertAdjacentHTML('beforeend', gameMenu(current));
}
document.addEventListener('click', (e) => {
  const menu = document.querySelector('.manage-game[open]');
  if (menu && !menu.contains(e.target)) menu.open = false;
});
document.addEventListener('keydown', (e) => {
  const menu = document.querySelector('.manage-game[open]');
  if (e.key === 'Escape' && menu) {
    menu.open = false;
    menu.querySelector('summary').focus();
  }
});
async function manage(g, tab, id) {
  main.innerHTML = '<div class="loading">Abriendo el panel del creador…</div>';
  await initialState;
  if (id !== routeId) return;
  if (!g || !canEdit(g)) {
    main.innerHTML = `<section class="blank-state"><h1>Panel del creador</h1><p>${logged() ? 'Solo el equipo autorizado puede gestionar este juego.' : 'Entra con la cuenta que gestiona este juego.'}</p><a class="btn" href="${g ? link(g) : '#descubrir'}">Volver</a></section>`;
    return;
  }
  try {
    const { creator } = await import('./creator.js?v=1');
    if (id !== routeId || !canEdit(g)) return;
    const tokenAtOpen = token;
    creator(main, {
      game: g, original: originals.get(g.id), tab, token,
      listing: social.plays[g.id].listing || { revision: 0 }, back: link(g), toast,
      reload: async () => {
        if (token !== tokenAtOpen) throw Error('Sesión cambiada');
        await loadState();
        if (!canEdit(g)) throw Error('Sin acceso');
        return social.plays[g.id].listing;
      },
    });
  } catch {
    if (id === routeId) main.innerHTML = `<p>No se pudo cargar el panel.</p><a href="${link(g)}">Volver al juego</a>`;
  }
}
function details(g, key) {
  const score = best(g);
  const turn = g.orientation === 'any' ? 'Gira solo' : screens[g.orientation];
  const others = games
    .filter((o) => o !== g)
    .sort((a, b) => (b.genre === g.genre) - (a.genre === g.genre));
  main.innerHTML = `<div class="game">
    <section class="game-top">
      ${gallery(g)}
      <div class="game-side">
        <div class="game-heading"><h1>${escape(g.title)}</h1>${gameMenu(g)}</div>
        <div class="by">De <a href="${origin(g)}">${authorImg}${g.author}</a><span data-follow>${followButton(g)}</span></div>
        <div class="tags">
          <span>${g.subgenre}</span>
          <span class="phone-only">${size(g)}</span>
          <span>${devices(g)}</span>
          ${turn ? `<span title="Se juega en ${screens[g.orientation].toLowerCase()}">${turn}</span>` : ''}
        </div>
        <a class="play-btn" href="#jugar/${g.gameId || g.id}" aria-label="Jugar a ${escape(g.title)}">${icon('play')}</a>
        <span class="note">Descarga inicial ${size(g)}${g.gpuBytes?' a '+size({bytes:g.gpuBytes}):''} · sin cuenta</span>
        ${g.gpuBytes?`<button class="graphics-current" data-act="graphics">${icon('settings')} API gráfica · <span data-api-label>${modes[preference()]}</span></button><a class="launch-safe" href="#jugar/${g.gameId || g.id}/webgl2">Jugar con WebGL 2</a><a class="launch-safe" href="#jugar/${g.gameId || g.id}/webgpu">Jugar con WebGPU</a>`:''}
        ${score ? `<div class="record" title="Tu récord en este dispositivo">${icon('trophy')}Tu récord: ${num(score)} pts</div>` : ''}
        <div id="social">${actions(g)}</div>
      </div>
    </section>
    <div id="panel"></div>
    <dl id="facts" class="facts">${facts(g)}</dl>
    ${others.length ? `<section class="more-games"><h2>Te puede gustar</h2>${grid(others, 'simple')}</section>` : ''}
  </div>
  <div class="playbar">
    <div><strong>${escape(g.title)}</strong><span>${size(g)} · se guarda solo</span></div>
    <a class="play-btn" href="#jugar/${g.gameId || g.id}">${icon('play')}Jugar</a>
  </div>`;
  detailPanel(g, key);
}
const noticeButton = $('#notice-toggle');
const notices = $('#notices');
function showNotices(open) {
  notices.hidden = !open;
  noticeButton.setAttribute('aria-expanded', String(open));
}
document.addEventListener('click', (event) => {
  const chat = $('#home-chat[open]');
  if (chat && !chat.contains(event.target)) chat.open = false;
  if (noticeButton.contains(event.target)) showNotices(notices.hidden);
  else if (!notices.hidden && (!notices.contains(event.target) || event.target.closest('a'))) showNotices(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !notices.hidden) {
    showNotices(false);
    noticeButton.focus();
  }
});
window.addEventListener('hashchange', () => showNotices(false));

function counts() {
  const me = logged() ? social.profile : null;
  const invitations = me?.requests || 0;
  const unread = me?.unread || 0;
  const count = (el, value) => {
    el.hidden = !value;
    el.textContent = value > 99 ? '99+' : value;
  };
  count($('#requests'), invitations);
  count($('#notices .count-dot'), invitations);
  count($('#notice-toggle .count-dot'), invitations + unread);
  noticeButton.setAttribute('aria-label', invitations + unread ? `Notificaciones (${invitations + unread})` : 'Notificaciones');
  document.querySelectorAll('[data-unread]').forEach((el) => count(el, unread));
  const balance = $('#header-stars');
  balance.hidden = !Number.isSafeInteger(me?.stars);
  balance.querySelector('b').textContent = balance.hidden ? '' : num(me.stars);
  balance.setAttribute('aria-label', balance.hidden ? 'Estrellas' : `${num(me.stars)} estrellas disponibles. Ir al mercado`);
}
async function updateCounts(){
  const me=social.profile;
  if(document.hidden||!me?.handle||!token)return;
  try{
    const state=await request('social',{op:'status'},token);
    if(me===social.profile){
     Object.assign(me,state);counts();
     const el=$('#friends-home');
     if(el)community.home(el);
   }
  }catch{}
}
setInterval(updateCounts,30000);
function refresh() {
  syncGameMenu();
  const display = logged() ? markedName(social.profile?.handle || social.name, social.profile) : 'Invitado';
  account.innerHTML = logged()
    ? `<span class="avatar">${face()}</span>`
    : icon('user') + '<span>Entrar</span>';
  counts();
  account.setAttribute('aria-label', logged() ? social.name : 'Iniciar sesión o crear cuenta');
  account.title = logged() ? social.name : '';
  account.classList.toggle('signed-in', logged());
  $('.identity strong').innerHTML = display;
  document.querySelectorAll('[data-face]').forEach((el) => (el.innerHTML = face()));
  document
    .querySelectorAll('[data-stats]')
    .forEach((el) => (el.innerHTML = cardStats(find(el.dataset.stats))));
  document
    .querySelectorAll('[data-saved]')
    .forEach((el) => (el.hidden = !pref(find(el.dataset.saved)).favorite));
  if ($('#social') && current) {
    $('#social').innerHTML = actions(current);
    $('#facts').innerHTML = facts(current);
  }
  if ($('[data-follow]') && current) $('[data-follow]').innerHTML = followButton(current);
  if (location.hash.startsWith('#biblioteca') && !search.value && games.length)
    library(location.hash.split('/')[1]);
  // La fila de Más me gusta depende de los votos que llegan de la comunidad
  if (location.hash.startsWith('#descubrir') && !search.value && games.length && !sheet)
    discover(location.hash.split('/')[1]);
}
async function loadState() {
  const v = ++revision;
  try {
    const data = await request('state', null, token);
    if (v !== revision) return;
    social = data;
    if (applyListings()) {
      const [page, , tab] = location.hash.slice(1).split('/');
      if (page === 'juego' && current && $('#panel')) {
        document.title = current.title + ' · ROME Games';
        $('.head-title').textContent = current.title;
        details(current, tab);
      } else if ($('#friends-home')) home();
      else if (page === 'creador' && current) creator(current);
    }
  } catch (error) {
    if (v !== revision) return;
    if (error.status === 401) {
      clearSession();
      return loadState();
    }
    social = { offline: true };
  }
  refresh();
}
function clearSession() {
  token = '';
  social = {};
  try {
    sessionStorage.removeItem('rg.session');
  } catch {}
}
const get=()=>({token,social,games});
const login=access({modal,dialog,get,toast,enter:async value=>{
  token=value;
  try{sessionStorage.setItem('rg.session',token)}catch{}
  modal.close();
  await loadState();
  if(!stop)await route();
  if(logged())toast('Sesión iniciada');
}});
const community=socialPages({main,get,login,toast,reload:loadState,refresh,escape,route});
function graphics() {
  const details = {
    auto: 'Intenta WebGPU y usa WebGL 2 si el navegador o el juego lo necesitan.',
    webgpu: 'Prefiere WebGPU en los juegos compatibles. Si falla el inicio, se usará WebGL 2.',
    webgl2: 'Inicia con WebGL 2 incluso si el dispositivo admite WebGPU.',
  };
  dialog('API gráfica', `<p>Elige cómo se abrirán los juegos en este navegador.</p>
    <div class="graphics-options">${Object.entries(modes).map(([id, label]) =>
      `<button data-act="graphics-save" data-field="${id}" aria-pressed="${preference() === id}">
        <strong>${label}</strong><span>${details[id]}</span></button>`).join('')}</div>
    ${navigator.gpu ? '' : '<p>Este navegador no ofrece WebGPU en esta sesión.</p>'}`);
}

function privacy() {
  dialog(
    'Tus datos',
    `<p>Los récords, las insignias y los juegos recientes se guardan en este dispositivo. Jugar no requiere cuenta.</p>
    <p>Guardamos el identificador y nombre de tu cuenta, tu perfil, relaciones, actividad en grupos y preferencias. Las cuentas de ROME guardan una huella de la contraseña y, si lo vinculas, un correo verificado. La copia de tu partida en la nube es opcional por juego. La sesión dura hasta 7 días o hasta cerrar la pestaña.</p>
    <p>El inventario, las estrellas y los conjuntos se guardan en tu cuenta. El chat entre amigos y la visibilidad de tu actividad son opcionales. Conservamos los mensajes hasta 30 días. Si denuncias un mensaje, se guarda una copia en la denuncia. Puedes desactivar el chat o la actividad en Editar perfil.</p>
    <p>Al jugar un rato se envía una sola vez, sin cuenta ni IP: el juego, los FPS medios y los más bajos, la resolución de la pantalla y si es un móvil. Sirve para saber en qué aparatos va lento. No se envía nada si tu navegador pide no ser rastreado. El botón Informe del reproductor solo copia el texto: tú decides si lo mandas.</p>
    <p>El nombre público, la biografía, el avatar y los recuentos se muestran en tu perfil si lo creas. Los juegos compatibles reciben tu aspecto. Las publicaciones en grupos abiertos son públicas. Rocket Meteor te escribe por privado si pides un código o activas un aviso. Puedes desactivarlos en Mis juegos o borrar tus datos desde tu perfil.</p>
    <button class="btn" data-act="history">Borrar historial y récords locales</button>`
  );
}

async function perform(fn) {
  if (busy) return;
  busy = true;
  try {
    await fn();
  } catch (e) {
    if (e.status === 401) {
      clearSession();
      await loadState();
      login();
    }
    toast(
      e.status === 429
        ? 'Demasiados intentos. Espera un minuto.'
        : e.status === 401
          ? 'Vuelve a iniciar sesión.'
          : e.status === 400
            ? 'Revisa el código o solicita otro.'
            : 'No se pudo completar. Vuelve a intentarlo.'
    );
  } finally {
    busy = false;
  }
}
function action(g, field, value, confirmed = false) {
  if (!logged()) return login();
  const alert = field === 'alerts',
    follow = field === 'follow';
  if (value && (alert || follow) && !confirmed && social.provider==='discord') {
    dialog(
      alert ? 'Avisos del juego' : 'Seguir a ' + g.author,
      `<p>Rocket Meteor te enviará un mensaje privado por Discord ${alert ? 'cuando haya actualizaciones o eventos de ' + escape(g.title) : 'cuando ' + g.author + ' publique otro juego'}.</p>
      <p>Para recibirlos, permite los mensajes privados del bot en <a target="_blank" rel="noopener" href="https://discord.gg/SgjguUvTwE">Rocket Meteor</a>. Puedes desactivarlos en Mis juegos.</p>
      <button class="btn primary wide" data-act="confirm" data-game="${g.id}" data-field="${field}">${icon('bell')}Activar avisos</button>`
    );
    return;
  }
  perform(async () => {
    revision++;
    const state = await request('set', { game: g.id, field, value }, token);
    social = { ...social, ...state };
    modal.close();
    refresh();
    if(follow&&social.provider!=='discord')toast(value?'Siguiendo':'Ya no sigues a este creador');
    else if (alert || follow) toast(value ? 'Avisos activados' : 'Avisos desactivados');
    if (field === 'favorite') toast(value ? 'Guardado en favoritos' : 'Eliminado de favoritos');
  });
}
function openSheet(show) {
  sheet = show;
  main.querySelectorAll('.sheet, .sheet-scrim').forEach((el) => (el.hidden = !show));
  document.body.classList.toggle('sheet-open', show);
}
function handle(button) {
  const { act, game, field } = button.dataset,
    g = find(game) || current;
  const slug = location.hash.split('/')[1];
  switch (act) {
    case 'clear':
      clearSearch();
      break;
    case 'close':
      modal.close();
      break;
    case 'back':
      location.hash = lastPage;
      break;
    case 'find':
      if (location.hash.startsWith('#descubrir') || location.hash.startsWith('#buscar')) search.focus();
      else wantSearch = true;
      break;
    case 'slide-prev':
    case 'slide-next': {
      const slides = button.parentElement.querySelector('.slides');
      const n = slides.children.length;
      // Por numero de hoja y no por posicion, que a mitad de animacion se atascaba; al final vuelve al principio
      const cur = slides.dataset.to ? Number(slides.dataset.to) : Math.round(slides.scrollLeft / slides.clientWidth);
      const i = (cur + (act === 'slide-next' ? 1 : n - 1)) % n;
      slides.dataset.to = i;
      slides.scrollTo({ left: i * slides.clientWidth, behavior: 'smooth' });
      break;
    }
    case 'prev':
    case 'next': {
      const track = button.closest('.shelf').querySelector('.track');
      track.scrollBy({ left: (act === 'next' ? 1 : -1) * track.clientWidth, behavior: 'smooth' });
      break;
    }
    case 'view':
      view = view === 'filas' ? 'rejilla' : 'filas';
      discover(slug);
      break;
    // Ver todo de una fila: la rejilla con el orden de esa fila
    case 'grid':
      view = 'rejilla';
      sortBy = button.dataset.sort || 'orden';
      if (location.hash.startsWith('#descubrir')) discover(slug);
      break;
    case 'sheet':
      openSheet(!sheet);
      break;
    case 'pick': {
      const { filter, value } = button.dataset;
      if (filter === 'genre') {
        location.hash = '#descubrir' + (value ? '/' + value : '');
        break;
      }
      filters[filter] = filter === 'weight' ? Number(value) : value;
      discover(slug);
      break;
    }
    case 'reset':
      filters.device = filters.save = 'todos';
      filters.weight = 0;
      if (slug) location.hash = '#descubrir';
      else discover();
      break;
    case 'share': {
      const url = new URL(link(g), location.href).href;
      if (navigator.share && matchMedia('(pointer:coarse)').matches) {
        navigator.share({ title: g.title, url }).catch((err) => {
          if (err.name !== 'AbortError') dialog('Enlace del juego', `<input readonly value="${url}">`);
        });
      } else {
        const showUrl = () => dialog('Enlace del juego', `<input readonly value="${url}">`);
        if (navigator.clipboard)
          navigator.clipboard.writeText(url).then(() => toast('Enlace copiado'), showUrl);
        else showUrl();
      }
      break;
    }
    case 'up':
    case 'down': {
      const direction = act === 'up' ? 1 : -1;
      action(g, 'vote', pref(g).vote === direction ? 0 : direction);
      break;
    }
    case 'favorite':
    case 'alerts':
      action(g, act, !pref(g)[act]);
      break;
    case 'follow':
      action(g, act, !follows(g));
      break;
    case 'confirm':
      action(g, field, true, true);
      break;
    case 'graphics':
      graphics();
      break;
    case 'graphics-save': {
      const stored = chooseMode(field);
      document.querySelectorAll('[data-api-label]').forEach((el) => (el.textContent = modes[preference()]));
      modal.close();
      toast(stored ? modes[preference()] + ' se usará al jugar.' : 'Selección guardada solo en esta pestaña.');
      break;
    }
    case 'privacy':
      privacy();
      break;
    case 'settings':
      $('#settings').hidden = !$('#settings').hidden;
      button.setAttribute('aria-expanded', String(!$('#settings').hidden));
      $('#settings .only-logged').hidden = !logged();
      break;
    case 'history':
      try {
        for (const key of Object.keys(localStorage))
          if (key.startsWith('rg.')) localStorage.removeItem(key);
        modal.close();
        toast('Historial y récords borrados');
        if (!stop) route();
      } catch {
        toast('El almacenamiento está bloqueado');
      }
      break;
    case 'email':login('email');break;
    case 'account':
      if (!logged()) login();
      else
        dialog(
          markedName(social.name, social.profile),
          `<p>Cuenta de ${({rome:'ROME',google:'Google',discord:'Discord'})[social.provider]||'ROME'}</p>
        <div class="cluster"><a class="btn" href="#perfil" data-act="close">Mi perfil</a><a class="btn" href="#avatar" data-act="close">Editar avatar</a>
        ${social.provider==='rome'&&social.mail?`<button class="btn" data-act="email">${social.verified?'Cambiar correo':'Vincular correo'}</button>`:''}</div>
        <div class="row"><a href="#biblioteca" class="btn" data-act="close">Mis juegos</a>
        <button class="btn" data-act="logout">Cerrar sesión</button></div>
        <p><button class="danger" data-act="remove">Eliminar mis datos de ROME Games</button></p>`
        );
      break;
    case 'reload':
      perform(loadState);
      break;
    case 'retry':
      perform(async () => {
        await loadState();
        login();
      });
      break;
    case 'authorize':
      try {
        authorize();
      } catch {
        toast('Permite el almacenamiento de sesión o usa un código.');
      }
      break;
    case 'remove':
      dialog(
        '¿Eliminar tus datos?',
        `<p>Se borrarán tu cuenta, perfil, amistades, mensajes, inventario, conjuntos, publicaciones, comunidades que fundaste, partidas en la nube, votos y favoritos. Las partidas locales permanecerán en este navegador. Esta acción es irreversible.</p>
        <button class="btn danger" data-act="delete">Confirmar eliminación</button>`
      );
      break;
    case 'logout':
    case 'delete':
      perform(async () => {
        await request(act, {}, token);
        clearSession();
        modal.close();
        await loadState();
        if (!stop) route();
        toast(act === 'delete' ? 'Datos eliminados' : 'Sesión cerrada');
      });
      break;
  }
}
modal.addEventListener('submit', (event) => {
  if(event.target.id!=='code')return;
  event.preventDefault();
  const code = $('#code input').value.trim();
  perform(async () => {
    const auth = await request('login', { code });
    token = auth.token;
    try {
      sessionStorage.setItem('rg.session', token);
    } catch {}
    modal.close();
    await loadState();
    if(!stop)await route();
    if (logged()) toast('Sesión iniciada con Discord');
  });
});
const small = matchMedia('(max-width: 1099px)'),
  sidebar = $('#sidebar'),
  hamburger = $('.menu-toggle');
function setMenu(show) {
  document.body.classList.toggle('collapsed', !small.matches && !show);
  document.body.classList.toggle('drawer', small.matches && show);
  sidebar.inert = !show;
  hamburger.setAttribute('aria-expanded', String(show));
  $('.scrim').hidden = !(show && small.matches);
  main.inert = show && small.matches;
}
setMenu(!small.matches);
small.addEventListener('change', () => setMenu(!small.matches));
$('.scrim').addEventListener('click', () => setMenu(false));
modal.addEventListener('click', (e) => {
  const r = modal.getBoundingClientRect();
  if (
    e.target === modal &&
    (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
  )
    modal.close();
});
document.addEventListener('click', (event) => {
  const el = event.target.closest('button,a');
  // El menu del engranaje se cierra con cualquier otro click
  if (el?.dataset.act !== 'settings') $('#settings').hidden = true;
  $('[data-act=settings]').setAttribute('aria-expanded', String(!$('#settings').hidden));
  if (!el) return;
  if (el.dataset.act === 'menu') {
    setMenu(sidebar.inert);
    if (!sidebar.inert && small.matches) sidebar.querySelector('a').focus();
    return;
  }
  if (small.matches && !sidebar.inert) setMenu(false);
  if (el.classList.contains('skip')) {
    event.preventDefault();
    main.focus();
    return;
  }
  if (
    el.hash &&
    el.hash === location.hash &&
    el.origin === location.origin &&
    el.pathname === location.pathname &&
    !el.target
  ) {
    event.preventDefault();
    route();
  }
  if (el.dataset.act) handle(el);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') $('#settings').hidden = true;
  if (modal.open || document.body.classList.contains('playing')) return;
  if (sheet && event.key === 'Escape') return openSheet(false);
  if (small.matches && !sidebar.inert) {
    if (event.key === 'Escape') {
      setMenu(false);
      hamburger.focus();
    }
    if (event.key === 'Tab') {
      const last = $('.sidefoot a');
      if (event.shiftKey && document.activeElement === $('.identity')) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        $('.identity').focus();
      }
    }
    return;
  }
  if(event.target.matches('input:not([type=search]),textarea,select,[contenteditable=true]')||event.target.type==='search'&&event.target!==search)return;
  if (event.key === '/' && document.activeElement !== search && !event.ctrlKey && !event.metaKey) {
    event.preventDefault();
    search.focus();
  }
  if (event.key === 'Escape' && document.activeElement === search) clearSearch();
  if (event.key === 'Enter' && document.activeElement === search && search.value.trim()) {
    const first = $('.tile-link');
    if (first) first.focus();
    else search.blur();
  }
});

function clearSearch() {
  search.value = '';
  if (location.hash.startsWith('#buscar/')) {
    history.replaceState(null, '', searchOrigin);
    route();
  }
  search.blur();
}
function searchChanged() {
  if (!search.value.trim()) return clearSearch();
  const result = '#buscar/' + encodeURIComponent(search.value);
  if (!location.hash.startsWith('#buscar/')) {
    searchOrigin = location.hash || '#inicio';
    history.pushState(null, '', result);
  } else history.replaceState(null, '', result);
  route(true);
}
main.addEventListener('change', (event) => {
  const el = event.target;
  if (!el.matches('select') || !el.closest('.discover')) return;
  const key = el.dataset.filter;
  if (key === 'genre') {
    location.hash = '#descubrir' + (el.value ? '/' + el.value : '');
    return;
  }
  if (key) filters[key] = key === 'weight' ? Number(el.value) : el.value;
  else sortBy = el.value;
  discover(location.hash.split('/')[1]);
  $(key ? `select[data-filter="${key}"]` : '.sort select')?.focus({ preventScroll: true });
});
main.addEventListener('scroll', (event) => event.target.classList?.contains('track') && arrows(), true);
main.addEventListener('scroll', (event) => event.target.classList?.contains('slides') && slideShown(event.target), true);
window.addEventListener('resize', arrows);
let routeId = 0,
  searchOrigin = '#descubrir';
async function route(typing = false) {
  if (!games.length) return;
  const id = ++routeId;
  const [page = 'inicio', slug, key] = (location.hash.slice(1) || 'inicio').split('/');
  if (small.matches) setMenu(false);
  if (page === 'juego' && current && current === find(slug) && $('#panel') && !modal.open) {
    detailPanel(current, key);
    return;
  }
  stop?.();
  stop = null;
  modal.close();
  if (!typing) {
    search.value = '';
    if (page === 'buscar' && slug)
      try {
        search.value = decodeURIComponent(slug).slice(0, 55);
      } catch {}
    if (document.activeElement === search) search.blur();
  }
  window.scrollTo(0, 0);
  current =
    page === 'creador'
      ? games.find((g) => g.creator === slug)
      : ['jugar', 'juego'].includes(page)
        ? find(slug)
        : undefined;
  const playing = page === 'jugar' && !!current;
  document.body.classList.toggle('playing', playing);
  // La barra de arriba del movil cambia segun la pagina
  document.body.dataset.page = page === 'buscar' ? 'descubrir' : page;
  $('.head-title').textContent = page === 'juego' && current ? current.title : '';
  if (page !== 'descubrir' && page !== 'buscar') {
    view = 'filas';
    sheet = false;
    document.body.classList.remove('sheet-open');
  }
  if (page !== 'juego' && page !== 'jugar') lastPage = location.hash || '#inicio';
  const marker =
    page === 'biblioteca'
      ? libLink(slug || 'recientes')
      : page === 'buscar' || page === 'descubrir'
        ? '#descubrir'
        : page === 'creador'
          ? '#creador/' + slug
          : page === 'juego'
            ? ''
            : '#' + ({personas:'amigos',comunidad:'comunidades',nueva:'comunidades',editar:'perfil'}[page]||page);
  document.querySelectorAll('nav a,header a.square').forEach((a) => {
    if (a.hash && a.hash === marker) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  if (page === 'biblioteca') $('.mobile-links a[href="#biblioteca"]').setAttribute('aria-current', 'page');
  const name =
    page === 'creador'
      ? current?.author
      : current?.title || { biblioteca: 'Mis juegos', descubrir: 'Descubrir', buscar: 'Buscar' }[page];
  document.title = (name ? name + ' · ' : '') + 'ROME Games';
  if (page === 'descubrir' || page === 'buscar') {
    discover(slug);
    if (wantSearch) search.focus();
    wantSearch = false;
    return;
  }
  wantSearch = false;
  if (page === 'gestionar') {
    document.title = 'Panel del creador · ROME Games';
    return manage(find(slug), key, id);
  }
  if (page === 'biblioteca') return library(slug);
  if (page === 'creador' && current) return creator(current);
  if (page === 'registro') {
    history.replaceState(null,'',location.pathname+'#inicio');
    await route();
    await initialState;
    if (location.hash === '#inicio' && !logged()) login('signup');
    return;
  }
  if (page === 'juego' && current) return details(current, key);
  if (!current && (page === 'juego' || page === 'jugar')) {
    main.innerHTML='<section class="blank-state"><h1>Juego no encontrado</h1><p>Revisa el número del juego o elige otro del catálogo.</p><a class="btn" href="#descubrir">Ver juegos</a></section>';
    return;
  }
  if(community.match(page)){
    document.title=community.match(page)+' · ROME Games';
    await initialState;
    let q='';
    try{q=decodeURIComponent(page==='personas'?(slug||''):slug==='buscar'?(key||''):'').slice(0,page==='personas'?26:40)}catch{}
    if(id===routeId)return community.show(page,slug,key,()=>id===routeId,q);
    return;
  }
  if (!playing) return home();
  main.innerHTML = '<div class="loading">Preparando la partida…</div>';
  try {
    const { mount } = await import('./rome-player.js?v=14-meteor4');
    if(token)await initialState;
    if(id!==routeId)return;
    const game=current;
    const dispose=await mount(main,game,{mode:playMode(game,key),token,profile:social.profile,toast,ready:()=>{
      if(id!==routeId)return;
      try{localStorage.setItem('rg.recent',JSON.stringify([...new Set([game.id,...recent().map(g=>g.id)])].slice(0,6)))}catch{}
    }});
    if(id!==routeId){dispose?.();return}
    stop=()=>{dispose();initialState=loadState()};
  } catch (e) {
    if (id !== routeId) return;
    console.error(e);
    main.innerHTML = `<p>No se pudo abrir el juego. Comprueba tu conexión y vuelve a intentarlo.</p><a class="btn" href="${link(current)}">Volver a la ficha</a>`;
  }
}
search.addEventListener('input', searchChanged);
window.addEventListener('hashchange', () => route());
window.addEventListener('pageshow', (e) => {
  if (e.persisted) location.reload();
});
try {
  token = sessionStorage.getItem('rg.session') || '';
  const message = sessionStorage.getItem('rg.message');
  if (message) {
    toast(message);
    sessionStorage.removeItem('rg.message');
  }
} catch {}
let initialState=loadState();
const recovery=location.hash.match(/^#(verificar|restablecer)\/([a-zA-Z0-9_-]{43})$/);
if(recovery)history.replaceState(null,'',location.pathname+'#inicio');
try {
  const response = await fetch('./catalog.json?v=24-meteor4');
  games = await response.json();
  for (const g of games) originals.set(g.id, { ...g });
  applyListings();
  await route();
  if(recovery)login(recovery[1]==='verificar'?'verify':'reset',recovery[2]);
} catch {
  main.innerHTML = '<p>No se pudo cargar el catálogo.</p><a class="btn" href="./">Reintentar</a>';
}

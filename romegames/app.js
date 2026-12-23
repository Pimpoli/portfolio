import { idioma, region, tr, trApi } from './idioma.js?v=1';
import { cambiarIdioma, idiomaDeLaCuenta, sePierde, volverAEscribir } from './idioma-cambio.js?v=1';
import { readAccount } from './lecturas.js?v=6';
import { flushAvatar, avatarState } from './avatar-save.js?v=22';
import { accountMenu } from './account-menu.js?v=24';
import { openSession, saveSession, dropSession, wantsRemember, watchSession } from './sesion.js?v=1';
import { appleTouch, chooseMode, modes, playMode, preference } from './graphics.js?v=3';
import {socialPages} from './social-ui.js?v=51';
import {character,currentAvatar,items,equip,baseLook} from './appearance.js?v=24';
import { access, markedName, escapeHtml as escape } from './accounts.js?v=27';

import { request, authorize, mediaUrl, robloxGameUrl } from './api.js?v=14';
import { portalAccount, browserTheme, inboxSettings, updateStars } from './preferencias.js?v=35';
import { paintItems, registerThumbnails } from './items.js?v=25';
import { proEnabled,initPro,bindChrome,optionsPage,playtime,startClock,pressPage,genreTools,quickItems } from './pro.js?v=29';
import { rooms, takeRoom } from './salas.js?v=30';
import { icon } from './icons.js?v=9';
import { imagen } from './imagen.js?v=3';
import { fitNames } from './nombres.js?v=1';

browserTheme();
initPro();
const $ = (s) => document.querySelector(s);
const main = $('#main'),
  search = $('input[type=search]'),
  account = $('#account'),
  modal = $('dialog');
document.querySelectorAll('[data-icon]').forEach((el) => (el.outerHTML = icon(el.dataset.icon)));
const date = (s) =>
  new Date(s + 'T12:00').toLocaleDateString(region, { day: 'numeric', month: 'short', year: 'numeric' });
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
  if (social.offline) return tr`Sin conexión`;
  const { up, down } = likes(g);
  return up + down ? Math.round((100 * up) / (up + down)) + ' %' : tr`Sin votos`;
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
  modal.innerHTML = `<div class="dialog-title"><h2 id="modal-title">${title}</h2>${control('close', 'close', tr`Cerrar`)}</div>${content}`;
  if (!modal.open) modal.showModal();
}
const best = (g) => {
  try {
    return Math.max(0, Math.trunc(Number(localStorage.getItem('rg.best.' + g.id))) || 0);
  } catch {
    return 0;
  }
};
const num = (n) => n.toLocaleString(region);
const publisher = g => {
  const group = social.publisherClubs?.[g.id];
  return /^[a-f0-9]{20}$/.test(group?.id) ? group : null;
};
const groupUrl = (group) => '#comunidad/' + (group.clubId || group.id);
const origin = (g) => publisher(g) ? groupUrl(publisher(g)) : '#creador/' + g.creator;
const publisherName = g => publisher(g) ? markedName(publisher(g).name,publisher(g),true) : escape(g.author);
const authorImg = imagen('../img/RocketMeteor.svg', { ancho: '26px', mas: 'width="26" height="26"' });
const genreNames = () => Object.keys(categories).filter((name) => games.some((g) => g.genre === name));
const more = (href, extra = '') => `<a class="more" href="${href}"${extra}>${tr`Ver todo`}</a>`;
const loginButton = `<button class="btn primary" data-act="account">${tr`Iniciar sesión`}</button>`;
const categories = { Arcade: 'arcade', Carreras: 'carreras', Puzles: 'puzles', Habilidad: 'habilidad', Idle: 'idle' };
const MB = 1000000;
const size = (g) =>
  g.bytes >= 10 * MB
    ? Math.round(g.bytes / MB) + ' MB'
    : g.bytes >= MB
      ? (g.bytes / MB).toFixed(1) + ' MB'
      : Math.ceil(g.bytes / 1024) + ' KB';
const devices = (g) => (g.keyboard && g.touch ? tr`PC y móvil` : g.touch ? tr`Móvil` : 'PC');
const screens = { landscape: tr`Horizontal`, portrait: tr`Vertical`, any: tr`Vertical u horizontal` };
// La inicial de Discord si hay sesion, si no el icono
const face = () => currentAvatar(social.profile)?character(currentAvatar(social.profile),true):(logged() ? escape(Array.from(social.name)[0] || '?').toUpperCase() : icon('user'));

// En los cuadrados va el icono como en Roblox; si el juego no trae, la portada recortada al centro
function art(g, square = false) {
  const conIcono = square && g.icon;
  return imagen(conIcono ? g.icon : g.cover, {
    clase: 'art',
    forma: conIcono ? 1 : 16 / 9,
    ancho: square ? '148px' : '(max-width: 700px) 100vw, 480px',
    mas: 'aria-hidden="true"',
  });
}
const covers = (g) => (g.covers?.length ? g.covers : [g.cover]);
// Portadas y video de la ficha. El video va segundo y no baja nada hasta que se ve su hoja
function gallery(g) {
  const list = covers(g).map((c, i) => `<div class="slide">${imagen(c, { forma: 16 / 9, ancho: '(max-width: 700px) 100vw, 480px', alt: tr`${g.title}, imagen ${i + 1}` })}</div>`);
  if (g.video)
    list.splice(1, 0, `<div class="slide"><video src="${g.video}" poster="${covers(g)[1] || g.cover}" muted loop playsinline preload="none" aria-label="${tr`Video de ${escape(g.title)}`}"></video></div>`);
  if (list.length < 2) return `<a class="shot" href="#jugar/${g.gameId || g.id}" aria-label="${tr`Jugar a ${escape(g.title)}`}">${art(g)}</a>`;
  return `<div class="shot gallery">
      <div class="slides">${list.join('')}</div>
      <button class="slide-arrow" data-act="slide-prev" aria-label="${tr`Imagen anterior`}">‹</button>
      <button class="slide-arrow next" data-act="slide-next" aria-label="${tr`Imagen siguiente`}">›</button>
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
function cardStats(g, wide = false) {
  const {up, down} = likes(g);
  const visits = social.plays?.[g.id];
  const value = rate(g).replace(' %','%');
  const rating = `<span title="${tr`${up} a favor, ${down} en contra`}">${icon('up')}${wide && up + down ? tr`Valoración de ` : ''}${value}</span>`;
  return wide || !visits ? rating : rating + `<span title="${tr`Jugando ahora`}">${icon('user')}${num(visits.live)}</span>`;
}
// kind: '' normal, 'size' con el peso encima de la portada, 'simple' solo portada y nombre
function tile(g, kind = '') {
  return `<article class="tile ${kind}">
      <a class="tile-link" href="${link(g)}">
        <div class="thumb">${art(g, kind !== 'wide')}${kind === 'size' ? `<span class="mb">${size(g)}</span>` : ''}<span data-saved="${g.id}" ${pref(g).favorite ? '' : 'hidden'}>${icon('star')}</span></div>
        <h3>${escape(g.title)}</h3>
        ${kind === 'simple' ? '' : `<div class="meta" data-stats="${g.id}">${cardStats(g, kind === 'wide')}</div>`}
      </a>
      <a href="#jugar/${g.gameId || g.id}" class="quick" aria-label="${tr`Jugar a ${escape(g.title)}`}" title="${tr`Jugar a ${escape(g.title)}`}">${icon('play')}</a>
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
      <button class="arrow" data-act="prev" aria-label="${tr`Anteriores`}" hidden>‹</button>
      <button class="arrow" data-act="next" aria-label="${tr`Siguientes`}" hidden>›</button></div>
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
  if (by === 'tendencia' || by === 'activos') {
    const field = by === 'activos' ? 'live' : 'visits';
    list.sort((a,b)=>(social.plays?.[b.id]?.[field]||0)-(social.plays?.[a.id]?.[field]||0));
  }
  if (by === 'nombre') list.sort((a, b) => a.title.localeCompare(b.title, idioma));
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
    <h1>${tr`Inicio`}</h1>
    <section id="friends-home" aria-label="${tr`Amigos`}"><h2>${tr`Amigos`}</h2><p role="status">${tr`Cargando amigos…`}</p></section>
    <section class="recs">
      <div class="shelf-head"><h2>${tr`Recomendadas para ti`}</h2></div>
      <div class="grid wide-grid">${picks.slice(0,12).map((g) => tile(g, 'wide')).join('')}</div>
    </section>
    ${shelf(tr`Continuar`, history, more('#biblioteca'), { cls: 'squares' })}
    <div id="personal-rows"></div>
    ${picks.length>12?`<section class="recs"><h2>${tr`Recomendadas para ti`}</h2><div class="grid wide-grid">${picks.slice(12).map(g=>tile(g,'wide')).join('')}</div></section>`:''}
  </div>`;
  const el = $('#friends-home');
  initialState.then(() => {
    if (!el.isConnected) return;
    counts();
    community.home(el);
    homeRows();
  });
  arrows();
}

function homeRows() {
  const rows = $('#personal-rows');
  if (!rows) return;
  const favorites = games.filter(g => pref(g).favorite);
  const followed = games.filter(follows);
  const playing = games.filter(g => social.plays?.[g.id]?.live).sort((a,b)=>social.plays[b.id].live-social.plays[a.id].live);
  rows.innerHTML = shelf(tr`Favoritas`,favorites,more('#biblioteca/favoritos'),{cls:'squares'})
    + shelf(tr`Más jugadas ahora`,playing,more('#descubrir'),{cls:'squares'})
    + shelf(tr`De creadores que sigues`,followed,more('#biblioteca/siguiendo'),{cls:'squares'});
  rows.hidden = !rows.children.length;
  arrows();
}
let subgenre='';
const deviceNames = { todos: tr`Todos`, pc: 'PC', movil: tr`Móvil` };
const saveNames = { todos: tr`Cualquiera`, guarda: tr`Se guarda sola` };
const sorts = { orden: tr`Sugeridos`, tendencia:tr`Visitas`, activos:tr`En línea`, nombre: tr`Nombre`, votos: tr`Más me gusta`, peso: tr`Menor tamaño`, nuevos: tr`Más nuevos` };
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
  return `<label class="pill sort">${tr`Orden:`} <select aria-label="${tr`Ordenar juegos`}">${Object.entries(sorts)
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
      plain([g.title, tr(g.genre), tr(g.subgenre), g.author].join(' ')).includes(plain(query))
    );
    main.innerHTML = `<div class="discover">
      <div class="discover-top"><h1>${tr`Resultados para “${escape(query)}”`}</h1>
      <div class="pills"><button class="pill" data-act="clear">${icon('back')}${tr`Cerrar búsqueda`}</button>${sortPill()}</div></div>
      <div class="subnav search-types"><a aria-current="page" href="#buscar/${encodeURIComponent(query)}">${tr`Juegos`}</a><a href="#personas/${encodeURIComponent(query.slice(0,26))}">${tr`Personas`}</a><a href="#comunidades/buscar/${encodeURIComponent(query.slice(0,40))}">${tr`Comunidades`}</a><a href="#mercado/buscar/${encodeURIComponent(query.slice(0,40))}">${tr`Mercado`}</a></div>
      ${list.length ? grid(sorted(list, sortBy), 'size') : empty('search', tr`Sin coincidencias`, tr`Prueba el nombre del juego, su género o su creador.`, `<button class="btn" data-act="clear">${tr`Ver los juegos`}</button>`)}
    </div>`;
    return;
  }
  if(!games.some(g=>g.genre===genre&&g.subgenre===subgenre))subgenre='';
  const list = games.filter((g) => (!genre || genre === g.genre) && (!subgenre||subgenre===g.subgenre) && fits(g));
  const genreOptions = { '': tr`Todos`, ...Object.fromEntries(tags.map((t) => [categories[t], tr(t)])) };
  const weightOptions = { 0: tr`cualquiera`, ...Object.fromEntries(weights().map((n) => [n, tr`hasta ${n} MB`])) };
  const active = [filters.device !== 'todos', !!filters.weight, filters.save !== 'todos', !!genre].filter(Boolean).length;
  const viewButton = `<button class="pill view" data-act="view">${view === 'filas' ? tr`Ver en rejilla` : tr`Ver en filas`}</button>`;
  const seeAll = (by) => `<button class="more" data-act="grid" data-sort="${by}">${tr`Ver todo`}</button>`;
  let body = '';
  if (!list.length)
    body = empty('search', tr`Sin juegos con estos filtros`, tr`Prueba con otro dispositivo, género o peso.`, `<button class="btn" data-act="reset">${tr`Quitar filtros`}</button>`);
  else if (view === 'rejilla') body = grid(sorted(list, sortBy), 'size');
  else {
    const visited = list.filter(g=>social.plays?.[g.id]?.visits);
    const activeNow = list.filter(g=>social.plays?.[g.id]?.live);
    const voted = list.filter(g=>likes(g).up);
    if (visited.length) body += shelf(tr`Que marcan tendencia`, sorted(visited,'tendencia'), seeAll('tendencia'), {hint:tr`Ordenadas por visitas registradas en Romevox`});
    body += shelf(tr`Prometedoras`, sorted(list,'nuevos'), seeAll('nuevos'), {hint:tr`Los lanzamientos más recientes`});
    body += shelf(tr`Más jugadas ahora`, sorted(activeNow,'activos'),seeAll('activos'),{hint:tr`Sesiones activas en este momento`});
    body += shelf(tr`Mejor valoradas`,sorted(voted,'votos'),seeAll('votos'),{hint:tr`Juegos con más votos a favor`});
    if (list.length > 4) body += shelf(tr`Más ligeras`, sorted(list,'peso'),seeAll('peso'),{hint:tr`Juegos de menor descarga`});
    if (!genre && tags.length > 1)
      for (const name of tags)
        body += shelf(tr(name), list.filter(g=>g.genre===name), more('#descubrir/'+categories[name], ' data-act="grid"'), {hint:tr`Juegos de ${tr(name)}`});
  }
  main.innerHTML = `<div class="discover">
    <div class="discover-top"><h1>${tr`Destacadas`}</h1>
      <div class="pills desk">
        ${pill(tr`Dispositivo`, 'device', {...deviceNames,todos:tr`Todos`}, filters.device).replace(tr`Dispositivo: `,'')}
        ${pill(tr`Género`, 'genre', {...genreOptions,'':tr`Género`}, slug).replace(tr`Género: `,'')}
        ${view === 'rejilla' ? sortPill() : ''}
        <details class="rp-other-filters"><summary aria-label="${tr`Más filtros y vista`}" title="${tr`Más filtros y vista`}">${icon('filter')}${filters.weight||filters.save!=='todos'?' •':''}</summary>
        <div>${pill(tr`Peso`, 'weight', weightOptions, filters.weight)}
        ${pill(tr`Partida`, 'save', { todos: tr`cualquiera`, guarda: tr`se guarda sola` }, filters.save)}
        ${viewButton}</div></details>
      </div>
      <div class="pills phone">
        <button class="pill on" data-act="sheet">${tr`Filtros${active ? ' (' + active + ')' : ''}`}</button>
        <button class="pill" data-act="sheet">${filters.device === 'todos' ? tr`Dispositivo` : deviceNames[filters.device]} ▾</button>
        <button class="pill" data-act="sheet">${tr(genre) || tr`Género`} ▾</button>
        <button class="pill" data-act="sheet">${filters.weight ? tr`Hasta ${filters.weight} MB` : tr`Peso`} ▾</button>
        ${view === 'rejilla' ? sortPill() : ''}${viewButton}
      </div>
    </div>
    ${proEnabled('genre')?'<div class="rp-genres"></div>':''}
    ${body}
    <button class="sheet-scrim" data-act="sheet" aria-label="${tr`Cerrar filtros`}" ${sheet ? '' : 'hidden'}></button>
    <div class="sheet" role="dialog" aria-label="${tr`Filtros`}" ${sheet ? '' : 'hidden'}>
      <span class="grip"></span>
      <strong>${tr`Filtros`}</strong>
      ${choices(tr`Dispositivo`, 'device', deviceNames, filters.device)}
      ${choices(tr`Género`, 'genre', genreOptions, slug)}
      ${choices(tr`Peso máximo`, 'weight', { 0: tr`Cualquiera`, ...Object.fromEntries(weights().map((n) => [n, n + ' MB'])) }, filters.weight)}
      ${choices(tr`Partida`, 'save', saveNames, filters.save)}
      <button class="go" data-act="sheet">${tr`Ver juegos`}</button>
    </div>
  </div>`;
  genreTools($('.rp-genres'),games,{slug,genres:categories,sortBy,active:subgenre,search:(next,sub,order)=>{
    view='rejilla';sortBy=order;subgenre=sub;
    const destination='#descubrir'+(next?'/'+next:'');
    if(location.hash===destination)discover(next);else location.hash=destination;
  }});
  document.body.classList.toggle('sheet-open', sheet);
  arrows();
}
function empty(ic, title, body, button = '') {
  return `<div class="empty">${icon(ic)}<h2>${title}</h2><p>${body}</p>${button}</div>`;
}
function followButton(g) {
  return `<button class="btn follow-btn" data-act="follow" data-game="${g.id}" aria-pressed="${follows(g)}">${follows(g) ? tr`${icon('check')}Siguiendo` : tr`Seguir`}</button>`;
}
// El juego puede ser de una comunidad o de una persona
const groupOf = (g) => publisher(g) || (g.creator === 'rocket-meteor' && social.rocketMeteor) || null;
const seats = new Map();
function creatorButton(g) {
  // Sin el estado todavia no se sabe si es un grupo
  if (!social.publisherClubs) return '';
  const group = groupOf(g);
  if (!group) return followButton(g);
  const seat = seats.get(token + group.id);
  if (['owner', 'mod', 'member'].includes(seat?.role))
    return `<a class="btn follow-btn" href="${groupUrl(group)}">${icon('check')}${tr`Unido`}</a>`;
  if (seat?.role === 'request') return `<a class="btn follow-btn" href="${groupUrl(group)}">${tr`Solicitud enviada`}</a>`;
  if (seat?.paused || seat?.role === 'banned') return '';
  return `<button class="btn follow-btn" data-act="join-group" data-game="${g.id}" ${seat || !logged() ? '' : 'data-wait'}>${seat?.private ? tr`Solicitar acceso` : tr`Unirse`}</button>`;
}
// Preguntar al servidor si ya soy miembro del grupo que publica el juego
async function loadSeat(g) {
  const group = groupOf(g), session = token;
  if (!group) return;
  try {
    const { list = [] } = await request('social', { op: 'clubs', game: g.id }, session);
    if (session !== token) return;
    seats.set(session + group.id, list.find((c) => c.id === group.id) || {});
  } catch {
    if (!seats.has(session + group.id)) seats.set(session + group.id, {});
  }
  if (current === g && $('[data-follow]')) $('[data-follow]').innerHTML = creatorButton(g);
}
function joinGroup(g) {
  const group = groupOf(g);
  if (!logged()) return login();
  if (!social.profile?.handle) return void (location.hash = groupUrl(group));
  perform(async () => {
    await request('social', { op: 'join', id: group.id }, token);
    await loadSeat(g);
    toast(seats.get(token + group.id)?.role === 'request' ? tr`Solicitud de acceso enviada` : tr`Ya eres miembro de la comunidad`);
  });
}
function linkOfficialGroup() {
  for(const a of document.querySelectorAll('[data-publisher]')){
    const g=games.find(g=>g.id===a.dataset.publisher);
    if(!g) continue;
    a.href=origin(g);
    a.querySelector('[data-author-name]').innerHTML=publisherName(g);
  }
  const group=social.rocketMeteor;
  if(!/^[a-f0-9]{20}$/.test(group?.id))return;
  for(const a of document.querySelectorAll('[data-rocket-link]')){
    a.href='#comunidad/'+(group.clubId || group.id);
    const name=a.querySelector('[data-author-name]');
    if(name) name.innerHTML=markedName('@Rocket Meteor',group,true);
  }
}
function author(g) {
  return `<div class="author"><a href="${origin(g)}">${authorImg}<strong>${publisherName(g)}</strong></a>${followButton(g)}</div>`;
}
function creator(g) {
  const list = games.filter((x) => x.creator === g.creator);
  main.innerHTML = `<div class="creator-line">${authorImg}<h1>${escape(g.author)}</h1>
    ${g.creator==='rocket-meteor' && social.rocketMeteor?`<a class="btn" data-rocket-link href="#comunidad/${social.rocketMeteor.clubId || social.rocketMeteor.id}">${tr`Ver comunidad`}</a>`:''}
    <span data-follow>${creatorButton(g)}</span></div>
    <section class="plain"><h2>${tr`Juegos publicados`}</h2>${grid(list)}</section>`;
}
const libraryTabs = {
  recientes: tr`Recientes`,
  favoritos: tr`Favoritos`,
  avisos: tr`Avisos`,
  siguiendo: tr`Siguiendo`,
  insignias: tr`Insignias`,
};
const libLink = (k) => '#biblioteca' + (k === 'recientes' ? '' : '/' + k);
function tabs(items, key, url, cls = '') {
  return `<nav class="tabs ${cls}" aria-label="${tr`Secciones`}" style="--tabs:${Object.keys(items).length}">${Object.entries(items)
    .map(([id, title]) => `<a href="${url(id)}" ${id === key ? 'aria-current="page"' : ''}>${title}</a>`)
    .join('')}</nav>`;
}
function library(key) {
  if (!Object.hasOwn(libraryTabs, key)) key = 'recientes';
  const toGames = `<a class="btn" href="#descubrir">${tr`Descubrir juegos`}</a>`;
  const gate = {
    favoritos: [
      'favorite',
      tr`Guarda tus favoritos`,
      tr`Inicia sesión para guardar juegos y encontrarlos en otros dispositivos.`,
    ],
    avisos: [
      'bell',
      tr`Avisos de juegos`,
      tr`Entra con Discord para elegir qué actualizaciones y eventos quieres recibir por privado.`,
    ],
    siguiendo: [
      'group',
      tr`Sigue a tus creadores`,
      tr`Entra con Discord para recibir un aviso cuando publiquen un juego nuevo.`,
    ],
  };
  function body() {
    if (key === 'insignias') return badges(games);
    if (key === 'recientes')
      return recent().length
        ? grid([...new Set(recent())])
        : empty(
            'recent',
            tr`Aún no has jugado`,
            tr`Aquí encontrarás los últimos juegos que abras en este dispositivo.`,
            toGames
          );
    if (social.offline)
      return empty(
        'info',
        tr`Sin conexión`,
        tr`La comunidad no está disponible en este momento.`,
        `<button class="btn" data-act="reload">${tr`Reintentar`}</button>`
      );
    if (key==='avisos' && social.provider!=='discord') {
      const enabled=games.filter(g=>localAlert(g));
      if(!enabled.length)return empty('bell',tr`Sin avisos activos`,tr`Pulsa Notificar en un juego para recibir sus novedades en la campana de este navegador.`,toGames);
      return `<p>${tr`Juegos con avisos en este navegador`}</p>${enabled.map(g=>`<div class="author"><a href="${link(g)}"><div class="mini-cover">${art(g,true)}</div>${escape(g.title)}</a><button class="btn" data-act="local-alerts" data-game="${g.id}">${tr`Silenciar`}</button></div>`).join('')}`;
    }
    if (!logged()) return empty(...gate[key], loginButton);
    if (key === 'siguiendo') {
      const authors = games.filter(
        (g, i) => follows(g) && games.findIndex((x) => x.creator === g.creator) === i
      );
      return authors.length
        ? `${social.provider==='discord'?`<p>${tr`Recibirás un mensaje en Discord cuando estos creadores publiquen un juego nuevo.`}</p>`:''}${authors.map(author).join('')}`
        : empty(
            'group',
            tr`Todavía no sigues a nadie`,
            tr`Pulsa Seguir junto al creador de un juego para enterarte de sus próximos lanzamientos.`,
            toGames
          );
    }
    if (key === 'avisos') {
      const list = games.filter((g) => pref(g).alerts);
      return list.length
        ? `<p>${tr`Rocket Meteor te avisará por Discord de las actualizaciones y eventos de estos juegos.`}</p>${list
            .map(
              (g) => `<div class="author">
       <a href="${link(g)}"><div class="mini-cover">${art(g, true)}</div>${escape(g.title)}</a>
       <button class="btn" data-act="alerts" data-game="${g.id}">${tr`Silenciar`}</button></div>`
            )
            .join('')}`
        : empty(
            'bell',
            tr`Sin avisos activos`,
            tr`Activa la campana de un juego para recibir sus novedades por Discord.`,
            toGames
          );
    }
    const list = games.filter((g) => pref(g).favorite);
    return list.length
      ? grid(list)
      : empty(
          'favorite',
          tr`Aún no tienes favoritos`,
          tr`Marca la estrella en la página de un juego para guardarlo aquí.`,
          toGames
        );
  }
  main.innerHTML = `<h1>${tr`Mis juegos`}</h1>${tabs(libraryTabs, key, libLink)}<section class="library">${body()}</section>`;
  const active = $('.tabs a[aria-current]');
  if (active) active.parentElement.scrollLeft = active.offsetLeft - active.parentElement.offsetLeft - 18;
}
// Each game persists its best finished score on this device.
function badges(list) {
  const entries = list.flatMap((g) =>
    (g.badges || []).map(({ score, title }, i) => ({ g, score, title, i, best: best(g) }))
  );
  if (!entries.length)
    return empty('medal', tr`Todavía no hay insignias`, tr`Los juegos que den insignias aparecerán aquí.`, `<a class="btn" href="#descubrir">${tr`Descubrir juegos`}</a>`);
  const won = entries.filter((x) => x.best >= x.score).length;
  return `<div class="badge-title"><h2>${tr`Insignias`}</h2><strong>${tr`${won} de ${entries.length}`}</strong></div>
    <p>${tr`Alcanza los objetivos en una sola partida. Los récords y las insignias se guardan en este dispositivo.`}</p>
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
      <div><h3>${title}</h3><small>${tr`${list.length > 1 ? g.title + ' · ' : ''}${num(score)} puntos`}</small>
      <progress max="${score}" value="${Math.min(best, score)}" aria-label="${title}"></progress>
      <small>${best >= score ? tr`Conseguida` : tr`${num(best)} de ${num(score)}`}</small></div></${list.length > 1 ? 'a' : 'div'}>`
      )
      .join('')}</div>`;
}
function localAlert(g) {
  try { return Number(localStorage.getItem('rome.alert.'+(social.profile?.id||'guest')+'.'+g.id))||0; }
  catch {return 0;}
}
function actions(g) {
  const share = `<button class="ghost share-btn" data-act="share" aria-label="${tr`Compartir juego`}" title="${tr`Compartir`}">${icon('share')}</button>`;
  if (social.offline)
    return `<div class="ghosts">${share}</div><div class="unavailable">${tr`Sin conexión con la comunidad.`} <button data-act="reload">${tr`Reintentar`}</button></div>`;
  const { up, down, favorites } = likes(g),
    total = up + down,
    s = pref(g);
  const local = social.provider!=='discord';
  const alerts = local?!!localAlert(g):!!s.alerts;
  return `<div class="ghosts">
    <button class="ghost" data-act="favorite" aria-pressed="${!!s.favorite}" title="${s.favorite ? tr`Quitar de favoritos` : tr`Guardar en favoritos`}">${icon('favorite')}<span class="count" title="${tr`${num(favorites)} favoritos`}">${num(favorites)}</span><span class="label">${s.favorite ? tr`En favoritos` : tr`Favorito`}</span></button>
    <button class="ghost" data-act="${local?'local-alerts':'alerts'}" aria-pressed="${alerts}" title="${local?tr`Avisos en este navegador`:tr`Avisos en Discord`}">${icon('bell')}${alerts?tr`Notificando`:tr`Notificar`}</button>
  </div>
  <div class="votes">
    <button class="ghost" data-act="up" aria-label="${tr`Me gusta`}" aria-pressed="${s.vote === 1}">${icon('up')}<span class="count">${num(up)}</span></button>
    <div class="ratio" title="${total ? tr`${num(total)} votos` : tr`Todavía no hay votos`}">
      <div class="bar"><i style="width:${total ? (100 * up) / total : 0}%"></i></div>
      <span>${total ? rate(g).replace(' %','%') : tr`Sin votos`}</span>
    </div>
    <button class="ghost" data-act="down" aria-label="${tr`No me gusta`}" aria-pressed="${s.vote === -1}">${icon('down')}<span class="count">${num(down)}</span></button>
  </div>${share}`;
}
function facts(g) {
  const activity=social.plays?.[g.id];
  const rows = [
    [tr`Activos`,activity?num(activity.live):'—'],
    [tr`Visitas`,activity?num(activity.visits):'—'],
    [tr`Favoritos`,num(likes(g).favorites)],
    [tr`Chat de voz`,g.voice===true?tr`Compatible`:tr`No compatible`],
    [tr`Creado`,date(g.created)],
    [tr`Actualizado`,date(g.updated)],
    [tr`Tamaño del servidor`,num(activity?.maxPlayers ?? 5)],
    [tr`Género`,`<a href="#descubrir/${categories[g.genre]}">${escape(tr(g.genre))}</a>`],
    [tr`Subgénero`,escape(tr(g.subgenre))],
  ];
  return rows.map(([name,value])=>`<div><dt>${name}</dt><dd>${value}</dd></div>`).join('');
}
function updateFacts(g){
  $('#facts').innerHTML=facts(g);

}
const panels = { info: tr`Info.`, tienda: tr`Tienda`, servidores: tr`Servidores` };
function gameShop(g){
  const rewards = [...items,...(social.creatorItems||[])].filter(i=>i.game===g.id);
  return `<h2 class="rp-reward-title">${tr`Artículos del juego`}</h2><div class="reward-shelf">${rewards.map(i=>
    `<a href="#mercado/${encodeURIComponent(i.sku)}">
      <span>${/^ugc[a-f0-9]{20}$/.test(i.sku)?`<canvas data-piece-sku="${i.sku}" width="212" height="212"></canvas>`:character(equip(baseLook,i),false,i.slot)}</span>
      <strong title="${escape(i.name)}">${escape(i.name)}</strong><small>${social.profile?.owned?.includes(i.sku)?tr`En tu inventario`:tr`Premio del juego`}</small>
      <b>${tr`Ver artículo`}</b></a>`).join('')||`<p>${tr`No hay artículos disponibles.`}</p>`}</div>`;
}
function detailPanel(g, key) {
  const official = g.creator === 'rocket-meteor';
  const roblox = robloxGameUrl(g.robloxUrl);
  const originalUrl = originals.get(g.id)?.robloxUrl;
  const socialUrl = roblox && roblox === robloxGameUrl(originalUrl) ? originalUrl : roblox;
  if (!Object.hasOwn(panels,key)) key='info';
  const content = {
    info: () => `<h2 class="desc-title">${tr`Descripción`}</h2><p class="game-copy">${escape(g.description)}</p>
      <p><strong>${tr`Versión ${g.version}`}</strong> ${escape(g.notes||'')}</p>
      <dl id="facts" class="facts">${facts(g)}</dl>
      <div class="game-report"><a href="#reportar/game/${g.id}">${tr`Denunciar abuso`}</a></div>
      ${g.badges?.length?badges([g]):''}
      ${official || roblox ? `<h2>${tr`Enlaces sociales`}</h2><div class="game-networks">
        ${official ? `<a class="game-social" href="https://discord.gg/SgjguUvTwE" target="_blank" rel="noopener noreferrer">
          ${imagen('../img/discord.svg', { ancho: '40px', mas: 'width="40" height="40"' })}${tr`Únete al Discord de Rocket Meteor`}</a>` : ''}
        ${roblox ? `<a class="game-social" href="${escape(socialUrl)}" target="_blank" rel="noopener noreferrer external"
          aria-label="${tr`Jugar en Roblox (se abre en otra pestaña)`}"><span class="network-game">${icon('play')}</span>${tr`Jugar en Roblox ${icon('external')}`}</a>` : ''}
      </div>` : ''}`,
    tienda: () => gameShop(g),
    servidores: () => '<div class="servers rp-servers"></div>',
  };
  $('#panel').innerHTML = `${tabs(panels, key, id=>link(g)+(id==='info'?'':'/'+id),'panel-tabs')}
    <div class="about">${content[key]()}</div>`;
  const rest = main.querySelector('.more-games');
  if(rest)rest.hidden=key!=='info';
  if(key==='tienda')paintItems($('#panel'));
  if(key==='servidores')rooms($('.rp-servers'),g,{get,toast,dialog,login});
}
// Los permisos y la ficha pública proceden del servidor. La descarga y el ID
// conservan siempre los datos del catálogo publicado.
const originals = new Map();
const canEdit = (g) => logged() && social.plays?.[g.id]?.canManage === true;
// Los juegos publicados desde Studio no están en catalog.json: llegan con el estado
function sumarPublicados() {
  const list = Array.isArray(social.studioGames) ? social.studioGames : [];
  if (social.offline || !originals.size) return false;
  const firma = () => games.filter((g) => g.studio).map((g) => g.id + g.version).join();
  const antes = firma();
  const suyos = list.filter((g) => typeof g.id === 'string' && !originals.get(g.id)?.fijo);
  games = games.filter((g) => !g.studio).concat(suyos.map((g) => ({ ...g, cover: g.cover || g.icon || './auth-wall.webp' })));
  for (const g of games) if (g.studio) originals.set(g.id, { ...g });
  if (current?.studio) current = find(current.id) || current;
  return firma() !== antes;
}
function applyListings() {
  let changed = sumarPublicados();
  for (const g of games) {
    const base = originals.get(g.id);
    const state = social.plays?.[g.id];
    if (!base || !state) continue;
    if (Number.isSafeInteger(state.gameId) && state.gameId > 0) g.gameId = state.gameId;
    const listing = state.listing || {};
    const photos = Array.isArray(listing.covers)
      ? listing.covers.slice(0, 5).map((url) => mediaUrl(url, g.id)).filter((url) => /\.(png|webp)$/.test(url))
      : [];
    const next = {
      title: typeof listing.title === 'string' && listing.title || base.title,
      description: typeof listing.description === 'string' && tr(listing.description) || base.description,
      robloxUrl: robloxGameUrl(Object.hasOwn(listing, 'robloxUrl') ? listing.robloxUrl : base.robloxUrl),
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
    <summary aria-label="${tr`Opciones del creador`}" title="${tr`Opciones del creador`}"><svg viewBox="0 0 24 24" fill="currentColor" width="24" height="24" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></summary>
    <div><a href="${path}ficha">${icon('settings')}${tr`Configurar juego`}</a>
    <a href="${path}miniaturas">${icon('inventory')}${tr`Miniaturas de artículos`}</a>
    <a href="${path}estadisticas"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 4v16h16M9 15v-4m5 4V5m5 10V9"/></svg>${tr`Estadísticas`}</a></div>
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
  main.innerHTML = `<div class="loading">${tr`Abriendo el panel del creador…`}</div>`;
  await initialState;
  if (id !== routeId) return;
  if (!g || !canEdit(g)) {
    main.innerHTML = `<section class="blank-state"><h1>${tr`Panel del creador`}</h1><p>${logged() ? tr`Solo el equipo autorizado puede gestionar este juego.` : tr`Entra con la cuenta que gestiona este juego.`}</p><a class="btn" href="${g ? link(g) : '#descubrir'}">${tr`Volver`}</a></section>`;
    return;
  }
  try {
    const { creator } = await import('./creator.js?v=26');
    if (id !== routeId || !canEdit(g)) return;
    const tokenAtOpen = token;
    creator(main, {
      game: g, original: originals.get(g.id), tab, token, catalog: social.creatorItems || [],
      listing: social.plays[g.id].listing || { revision: 0 }, back: link(g), toast,
      reload: async () => {
        if (token !== tokenAtOpen) throw Error('Sesión cambiada');
        await loadState();
        if (!canEdit(g)) throw Error('Sin acceso');
        return social.plays[g.id].listing;
      },
    });
  } catch {
    if (id === routeId) main.innerHTML = `<p>${tr`No se pudo cargar el panel.`}</p><a href="${link(g)}">${tr`Volver al juego`}</a>`;
  }
}
function details(g, key) {
  if(localAlert(g) && localAlert(g)<g.version) {
    try {localStorage.setItem('rome.alert.'+(social.profile?.id||'guest')+'.'+g.id,String(g.version));} catch {}
    counts();
  }
  const score = best(g);
  const turn = g.orientation === 'any' ? tr`Gira solo` : screens[g.orientation];
  const others = games
    .filter((o) => o !== g)
    .sort((a, b) => (b.genre === g.genre) - (a.genre === g.genre));
  main.innerHTML = `<div class="game">
    <section class="game-top">
      ${gallery(g)}
      <div class="game-side">
        <div class="game-heading"><h1>${escape(g.title)}</h1>${gameMenu(g)}</div>
        <div class="by">${tr`De <a href="${origin(g)}" data-publisher="${g.id}"><span data-author-name>${publisherName(g)}</span></a>`}<span data-follow>${creatorButton(g)}</span></div>
        <div class="tags">${devices(g)} ${turn?' · '+turn:''} · ${size(g)}</div>
        <div class="rp-game-time"></div>
        ${score?`<div class="record">${tr`${icon('trophy')}${num(score)} pts`}</div>`:''}
        <div class="launch-pair">
          <a class="play-btn" href="#jugar/${g.gameId || g.id}" aria-label="${tr`Jugar a ${escape(g.title)}`}" title="${tr`Jugar`}">${icon('play')}</a>
          <button data-act="play-options" aria-label="${tr`Opciones para jugar`}" title="${tr`Opciones para jugar`}">${icon(proEnabled('servers')?'dice':'build')}</button>
        </div>
        <div id="social">${actions(g)}</div>
      </div>
    </section>
    <div id="panel"></div>
    ${others.length ? `<section class="more-games"><h2>${tr`Las personas también se unen a`}</h2>${grid(others)}</section>` : ''}
  </div>
  <div class="playbar">
    <div><strong>${escape(g.title)}</strong><span>${tr`${size(g)} · se guarda solo`}</span></div>
    <a class="play-btn" href="#jugar/${g.gameId || g.id}">${icon('play')}${tr`Jugar`}</a>
  </div>`;
  linkOfficialGroup();
  playtime($('.rp-game-time'),games,social.profile,g,social.plays);
  detailPanel(g, key);
}
const noticeButton = $('#notice-toggle');
const notices = $('#notices');
function showNotices(open) {
  notices.hidden = !open;
  noticeButton.setAttribute('aria-expanded', String(open));
}
document.addEventListener('click', (event) => {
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
  const prefs = inboxSettings(me);
  const invitations = me?.requests || 0;
  const unread = me?.unread || 0;
  const count = (el, value) => {
    el.hidden = !value;
    el.textContent = value > 99 ? '99+' : value;
  };
  count($('#requests'), invitations);
  count($('#notices .count-dot'), invitations);
  const updates = games.filter(g=>localAlert(g)>0 && localAlert(g)<g.version);
  const total = (prefs.trades?me?.gifts||0:0) + updates.length + (prefs.friends ? invitations : 0)
    + (prefs.messages ? unread : 0) + (prefs.trades ? me?.offers || 0 : 0);
  count($('#notice-toggle .count-dot'), total);
  noticeButton.setAttribute('aria-label',total ? tr`Notificaciones (${total})` : tr`Notificaciones`);
  $('#notice-feed').innerHTML = [
    ...updates.map(g=>`<a href="${link(g)}">${icon('bell')}${tr`Nueva versión de ${escape(g.title)}`}</a>`),
    prefs.friends && invitations ? `<a href="#amigos/received">${icon('group')}${tr`Solicitudes pendientes (${invitations})`}</a>` : '',
    prefs.messages && unread ? `<a href="#mensajes">${icon('message')}${tr`Mensajes sin leer (${unread})`}</a>` : '',
    prefs.trades && me?.gifts ? `<a href="#regalos">${icon('gift')}${tr`Regalos por abrir (${me.gifts})`}</a>` : '',
    prefs.trades && me?.offers ? `<a href="#intercambio">${icon('share')}${tr`Ofertas recibidas (${me.offers})`}</a>` : ''
  ].join('') || `<p>${tr`Estás al día`}</p>`;
  $('#reports-link').hidden = !me?.handle;
  let panel = $('#admin-link');
  if (!panel && social.staffLevel > 0) {
    // El botón no existe para los demás. Quien entre a mano tampoco pasa: lo decide el servidor
    panel = Object.assign(document.createElement('a'), { id: 'admin-link', href: '#admin' });
    panel.innerHTML = `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2 4 5v6c0 5.5 3.4 9.4 8 11 4.6-1.6 8-5.5 8-11V5Zm-3.5 10 2.5 2.5 4.5-5"/></svg>${tr`Admin`}`;
    $('#sidebar > nav').append(panel);
  }
  if (panel && !(social.staffLevel > 0)) panel.remove();
  community.dock?.();
  document.querySelectorAll('[data-unread]').forEach((el) => count(el, unread));
  const balance = $('#header-stars');
  balance.hidden = !Number.isSafeInteger(me?.stars);
  balance.querySelector('b').textContent = balance.hidden ? '' : num(me.stars);
  balance.setAttribute('aria-label', balance.hidden ? 'Stars' : tr`${num(me.stars)} ${me.stars===1?tr`Star disponible`:tr`Stars disponibles`}. Ver mi saldo`);
}
// Al recuperar la conexión solo se sustituye una vista pendiente de contactos.
async function retryFriends(manual = false) {
  const retry = main.querySelector('[data-retry-friends]');
  if (!token || document.hidden || stop || (!manual && modal.open)) return;
  if (!retry && !social.offline) return;
  if (retry?.disabled) return;
  if (Math.max(social.retryAt || 0, Number(retry?.dataset.after || 0)) > Date.now()) {
    if (manual) toast(tr`Espera un minuto antes de reintentar.`);
    return;
  }
  const session = token, view = routeId;
  if (retry) retry.disabled = true;
  try {
    if (social.offline || !social.profile) {
      initialState = loadState();
      await initialState;
    }
    if (view !== routeId || token !== session || !retry?.isConnected || stop) return;
    const row = $('#friends-home');
    if (row) await community.home(row);
    else await route();
  } finally {
    if (retry?.isConnected) retry.disabled = false;
  }
}
main.addEventListener('click', e => {
  if (e.target.closest('[data-retry-friends]')) void retryFriends(true);
});
window.addEventListener('online', () => retryFriends());
document.addEventListener('visibilitychange', () => retryFriends());
async function updateCounts(){
  if (main.querySelector('[data-retry-friends]') || (social.offline && token && !social.profile))
    return retryFriends();
  const me=social.profile;
  if(document.hidden||!me?.handle||!token)return;
  const row = $('#friends-home');
  if (row) void community.home(row);
  else void $('.page-amigos')?.refreshContacts?.();
  try{
    const state=await request('social',{op:'status'},token);
    if(me===social.profile){
     if(!modal.open&&!stop&&inboxSettings(me).trades&&proEnabled('trades')){
       if(state.offers>me.offers)toast(tr`Tienes una oferta nueva en Intercambio.`);
       else if(state.gifts>me.gifts)toast(tr`Un amigo te mandó un regalo.`);
     }
     Object.assign(me,state);counts();
     // Una sancion o un aviso nuevo no interrumpe la partida: sale al volver
     if(!stop&&(state.sanctionId!==(social.sanction?.id||'')||state.care!==(social.care?.id||'')))await loadState();
     if(state.starStats)updateStars(main,me);
   }
  }catch{}
}
setInterval(updateCounts,30000);
setInterval(async()=>{
  if(document.hidden||!proEnabled('live')||!$('[data-stats],#facts'))return;
  const before=revision;
  try {
    const {stats,plays}=await request('state',null,token);
    if(before!==revision||!stats||!plays)return;
    Object.assign(social,{stats,plays});
    for(const el of document.querySelectorAll('[data-stats]')){
      const game=find(el.dataset.stats);
      if(game)el.innerHTML=cardStats(game,!!el.closest('.wide'));
    }
    if(current&&$('#facts')){
      updateFacts(current);
    }
    if(current&&$('#social')&&!$('#social').contains(document.activeElement))$('#social').innerHTML=actions(current);
  }catch{} // Mantener la última lectura al perder la conexión.
},45000);
function refresh() {
  linkOfficialGroup();
  syncGameMenu();
  if(current && $('.rp-game-time'))playtime($('.rp-game-time'),games,social.profile,current,social.plays);
  const display = logged() ? markedName(social.profile?.handle || social.name, social.profile) : token && social.offline ? tr`Sin conexión` : tr`Invitado`;
  account.innerHTML = logged()
    ? `<span class="avatar">${face()}</span>`
    : icon('user') + `<span>${tr`Entrar`}</span>`;
  counts();
  account.setAttribute('aria-label', logged() ? social.name : tr`Iniciar sesión o crear cuenta`);
  account.title = logged() ? social.name : '';
  account.classList.toggle('signed-in', logged());
  $('#start-registration').hidden=logged();
  $('.identity strong').innerHTML = display;
  $('.side-name small').textContent = social.profile?.handle ? '@'+social.profile.handle : logged() ? tr`Mi cuenta` : token && social.offline ? tr`Reconectando…` : tr`Iniciar sesión`;
  homeRows();
  document.querySelectorAll('[data-face]').forEach((el) => (el.innerHTML = face()));
  document
    .querySelectorAll('[data-stats]')
    .forEach((el) => (el.innerHTML = cardStats(find(el.dataset.stats), !!el.closest('.wide'))));
  document
    .querySelectorAll('[data-saved]')
    .forEach((el) => (el.hidden = !pref(find(el.dataset.saved)).favorite));
  if ($('#social') && current) {
    $('#social').innerHTML = actions(current);
    if($('#facts')){
      updateFacts(current);
    }
    else if($('.game #panel'))detailPanel(current, location.hash.split('/')[2]);
  }
  if ($('[data-follow]') && current) $('[data-follow]').innerHTML = creatorButton(current);
  if (location.hash.startsWith('#biblioteca') && !search.value && games.length)
    library(location.hash.split('/')[1]);
  // La fila de Más me gusta depende de los votos que llegan de la comunidad
  if (location.hash.startsWith('#descubrir') && !search.value && games.length && !sheet)
    discover(location.hash.split('/')[1]);
}
const guardarIdioma = (value) => request('set', { field: 'lang', value }, token).catch(() => {});
document.addEventListener('change', async (event) => {
  const el = event.target;
  if (!el.matches('[data-idioma]') || el.value === idioma) return;
  if ((stop || sePierde()) && !confirm(tr`La página se vuelve a cargar: se cierra el juego y se borran las contraseñas y los archivos que elegiste. ¿Cambiar de idioma?`)) {
    el.value = idioma;
    return;
  }
  if (token) await guardarIdioma(el.value);
  cambiarIdioma(el.value);
});
async function loadState() {
  const v = ++revision, session = token;
  try {
    const protectAvatar = avatarState(session);
    const data = await readAccount('state', session, () => v === revision && token === session);
    if (v !== revision) return;
    protectAvatar(data.profile);
    social = data;
    if (session) idiomaDeLaCuenta(data.lang, guardarIdioma);
    // El nombre y la pista de un premio vienen escritos por el juego
    for (const i of data.creatorItems || []) Object.assign(i, { name: trApi(i.name), hint: trApi(i.hint) });
    registerThumbnails(data.creatorItems);
    if (applyListings()) {
      const [page, , tab] = location.hash.slice(1).split('/');
      if (page === 'juego' && current && $('#panel')) {
        document.title = current.title + ' · Romevox';
        $('.head-title').textContent = current.title;
        details(current, tab);
      } else if ($('#friends-home')) home();
      else if (page === 'creador' && current) creator(current);
    }
  } catch (error) {
    if (v !== revision) return;
    if (error.status === 401) {
      clearSession();
      await loadState();
      if (!stop && games.length) void route();
      return;
    }
    // Un corte no cierra la sesión ni borra el perfil de esta cuenta.
    social = { ...social, offline: true, retryAt: error.status === 429 ? Date.now() + 60000 : 0 };
  }
  refresh();
  void sancion().then(cuidado);
  if (current && /^#(juego|creador)\//.test(location.hash)) void loadSeat(current);
}
let avisada = '';
const suspendida = () => ['suspension', 'ban'].includes(social.sanction?.kind);
async function sancion() {
  const s = social.sanction;
  const nueva = s ? token + s.id + s.appeal?.status : '';
  if (nueva === avisada) return;
  const antes = avisada;
  avisada = nueva;
  if (suspendida() || (antes && $('.sancion:not(dialog *)'))) return route();
  if (s) return mostrarSancion(s);
}
async function mostrarSancion(s) {
  const { avisar } = await import('./sancion.js?v=22');
  avisar(s, { token, alCambiar: loadState });
}
let cuidada = '';
async function cuidado() {
  const nota = social.care;
  if (!nota || nota.id === cuidada || stop || suspendida() || $('dialog.sancion-caja')) return;
  cuidada = nota.id;
  const { cuidar } = await import('./sancion.js?v=22');
  cuidar(nota, { token, alVer: () => social.care?.id === nota.id && (social.care = null) });
}
// Quien intenta escribir con el chat suspendido vuelve a ver por que, y puede apelar
document.addEventListener('rome-sin-chat', async () => {
  if ($('dialog.sancion-caja')) return;
  const r = await request('sancion', { op: 'mine' }, token).catch(() => null);
  if (r?.sanction) mostrarSancion(r.sanction);
});
function detachAccount() {
  revision++;
  social = {};
  community.dock?.();
  if (!stop) {
    routeId++;
    main.replaceChildren();
  }
}
function clearSession() {
  accountsMenu.forget();
  dropSession(token);
  token = '';
  detachAccount();
}
const get=()=>({token,social,games});
const enter=async (value,remember)=>{
  accountsMenu.remember();
  if(token && token!==value) {
    const previous = token;
    await flushAvatar(previous);
    if(token!==previous)return;
    detachAccount();
  }
  token=value;
  saveSession(token,remember);
  modal.close();
  initialState=loadState();
  await initialState;
  if(token!==value)return;
  if(!stop)await route();
  if(logged())toast(tr`Sesión iniciada`);
};
const login=access({modal,dialog,get,toast,enter});
const accountsMenu=accountMenu({get,login,enter,toast});
window.addEventListener('rome:closeOthers',()=>accountsMenu.clearOthers());
fitNames();
const community=socialPages({main,get,login,toast,reload:loadState,refresh,escape,route});
function graphics() {
  const details = {
    auto: appleTouch ? tr`Empieza con WebGL 2. Si confirmas la imagen de WebGPU, compara los FPS de tus partidas.` : tr`Elige según la compatibilidad y los FPS de tus partidas en este dispositivo.`,
    webgpu: appleTouch ? tr`Disponible para una sola partida desde Opciones para jugar.` : tr`Prefiere WebGPU en los juegos compatibles. Si no arranca, puedes elegir WebGL 2.`,
    webgl2: tr`Inicia con WebGL 2 incluso si el dispositivo admite WebGPU.`,
  };
  dialog(tr`API gráfica`, `<p>${tr`Elige cómo se abrirán los juegos en este navegador.`}</p>
    <div class="graphics-options">${Object.entries(modes).map(([id, label]) =>
      `<button data-act="graphics-save" data-field="${id}" ${appleTouch && id==='webgpu' ? 'disabled' : ''} aria-pressed="${preference() === id}">
        <strong>${label}</strong><span>${details[id]}</span></button>`).join('')}</div>
    ${navigator.gpu ? '' : `<p>${tr`Este navegador no ofrece WebGPU en esta sesión.`}</p>`}`);
}

// Lo que cambia según la IA que esté puesta en el servidor: nunca decimos algo que no pase
function vigilancia() {
  const ia = {
    propia: tr` Un programa nuestro, en nuestro propio servidor, lee los mensajes y textos y avisa al equipo si ve algo peligroso.`,
    externa: tr` Un programa de otra empresa, Anthropic, lee los mensajes, los textos y los nombres que eliges, mira las capturas que mandas por el chat, y avisa al equipo si ve algo peligroso. No le decimos de qué cuenta es cada cosa. No los usa para entrenar y los borra en 30 días como máximo, salvo lo que sus sistemas marquen como peligroso, que puede guardar hasta 2 años, o lo que le exija la ley.`,
  }[social.ia] || '';
  const actua = !ia ? '' : social.iaActs
    ? `<p>${tr`<b>Qué puede hacer la IA.</b> Si ve algo peligroso, revisa los últimos mensajes de esa conversación. Puede avisar a la otra persona, poner una advertencia o quitar el chat por un tiempo. Solo en casos muy graves, como acosar a menores, puede suspender una cuenta, y nunca más de 24 horas. No puede borrar nada ni banear para siempre. Si crees que se equivocó, puedes apelar, y si no te da la razón decide una persona.`}</p>`
    : `<p>${tr`<b>Qué puede hacer la IA.</b> Solo avisa al equipo. No castiga a nadie: decide siempre una persona.`}</p>`;
  return `<p>${tr`<b>Quién puede leer tus mensajes.</b> Un filtro automático tapa las palabrotas en el chat, los muros, los perfiles y los juegos.${ia} Si alguien denuncia un mensaje${ia ? tr` o el programa avisa` : ''}, una persona del equipo de Romevox puede ver ese mensaje y hasta tres de antes y tres de después. Cada vez que lo hace queda apuntado. ${ia ? tr`El aviso guarda una copia de ese texto y se borra 90 días después de cerrarse.` : ''}`}</p>
    ${actua}
    <p>${tr`Si incumples las normas, guardamos la sanción, su motivo y tu apelación para poder revisarla. Si alguien te pide fotos, datos o que guardes un secreto, no contestes, denúncialo y cuéntaselo a un adulto de confianza.`}</p>`;
}

function privacy() {
  dialog(
    tr`Tus datos`,
    `<p>${tr`Los récords y las insignias se guardan en este dispositivo. Los últimos juegos que jugaste se guardan aquí y en tu cuenta, para que los tengas a mano al compartir uno. Solo los ves tú. Jugar no requiere cuenta.`}</p>
    <p>${tr`Guardamos el identificador y nombre de tu cuenta, tu perfil, relaciones, actividad en grupos y preferencias. Las cuentas de Romevox guardan una huella de la contraseña y, si lo vinculas, un correo verificado. Cuando inicias sesión, las partidas compatibles se guardan en el navegador y en tu cuenta. Puedes desactivar la copia en la nube por juego. Si eliges «Recordarme», la llave de tu sesión se guarda en este navegador, se renueva al visitarnos y caduca tras 60 días sin entrar o a los 180 días. Sin esa opción termina al cerrar la pestaña. Guardamos el tipo de navegador y la última visita de cada sesión para que puedas cerrarlas desde Seguridad.`}</p>
    <p>${tr`Tu navegador guarda el tiempo total y el desglose de los últimos 90 días. El total de tu cuenta en Romevox se conserva por separado. Puedes borrar o desactivar el registro local en Configuración, en Herramientas. Si te unes a una sala se muestra tu Personaje, nombre y reacciones a quienes pueden verla.`}</p>
    <p>${tr`El inventario, las Stars y los conjuntos se guardan en tu cuenta. Para repartir Stars entre jugadores y creadores, el servidor contabiliza el tiempo de juego por cuenta y juego. El chat entre amigos y la visibilidad de tu actividad son opcionales. Conservamos los mensajes hasta 30 días. Si denuncias un mensaje, se guarda una copia en la denuncia. Las capturas que sacas dentro de un juego son privadas: de los jugadores, solo las ve la persona a la que se las mandas, y se borran con el mensaje, o a los 7 días si no las mandas. Si alguien denuncia una o la IA avisa, el equipo de Romevox puede verla. De los regalos guardamos quién lo mandó, a quién, qué era y la nota, hasta 90 días. Puedes configurar quién puede verte conectado, unirse a ti o chatear contigo en Configuración → Privacidad.`}</p>
    ${vigilancia()}
    <p>${tr`Al jugar un rato se envía una sola vez, sin cuenta ni IP: el juego, los FPS medios y los más bajos, la resolución de la pantalla y si es un móvil. Sirve para saber en qué aparatos va lento. No se envía nada si tu navegador pide no ser rastreado. El botón Informe del reproductor solo copia el texto: tú decides si lo mandas.`}</p>
    <p>${tr`El nombre público, la biografía, el Personaje y los recuentos se muestran en tu perfil si lo creas. Los juegos compatibles reciben tu aspecto. Las publicaciones en grupos abiertos son públicas. Rocket Meteor te escribe por privado si pides un código o activas un aviso. Puedes desactivarlos en Mis juegos o borrar tus datos desde tu perfil.`}</p>
    <button class="btn" data-act="history">${tr`Borrar historial y récords locales`}</button>`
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
      if (!stop && games.length) await route();
      login();
    }
    toast(
      e.status === 429
        ? tr`Demasiados intentos. Espera un minuto.`
        : e.status === 401
          ? tr`Vuelve a iniciar sesión.`
          : e.status === 400
            ? tr`Revisa el código o solicita otro.`
            : tr`No se pudo completar. Vuelve a intentarlo.`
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
      alert ? tr`Avisos del juego` : tr`Seguir a ${g.author}`,
      `<p>${tr`Rocket Meteor te enviará un mensaje privado por Discord ${alert ? tr`cuando haya actualizaciones o eventos de ${escape(g.title)}` : tr`cuando ${g.author} publique otro juego`}.`}</p>
      <p>${tr`Para recibirlos, permite los mensajes privados del bot en <a target="_blank" rel="noopener" href="https://discord.gg/SgjguUvTwE">Rocket Meteor</a>. Puedes desactivarlos en Mis juegos.`}</p>
      <button class="btn primary wide" data-act="confirm" data-game="${g.id}" data-field="${field}">${icon('bell')}${tr`Activar avisos`}</button>`
    );
    return;
  }
  perform(async () => {
    revision++;
    const state = await request('set', { game: g.id, field, value }, token);
    social = { ...social, ...state };
    modal.close();
    refresh();
    if(follow&&social.provider!=='discord')toast(value?tr`Siguiendo`:tr`Ya no sigues a este creador`);
    else if (alert || follow) toast(value ? tr`Avisos activados` : tr`Avisos desactivados`);
    if (field === 'favorite') toast(value ? tr`Guardado en favoritos` : tr`Eliminado de favoritos`);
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
      subgenre='';
      if (slug) location.hash = '#descubrir';
      else discover();
      break;
    case 'share': {
      const url = new URL(link(g), location.href).href;
      if (navigator.share && matchMedia('(pointer:coarse)').matches) {
        navigator.share({ title: g.title, url }).catch((err) => {
          if (err.name !== 'AbortError') dialog(tr`Enlace del juego`, `<input readonly value="${url}">`);
        });
      } else {
        const showUrl = () => dialog(tr`Enlace del juego`, `<input readonly value="${url}">`);
        if (navigator.clipboard)
          navigator.clipboard.writeText(url).then(() => toast(tr`Enlace copiado`), showUrl);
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
    case 'join-group':
      joinGroup(g);
      break;
    case 'follow':
      action(g, act, !follows(g));
      break;
    case 'confirm':
      action(g, field, true, true);
      break;
    case 'play-options':
      dialog(tr`Opciones para jugar`, `<p>${escape(g.title)} · ${size(g)}</p><div class="graphics-options">
        ${g.gpuBytes && !appleTouch?`<a class="btn primary" href="#jugar/${g.gameId || g.id}/webgpu">${tr`Jugar con WebGPU`}</a>`:''}
        <a class="btn primary" href="#jugar/${g.gameId || g.id}/webgl2">${tr`Jugar con WebGL 2`}</a>
        ${g.gpuBytes && appleTouch && navigator.gpu ? `<a class="btn" href="#jugar/${g.gameId || g.id}/webgpu">${tr`Probar WebGPU esta vez`}</a>
          <small>${tr`WebGPU puede mostrar una pantalla negra en iPhone y iPad. Recomendamos WebGL 2.`}</small>` : ''}
        <button data-act="graphics">${tr`API gráfica · ${modes[preference()]}`}</button>
        ${proEnabled('servers')?`<a class="btn" href="#juego/${g.gameId||g.id}/servidores">${tr`Ver servidores y amigos`}</a>`:''}
        <a class="btn" href="#partida/${g.id}">${tr`Mi partida`}</a></div>`);
      break;
    case 'graphics':
      graphics();
      break;
    case 'graphics-save': {
      const stored = chooseMode(field);
      document.querySelectorAll('[data-api-label]').forEach((el) => (el.textContent = modes[preference()]));
      modal.close();
      toast(stored ? tr`${modes[preference()]} se usará al jugar.` : tr`Selección guardada solo en esta pestaña.`);
      break;
    }
    case 'local-alerts': {
      let active;
      try {
        const id = 'rome.alert.' + (social.profile?.id || 'guest') + '.' + g.id;
        active = !localStorage.getItem(id);
        if(active)localStorage.setItem(id,String(g.version));
        else localStorage.removeItem(id);
      } catch {return toast(tr`No se pudo guardar el aviso en este navegador.`)}
      refresh();
      toast(active?tr`Te avisaremos en la campana de este navegador.`:tr`Avisos desactivados`);
      break;
    }
    case 'privacy':
      privacy();
      break;
    case 'pair':
      import('./pair.js?v=25').then(({pair})=>pair({get,dialog,modal,enter})).catch(()=>toast(tr`No se pudo abrir el inicio de sesión rápido.`));
      break;
    case 'settings':
      $('#settings').hidden = !$('#settings').hidden;
      button.setAttribute('aria-expanded', String(!$('#settings').hidden));
      for (const option of document.querySelectorAll('#settings .only-logged')) option.hidden = !logged();
      break;
    case 'history':
      try {
        for (const key of Object.keys(localStorage))
          if (key.startsWith('rg.')||key==='rome.pro.time.'+(social.profile?.id||'guest')) localStorage.removeItem(key);
        modal.close();
        toast(tr`Historial y récords borrados`);
        if (!stop) route();
      } catch {
        toast(tr`El almacenamiento está bloqueado`);
      }
      break;
    case 'email':login('email');break;
    case 'mfa':
      if(social.provider!=='rome'||!logged())return;
      import('./mfa-ui.js?v=8').then(({manageMfa})=>manageMfa({
        modal,dialog,get,toast,reload:async()=>{
          await loadState();
          if(location.hash==='#configuracion/seguridad'&&!modal.open)await route();
        }
      })).catch(()=>toast(tr`No se pudo abrir la verificación en dos pasos.`));
      break;
    case 'switch':
      if (logged()) accountsMenu.toggle($('[data-act=settings]'));
      else login();
      break;
    case 'account':
      if (!token && button.matches('.identity, #account')) accountsMenu.toggle(button);
      else if (!logged()) login();
      else if (button.matches('.identity, #account')) accountsMenu.toggle(button);
      else
        dialog(
          markedName(social.name, social.profile),
          `<p>${tr`Cuenta de ${({rome:'Romevox',google:'Google',discord:'Discord'})[social.provider]||'Romevox'}`}</p>
        <div class="cluster"><a class="btn" href="#perfil" data-act="close">${tr`Mi perfil`}</a><a class="btn" href="#avatar" data-act="close">${tr`Editar Personaje`}</a>
        ${social.provider==='rome'&&social.mail?`<button class="btn" data-act="email">${social.verified?tr`Cambiar correo`:tr`Vincular correo`}</button>`:''}</div>
        <div class="row"><a href="#biblioteca" class="btn" data-act="close">${tr`Mis juegos`}</a>
        <button class="btn" data-act="logout">${tr`Cerrar sesión`}</button></div>
        <p><button class="danger" data-act="remove">${tr`Eliminar mis datos de Romevox`}</button></p>`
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
    case 'traer':
      window.traerCuenta().catch(() => toast(tr`Permite el almacenamiento de sesión o usa un código.`));
      break;
    case 'authorize':
      try {
        authorize();
      } catch {
        toast(tr`Permite el almacenamiento de sesión o usa un código.`);
      }
      break;
    case 'remove':
      dialog(
        tr`¿Eliminar tus datos?`,
        `<p>${tr`Se borrarán tu cuenta, perfil, amistades, mensajes, inventario, conjuntos, publicaciones, comunidades que fundaste, partidas en la nube, votos y favoritos. Las partidas locales permanecerán en este navegador. Esta acción es irreversible.`}</p>
        ${social.provider==='rome'?`<label>${tr`Contraseña actual`}<input id="confirm-password" type="password" autocomplete="current-password" required></label><p role="alert" id="confirm-error"></p>`:''}
        ${social.mfa?`<label>${tr`Código de verificación`}<input id="confirm-otp" maxlength="32" autocomplete="one-time-code" placeholder="${tr`6 cifras o código de respaldo`}" required></label>`:''}
        <button class="btn danger" data-act="delete">${tr`Confirmar eliminación`}</button>`
      );
      break;
    case 'logout':
    case 'delete':
      perform(async () => {
        if (act==='logout') {
          const session = token;
          await flushAvatar(session);
          if(session!==token)return;
        }
        const input = act==='delete' && social.provider==='rome' ? modal.querySelector('#confirm-password') : null;
        const otp = input && modal.querySelector('#confirm-otp');
        if ((input && !input.reportValidity()) || (otp && !otp.reportValidity())) return;
        try {
          await request(act, input ? { password: input.value, ...(otp ? {otp:otp.value.trim()} : {}) } : {}, token);
        } catch(e) {
          if (!input || ![403,429].includes(e.status)) throw e;
          input.value='';
          if(otp)otp.value='';
          if(!input.isConnected)return;
          modal.querySelector('#confirm-error').textContent=e.status===429
            ? tr`Demasiados intentos. Espera unos minutos antes de volver a intentarlo.`
            : otp?tr`Comprueba la contraseña y usa un código de verificación nuevo.`:tr`Comprueba la contraseña de tu cuenta.`;
          input.focus();
          return;
        }
        clearSession();
        modal.close();
        await loadState();
        if (!stop) route();
        if (button.dataset.switch) login();
        else toast(act === 'delete' ? tr`Datos eliminados` : tr`Sesión cerrada`);
      });
      break;
  }
}
modal.addEventListener('submit', (event) => {
  if(event.target.id!=='code')return;
  event.preventDefault();
  const code = $('#code input').value.trim();
  perform(async () => {
    const remember = wantsRemember();
    const auth = await request('login', { code, remember });
    await enter(auth.token, remember);
  });
});
modal.addEventListener('close',()=>{
  if(!modal.open)modal.replaceChildren();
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
  if (small.matches && !sidebar.inert && !(logged() && el.matches('.identity'))) setMenu(false);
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
  if (event.key === 'Escape' && !$('#settings').hidden) {
    $('#settings').hidden=true;
    $('[data-act=settings]').setAttribute('aria-expanded','false');
    $('[data-act=settings]').focus();
  }
  if (modal.open || document.body.classList.contains('playing')) return;
  if (sheet && event.key === 'Escape') return openSheet(false);
  if (small.matches && !sidebar.inert) {
    if (event.key === 'Escape') {
      setMenu(false);
      hamburger.focus();
    }
    if (event.key === 'Tab') {
      const last = $('.sidefoot a:last-child');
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
    searchChanged();
    const first = $('.tile-link');
    if (first) first.focus();
    else search.blur();
  }
});

function clearSearch() {
  queryList.hidden = true;
  search.value = '';
  if (location.hash.startsWith('#buscar/')) {
    history.replaceState(null, '', searchOrigin);
    route();
  }
  search.blur();
}
function searchChanged() {
  queryList.hidden = true;
  if (!search.value.trim()) return clearSearch();
  const result = '#buscar/' + encodeURIComponent(search.value.replace(/[\uD800-\uDFFF]/gu,'�'));
  if (!location.hash.startsWith('#buscar/')) {
    searchOrigin = location.hash || '#inicio';
    history.pushState(null, '', result);
  } else history.replaceState(null, '', result);
  route(true);
}
main.addEventListener('change', (event) => {
  const el = event.target;
  if (!el.matches('select') || !el.closest('.discover') || el.closest('.rp-genres')) return;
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
  accountsMenu.close();
  if (!games.length) return;
  const id = ++routeId;
  const [page = 'inicio', slug, key] = (location.hash.slice(1) || 'inicio').split('/');
  if (small.matches) setMenu(false);
  initPro();
  if (page === 'juego' && current && current === find(slug) && $('#panel') && !modal.open) {
    detailPanel(current, key);
    return;
  }
  stop?.();
  stop = null;
  modal.close();
  if (!typing) {
    if ($('#query-list')) $('#query-list').hidden = true;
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
  if (suspendida()) {
    current = undefined;
    document.body.classList.remove('playing');
    document.body.dataset.page = 'sancion';
    document.title = tr`Tu cuenta · Romevox`;
    const { pantalla } = await import('./sancion.js?v=22');
    if (id === routeId && suspendida()) pantalla(main, social.sanction, { token, alCambiar: loadState });
    return;
  }
  const playing = page === 'jugar' && !!current;
  document.body.classList.toggle('playing', playing);
  // La barra de arriba del movil cambia segun la pagina
  document.body.dataset.page = page === 'buscar' ? 'descubrir' : page;
  community.dock?.();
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
            : page==='avatar'&&slug==='sandbox'?'#avatar/sandbox':'#' + ({personas:'amigos',comunidad:'comunidades',nueva:'comunidades',editar:'perfil'}[page]||page);
  document.querySelectorAll('nav a,header a.square').forEach((a) => {
    if (a.hash && a.hash === marker) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  if (page === 'biblioteca') $('.mobile-links a[href="#biblioteca"]').setAttribute('aria-current', 'page');
  const name =
    page === 'creador'
      ? current?.author
      : current?.title || { biblioteca: tr`Mis juegos`, descubrir: tr`Descubrir`, buscar: tr`Buscar` }[page];
  document.title = (name ? name + ' · ' : '') + 'Romevox';
  if (page === 'descubrir' || page === 'buscar') {
    discover(slug);
    if (wantSearch) search.focus();
    wantSearch = false;
    return;
  }
  wantSearch = false;
  if(page==='temas'){
    document.title=tr`Temas · Romevox`;
    const {themePage}=await import('./temas.js?v=26');
    await initialState;
    const ownerToken=token;
    if(id===routeId)themePage({main,hash:slug,toast,dialog,me:social.profile,
      api:(op,fields)=>request('social',{op,...fields},ownerToken)});
    return;
  }
  if(page==='prensa'){document.title=tr`Sala de prensa · Romevox`;pressPage(main,games);return linkOfficialGroup();}
  if(page==='plus'||page==='pro'||(page==='configuracion'&&slug==='suscripciones')){
    location.replace(page==='pro'?'#configuracion/herramientas':'#configuracion');
    return;
  }
  if(page==='configuracion'&&slug==='herramientas'){
    await initialState;
    if(id===routeId){document.title=tr`Herramientas · Romevox`;return optionsPage({main,toast,me:social.profile})}
    return;
  }
  if (page === 'configuracion' || page === 'intercambio' || page==='regalos') {
    document.title=(page==='regalos'?tr`Regalos`:page==='configuracion'?tr`Configuración`:tr`Intercambio`)+' · Romevox';
    await initialState;
    if(id===routeId) return portalAccount({page,slug,key,main,get,login,toast,dialog,refresh,route,loadState,valid:()=>id===routeId});
    return;
  }
  if (page === 'entrar') {
    document.title=tr`Inicio de sesión rápido · Romevox`;
    const [, {confirmPage}]=await Promise.all([initialState,import('./pair.js?v=25')]);
    if(id===routeId)confirmPage({main,get,login,slug,valid:()=>id===routeId});
    return;
  }
  if (page === 'studio') {
    document.title=tr`Conectar Romevox Studio · Romevox`;
    const [, {studioPage}]=await Promise.all([initialState,import('./studio-link.js?v=28')]);
    if(id===routeId)studioPage({main,get,login,slug,valid:()=>id===routeId});
    return;
  }
  if (page === 'envio') {
    document.title = tr`Prueba tu juego · Romevox`;
    const [, { envioPage }] = await Promise.all([initialState, import('./envio.js?v=22')]);
    if (id === routeId) return envioPage({ main, get, login, slug, valid: () => id === routeId });
    return;
  }
  if (page === 'admin') {
    document.title = tr`Admin · Romevox`;
    const [, { adminPage }] = await Promise.all([initialState, import('./admin.js?v=22')]);
    if (id === routeId) return adminPage({ main, get, login, slug, key, toast, valid: () => id === routeId });
    return;
  }
  if (page === 'gestionar') {
    document.title = tr`Panel del creador · Romevox`;
    return manage(find(slug), key, id);
  }
  if (page === 'biblioteca') return library(slug);
  if (page === 'creador' && current) {
    void loadSeat(current);
    return creator(current);
  }
  if (page === 'registro'||page==='login'||page==='recuperar') {
    history.replaceState(null,'',location.pathname+'#inicio');
    await route();
    await initialState;
    if (location.hash === '#inicio' && !logged()) login(page==='registro'?'signup':page==='login'?'login':'reset');
    return;
  }
  if (page === 'juego' && current) {
    void loadSeat(current);
    return details(current, key);
  }
  if (!current && (page === 'juego' || page === 'jugar')) {
    await initialState;
    if (id !== routeId) return;
    if (find(slug)) return route();
    main.innerHTML=`<section class="blank-state"><h1>${tr`Juego no encontrado`}</h1><p>${tr`Revisa el número del juego o elige otro del catálogo.`}</p><a class="btn" href="#descubrir">${tr`Ver juegos`}</a></section>`;
    return;
  }
  if(community.match(page)){
    document.title=community.match(page)+' · Romevox';
    await initialState;
    let q='';
    try{q=decodeURIComponent(page==='personas'?(slug||''):slug==='buscar'?(key||''):'').slice(0,page==='personas'?26:40)}catch{}
    if(id===routeId)return community.show(page,slug,key,()=>id===routeId,q);
    return;
  }
  if (!playing) return home();
  main.innerHTML = `<div class="loading">${tr`Preparando la partida…`}</div>`;
  try {
    const { mount } = await import('./rome-player.js?v=50');
    if(token)await Promise.all([initialState,flushAvatar(token)]);
    if(id!==routeId)return;
    const game=current;
    let closeClock;
    const dispose=await mount(main,game,{room:takeRoom(game),mode:playMode(game,key),token,profile:social.profile,toast,ready:()=>{
      if(id!==routeId)return;
      closeClock?.();closeClock=startClock(game,social.profile);
      try{localStorage.setItem('rg.recent',JSON.stringify([...new Set([game.id,...recent().map(g=>g.id)])].slice(0,7)))}catch{}
    }});
    if(id!==routeId){dispose?.();return}
    stop=()=>{
      closeClock?.();
      // El último pulso puede cerrar un minuto justo al salir.
      initialState=Promise.resolve(dispose()).then(loadState);
    };
  } catch (e) {
    if (id !== routeId) return;
    console.error(e);
    main.innerHTML = `<p>${tr`No se pudo abrir el juego. Comprueba tu conexión y vuelve a intentarlo.`}</p><a class="btn" href="${link(current)}">${tr`Volver a la ficha`}</a>`;
  }
}
bindChrome();
const queryList=$('#query-list');
function suggest(){
  const q=search.value.trim().replace(/[\uD800-\uDFFF]/gu,'�');
  queryList.hidden=!q;
  if(!q)return;
  const categories=[['buscar/',tr`Experiencias`],['personas/',tr`Personas`],['mercado/buscar/',tr`Mercado`],['comunidades/buscar/',tr`Comunidades`]];
  queryList.innerHTML=categories.map(([route,type])=>`<a href="#${route}${encodeURIComponent(q)}">${icon('search')}<span>${tr`<b>${escape(q)}</b> en ${type}`}</span></a>`).join('')
    + games.filter(g=>plain(g.title).includes(plain(q))).slice(0,4).map(g=>`<a href="${link(g)}">${imagen(g.icon||g.cover,{forma:g.icon?1:16/9,ancho:'34px'})}${escape(g.title)}</a>`).join('') + quickItems(q);
}
search.addEventListener('input',suggest);
search.addEventListener('focus',suggest);
document.addEventListener('click',e=>{if(e.target!==search)queryList.hidden=true;});
document.addEventListener('focusin',e=>{if(!e.target.closest('.searchbox'))queryList.hidden=true;});
$('.searchbox').addEventListener('keydown', e=>{
  if(queryList.hidden)return;
  if(e.key==='Escape'){queryList.hidden=true;search.focus();queryList.hidden=true;return;}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    e.preventDefault();
    const links=[search,...queryList.querySelectorAll('a')];
    links[(links.indexOf(document.activeElement)+(e.key==='ArrowDown'?1:-1)+links.length)%links.length].focus();
  }
});
window.addEventListener('hashchange', () => route());
window.addEventListener('pageshow', (e) => {
  if (e.persisted) location.reload();
});
try {
  token = openSession();
  const message = sessionStorage.getItem('rg.message');
  if (message) {
    toast(tr(message));
    sessionStorage.removeItem('rg.message');
  }
} catch {}
let initialState=loadState();
watchSession(() => token, {
  closed() {
    clearSession();
    initialState = loadState();
    if (!stop) void initialState.then(() => route());
  },
  opened() {
    if (!stop) location.reload();
  },
});
const recovery=location.hash.match(/^#(verificar|restablecer)\/([a-zA-Z0-9_-]{43})$/);
if(recovery)history.replaceState(null,'',location.pathname+'#inicio');
try {
  // Si la primera lectura falla durante una publicación, reintentar sin la caché.
  const readCatalog=async reload=>{
    const response=await fetch('./catalog.json?v=34',{cache:reload?'reload':'default'});
    if(!response.ok)throw new Error(tr`Catálogo no disponible`);
    const list=await response.json();
    if(!Array.isArray(list))throw new Error(tr`Formato de catálogo incorrecto`);
    return list;
  };
  games=await readCatalog(false).catch(()=>readCatalog(true));
  for (const g of games) {
    // Los paquetes de Studio incluyen el avatar. Los juegos con personaje propio pueden desactivarlo.
    if (g.web === 'isolated' && g.avatar === undefined) g.avatar = true;
    // Los textos de los juegos de ROME estan en los dos idiomas
    for (const k of ['summary', 'description', 'controls', 'keyboard', 'touch', 'tip', 'notes', 'license']) g[k] = tr(g[k]);
    if (g.shortcut) g.shortcut = Object.fromEntries(Object.entries(g.shortcut).map(([k, v]) => [k, tr(v)]));
    originals.set(g.id, { ...g, fijo: true });
  }
  applyListings();
  await route();
  if(recovery)login(recovery[1]==='verificar'?'verify':'reset',recovery[2]);
  volverAEscribir();
} catch {
  main.innerHTML = `<p>${tr`No se pudo cargar el catálogo.`}</p><button class="btn" data-retry>${tr`Reintentar`}</button>`;
  main.querySelector('[data-retry]').onclick=()=>location.reload();
}

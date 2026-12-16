import { request, authorize, application } from './api.js';
import { icon } from './icons.js?v=3';

const $ = (s) => document.querySelector(s);
const main = $('#main'),
  search = $('input[type=search]'),
  account = $('#account'),
  modal = $('dialog');
const discord = '<img src="../img/discord.webp" alt="">';
document.querySelectorAll('[data-icon]').forEach((el) => (el.outerHTML = icon(el.dataset.icon)));
const escape = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const date = (s) =>
  new Date(s + 'T12:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
const plain = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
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
  revision = 0;
const find = (id) => games.find((g) => g.id === id);
const logged = () => Boolean(token && social.name);
const likes = (g) => social.stats?.[g.id] || { up: 0, down: 0, favorites: 0 };
const pref = (g) => social.prefs?.[g.id] || {};
const follows = (g) => social.following?.includes(g.creator) ?? false;
const link = (g) => '#juego/' + g.id;
const rate = (g) => {
  if (social.offline) return 'Sin conexión';
  const { up, down } = likes(g);
  return up + down ? Math.round((100 * up) / (up + down)) + '%' : 'Sin votos';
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
const genreIcons = { Arcade: 'game', Carreras: 'racing', Puzles: 'puzzle', Habilidad: 'aim', Idle: 'game' };
const sectionLink = (href, text) => `<a class="more" href="${href}">${text} ${icon('arrow')}</a>`;
const loginButton = `<button class="btn discord" data-act="account">${discord}Entrar con Discord</button>`;
const categories = { Arcade: 'arcade', Carreras: 'carreras', Puzles: 'puzles', Habilidad: 'habilidad', Idle: 'idle' };

function art(g, wide = false) {
  // Los juegos de ROME traen su propia portada en vez de una casilla de la hoja de iconos
  if (g.cover) return '<div aria-hidden="true" class="art cover-img" style="background-image:url(' + g.cover + ')"></div>';
  return '<div aria-hidden="true" class="art tile' + g.tile + (wide ? ' landscape' : '') + '"></div>';
}
function cardStats(g) {
  const s = likes(g);
  const score = best(g);
  const rating =
    s.up + s.down
      ? `<span title="${s.up} a favor, ${s.down} en contra">${icon('up')}${rate(g)}</span>`
      : '';
  const record = score
    ? `<span class="high-score" title="Tu récord en este dispositivo">${icon('trophy')}${num(score)} pts</span>`
    : '';
  return `${record}${rating}<span class="genre">${g.genre}</span><span class="subgenre">${g.subgenre}</span>`;
}
function grid(list, layout = 'square-grid') {
  const wide = layout === 'wide-grid';
  return `<div class="grid ${layout}">${list
    .map(
      (g) => `
    <article class="card" data-id="${g.id}">
      <a class="card-link" href="${link(g)}">
        <div class="cover">${art(g, wide)}<span data-saved="${g.id}" ${pref(g).favorite ? '' : 'hidden'}>${icon('star')}</span></div>
        <div class="caption">
          <h3>${g.title}</h3>
          <div class="meta" data-stats="${g.id}">${cardStats(g)}</div>
        </div>
      </a>
      <a href="#jugar/${g.id}" class="quick" aria-label="Jugar a ${g.title}" title="Jugar a ${g.title}">${icon('play')}</a>
    </article>`
    )
    .join('')}</div>`;
}
function collection(title, list, href, layout, heading = 'h2') {
  return `<section><div class="listing"><${heading}>${title}</${heading}>${href ? sectionLink(href, 'Ver todo') : ''}</div>${grid(list, layout)}</section>`;
}

function home() {
  const history = [...new Set(recent())];
  const other = games.filter((g) => !history.includes(g));
  if (history.length) {
    const genre = history[0].genre;
    other.sort((a, b) => Number(b.genre === genre) - Number(a.genre === genre));
  }
  const categoriesNav = `<nav class="genres" aria-label="Géneros">${genreNames()
    .map((name) => `<a href="#descubrir/${categories[name]}">${icon(genreIcons[name])}${name}</a>`)
    .join('')}</nav>`;
  // When every game has been played, the history itself is the full catalogue.
  const allPlayed = history.length > 0 && !other.length;
  const rail = history.length <= 3 ? 'rail compact-list' : 'rail';
  const previous =
    history.length > 0 && !allPlayed
      ? collection('Volver a jugar', history, history.length > 1 ? '#biblioteca' : null, rail, 'h1')
      : '';
  const heading = previous ? 'h2' : 'h1';
  main.innerHTML = `${previous}
    <section>
      <div class="listing browse">
        <${heading}>${allPlayed ? 'Volver a jugar' : 'Recomendados'}</${heading}>
        ${categoriesNav}
        ${sectionLink('#descubrir', 'Ver todo')}
      </div>
      ${grid(allPlayed ? history : other, 'wide-grid')}
    </section>`;
}
function discover(category = '') {
  const tags = genreNames(),
    currentGenre = tags.find((g) => categories[g] === category);
  const query = search.value.trim();
  const list = games.filter((g) =>
    query
      ? plain([g.title, g.genre, g.subgenre, g.author].join(' ')).includes(plain(query))
      : !currentGenre || currentGenre === g.genre
  );
  if (sortBy === 'nombre') list.sort((a, b) => a.title.localeCompare(b.title, 'es'));
  if (sortBy === 'votos') list.sort((a, b) => likes(b).up - likes(a).up);
  if (sortBy === 'peso') list.sort((a, b) => a.bytes - b.bytes);
  main.innerHTML = `<h1>${query ? 'Resultados para “' + escape(query) + '”' : 'Descubrir'}</h1>
    <div class="tools">
      ${
        query
          ? `<button class="btn" data-act="clear">${icon('back')}Cerrar búsqueda</button>`
          : `<div class="filters">${['Todos', ...tags].map((f) => `<a href="#descubrir${categories[f] ? '/' + categories[f] : ''}" aria-current="${(currentGenre || 'Todos') === f ? 'page' : 'false'}">${genreIcons[f] ? icon(genreIcons[f]) : ''}${f}</a>`).join('')}</div>`
      }
      <label class="sort">${icon('filter')}<select aria-label="Ordenar juegos">
        ${Object.entries({
          orden: 'Sugeridos',
          nombre: 'Nombre',
          votos: 'Más me gusta',
          peso: 'Menor tamaño',
        })
          .map(([v, t]) => `<option value="${v}" ${sortBy === v ? 'selected' : ''}>${t}</option>`)
          .join('')}
      </select>${icon('downchev')}</label>
    </div>
    ${list.length ? grid(list) : empty('search', 'Sin coincidencias', 'Prueba el nombre del juego, su género o su creador.', '<button class="btn" data-act="clear">Ver los juegos</button>')}`;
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
    ${collection('Juegos publicados', list, null, 'wide-grid')}`;
}
const libraryTabs = {
  recientes: 'Recientes',
  favoritos: 'Favoritos',
  avisos: 'Avisos',
  siguiendo: 'Siguiendo',
  insignias: 'Insignias',
};
const libLink = (k) => '#biblioteca' + (k === 'recientes' ? '' : '/' + k);
function tabs(items, key, url) {
  return `<nav class="tabs" aria-label="Secciones">${Object.entries(items)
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
      'Entra con Discord para guardar juegos y encontrarlos en otros dispositivos.',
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
        ? grid(recent())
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
        ? `<p>Recibirás un mensaje en Discord cuando estos creadores publiquen un juego nuevo.</p>${authors.map(author).join('')}`
        : empty(
            'group',
            'Todavía no sigues a nadie',
            'Pulsa Seguir junto al creador de un juego para enterarte de sus próximos lanzamientos.',
            toGames
          );
    }
    if (key === 'avisos') {
      const list = games.filter((g) => pref(g).alerts);
      return list.length
        ? `<p>Rocket Meteor te avisará por Discord de las actualizaciones y eventos de estos juegos.</p>${list
            .map(
              (g) => `<div class="author">
       <a href="${link(g)}"><div class="mini-cover">${art(g)}</div>${g.title}</a>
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
  if (social.offline)
    return '<div class="unavailable">Sin conexión con la comunidad. <button data-act="reload">Reintentar</button></div>';
  const { up, down } = likes(g),
    total = up + down,
    s = pref(g);
  return `<div class="social-row">
    <button class="social-action" data-act="favorite" aria-pressed="${!!s.favorite}">${icon('favorite')}${s.favorite ? 'En favoritos' : 'Favorito'}</button>
    <button class="social-action" data-act="alerts" aria-pressed="${!!s.alerts}">${icon('bell')}${s.alerts ? 'Avisos activos' : 'Avisarme'}</button>
    <div class="vote">
      <button data-act="up" aria-label="Me gusta" aria-pressed="${s.vote === 1}">${icon('up')}<span>${num(up)}</span></button>
      <div class="ratio" title="${total ? num(total) + ' votos' : 'Todavía no hay votos'}"><strong>${rate(g)}</strong>
        <div class="track ${total ? 'voted' : ''}"><i style="width:${total ? (100 * up) / total : 0}%"></i></div>
      </div>
      <button data-act="down" aria-label="No me gusta" aria-pressed="${s.vote === -1}">${icon('down')}<span>${num(down)}</span></button>
    </div></div>`;
}
function facts(g) {
  const rows = [
    ['Favoritos', social.offline ? '—' : num(likes(g).favorites)],
    ['Creado', date(g.created)],
    ['Actualizado', date(g.updated)],
    ['Modo', 'Individual'],
    ['Género', `<a href="#descubrir/${categories[g.genre]}">${g.genre}</a>`],
    ['Tamaño', g.bytes >= 1048576 ? (g.bytes / 1048576).toFixed(1) + ' MB' : Math.ceil(g.bytes / 1024) + ' KB'],
  ];
  return rows.map(([title, value]) => `<div><dt>${title}</dt><dd>${value}</dd></div>`).join('');
}
const panels = { info: 'Información', controles: 'Controles', insignias: 'Insignias' };
function detailPanel(g, key) {
  if (!Object.hasOwn(panels, key)) key = 'info';
  const content = {
    info: () => `<h2>Descripción</h2><p>${g.description}</p>`,
    controles: () => `<h2>Cómo jugar</h2>
      <div class="instructions"><div>${icon('keyboard')}<div><h3>Teclado</h3><p>${g.keyboard}</p></div></div>
      <div>${icon('mobile')}<div><h3>Pantalla táctil</h3><p>${g.touch}</p></div></div></div>
      <p><strong>Consejo</strong> ${g.tip}</p>`,
    insignias: () => badges([g]),
  };
  $('#panel').innerHTML = `${tabs(panels, key, (id) => link(g) + (id === 'info' ? '' : '/' + id))}
    <div class="about">${content[key]()}</div>`;
}
function shortcut(g) {
  if (!g.shortcut) return '';
  const { keys, action, tap } = g.shortcut;
  return `<a class="shortcut" href="${link(g)}/controles" title="Ver controles">
    <span class="keys">${keys
      .split(' ')
      .map((key) => `<kbd>${key}</kbd>`)
      .join('')}${action}</span>
    <span class="tap">${icon('mobile')}${tap}</span>
  </a>`;
}
function details(g, key) {
  const score = best(g);
  main.innerHTML = `<div class="detail-page">
    <div class="detail">
      <div class="preview" aria-label="Vista previa de ${g.title}">
        <div class="poster">${art(g, true)}</div>
        <canvas width="960" height="540" hidden aria-label="Demostración de ${g.title}"></canvas>
        <div class="media-controls" hidden>
          ${control('switch', 'prev', 'Imagen anterior')}
          ${control('switch', 'next', 'Imagen siguiente')}
          <div class="media-foot">
            ${control('preview', 'pause', 'Pausar vista previa')}
            <div class="dots"><button data-act="demo" aria-label="Ver partida"></button><button data-act="poster" aria-label="Ver portada"></button></div>
            ${control('expand', 'expand', 'Ampliar vista previa')}
          </div>
        </div>
      </div>
      <div class="info">
        <div class="titlebar"><h1>${g.title}</h1>${control('share', 'share', 'Compartir juego')}</div>
        <div class="byline"><a href="${origin(g)}">${authorImg} ${g.author}</a><span data-follow>${followButton(g)}</span></div>
        <p class="summary">${g.summary}</p>
        <div class="game-notes">
          ${shortcut(g)}
          ${score ? `<div class="record" title="Tu récord en este dispositivo">${icon('trophy')}${num(score)} pts</div>` : ''}
        </div>
        <a class="primary btn wide" href="#jugar/${g.id}">${icon('play')}Jugar</a>
        <div id="social">${actions(g)}</div>
      </div>
    </div>
    <div id="panel"></div>
    <dl id="facts">${facts(g)}</dl>
    ${collection(
      'Más de ' + g.author,
      games.filter((o) => o !== g && o.creator === g.creator),
      origin(g),
      'related'
    )}
  </div>`;
  detailPanel(g, key);
  // Los juegos de ROME no tienen demo en canvas: se queda la portada
  if (!g.web) openPreview(g);
}

let closePreview;
async function openPreview(g) {
  const box = $('.preview'),
    canvas = $('.preview canvas'),
    poster = $('.poster'),
    controls = $('.media-controls');
  const toggle = $('[data-act=preview]');
  let demo;
  try {
    const module = await import('./preview.js');
    if (!box.isConnected) return;
    demo = await module.preview(canvas, g);
  } catch {
    return;
  } // The cover and Play button remain usable if the demo fails.
  if (!box.isConnected) {
    demo.destroy();
    return;
  }
  let paused = false,
    showDemo = !matchMedia('(prefers-reduced-motion: reduce)').matches,
    inView = true;
  const update = () => {
    if (showDemo && !paused && !document.hidden && inView && !modal.open) demo.resume();
    else demo.pause();
    canvas.hidden = !showDemo;
    poster.hidden = showDemo;
    toggle.innerHTML = icon(paused || !showDemo ? 'play' : 'pause');
    toggle.title = !showDemo ? 'Ver partida' : paused ? 'Continuar vista previa' : 'Pausar vista previa';
    toggle.setAttribute('aria-label', toggle.title);
    box.querySelector('[data-act=demo]').setAttribute('aria-pressed', String(showDemo));
    box.querySelector('[data-act=poster]').setAttribute('aria-pressed', String(!showDemo));
    box.classList.toggle('paused', paused || !showDemo);
  };
  const visibility = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    update();
  });
  visibility.observe(box);
  const dialogs = new MutationObserver(update);
  dialogs.observe(modal, { attributes: true, attributeFilter: ['open'] });
  document.addEventListener('visibilitychange', update);
  const expand = () => {
    const active = Boolean(document.fullscreenElement || box.classList.contains('maximized'));
    const btn = box.querySelector('[data-act=expand]');
    btn.title = active ? 'Reducir vista previa' : 'Ampliar vista previa';
    btn.setAttribute('aria-label', btn.title);
  };
  document.addEventListener('fullscreenchange', expand);
  const esc = (e) => {
    if (e.key === 'Escape') {
      box.classList.remove('maximized');
      expand();
    }
  };
  document.addEventListener('keydown', esc);
  controls.hidden = false;
  update();
  box.addEventListener('click', async (e) => {
    const act = e.target.closest('button')?.dataset.act;
    if (act === 'expand') {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (box.classList.contains('maximized')) box.classList.remove('maximized');
      else
        try {
          await box.requestFullscreen();
        } catch {
          box.classList.add('maximized');
        }
      expand();
      return;
    }
    if (act === 'switch') showDemo = !showDemo;
    else if (act === 'demo' || act === 'poster') showDemo = act === 'demo';
    else if (showDemo) paused = !paused;
    else showDemo = true;
    if (act !== 'preview' && act) paused = false;
    update();
  });
  closePreview = () => {
    visibility.disconnect();
    dialogs.disconnect();
    document.removeEventListener('visibilitychange', update);
    document.removeEventListener('fullscreenchange', expand);
    document.removeEventListener('keydown', esc);
    demo.destroy();
  };
}
function refresh() {
  const display = logged() ? escape(social.name) : 'Invitado';
  account.innerHTML = logged()
    ? icon('user') + `<span>${display}</span>`
    : discord + '<span>Entrar<em> con Discord</em></span>';
  account.setAttribute('aria-label', logged() ? social.name : 'Entrar con Discord');
  account.classList.toggle('signed-in', logged());
  $('.identity strong').innerHTML = display;
  $('.identity .avatar').innerHTML = logged()
    ? escape(Array.from(social.name)[0] || '?').toUpperCase()
    : icon('user');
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
}
async function loadState() {
  const v = ++revision;
  try {
    const data = await request('state', null, token);
    if (v !== revision) return;
    social = data;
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
function login() {
  dialog(
    'Entrar con Discord',
    `<p>Puedes jugar sin cuenta. Con Discord podrás votar, guardar favoritos y seguir a tus creadores.</p>
  ${
    social.offline
      ? '<p class="error">El servicio de comunidad no está disponible en este momento.</p><button class="btn wide" data-act="retry">Reintentar</button>'
      : `
    ${social.oauth !== false ? `<button class="btn wide discord" data-act="authorize">${discord}Continuar con Discord</button>` : ''}
    <details ${social.oauth === false ? 'open' : ''}><summary>Usar un código por mensaje privado</summary>
      <p>Envía <b>rome</b> por privado a <a target="_blank" rel="noopener" href="https://discord.com/users/${application}">Rocket Meteor</a> y escribe aquí el código que recibas. Caduca en 5 minutos.</p>
      <p>Si Discord no te permite escribir al bot, entra en <a href="https://discord.gg/SgjguUvTwE" target="_blank" rel="noopener">la comunidad</a> y permite mensajes directos.</p>
      <form id="code"><input aria-label="Código de acceso" autocomplete="one-time-code" placeholder="Código de 10 caracteres" required maxlength="14"><button class="btn">Entrar</button></form>
    </details>`
  }
    <p class="small">Solo pedimos tu identidad de Discord. Elige qué avisos quieres recibir en cada ficha. <button data-act="privacy">Privacidad</button></p>`
  );
}
function privacy() {
  dialog(
    'Tus datos',
    `<p>Los récords, las insignias y los juegos recientes se guardan en este dispositivo. Jugar no requiere cuenta.</p>
    <p>Al entrar guardamos tu ID y nombre de usuario de Discord, tus votos, favoritos, avisos y creadores seguidos. La sesión dura hasta 7 días o hasta cerrar la pestaña.</p>
    <p>Solo se publican los totales. Rocket Meteor te escribe por privado si pides un código o activas un aviso. Puedes desactivarlos en Mis juegos o borrar tus datos desde tu perfil.</p>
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
  if (value && (alert || follow) && !confirmed) {
    dialog(
      alert ? 'Avisos del juego' : 'Seguir a ' + g.author,
      `<p>Rocket Meteor te enviará un mensaje privado por Discord ${alert ? 'cuando haya actualizaciones o eventos de ' + g.title : 'cuando ' + g.author + ' publique otro juego'}.</p>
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
    if (alert || follow) toast(value ? 'Avisos activados' : 'Avisos desactivados');
    if (field === 'favorite') toast(value ? 'Guardado en favoritos' : 'Eliminado de favoritos');
  });
}
function handle(button) {
  const { act, game, field } = button.dataset,
    g = find(game) || current;
  switch (act) {
    case 'clear':
      clearSearch();
      break;
    case 'close':
      modal.close();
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
    case 'privacy':
      privacy();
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
    case 'account':
      if (!logged()) login();
      else
        dialog(
          escape(social.name),
          `<p>Sesión de Discord en ROME Games</p>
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
        `<p>Se borrarán tus votos, favoritos y suscripciones de ROME Games en todos tus dispositivos. Esta acción es irreversible.</p>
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
  if (!el) return;
  if (el.classList.contains('shortcut')) el.focus({ preventScroll: true });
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
  if (modal.open || document.body.classList.contains('playing')) return;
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
  if (event.key === '/' && document.activeElement !== search && !event.ctrlKey && !event.metaKey) {
    event.preventDefault();
    search.focus();
  }
  if (event.key === 'Escape' && document.activeElement === search) clearSearch();
  if (event.key === 'Enter' && document.activeElement === search && search.value.trim()) {
    const first = $('.card-link');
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
  if (event.target.matches('select')) {
    sortBy = event.target.value;
    discover(location.hash.split('/')[1]);
    $('.sort select').focus({ preventScroll: true });
  }
});
let routeId = 0,
  searchOrigin = '#descubrir';
async function route(typing = false) {
  if (!games.length) return;
  const id = ++routeId;
  const [page = 'inicio', slug, key] = (location.hash.slice(1) || 'inicio').split('/');
  if (small.matches) setMenu(false);
  if (page === 'juego' && current && current.id === slug && $('#panel')) {
    const fromShortcut = key === 'controles' && document.activeElement?.classList.contains('shortcut');
    detailPanel(current, key);
    if (fromShortcut) $('#panel').scrollIntoView({ block: 'nearest' });
    return;
  }
  stop?.();
  stop = null;
  closePreview?.();
  closePreview = null;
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
  const marker =
    page === 'biblioteca'
      ? libLink(slug || 'recientes')
      : page === 'buscar' || page === 'descubrir'
        ? '#descubrir'
        : page === 'creador'
          ? '#creador/' + slug
          : page === 'juego'
            ? ''
            : '#' + page;
  document.querySelectorAll('nav a,header a.square').forEach((a) => {
    if (a.hash && a.hash === marker) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  const name =
    page === 'creador'
      ? current?.author
      : current?.title || { biblioteca: 'Mis juegos', descubrir: 'Descubrir', buscar: 'Buscar' }[page];
  document.title = (name ? name + ' · ' : '') + 'ROME Games';
  if (page === 'descubrir' || page === 'buscar') return discover(slug);
  if (page === 'biblioteca') return library(slug);
  if (page === 'creador' && current) return creator(current);
  if (page === 'juego' && current) return details(current, key);
  if (!playing) return home();
  main.innerHTML = '<div class="loading">Preparando la partida…</div>';
  try {
    const { mount } = await import(current.web ? './rome-player.js?v=1' : './player.js?v=4');
    if (id !== routeId) return;
    const dispose = await mount(main, current, () => id === routeId);
    if (id !== routeId) {
      dispose?.();
      return;
    }
    stop = dispose;
    try {
      localStorage.setItem(
        'rg.recent',
        JSON.stringify([...new Set([current.id, ...recent().map((g) => g.id)])].slice(0, 6))
      );
    } catch {}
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
loadState();
try {
  const response = await fetch('./catalog.json?v=5');
  games = await response.json();
  route();
} catch {
  main.innerHTML = '<p>No se pudo cargar el catálogo.</p><a class="btn" href="./">Reintentar</a>';
}

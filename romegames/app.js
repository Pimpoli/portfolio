import { request, authorize, application } from './api.js';
import { icon } from './icons.js';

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
  slide = 0,
  filter = 'Todos',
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
const pill = (key, label, active, action) =>
  `<button class="btn" data-act="${action}" aria-pressed="${!!active}">${icon(key)}${label}</button>`;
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
function art(g) {
  return `<div class="art tile${g.tile}"></div>`;
}
function grid(list) {
  return `<div class="grid">${list
    .map(
      (g) => `<a class="card" href="${link(g)}">
    <div class="cover">${art(g)}${pref(g).favorite ? `<span class="liked">${icon('heart')}</span>` : ''}<span class="playhint">${icon('play')}</span></div>
    <h3>${g.title}</h3><div class="meta">${g.genre}<span>${icon('up')}<span data-rate="${g.id}">${rate(g)}</span></span></div>
  </a>`
    )
    .join('')}</div>`;
}
function feature(g) {
  return `<div class="spot ${g.tile ? 'alternate' : 'panorama'}">
    ${g.tile ? art(g) : ''}
    <div class="feature">
      <span class="tag">${icon('star')} Destacado</span>
      <h1><a href="${link(g)}">${g.title}</a></h1>
      <p>${g.description}</p>
      <div class="row"><a class="btn primary" href="#jugar/${g.id}">${icon('play')} Jugar ahora</a>
        <a class="btn glass" href="${link(g)}">${icon('info')} Ver ficha</a>
      </div>
    </div>
    <div class="pager">${control('prev', 'prev', 'Juego anterior')}
      <div class="pages">${games.map((game, i) => `<button data-slide="${i}" aria-label="Mostrar ${game.title}" aria-pressed="${slide === i}"></button>`).join('')}</div>
      ${control('next', 'next', 'Siguiente juego')}</div>
  </div>`;
}
function row(title, list, key) {
  return list.length ? `<section><h2>${icon(key)}${title}</h2>${grid(list)}</section>` : '';
}
function discovery() {
  const tags = ['Todos', ...new Set(games.map((g) => g.genre))];
  return `<div class="listing"><h2>${icon('game')}Explora los juegos</h2>
    <div class="filters">${tags.map((f) => `<button data-filter="${f}" aria-pressed="${filter === f}">${f}</button>`).join('')}</div>
  </div>${grid(games.filter((g) => filter === 'Todos' || filter === g.genre))}`;
}
function home() {
  main.innerHTML = `<section id="featured" aria-label="Juegos destacados">${feature(games[slide])}</section>
    <section id="discover">${discovery()}</section>${row('Vuelve a jugar', recent(), 'clock')}`;
}
function results() {
  const q = plain(search.value.trim());
  const matches = games.filter((g) => plain([g.title, g.genre, g.author].join(' ')).includes(q));
  main.innerHTML =
    `<div class="listing"><h2>${icon('search')}Resultados para “${escape(search.value)}”</h2>
    <button data-act="clear" class="btn">Limpiar búsqueda</button></div>` +
    (matches.length
      ? grid(matches)
      : '<p>No encontramos juegos con esa búsqueda. Prueba con el género o el creador.</p>');
}
function library() {
  const fav = games.filter((g) => pref(g).favorite);
  const news = games.filter((g) => pref(g).alerts);
  const authors = games.filter((g, i) => follows(g) && games.findIndex((x) => x.creator === g.creator) === i);
  main.innerHTML = `<h1>Mis juegos</h1>${row('Vuelve a jugar', recent(), 'clock')}
    <section><h2>${icon('heart')}Favoritos</h2>${
      !logged()
        ? `<p>Entra con Discord para guardar favoritos, votar y seguir a tus creadores.</p>
      <button class="btn discord" data-act="account">${discord}Entrar con Discord</button>`
        : fav.length
          ? grid(fav)
          : '<p>Usa el corazón de la ficha para guardar un juego aquí.</p>'
    }</section>
    ${row('Avisos de juegos', news, 'bell')}
    ${authors.length ? `<section><h2>${icon('user')}Siguiendo</h2>${authors.map((g) => author(g)).join('')}</section>` : ''}
    ${logged() && (authors.length || news.length) ? '<p>Puedes desactivar cada aviso en la ficha del juego o dejar de seguir al creador aquí.</p>' : ''}
    <a href="#inicio" class="btn">Explorar juegos</a>`;
}
function author(g) {
  return `<div class="author"><img width="36" height="36" alt="" src="../img/RocketMeteor.webp">
    <div><small>Creador</small><strong>${g.author}</strong></div>
    <button class="btn" data-act="follow" data-game="${g.id}" aria-pressed="${follows(g)}">${follows(g) ? icon('check') + 'Siguiendo' : icon('follow') + 'Seguir'}</button>
    </div>`;
}
function actions(g) {
  if (social.offline)
    return '<p>No se pudieron cargar los votos ni los avisos. Puedes seguir jugando.</p><button class="btn" data-act="reload">Reintentar</button>';
  const { up, down, favorites } = likes(g),
    total = up + down,
    s = pref(g);
  return `<div class="rating">
    <div class="vote">
      <button data-act="up" aria-label="Me gusta" aria-pressed="${s.vote === 1}">${icon('up')} ${up}</button>
      <button data-act="down" aria-label="No me gusta" aria-pressed="${s.vote === -1}">${icon('down')} ${down}</button>
    </div>
    <div class="ratio"><strong>${rate(g)}</strong>${total ? ` de aprobación <small>· ${total} ${total === 1 ? 'voto' : 'votos'}</small>` : ''}
      <div class="track ${total ? 'voted' : ''}"><i style="width:${total ? (100 * up) / total : 0}%"></i></div></div>
    </div><div class="row tools">
      ${pill('heart', (s.favorite ? 'Guardado' : 'Favorito') + ' · ' + favorites, s.favorite, 'favorite')}
      ${pill('bell', s.alerts ? 'Avisos activos' : 'Notificarme', s.alerts, 'alerts')}
      ${control('share', 'link', 'Copiar enlace')}
    </div>${author(g)}`;
}
function details(g) {
  main.innerHTML = `<a href="#inicio" class="back">${icon('back')}Todos los juegos</a>
  <div class="detail"><div class="preview ${g.tile ? 'alternate' : 'panorama'}">${g.tile ? art(g) : ''}</div>
    <div class="info">
      <div class="overline">${g.genre} <span>·</span> ${icon('user')} 1 jugador</div><h1>${g.title}</h1>
      <a class="primary btn wide" href="#jugar/${g.id}">${icon('play')}Jugar</a><div id="social">${actions(g)}</div>
    </div></div>
    <section class="story"><div><h2>Acerca del juego</h2><p>${g.description}</p>
      <h3>Cómo jugar</h3><p>${g.controls}</p></div>
      <dl>
        <div><dt>Creación</dt><dd>${date(g.created)}</dd></div>
        <div><dt>Última actualización</dt><dd>${date(g.updated)}</dd></div>
        <div><dt>Tamaño del juego</dt><dd>${Math.ceil(g.bytes / 1024)} KB</dd></div>
        <div><dt>Plataforma</dt><dd>Navegador</dd></div>
      </dl></section>
    ${row(
      'Más de ' + g.author,
      games.filter((o) => o !== g),
      'game'
    )}`;
}
function refresh() {
  account.innerHTML = logged()
    ? icon('user') + `<span>${escape(social.name)}</span>`
    : discord + 'Entrar con Discord';
  document.querySelectorAll('[data-rate]').forEach((el) => (el.textContent = rate(find(el.dataset.rate))));
  if ($('#social') && current) $('#social').innerHTML = actions(current);
  else if (location.hash === '#biblioteca' && !search.value && games.length) library();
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
    `<p>Los récords y los juegos recientes se guardan en este dispositivo. Jugar no requiere cuenta.</p>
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
  });
}
function handle(button) {
  const { act, game, field } = button.dataset,
    g = find(game) || current;
  switch (act) {
    case 'clear':
      search.value = '';
      route();
      break;
    case 'close':
      modal.close();
      break;
    case 'next':
    case 'prev': {
      slide = (slide + games.length + (act === 'next' ? 1 : -1)) % games.length;
      $('#featured').innerHTML = feature(games[slide]);
      $('#featured [data-act=' + act + ']').focus({ preventScroll: true });
      break;
    }
    case 'share':
      navigator.clipboard.writeText(location.href).then(
        () => toast('Enlace copiado'),
        () => dialog('Enlace del juego', `<input readonly value="${escape(location.href)}">`)
      );
      break;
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
        for (const key of Object.keys(localStorage)) if (key.startsWith('rg.')) localStorage.removeItem(key);
        toast('Historial y récords borrados');
        modal.close();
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
modal.addEventListener('click', (e) => {
  if (e.target === modal && !modal.matches(':hover')) modal.close();
});
document.addEventListener('click', (event) => {
  const el = event.target.closest('button,a');
  if (!el) return;
  if (el.hash && el.hash === location.hash && !el.target && !el.host?.includes('discord.com')) {
    search.value = '';
    route();
  }
  if (el.dataset.act) handle(el);
  if (el.dataset.filter) {
    filter = el.dataset.filter;
    $('#discover').innerHTML = discovery();
    document.querySelector('[data-filter="' + filter + '"]').focus({ preventScroll: true });
  }
  if (el.dataset.slide) {
    slide = Number(el.dataset.slide);
    $('#featured').innerHTML = feature(games[slide]);
    $('#featured [data-slide="' + slide + '"]').focus({ preventScroll: true });
  }
});
document.addEventListener('keydown', (event) => {
  if (modal.open || stop) return;
  if (event.key === '/' && document.activeElement !== search) {
    event.preventDefault();
    search.focus();
  }
  if (event.key === 'Escape' && document.activeElement === search) {
    search.value = '';
    search.blur();
    route();
  }
});
let routeId = 0;
async function route(query = false) {
  if (!games.length) return;
  const id = ++routeId;
  stop?.();
  stop = null;
  modal.close();
  if (!query) {
    search.value = '';
    window.scrollTo(0, 0);
  }
  const [page, slug] = location.hash.slice(1).split('/');
  current = find(slug);
  const libraryPage = page === 'biblioteca';
  document.body.classList.toggle('playing', Boolean(current && page === 'jugar' && !query));
  document
    .querySelectorAll('nav a')
    .forEach((a) => a.classList.toggle('selected', a.hash === (libraryPage ? '#biblioteca' : '#inicio')));
  document.title = (current ? current.title + ' · ' : libraryPage ? 'Mis juegos · ' : '') + 'ROME Games';
  if (search.value.trim()) return results();
  if (libraryPage) return library();
  if (!current) return home();
  if (page !== 'jugar') return details(current);
  main.innerHTML = '<div class="loading">Preparando la partida…</div>';
  try {
    const { mount } = await import('./player.js');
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
search.addEventListener('input', () => route(true));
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
  const response = await fetch('./catalog.json');
  games = await response.json();
  route();
} catch {
  main.innerHTML = '<p>No se pudo cargar el catálogo.</p><a class="btn" href="./">Reintentar</a>';
}

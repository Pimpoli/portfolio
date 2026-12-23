import { idioma, tr } from './idioma.js?v=1';
import { markedName, escapeHtml } from './accounts.js?v=26';
import {
  character,
  creatorSku,
  equippedItem,
  items,
  names,
  normalize,
} from './appearance.js?v=24';
import { applySkin, defaults, normalizeTheme, savedTheme, styles } from './temas.js?v=25';
import { landscape, sceneLabels } from './escenas.js?v=4';
import { icon } from './icons.js?v=9';
import { imageUrl } from './comunidad-comun.js?v=5';
import { imagen, fondo } from './imagen.js?v=2';
import { paintItems } from './items.js?v=24';
import { proEnabled, inventoryPrice } from './pro.js?v=27';
import { localLooks } from './local-looks.js?v=22';

export function presenceKind(p) {
  if (!p) return '';
  if (p.playing) return 'playing';
  if (p.studio) return 'studio';
  if (p.online) return 'online';
  return '';
}

export const face = (p) => {
  const kind = presenceKind(p);
  const cls = kind === 'playing'
    ? 'here in-game'
    : kind === 'studio'
      ? 'here in-studio'
      : kind === 'online'
        ? 'here'
        : '';
  const label = kind === 'playing'
    ? ' data-status-title="Jugando"'
    : kind === 'studio'
      ? ' data-status-title="En Romevox Studio"'
      : kind === 'online'
        ? ' data-status-title="En línea"'
        : '';
  return `<span class="face-ball${cls ? ' ' + cls : ''}"${label}>${character(p?.avatar, true)}</span>`;
};

export function localDisplayName(person) {
  if (!person) return '';
  if (person.displayName) return person.displayName;
  try {
    const saved = localStorage.getItem('rome.displayName.' + (person.id || ''));
    if (saved && saved.trim().length >= 2) return saved.trim().slice(0, 24);
  } catch {}
  return person.handle || '';
}
const gameTitle = (games, p) => games.find((g) => g.id === p.playing)?.title;
const profile = (p) => `#perfil/${p.userId || p.id}`;
const lastActive = (p) =>
  ({ minutes: tr`Hace menos de una hora`, hours: tr`Hace unas horas`, days: tr`Hace más de un día` })[p.lastSeen] ||
  '';
const covers = {
  slate: tr`Grafito`,
  aurora: tr`Aurora`,
  sunset: tr`Atardecer`,
  orbit: tr`Órbita`,
  sakura: tr`Flor de cerezo`,
  pixel: tr`Arcade`,
  ocean: tr`Océano`,
  eclipse: tr`Eclipse`,
};
const frames = { none: tr`Sin marco`, comet: tr`Cometa`, solar: tr`Sol`, ice: tr`Hielo`, bloom: tr`Flor` };
const groupNames = {
  friends: tr`Amigos`,
  following: tr`Siguiendo`,
  followers: tr`Seguidores`,
  received: tr`Solicitudes`,
  sent: tr`Enviadas`,
  blocked: tr`Bloqueados`,
};
export const direct = (p, label, style = '') =>
  `<a class="${style}" href="#mensajes/${p.id}" data-direct="${p.id}">${label}</a>`;
const portrait = (p, games, esc, menu = false) =>
  `<a href="${profile(p)}" ${menu ? `data-contact="${p.id}" aria-expanded="false"` : ''}>${face(p)}
    <b>${markedName(localDisplayName(p), p)}</b>${p.playing ? `<small>${esc(gameTitle(games, p) || tr`Jugando`)}</small>` : p.studio ? '<small class="who-studio">Romevox Studio</small>' : ''}</a>`;

function popover(el, list, games, esc) {
  const box = el.querySelector('.friend-pop'),
    track = el.querySelector('.faces-track');
  let origin, timer;
  function hide() {
    clearTimeout(timer);
    origin?.setAttribute('aria-expanded', 'false');
    box.hidden = true;
    origin = null;
  }
  function open(a) {
    clearTimeout(timer);
    if (origin === a) return;
    hide();
    const p = list.find((entry) => entry.id === a.dataset.contact);
    const g = games.find((item) => item.id === p.playing);
    origin = a;
    origin.setAttribute('aria-expanded', 'true');
    box.innerHTML =
      (p.chat ? direct(p, icon('message') + `<span>${tr`Chatea con ${esc(p.handle)}`}</span>`) : '') +
      `<a href="${profile(p)}">${icon('user')}${tr`Ver perfil`}</a>` +
      (g ? `<a href="#juego/${g.gameId || g.id}">${icon('play')}<span>${esc(g.title)}</span></a>` : '');
    box.hidden = false;
    const target = a.getBoundingClientRect(),
      parent = el.getBoundingClientRect();
    const centered = target.left - parent.left + (target.width - box.offsetWidth) / 2;
    const roomAbove = target.top > box.offsetHeight + 50;
    const below = target.bottom + box.offsetHeight + 2 <= window.innerHeight;
    const top = below || !roomAbove ? target.bottom + 1 : target.top - box.offsetHeight - 1;
    box.style.left = Math.max(0, Math.min(parent.width - box.offsetWidth, centered)) + 'px';
    box.style.top = top - parent.top + 'px';
  }
  for (const a of track.querySelectorAll('[data-contact]')) {
    a.onpointerenter = (e) => {
      if (e.pointerType === 'mouse') open(a);
    };
    a.onkeydown = (e) => {
      if (e.key === 'ArrowDown' || e.key === ' ') {
        e.preventDefault();
        open(a);
        box.querySelector('a').focus();
      }
    };
    a.onclick = (e) => {
      if (e.pointerType === 'touch' || matchMedia('(hover: none)').matches) {
        e.preventDefault();
        if (origin === a) hide();
        else {
          open(a);
          box.querySelector('a').focus({ preventScroll: true });
        }
      }
    };
    a.onpointerleave = (e) => {
      if (e.pointerType === 'mouse') timer = setTimeout(hide, 180);
    };
  }
  box.onpointerenter = () => clearTimeout(timer);
  box.onpointerleave = hide;
  box.onclick = hide;
  track.onscroll = hide;
  el.onfocusout = (e) => {
    if (!el.contains(e.relatedTarget)) hide();
  };
  el.onkeydown = (e) => {
    if (e.key === 'Escape') {
      origin?.focus();
      hide();
    }
  };
}

export function retryContacts(error) {
  const limited = error?.status === 429;
  const message = limited ? tr`Espera un minuto para volver a consultar tus amigos.` : tr`No se pudo cargar tu lista de amigos.`;
  return `<div class="friend-retry" role="status"><p>${message}</p>
    <button type="button" class="btn" data-retry-friends data-after="${limited ? Date.now() + 60000 : 0}">${tr`Reintentar`}</button></div>`;
}

export async function strip(el, { social, token, games }, esc, api) {
  if (!el) return;
  const me = token && social.profile;
  const add = `<span class="face-ball add-ball" aria-hidden="true">+</span>${tr`Añadir amigos`}`;
  const request = (el.requestId || 0) + 1;
  el.requestId = request;
  if (token && !me && social.offline) {
    el.innerHTML = `<h2>${tr`Amigos`}</h2>` + retryContacts(social.retryAt > Date.now() ? {status:429} : null);
    return;
  }
  if (!me?.handle) {
    el.lastRow = null;
    el.innerHTML = `<h2>${tr`Amigos`}</h2><div class="faces-track">
      ${me ? `<a href="#editar">${add}</a>` : `<button data-act="account">${add}</button>`}
      <p>${me ? tr`Elige un nombre público para conectar con otros jugadores.` : tr`Inicia sesión para añadir amigos.`}</p></div>`;
    return;
  }
  try {
    const data = await api('contacts');
    if (!el.isConnected || el.requestId !== request) return;
    const list = data.friends.sort((a, b) => Number(!!b.online) - Number(!!a.online));
    const shown = list.slice(0, 24),
      stamp = JSON.stringify([me.id, list.length, shown]);
    if (el.lastRow === stamp) return;
    const offset = el.querySelector('.faces-track')?.scrollLeft || 0;
    el.innerHTML = `<h2><a href="#amigos">${tr`Amigos (${list.length})`} <span aria-hidden="true">›</span></a></h2>
      <div class="faces-track"><a href="#personas">${add}</a>
      ${shown.map((p) => portrait(p, games, esc, true)).join('')}
      </div><div class="friend-pop" hidden></div>`;
    el.querySelector('.faces-track').scrollLeft = offset;
    el.lastRow = stamp;
    popover(el, shown, games, esc);
  } catch (err) {
    if (el.isConnected && !el.lastRow && el.requestId === request)
      el.innerHTML = `<h2>${tr`Amigos`}</h2>` + retryContacts(err);
  }
}

export async function friends({ api, slug, q, me, esc, rel, editHelp, searchBox, games, page }) {
  const find = page === 'personas';
  const enhanced = proEnabled('profiles');
  const list = me?.handle ? await api(enhanced ? 'profileContacts' : 'contacts') : {};
  const key = find ? 'find' : Object.hasOwn(groupNames, slug) ? slug : 'friends';
  const all = find ? (await api('find', { query: q })).list : list[key] || [];
  // El servidor cuenta también las amistades que no tienen una tarjeta visible.
  const limit = [50, 100].includes(list.friendLimit) ? list.friendLimit : null;
  const used = Number.isSafeInteger(list.friendCount) ? list.friendCount : list.friends?.length || 0;
  const total = key === 'friends' && limit ? `${used}/${limit}` : all.length;
  const full = limit && used >= limit && ['friends', 'received', 'find'].includes(key);
  if (key === 'friends') all.sort((a, b) => a.handle.localeCompare(b.handle, idioma));
  const selected = key === 'sent' ? 'received' : key === 'blocked' ? 'friends' : key;
  const nav = `<nav class="people-nav" aria-label="${tr`Amistades`}">${[
    'friends',
    'following',
    'followers',
    'received',
  ]
    .map((k) => `<a href="#amigos/${k}" ${k === selected ? 'aria-current="page"' : ''}>${groupNames[k]}</a>`)
    .join('')}</nav>`;
  function card(p) {
    const blocked = key === 'blocked',
      has = (k) => list[k]?.some((r) => r.id === p.id);
    const f = list.friends?.find((r) => r.id === p.id);
    if (f) p = f;
    const g = games.find((entry) => entry.id === p.playing);
    const info = blocked
      ? ''
      : g
        ? `<a class="who-game" href="#juego/${g.gameId || g.id}">${icon('play')} ${esc(g.title)}</a>`
        : p.studio
          ? `<small class="who-studio">${tr`En Romevox Studio`}</small>`
          : `<small>${f ? (p.online ? tr`En línea` : lastActive(p) || tr`Desconectado`) : esc(p.bio || '')}</small>`;
    const actions = blocked
      ? rel(p.id, 'unblock')
      : !me?.handle
        ? ''
        : has('received')
          ? rel(p.id, 'decline') + rel(p.id, 'accept')
          : has('sent')
            ? rel(p.id, 'cancel')
            : ['following', 'followers'].includes(key)
              ? ''
              : f
                ? ''
                : p.accepts === false
                  ? rel(p.id, has('following') ? 'unfollow' : 'follow')
                  : rel(p.id, 'ask') + (find ? rel(p.id, has('following') ? 'unfollow' : 'follow') : '');
    const who = `<strong>${markedName(localDisplayName(p), p)}</strong><small>@${esc(p.handle)}</small>`;
    return `<article class="person-cell" data-who="${esc((localDisplayName(p) + ' ' + p.handle).toLowerCase())}" data-online="${Boolean(p.online || p.playing || p.studio)}">
      ${blocked ? face(p) : `<a href="${profile(p)}" tabindex="-1" aria-hidden="true">${face(p)}</a>`}
      <div class="person-id">${blocked ? who : `<a href="${profile(p)}">${who}</a>`}${info}</div>
      ${f?.chat ? direct(p, icon('message') + `<span>${tr`Chatear con ${esc(p.handle)}`}</span>`, 'person-chat') : ''}
      ${actions ? `<div class="person-actions">${actions}</div>` : ''}</article>`;
  }
  const search = `<label class="inline-search">${icon('search')}<input data-filter-friends type="search" placeholder="${tr`Buscar ${key === 'friends' ? tr`amigos` : tr`en la lista`}`}" aria-label="${tr`Buscar en la lista`}"></label>`;
  const requests = ['received', 'sent'].includes(key);
  const hint = {
    friends: tr`Puedes tener hasta 50 amigos o 100 si tu perfil tiene la insignia azul de verificación. Las solicitudes pendientes no ocupan plazas.`,
    received: tr`Acepta o ignora las solicitudes. Ignorar no envía ningún aviso.`,
    sent: tr`Puedes cancelar una solicitud pendiente.`,
    blocked: tr`Los jugadores bloqueados no pueden contactar contigo.`,
    following: tr`Estas son las personas a las que sigues.`,
    followers: tr`Estas personas siguen tu perfil.`,
  }[key];
  const head = find
    ? searchBox(tr`Buscar por nombre de jugador`, esc(q))
    : `<div class="people-header"><h2>${groupNames[key]} (${total})</h2><details class="people-info"><summary aria-label="${tr`Más información`}">?</summary><div>${hint}${me?.handle ? `<a href="#personas">${tr`Añadir amigos`}</a><a href="#amigos/blocked">${tr`Bloqueados`}</a><a href="#configuracion/privacidad/visibilidad">${tr`Visibilidad`}</a>` : ''}</div></details>${
        requests
          ? `<a href="#amigos/${key === 'sent' ? 'received' : 'sent'}">${key === 'sent' ? tr`Recibidas` : tr`Enviadas`} (${list[key === 'sent' ? 'received' : 'sent']?.length || 0})</a>` +
            (key === 'received' && all.length
              ? `<button type="button" data-ignore="${all.map((p) => p.id).join(',')}">${tr`Ignorar todas`}</button>`
              : '')
          : ['friends', 'blocked'].includes(key)
            ? search
            : ''
      }</div>`;
  const filters =
    key === 'friends'
      ? `<div class="people-filters"><button data-people-filter="all" aria-pressed="true">${tr`Todos`}</button>
    <button data-people-filter="online" aria-pressed="false">${tr`En línea`}</button>
    <a href="#personas" class="people-add">${icon('follow')} ${tr`Añadir amigos`}</a></div>`
      : '';
  return (
    nav +
    head +
    filters +
    (full
      ? `<p class="friend-limit" role="status">${tr`Alcanzaste el límite de ${limit} amigos. Puedes seguir a más personas. Para añadir una amistad, debes tener menos de ${limit}.`}</p>`
      : '') +
    (me?.handle ? '' : editHelp()) +
    (all.length
      ? `<section class="people-grid" data-paging="${['followers', 'following'].includes(key)}">${all.map(card).join('')}</section><nav class="people-page" hidden aria-label="${tr`Páginas`}"><button aria-label="${tr`Anterior`}" data-dir="-1">‹</button><span></span><button aria-label="${tr`Siguiente`}" data-dir="1">›</button></nav><p data-no-friends hidden>${tr`Sin resultados.`}</p>`
      : me?.handle && !find && key !== 'friends'
        ? `<p class="people-empty">${tr`Sin resultados.`}</p>`
        : me?.handle || find
          ? `<div class="blank-state">${icon(find ? 'search' : 'group')}<h2>${find ? tr`Sin resultados` : tr`Esta lista está vacía`}</h2>
        <p>${find ? tr`Busca por el nombre público del jugador.` : tr`Conoce a otros jugadores en una comunidad o busca a alguien por su nombre.`}</p>
        <a class="btn" href="#comunidades">${tr`Explorar comunidades`}</a></div>`
          : '')
  );
}

export function wirePeople(root, { api, reload, handle, again, valid, toast }) {
  const pager = root.querySelector('.people-page');
  let page = 1;
  const filter = () => {
    const mode = root.querySelector('[data-people-filter][aria-pressed=true]')?.dataset.peopleFilter;
    const q = root.querySelector('[data-filter-friends]')?.value.trim().toLowerCase().replace(/^@/, '') || '';
    const paged = !!root.querySelector('[data-paging=true]');
    let n = 0;
    for (const card of root.querySelectorAll('[data-who]')) {
      const matches =
        card.dataset.who.includes(q) && (!mode || mode === 'all' || card.dataset[mode] === 'true');
      card.hidden = !matches || (paged && Math.floor(n / 18) + 1 !== page);
      if (matches) n++;
    }
    const empty = root.querySelector('[data-no-friends]');
    if (empty) empty.hidden = !!n;
    if (pager && paged) {
      pager.hidden = !n;
      pager.querySelector('span').textContent = page;
      pager.firstElementChild.disabled = page <= 1;
      pager.lastElementChild.disabled = page >= Math.ceil(n / 18);
    }
  };
  for (const button of root.querySelectorAll('[data-dir]'))
    button.onclick = () => {
      page += Number(button.dataset.dir);
      filter();
      root.scrollIntoView({ block: 'start' });
    };
  const info = root.querySelector('.people-info');
  if (info) {
    info.onkeydown = (e) => {
      if (e.key === 'Escape') info.open = false;
    };
    info.onfocusout = (e) => {
      if (!info.contains(e.relatedTarget)) info.open = false;
    };
  }
  filter();
  root.querySelector('[data-filter-friends]')?.addEventListener('input', filter);
  for (const button of root.querySelectorAll('[data-people-filter]'))
    button.onclick = () => {
      for (const other of root.querySelectorAll('[data-people-filter]'))
        other.setAttribute('aria-pressed', String(other === button));
      filter();
    };
  const ignore = root.querySelector('[data-ignore]');
  if (ignore)
    ignore.onclick = () => {
      if (!confirm(tr`¿Ignorar todas las solicitudes de amistad de esta lista?`)) return;
      handle(async () => {
        await api('ignoreRequests', { ids: ignore.dataset.ignore.split(',') });
        await reload();
        if (valid()) {
          await again();
          toast(tr`Solicitudes ignoradas`);
        }
      });
    };
  return filter;
}

const stripSection = (title, content, link = '', extra = '') =>
  !content
    ? ''
    : `<section class="profile-shelf ${extra}"><h2>${link ? `<a href="${link}">${title} ›</a>` : title}</h2>
    <div class="profile-swipe"><button data-scroll="-1" aria-label="${tr`Anteriores`}" hidden>‹</button>
    <div class="profile-track">${content}</div><button data-scroll="1" aria-label="${tr`Siguientes`}" hidden>›</button></div></section>`;

function outfit(look, catalog, esc) {
  const v = normalize(look);
  const bare = {
    ...v,
    hat: 0,
    hair: 0,
    glasses: 0,
    jacket: 0,
    pants: 0,
    back: 0,
    cap: 0,
    neck: 0,
    shoulder: 0,
    front: 0,
    waist: 0,
    extraWear: undefined,
    custom: undefined,
  };
  const tile = (art, name, label = tr`Gratis`, href = '#avatar') =>
    `<a class="profile-item" href="${href}"><span>${art}</span><b>${esc(name)}</b><small>${label}</small></a>`;
  const pieces = [...catalog, ...items]
    .filter((i) => i.slot !== 'mark' && equippedItem(v, i))
    .map((i) =>
      tile(
        creatorSku(i.sku)
          ? `<canvas data-piece-sku="${i.sku}"></canvas>`
          : character({ ...bare, [i.slot]: i.index }, false, i.slot),
        i.name,
        i.game ? tr`Premio de juego` : i.price ? icon('star') + i.price : tr`Gratis`,
        '#mercado/' + i.sku,
      ),
    );
  if (!v.jacket && !v.custom?.jacket)
    pieces.push(tile(character(bare, false, 'jacket'), v.tints?.suit ? tr`Camiseta` : tr`Camiseta · ${names[v.suit]}`));
  if (!v.pants) pieces.push(tile(character(bare, false, 'pants'), v.tints?.legs ? tr`Pantalón` : tr`Pantalón · ${names[v.legs]}`));
  pieces.push(tile(character(bare), tr`Clásico R${v.rig}`));
  const moves = [tr`Reposo`, tr`Caminar`, tr`Saludar`, tr`Bailar`];
  pieces.push(
    tile(
      `<span class="worn-motion motion-${v.motion}">${character(bare)}</span>`,
      tr`${moves[v.motion]} · Animación`,
    ),
  );
  return pieces.join('');
}

const validOption = (group, key) => typeof key === 'string' && Object.hasOwn(group, key);
function profileTheme(person) {
  const raw = person.theme || {};
  const skin = raw.skin && validOption(sceneLabels, raw.skin.scene) ? normalizeTheme(raw.skin) : null;
  const cover =
    validOption(covers, raw.cover) || validOption(sceneLabels, raw.cover) || (skin && raw.cover === 'theme')
      ? raw.cover
      : 'slate';
  return {
    skin,
    cover,
    frame: validOption(frames, raw.frame) ? raw.frame : 'none',
    zoom: Number.isInteger(raw.zoom) && raw.zoom >= 100 && raw.zoom <= 180 ? raw.zoom : 100,
  };
}

function setProfileTheme(root, theme) {
  const top = root.querySelector('.profile-top');
  const background = top.querySelector('.profile-view');
  const { skin, cover, frame, zoom } = theme;
  top.dataset.cover = cover;
  top.dataset.frame = frame;
  top.style.setProperty('--cover-zoom', zoom / 100);
  // Las variables se limitan al perfil, incluido al visitar el de otra persona.
  if (skin) applySkin(skin, root);
  else root.removeAttribute('data-pro-skin');
  if (skin && cover === 'theme') applySkin(skin, background);
  else if (validOption(sceneLabels, cover)) applySkin(defaults(cover), background);
  else background.removeAttribute('data-pro-skin');
  const link = root.querySelector('.profile-design');
  link.hidden = !skin;
  if (skin) {
    link.href = '#temas/' + [...skin.colors, skin.pattern, skin.scene].join('-');
    link.textContent = sceneLabels[skin.scene] + ' · ' + styles[skin.pattern];
  }
}

function themePicker(p, me) {
  const selected = profileTheme(p);
  const radio = (group, list) =>
    Object.entries(list)
      .map(
        ([value, title]) => `<label title="${title}">
    <input type="radio" name="${group}" value="${value}" ${selected[group] === value ? 'checked' : ''}>
    <span data-${group}="${value}"><i aria-hidden="true"></i>${title}</span></label>`,
      )
      .join('');
  return `<section class="theme-sheet" id="profile-theme" hidden aria-label="${tr`Personalizar el perfil`}">
    <div><h2>${tr`Tema del perfil`}</h2><a href="#temas">${tr`Crear un tema ›`}</a></div>
    <div class="theme-select">
      <label>${tr`Colores y diseño`}
      <select name="skin">
        <option value="none">${tr`Predeterminado`}</option>
        ${selected.skin ? `<option value="current" selected>${tr`Actual · ${sceneLabels[selected.skin.scene]} · ${styles[selected.skin.pattern]}`}</option>` : ''}
        <option value="local">${tr`Usar mi tema del sitio`}</option>
        ${Object.entries(sceneLabels)
          .map(([id, name]) => `<option value="${id}">${name}</option>`)
          .join('')}
      </select></label>
      <label>${tr`Patrón`}
      <select name="pattern">
        ${Object.entries(styles)
          .map(
            ([id, name]) =>
              `<option value="${id}" ${id === selected.skin?.pattern ? 'selected' : ''}>${name}</option>`,
          )
          .join('')}
      </select></label>
    </div>
    <fieldset class="theme-bgs"><legend>${tr`Fondo del Personaje`}</legend>
      <div>${radio('cover', { theme: tr`Del tema`, ...sceneLabels, ...covers })}</div>
    </fieldset>
    <fieldset class="theme-rings"><legend>${tr`Marco de perfil`}</legend><div>${radio('frame', frames)}</div></fieldset>
    <label class="theme-zoom">${tr`Zoom del Personaje`} <input type="range" min="100" max="180" step="5" name="zoom" value="${selected.zoom}"><output>${selected.zoom}%</output></label>
    <label class="theme-seen"><input type="checkbox" name="seen" ${me.showOnline && p.shareLastSeen ? 'checked' : ''} ${me.showOnline ? '' : 'disabled'}>
      ${tr`Mostrar mi última conexión a quienes pueden ver mi estado`}</label>
    <small><a href="#configuracion/privacidad/visibilidad">${me.showOnline ? tr`Elegir quién puede ver mi actividad` : tr`Activar mi estado en línea`}</a></small>
    <div class="theme-actions"><small>${tr`El diseño será visible en tu perfil público.`}</small>
      <button type="button" class="btn" data-discard>${tr`Cancelar`}</button>
      <button type="button" class="btn primary" data-theme-save>${tr`Guardar`}</button>
    </div></section>`;
}

function earnedBadges(games, esc) {
  return games
    .flatMap((g) => {
      let score;
      try {
        score = Number(localStorage.getItem('rg.best.' + g.id));
      } catch {
        return [];
      }
      if (!Number.isFinite(score) || !score) return [];
      return (g.badges || [])
        .filter((b) => b.score <= score)
        .map(
          (
            b,
            i,
          ) => `<a class="profile-item earned-badge" href="#juego/${g.gameId || g.id}/insignias" title="${tr`${esc(g.title)} · En este dispositivo`}">
      <span><i data-tier="${i % 3}">${imagen(g.icon, { ancho: '120px' })}${icon('medal')}</i></span><b>${esc(b.title)}</b></a>`,
        );
    })
    .join('');
}

function wireConnections(root, p, api, valid) {
  const dialog = root.querySelector('.profile-people');
  if (!dialog) return;
  const content = dialog.querySelector('[data-list-content]');
  const pager = dialog.querySelector('footer');
  const close = dialog.querySelector('[data-close-list]');
  const prev = pager.firstElementChild;
  const next = pager.lastElementChild;
  let serial = 0;
  const hide = () => {
    serial++;
    if (dialog.close) dialog.close();
    else dialog.open = false;
  };
  dialog.oncancel = () => {
    serial++;
  };
  dialog.onclick = (e) => {
    if (e.target.closest('a') || e.target === dialog) hide();
  };
  close.onclick = hide;
  async function load(kind, page = 1) {
    const request = ++serial;
    dialog.querySelector('h2').textContent = kind === 'mutual' ? tr`Amigos en común` : groupNames[kind];
    pager.hidden = true;
    content.textContent = tr`Cargando…`;
    if (!dialog.open) {
      if (dialog.showModal) dialog.showModal();
      else dialog.open = true;
    }
    close.focus({ preventScroll: true });
    try {
      const data = await api('profileList', { id: p.id, kind, page });
      if (!valid() || serial !== request || !dialog.open) return;
      const rows = data.list
        .map(
          (person) =>
            `<a href="${profile(person)}">${face(person)}<span><b>${markedName(person.handle, person)}</b><small>@${escapeHtml(person.handle)}</small></span><i aria-hidden="true">›</i></a>`,
        )
        .join('');
      content.innerHTML = rows || `<p>${tr`No hay personas visibles en esta lista.`}</p>`;
      content.scrollTop = 0;
      pager.hidden = data.pages <= 1;
      pager.querySelector('span').textContent = data.page + ' / ' + data.pages;
      prev.disabled = data.page <= 1;
      next.disabled = data.page >= data.pages;
      prev.onclick = () => load(kind, data.page - 1);
      next.onclick = () => load(kind, data.page + 1);
    } catch (error) {
      if (!valid() || serial !== request) return;
      content.textContent =
        error?.status === 403 ? tr`Esta lista es privada.` : tr`No se pudo cargar la lista. Inténtalo de nuevo.`;
    }
  }
  for (const button of root.querySelectorAll('[data-profile-list]')) {
    button.onclick = () => load(button.dataset.profileList);
  }
}

function wireProfileTools(root, toast, { api, handle, view, valid }) {
  const p = view.person;
  const tryOn = root.querySelector('[data-profile-try]');
  if (tryOn)
    tryOn.onclick = () => {
      if (!valid()) return;
      const local = localLooks(view.visitor);
      if (!local.sendToSandbox(p.avatar, local.stage)) {
        toast(tr`No se pudo guardar temporalmente el conjunto en este navegador.`);
        return;
      }
      location.hash = '#avatar/sandbox';
    };
  const like = root.querySelector('button[data-profile-like]');
  if (like)
    like.onclick = () =>
      handle(async () => {
        const next = await api('profileLike', { id: p.id, enabled: !p.liked });
        if (!valid()) return;
        Object.assign(p, next);
        like.setAttribute('aria-pressed', String(p.liked));
        like.title = p.liked ? tr`Quitar Me gusta` : tr`Me gusta`;
        like.setAttribute('aria-label', (p.liked ? tr`Quitar Me gusta` : tr`Me gusta`) + ' · ' + p.likes);
        like.querySelector('span').textContent = p.likes;
      });
  wireConnections(root, p, api, valid);
  for (const button of root.querySelectorAll('[data-section]'))
    button.onclick = () => {
      root.querySelector('.profile-more').open = false;
      root.querySelector('.' + button.dataset.section)?.scrollIntoView({ block: 'center' });
    };
  const picker = root.querySelector('.theme-sheet');
  let selected = profileTheme(p);
  setProfileTheme(root, selected);
  if (!picker) return;
  const button = root.querySelector('[data-profile-theme]');
  const grab = (s) => picker.querySelector(s);
  const skinSelect = grab('[name="skin"]');
  const patternSelect = grab('[name="pattern"]');
  const themeBG = grab('input[value="theme"]');
  const local = savedTheme();
  const choice = () => {
    const key = skinSelect.value;
    if (key === 'current') return selected.skin;
    if (key === 'local') return local;
    return validOption(sceneLabels, key) ? defaults(key) : null;
  };
  const read = () => ({
    skin: choice() ? { ...choice(), pattern: patternSelect.value } : null,
    cover: grab('[name="cover"]:checked').value,
    frame: grab('[name="frame"]:checked').value,
    zoom: Number(grab('[name="zoom"]').value),
    lastSeen: grab('[name="seen"]').checked,
  });
  const update = (data) => {
    setProfileTheme(root, data);
    grab('output').textContent = data.zoom + '%';
    patternSelect.disabled = !data.skin;
    themeBG.disabled = !data.skin;
    if (data.skin) applySkin(data.skin, themeBG.nextElementSibling.querySelector('i'));
    else themeBG.nextElementSibling.querySelector('i').removeAttribute('data-pro-skin');
  };
  let saved = { ...selected, lastSeen: grab('[name="seen"]').checked };
  function close() {
    picker.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    button.focus({ preventScroll: true });
  }
  function restore() {
    skinSelect.value = saved.skin ? 'current' : 'none';
    patternSelect.value = saved.skin?.pattern || 'paisaje';
    grab('[name="cover"][value="' + saved.cover + '"]').checked = true;
    grab('[name="frame"][value="' + saved.frame + '"]').checked = true;
    grab('[name="zoom"]').value = saved.zoom;
    grab('[name="seen"]').checked = saved.lastSeen;
    update(saved);
  }
  function cancel() {
    restore();
    close();
  }
  button.onclick = () => {
    if (!picker.hidden) return cancel();
    if (!picker.dataset.ready) {
      for (const el of picker.querySelectorAll('[data-cover]')) {
        if (validOption(sceneLabels, el.dataset.cover)) {
          const muestra = el.querySelector('i');
          muestra.style.background = 'center';
          fondo(muestra, landscape(el.dataset.cover));
        }
      }
      picker.dataset.ready = '1';
    }
    restore();
    picker.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    skinSelect.focus({ preventScroll: true });
  };
  if (location.hash.split('/')[2] === 'tema') button.click();
  picker.oninput = (event) => {
    if (event.target === skinSelect) {
      const skin = choice();
      patternSelect.value = skin?.pattern || 'paisaje';
      if (skin) themeBG.checked = true;
      else if (themeBG.checked) grab('[name="cover"][value="slate"]').checked = true;
    } else if (event.target === patternSelect) themeBG.checked = true;
    update(read());
  };
  picker.onkeydown = (e) => {
    if (e.key === 'Escape') cancel();
  };
  grab('[data-discard]').onclick = cancel;
  grab('[data-theme-save]').onclick = () =>
    handle(async () => {
      const draft = read();
      picker.inert = true;
      button.disabled = true;
      try {
        await api('profileTheme', draft);
        if (!valid()) return;
        saved = selected = draft;
        let option = skinSelect.querySelector('[value="current"]');
        if (draft.skin) {
          if (!option) {
            option = document.createElement('option');
            option.value = 'current';
            skinSelect.insertBefore(option, skinSelect.options[1]);
          }
          option.textContent = tr`Actual · ${sceneLabels[draft.skin.scene]} · ${styles[draft.skin.pattern]}`;
        } else option?.remove();
        picker.inert = false;
        button.disabled = false;
        close();
        toast(tr`Tema del perfil guardado`);
      } finally {
        picker.inert = false;
        button.disabled = false;
      }
    });
}

export async function profilePage({
  id,
  me,
  view,
  get,
  api,
  editHelp,
  nav,
  rel,
  report,
  editPrompt,
  esc,
  badge,
}) {
  if (!id && !me?.handle) return editHelp();
  const p = await api('profile', { id: id || me.id });
  const own = p.id === me?.id,
    { games, social } = get();
  view.look = p.avatar;
  view.person = p;
  view.visitor = me;
  const enhanced = proEnabled('profiles');
  const theme = profileTheme(p);
  const mutual = p.mutualCount ?? p.mutualIds?.length ?? 0;
  const common = mutual
    ? `<button class="mutual-list" data-profile-list="mutual" aria-haspopup="dialog">${mutual} ${mutual === 1 ? tr`amigo en común` : tr`amigos en común`} ›</button>`
    : '';
  const likeIcon = icon('heart') + `<span>${p.likes || 0}</span>`;
  const likes = !enhanced
    ? ''
    : !own && me?.handle
      ? `<button data-profile-like aria-pressed="${!!p.liked}" title="${p.liked ? tr`Quitar Me gusta` : tr`Me gusta`}" aria-label="${p.liked ? tr`Quitar Me gusta` : tr`Me gusta`} · ${p.likes || 0}">${likeIcon}</button>`
      : `<span data-profile-like title="${tr`Me gusta en el perfil`}">${likeIcon}</span>`;
  const editTheme = own
    ? `<button class="btn" data-profile-theme aria-controls="profile-theme" aria-expanded="false">${tr`Editar tema`}</button>`
    : '';
  if (own && p.online === undefined) {
    const vis = me?.presence || (me?.showOnline ? 'friends' : 'none');
    if (vis !== 'none') {
      p.online = true;
      if (social.studioConnected) p.studio = true;
    }
  }
  const playing = games.find((g) => g.id === p.playing);
  const actions = own
    ? editTheme + nav('editar', tr`Editar perfil`) + nav('avatar', tr`Editar Personaje`)
    : !me?.handle
      ? editPrompt()
      : p.friend
        ? p.chat
          ? direct(p, tr`${icon('message')} Chatear`, 'btn primary')
          : me.chat
            ? `<span class="profile-status">${tr`Amigos`}</span>`
            : nav('mensajes/chats', tr`Activar chat`)
        : p.received
          ? rel(p.id, 'decline') + rel(p.id, 'accept')
          : p.sent
            ? rel(p.id, 'cancel')
            : p.accepts
              ? rel(p.id, 'ask')
              : rel(p.id, p.follows ? 'unfollow' : 'follow');
  const link = `<button type="button" data-copy-profile="${profile(p)}">${tr`Copiar enlace`}</button>`;
  const quickTry = !own && me?.handle && !p.friend && !p.received && !p.sent;
  const tryOn = enhanced
    ? `<button type="button" class="btn" data-profile-try title="${tr`Probar este atuendo sin cambiar tu Personaje público`}">${tr`Probar en Sandbox`}</button>`
    : '';
  const extra = own
    ? nav('inventario', enhanced ? tr`Inventario · ${inventoryPrice(me)} ★` : tr`Inventario`) +
      nav('biblioteca/favoritos', tr`Favoritos`) +
      nav('configuracion/privacidad/visibilidad', tr`Visibilidad`) +
      tryOn
    : (p.friend && p.chat ? `<button type="button" data-profile-gift>${tr`Mandar un regalo`}</button>` : '') +
      (me?.handle && (p.friend || p.received || p.sent || p.accepts)
        ? rel(p.id, p.follows ? 'unfollow' : 'follow')
        : '') +
      `<button data-section="profile-current">${tr`Ropa equipada`}</button>` +
      (quickTry ? '' : tryOn) +
      (p.favorites?.length ? `<button data-section="profile-favorites">${tr`Favoritos`}</button>` : '') +
      (p.friend ? rel(p.id, 'remove') : '') +
      (me?.handle ? rel(p.id, 'block') + report('person', p.id) : '');
  const counters = ['friends', 'followers', 'following']
    .map((k) => {
      const noun = p[k] === 1 ? { friends: tr`Amigo`, followers: tr`Seguidor` }[k] || groupNames[k] : groupNames[k];
      const count = `<b>${p[k]}</b> ${noun}`;
      if (own) return `<a href="#amigos/${k}">${count}</a>`;
      return p.openLists?.includes(k)
        ? `<button type="button" data-profile-list="${k}" aria-haspopup="dialog">${count}</button>`
        : `<span title="${tr`Lista privada`}">${count}</span>`;
    })
    .join('');
  const gameList = (ids) =>
    (ids || [])
      .map((id) => games.find((g) => g.id === id))
      .filter(Boolean)
      .map((g) => {
        const stats = social.stats?.[g.id],
          live = social.plays?.[g.id]?.live;
        const votes = stats?.up + stats?.down;
        return `<a class="profile-item" href="#juego/${g.gameId || g.id}"><span>${imagen(g.icon, { ancho: '140px' })}</span>
      <b>${esc(g.title)}</b><small>${votes ? icon('up') + Math.round((stats.up * 100) / votes) + '%' : ''} ${Number.isFinite(live) ? icon('user') + live : ''}</small></a>`;
      })
      .join('');
  const groups = (p.communities || [])
    .map((c) => {
      const image = c.icon
        ? imagen(imageUrl(c.icon), { ancho: '140px' })
        : badge(c);
      const role = { owner: tr`Propietario`, member: tr`Miembro`, mod: tr`Moderador` }[c.role];
      return `<a class="profile-item" href="#comunidad/${c.clubId || c.id}"><span>${image}${c.role === 'owner' ? `<em>${tr`Propietario`}</em>` : ''}</span>
      <b>${markedName(c.name, c, true)}</b><small>${c.members} ${c.members === 1 ? tr`miembro` : tr`miembros`}</small><small>${role}</small></a>`;
    })
    .join('');
  const last = enhanced && p.friend && lastActive(p);
  return `<section class="profile-top" data-cover="${theme.cover}" data-frame="${theme.frame}" style="--cover-zoom:${theme.zoom / 100}">
    <div class="profile-view"></div>
    <a class="profile-design" title="${tr`Vista previa del tema`}" hidden></a>
    <div class="profile-identity">
      ${face(p)}
      <div class="profile-name"><div><h2>${markedName(localDisplayName(p), p)}</h2>${likes}</div>
        <small>@${esc(p.handle)}${playing ? tr` · Jugando` : p.studio ? tr` · En Romevox Studio` : p.online ? tr` · En línea` : last ? ' · ' + last : ''}</small>
        ${common}
        ${editTheme ? `<div class="profile-tools"><a href="#configuracion/herramientas">${tr`Herramientas`}</a><a href="#temas"><span>${tr`Temas del sitio ›`}</span></a></div>` : ''}
        ${p.bio ? `<p>${esc(p.bio)}</p>` : ''}</div>
      <div class="profile-actions">
        ${playing ? `<a class="profile-playing" href="#juego/${playing.gameId || playing.id}">${imagen(playing.icon, { ancho: '36px' })}${esc(playing.title)}${icon('play')}</a>` : ''}
        <div>${actions}${quickTry ? tryOn : ''}
        <details class="profile-more"><summary aria-label="${tr`Más acciones`}">•••</summary>
        <div>${extra}${link}${p.userId ? `<small>ID · ${Number(p.userId)}</small>` : ''}</div></details></div>
      </div>
      <div class="profile-numbers">${counters}</div>
    </div>
  </section>
  ${editTheme ? themePicker(p, me) : ''}
  ${
    !own && p.openLists?.length
      ? `<dialog class="profile-people" aria-labelledby="profile-list-title">
    <div><div class="profile-list-heading"><div><h2 id="profile-list-title"></h2><small>@${esc(p.handle)}</small></div>
      <button type="button" data-close-list aria-label="${tr`Cerrar`}">×</button></div>
    <div data-list-content aria-live="polite"></div>
    <footer hidden><button type="button" class="btn">${tr`Anterior`}</button><span></span><button type="button" class="btn">${tr`Siguiente`}</button></footer>
    </div></dialog>`
      : ''
  }
  ${stripSection(tr`Ropa actual`, outfit(p.avatar, social.creatorItems || [], esc), '', 'profile-current')}
  ${stripSection(tr`Juegos`, gameList(p.createdGames))}
  ${stripSection(tr`Favoritos`, gameList(p.favorites), own ? '#biblioteca/favoritos' : '', 'profile-favorites')}
  ${stripSection(tr`Amigos (${p.friends})`, (p.friendList || []).map((f) => portrait(f, games, esc)).join(''), own ? '#amigos' : '', 'profile-friends')}
  ${stripSection(tr`Comunidades`, groups, own ? '#comunidades/mias' : '', 'profile-groups')}
  ${own ? stripSection(tr`Insignias`, earnedBadges(games, esc), '#biblioteca/insignias') : ''}`;
}

export function wireProfile(root, toast, context) {
  wireProfileTools(root, toast, context);
  if (root.querySelector('[data-piece-sku]')) paintItems(root);
  for (const list of root.querySelectorAll('.profile-track')) {
    const prev = list.previousElementSibling,
      next = list.nextElementSibling;
    const sync = () => {
      prev.hidden = list.scrollLeft < 2;
      next.hidden = list.scrollWidth - list.scrollLeft - list.clientWidth < 2;
    };
    prev.onclick = next.onclick = (e) =>
      list.scrollBy({
        left: Number(e.currentTarget.dataset.scroll) * list.clientWidth * 0.85,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
    list.onscroll = sync;
    const watch = new ResizeObserver(sync);
    watch.observe(list);
    sync();
  }
  const more = root.querySelector('.profile-more');
  for (const menu of root.querySelectorAll('.profile-more')) {
    menu.onkeydown = (e) => {
      if (e.key === 'Escape') {
        menu.open = false;
        menu.querySelector('summary').focus();
      }
    };
    menu.onfocusout = (e) => {
      if (!menu.contains(e.relatedTarget)) menu.open = false;
    };
  }
  const gift = root.querySelector('[data-profile-gift]');
  if (gift)
    gift.onclick = async () => {
      more.open = false;
      const { regalar } = await import('./regalos.js?v=12');
      void regalar(context.view.person, { api: context.api, get: context.get, refresh: context.refresh, alMandar: () => toast(tr`Regalo enviado. Sale en su chat.`) });
    };
  root.querySelector('[data-copy-profile]').onclick = async (e) => {
    const url = new URL(location.pathname + e.currentTarget.dataset.copyProfile, location.origin).href;
    more.open = false;
    try {
      await navigator.clipboard.writeText(url);
      toast(tr`Enlace copiado`);
    } catch {
      window.prompt(tr`Copia el enlace al perfil`, url);
    }
  };
}

import { markedName } from './accounts.js?v=4';
import { character, creatorSku, equippedItem, hairStyles, items, names, normalize } from './appearance.js?v=6';
import { icon } from './icons.js?v=8';
import { paintItems } from './items.js?v=3';
import { proEnabled, inventoryPrice } from './pro.js?v=2';
import { localLooks } from './local-looks.js?v=2';

export const face = (p) =>
  `<span class="face-ball ${p.online || p.playing ? 'here' : ''} ${p.playing ? 'in-game' : ''}">${character(p.avatar, true)}</span>`;
const gameTitle = (games, p) => games.find((g) => g.id === p.playing)?.title;
const time = (t) =>
  new Date(t * 1000).toLocaleString('es-MX', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
const profile = (p) => `#perfil/${p.userId || p.id}`;
const lastActive = (p) =>
  ({ minutes: 'Hace menos de una hora', hours: 'Hace unas horas', days: 'Hace más de un día' })[p.lastSeen] || '';
const covers = {
  slate: 'Grafito',
  aurora: 'Aurora',
  sunset: 'Atardecer',
  orbit: 'Órbita',
  sakura: 'Flor de cerezo',
  pixel: 'Arcade',
  ocean: 'Océano',
  eclipse: 'Eclipse',
};
const frames = { none: 'Sin marco', comet: 'Cometa', solar: 'Sol', ice: 'Hielo', bloom: 'Flor' };
const trustedLabel = (trusted) => (trusted ? 'Quitar de confianza' : 'Añadir a confianza');
const groupNames = {
  friends: 'Amigos',
  following: 'Siguiendo',
  followers: 'Seguidores',
  received: 'Solicitudes',
  sent: 'Enviadas',
  blocked: 'Bloqueados',
};
export const direct = (p, label, style = '') =>
  `<a class="${style}" href="#mensajes/${p.id}" data-direct="${p.id}">${label}</a>`;
const portrait = (p, games, esc, menu = false) =>
  `<a href="${profile(p)}" ${menu ? `data-contact="${p.id}" aria-expanded="false"` : ''}>${face(p)}
    <b>${markedName(p.handle, p)}</b>${p.playing ? `<small>${esc(gameTitle(games, p) || 'Jugando')}</small>` : ''}</a>`;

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
      (p.chat ? direct(p, icon('message') + `<span>Chatea con ${esc(p.handle)}</span>`) : '') +
      `<a href="${profile(p)}">${icon('user')}Ver perfil</a>` +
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

export async function strip(el, { social, token, games }, esc, api) {
  if (!el) return;
  const me = token && social.profile;
  const add = '<span class="face-ball add-ball" aria-hidden="true">+</span>Añadir amigos';
  const request = (el.requestId || 0) + 1;
  el.requestId = request;
  if (!me?.handle) {
    el.lastRow = null;
    el.innerHTML = `<h2>Amigos</h2><div class="faces-track">
      ${me ? `<a href="#editar">${add}</a>` : `<button data-act="account">${add}</button>`}
      <p>${me ? 'Elige un nombre público para conectar con otros jugadores.' : 'Inicia sesión para añadir amigos.'}</p></div>`;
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
    el.innerHTML = `<h2><a href="#amigos">Amigos (${list.length}) <span aria-hidden="true">›</span></a></h2>
      <div class="faces-track"><a href="#personas">${add}</a>
      ${shown.map((p) => portrait(p, games, esc, true)).join('')}
      </div><div class="friend-pop" hidden></div>`;
    el.querySelector('.faces-track').scrollLeft = offset;
    el.lastRow = stamp;
    popover(el, shown, games, esc);
  } catch {
    if (el.isConnected && !el.lastRow && el.requestId === request)
      el.innerHTML =
        '<h2>Amigos</h2><p>No se pudieron cargar tus contactos. <a href="#amigos">Ver amigos ›</a></p>';
  }
}

export async function friends({ api, slug, q, me, esc, rel, editHelp, searchBox, games, page }) {
  const find = page === 'personas';
  const enhanced = proEnabled('profiles');
  const list = me?.handle ? await api(enhanced ? 'profileContacts' : 'contacts') : {};
  const key = find ? 'find' : Object.hasOwn(groupNames, slug) ? slug : 'friends';
  const all = find ? (await api('find', { query: q })).list : list[key] || [];
  if (key === 'friends')
    all.sort((a, b) => Number(!!b.trusted) - Number(!!a.trusted) || a.handle.localeCompare(b.handle, 'es'));
  const selected = key === 'sent' ? 'received' : key === 'blocked' ? 'friends' : key;
  const nav = `<nav class="people-nav" aria-label="Amistades">${['friends', 'following', 'followers', 'received']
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
        : `<small>${f ? (p.online ? 'Conectado' : lastActive(p) || 'Sin actividad visible') : esc(p.bio || '')}</small>`;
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
    const who = `<strong>${markedName(p.handle, p)}</strong><small>@${esc(p.handle)}${p.trusted ? ' · Confiable' : ''}</small>`;
    return `<article class="person-cell" data-who="${esc(p.handle.toLowerCase())}" data-online="${Boolean(p.online)}" data-trusted="${Boolean(p.trusted)}">
      ${blocked ? face(p) : `<a href="${profile(p)}" tabindex="-1" aria-hidden="true">${face(p)}</a>`}
      <div class="person-id">${blocked ? who : `<a href="${profile(p)}">${who}</a>`}${info}</div>
      ${f?.chat ? direct(p, icon('message') + `<span>Chatear con ${esc(p.handle)}</span>`, 'person-chat') : ''}
      ${actions ? `<div class="person-actions">${actions}</div>` : ''}</article>`;
  }
  const search = `<label class="inline-search">${icon('search')}<input data-filter-friends type="search" placeholder="Buscar ${key === 'friends' ? 'amigos' : 'en la lista'}" aria-label="Buscar en la lista"></label>`;
  const requests = ['received', 'sent'].includes(key);
  const hint = {
    friends: enhanced
      ? 'La lista de confianza es privada. Añade a un amigo desde su perfil y decide en Visibilidad qué actividad compartir.'
      : 'Busca por nombre o filtra por los amigos conectados.',
    received: 'Acepta o ignora las solicitudes. Ignorar no envía ningún aviso.',
    sent: 'Puedes cancelar una solicitud pendiente.',
    blocked: 'Los jugadores bloqueados no pueden contactar contigo.',
    following: 'Estas son las personas a las que sigues.',
    followers: 'Estas personas siguen tu perfil.',
  }[key];
  const head = find
    ? searchBox('Buscar por nombre de jugador', esc(q))
    : `<div class="people-header"><h2>${groupNames[key]} (${all.length})</h2><details class="people-info"><summary aria-label="Más información">?</summary><div>${hint}${me?.handle ? '<a href="#personas">Añadir amigos</a><a href="#amigos/blocked">Bloqueados</a><a href="#configuracion/privacidad/visibilidad">Visibilidad</a>' : ''}</div></details>${
        requests
          ? `<a href="#amigos/${key === 'sent' ? 'received' : 'sent'}">${key === 'sent' ? 'Recibidas' : 'Enviadas'} (${list[key === 'sent' ? 'received' : 'sent']?.length || 0})</a>` +
            (key === 'received' && all.length
              ? `<button type="button" data-ignore="${all.map((p) => p.id).join(',')}">Ignorar todas</button>`
              : '')
          : ['friends', 'blocked'].includes(key)
            ? search
            : ''
      }</div>`;
  const filters =
    key === 'friends'
      ? `<div class="people-filters"><button data-people-filter="all" aria-pressed="true">Todos</button>
    ${enhanced ? '<button data-people-filter="trusted" aria-pressed="false">Confiable</button>' : '<button data-people-filter="online" aria-pressed="false">En línea</button>'}
    <a href="#personas" class="people-add">${icon('follow')} Añadir amigos</a></div>`
      : '';
  return (
    nav +
    head +
    filters +
    (me?.handle ? '' : editHelp()) +
    (all.length
      ? `<section class="people-grid" data-paging="${['followers', 'following'].includes(key)}">${all.map(card).join('')}</section><nav class="people-page" hidden aria-label="Páginas"><button aria-label="Anterior" data-dir="-1">‹</button><span></span><button aria-label="Siguiente" data-dir="1">›</button></nav><p data-no-friends hidden>Sin resultados.</p>`
      : me?.handle && !find && key !== 'friends'
        ? '<p class="people-empty">Sin resultados.</p>'
        : me?.handle || find
          ? `<div class="blank-state">${icon(find ? 'search' : 'group')}<h2>${find ? 'Sin resultados' : 'Esta lista está vacía'}</h2>
        <p>${find ? 'Busca por el nombre público del jugador.' : 'Conoce a otros jugadores en una comunidad o busca a alguien por su nombre.'}</p>
        <a class="btn" href="#comunidades">Explorar comunidades</a></div>`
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
      const matches = card.dataset.who.includes(q) && (!mode || mode === 'all' || card.dataset[mode] === 'true');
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
      if (!confirm('¿Ignorar todas las solicitudes de amistad de esta lista?')) return;
      handle(async () => {
        await api('ignoreRequests', { ids: ignore.dataset.ignore.split(',') });
        await reload();
        if (valid()) {
          await again();
          toast('Solicitudes ignoradas');
        }
      });
    };
}

const stripSection = (title, content, link = '', extra = '') =>
  !content
    ? ''
    : `<section class="profile-shelf ${extra}"><h2>${link ? `<a href="${link}">${title} ›</a>` : title}</h2>
    <div class="profile-swipe"><button data-scroll="-1" aria-label="Anteriores" hidden>‹</button>
    <div class="profile-track">${content}</div><button data-scroll="1" aria-label="Siguientes" hidden>›</button></div></section>`;

function outfit(look, catalog, esc) {
  const v = normalize(look);
  const bare = { ...v, hat: 0, hair: 0, glasses: 0, jacket: 0, pants: 0, back: 0, cap: 0, custom: undefined };
  const tile = (art, name, label = 'Incluido', href = '#avatar') =>
    `<a class="profile-item" href="${href}"><span>${art}</span><b>${esc(name)}</b><small>${label}</small></a>`;
  const pieces = [...catalog, ...items]
    .filter((i) => equippedItem(v, i))
    .map((i) =>
      tile(
        creatorSku(i.sku)
          ? `<canvas data-piece-sku="${i.sku}"></canvas>`
          : character({ ...bare, [i.slot]: v[i.slot] }, false, i.slot),
        i.name,
        i.included ? 'Incluido' : i.game ? 'Premio de juego' : i.price ? icon('star') + i.price : 'Gratis',
        '#mercado/' + i.sku,
      ),
    );
  if (v.hat)
    pieces.push(
      tile(character({ ...bare, hat: v.hat }, v.hat !== 3, 'hat'), ['', 'Corona', 'Cabello clásico', 'Báculo'][v.hat]),
    );
  if (v.hair) pieces.push(tile(character({ ...bare, hair: v.hair }, true, 'hair'), hairStyles[v.hair]));
  if (!v.jacket && !v.custom?.jacket)
    pieces.push(tile(character(bare, false, 'jacket'), 'Camiseta · ' + names[v.suit]));
  if (!v.pants) pieces.push(tile(character(bare, false, 'pants'), 'Pantalón · ' + names[v.legs]));
  pieces.push(
    tile(
      character(bare, true, 'face'),
      [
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
      ][v.face],
    ),
  );
  pieces.push(tile(character(bare), (v.style ? 'ROME R' : 'Clásico R') + v.rig));
  const moves = ['Reposo', 'Caminar', 'Saludar', 'Bailar'];
  pieces.push(
    tile(
      `<span class="worn-motion motion-${v.motion}">${character(bare)}</span>`,
      moves[v.motion] + ' · Animación',
    ),
  );
  return pieces.join('');
}

function themePicker(p, me) {
  const selected = p.theme || { cover: 'slate', frame: 'none', zoom: 100 };
  const radio = (group, list) =>
    Object.entries(list)
      .map(
        ([value, title]) => `<label>
    <input type="radio" name="${group}" value="${value}" ${selected[group] === value ? 'checked' : ''}>
    <span data-${group}="${value}"><i aria-hidden="true"></i>${title}</span></label>`,
      )
      .join('');
  return `<section class="theme-sheet" id="profile-theme" hidden aria-label="Portada del perfil">
    <div><h2>Portada del perfil</h2><a href="#temas">Temas del sitio ›</a></div>
    <fieldset><legend>Fondo</legend><div>${radio('cover', covers)}</div></fieldset>
    <fieldset class="theme-rings"><legend>Marco de perfil</legend><div>${radio('frame', frames)}</div></fieldset>
    <label class="theme-zoom">Zoom del avatar <input type="range" min="100" max="180" step="5" name="zoom" value="${selected.zoom}"><output>${selected.zoom}%</output></label>
    <label class="theme-seen"><input type="checkbox" name="seen" ${me.showOnline && p.shareLastSeen ? 'checked' : ''} ${me.showOnline ? '' : 'disabled'}>
      Mostrar mi última conexión a quienes pueden ver mi estado</label>
    <small><a href="#configuracion/privacidad/visibilidad">${me.showOnline ? 'Elegir quién puede ver mi actividad' : 'Activar mi estado en línea'}</a></small>
    <div class="theme-actions"><small>La portada y el marco son públicos.</small>
      <button type="button" class="btn" data-discard>Cancelar</button>
      <button type="button" class="btn primary" data-theme-save>Guardar</button>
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
          ) => `<a class="profile-item earned-badge" href="#juego/${g.gameId || g.id}/insignias" title="${esc(g.title)} · En este dispositivo">
      <span><i data-tier="${i % 3}"><img src="${esc(g.icon)}" alt="" loading="lazy">${icon('medal')}</i></span><b>${esc(b.title)}</b></a>`,
        );
    })
    .join('');
}

function wireProfileTools(root, toast, { api, handle, view, valid }) {
  const p = view.person;
  const tryOn = root.querySelector('[data-profile-try]');
  if (tryOn)
    tryOn.onclick = () => {
      if (!valid()) return;
      const local = localLooks(view.visitor);
      if (!local.sendToSandbox(p.avatar, local.stage)) {
        toast('No se pudo guardar temporalmente el conjunto en este navegador.');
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
        like.title = p.liked ? 'Quitar Me gusta' : 'Me gusta';
        like.setAttribute('aria-label', (p.liked ? 'Quitar Me gusta' : 'Me gusta') + ' · ' + p.likes);
        like.querySelector('span').textContent = p.likes;
      });
  const trust = root.querySelector('[data-profile-trust]');
  if (trust)
    trust.onclick = () =>
      handle(async () => {
        const next = await api('profileTrust', { id: p.id, enabled: !p.trusted });
        if (!valid()) return;
        p.trusted = next.trusted;
        trust.textContent = trustedLabel(p.trusted);
        trust.setAttribute('aria-pressed', String(p.trusted));
        toast(p.trusted ? 'Añadido a tu lista privada de confianza' : 'Quitado de tu lista privada de confianza');
      });
  for (const button of root.querySelectorAll('[data-section]'))
    button.onclick = () => {
      root.querySelector('.profile-more').open = false;
      root.querySelector('.' + button.dataset.section)?.scrollIntoView({ block: 'center' });
    };
  const picker = root.querySelector('.theme-sheet');
  if (!picker) return;
  const top = root.querySelector('.profile-top');
  const button = root.querySelector('[data-profile-theme]');
  const grab = (s) => picker.querySelector(s);
  const read = () => ({
    cover: grab('[name="cover"]:checked').value,
    frame: grab('[name="frame"]:checked').value,
    zoom: Number(grab('[name="zoom"]').value),
    lastSeen: grab('[name="seen"]').checked,
  });
  const update = (data) => {
    top.dataset.cover = data.cover;
    top.dataset.frame = data.frame;
    top.style.setProperty('--cover-zoom', data.zoom / 100);
    grab('output').textContent = data.zoom + '%';
  };
  let saved = read();
  function close() {
    picker.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    button.focus({ preventScroll: true });
  }
  function cancel() {
    grab('[name="cover"][value="' + saved.cover + '"]').checked = true;
    grab('[name="frame"][value="' + saved.frame + '"]').checked = true;
    grab('[name="zoom"]').value = saved.zoom;
    grab('[name="seen"]').checked = saved.lastSeen;
    update(saved);
    close();
  }
  button.onclick = () => {
    if (!picker.hidden) return cancel();
    picker.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    grab('[name="cover"]:checked').focus({ preventScroll: true });
  };
  if (location.hash.split('/')[2] === 'tema') button.click();
  picker.oninput = () => update(read());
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
        saved = draft;
        picker.inert = false;
        button.disabled = false;
        close();
        toast('Portada guardada');
      } finally {
        picker.inert = false;
        button.disabled = false;
      }
    });
}

export async function profilePage({ id, me, view, get, api, editHelp, nav, rel, report, editPrompt, esc, badge }) {
  if (!id && !me?.handle) return editHelp();
  const p = await api('profile', { id: id || me.id });
  const own = p.id === me?.id,
    { games, social } = get();
  view.look = p.avatar;
  view.person = p;
  view.visitor = me;
  const enhanced = proEnabled('profiles');
  const theme = (enhanced && p.theme) || { cover: 'slate', frame: 'none', zoom: 100 };
  const mutual = (p.friendList || []).filter((f) => p.mutualIds?.includes(f.id));
  const common =
    enhanced && mutual.length
      ? `<details class="profile-mutual"><summary>${mutual.length} ${mutual.length === 1 ? 'amigo en común' : 'amigos en común'}</summary>
    <div>${mutual.map((f) => `<a href="${profile(f)}">${face(f)}${markedName(f.handle, f)}</a>`).join('')}</div></details>`
      : '';
  const likeIcon = icon('heart') + `<span>${p.likes || 0}</span>`;
  const likes = !enhanced
    ? ''
    : !own && me?.handle
      ? `<button data-profile-like aria-pressed="${!!p.liked}" title="${p.liked ? 'Quitar Me gusta' : 'Me gusta'}" aria-label="${p.liked ? 'Quitar Me gusta' : 'Me gusta'} · ${p.likes || 0}">${likeIcon}</button>`
      : `<span data-profile-like title="Me gusta en el perfil">${likeIcon}</span>`;
  const trust =
    enhanced && p.friend
      ? `<button data-profile-trust class="btn" aria-pressed="${!!p.trusted}" title="Solo tú verás esta lista">${trustedLabel(p.trusted)}</button>`
      : '';
  const editTheme =
    enhanced && own
      ? '<button class="btn" data-profile-theme aria-controls="profile-theme" aria-expanded="false">Editar tema</button>'
      : '';
  const playing = games.find((g) => g.id === p.playing);
  const actions = own
    ? editTheme + nav('editar', 'Editar perfil') + nav('avatar', 'Editar avatar')
    : !me?.handle
      ? editPrompt()
      : p.friend
        ? p.chat
          ? direct(p, icon('message') + ' Chatear', 'btn primary')
          : me.chat
            ? '<span class="profile-status">Amigos</span>'
            : nav('mensajes/chats', 'Activar chat')
        : p.received
          ? rel(p.id, 'decline') + rel(p.id, 'accept')
          : p.sent
            ? rel(p.id, 'cancel')
            : p.accepts
              ? rel(p.id, 'ask')
              : rel(p.id, p.follows ? 'unfollow' : 'follow');
  const link = `<button type="button" data-copy-profile="${profile(p)}">Copiar enlace</button>`;
  const quickTry = !own && me?.handle && !p.friend && !p.received && !p.sent;
  const tryOn = enhanced
    ? '<button type="button" class="btn" data-profile-try title="Probar este atuendo sin cambiar tu avatar público">Probar en Sandbox</button>'
    : '';
  const extra = own
    ? nav('inventario', enhanced ? 'Inventario · ' + inventoryPrice(me) + ' ★' : 'Inventario') +
      nav('biblioteca/favoritos', 'Favoritos') + nav('configuracion/privacidad/visibilidad', 'Visibilidad') + tryOn
    : (p.friend && me?.exchanges ? nav('regalos', 'Regalar artículo') : '') +
      (me?.handle && (p.friend || p.received || p.sent || p.accepts)
        ? rel(p.id, p.follows ? 'unfollow' : 'follow') : '') +
      '<button data-section="profile-current">Ropa equipada</button>' +
      (quickTry ? '' : tryOn) +
      (p.favorites?.length ? '<button data-section="profile-favorites">Favoritos</button>' : '') +
      (p.friend ? rel(p.id, 'remove') : '') +
      (me?.handle ? rel(p.id, 'block') + report('person', p.id) : '');
  const counters = ['friends', 'followers', 'following']
    .map((k) => {
      const noun = p[k] === 1 ? { friends: 'Amigo', followers: 'Seguidor' }[k] || groupNames[k] : groupNames[k];
      const count = `<b>${p[k]}</b> ${noun}`;
      return own ? `<a href="#amigos/${k}">${count}</a>` : `<span>${count}</span>`;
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
        return `<a class="profile-item" href="#juego/${g.gameId || g.id}"><span><img src="${esc(g.icon)}" alt="" loading="lazy"></span>
      <b>${esc(g.title)}</b><small>${votes ? icon('up') + Math.round((stats.up * 100) / votes) + '%' : ''} ${Number.isFinite(live) ? icon('user') + live : ''}</small></a>`;
      })
      .join('');
  const groups = (p.communities || [])
    .map((c) => {
      const image = c.icon ? `<img src="data:image/webp;base64,${esc(c.icon)}" loading="lazy" alt="">` : badge(c);
      const role = { owner: 'Propietario', member: 'Miembro', mod: 'Moderador' }[c.role];
      return `<a class="profile-item" href="#comunidad/${c.id}"><span>${image}${c.role === 'owner' ? '<em>Propietario</em>' : ''}</span>
      <b>${markedName(c.name, c, true)}</b><small>${c.members} ${c.members === 1 ? 'miembro' : 'miembros'}</small><small>${role}</small></a>`;
    })
    .join('');
  const last = enhanced && p.friend && lastActive(p);
  return `<section class="profile-top" data-cover="${theme.cover}" data-frame="${theme.frame}" style="--cover-zoom:${theme.zoom / 100}">
    <div class="profile-view"></div>
    <div class="profile-identity">
      ${face(p)}
      <div class="profile-name"><div><h2>${markedName(p.handle, p)}</h2>${likes}</div>
        <small>@${esc(p.handle)}${p.online && !playing ? ' · En línea' : last ? ' · ' + last : ''}</small>
        ${common}
        ${editTheme ? '<div class="profile-tools"><a href="#configuracion/herramientas">Herramientas</a><a href="#temas"><span>Temas del sitio ›</span></a></div>' : ''}
        ${p.bio ? `<p>${esc(p.bio)}</p>` : ''}</div>
      <div class="profile-actions">
        ${playing ? `<a class="profile-playing" href="#juego/${playing.gameId || playing.id}"><img src="${esc(playing.icon)}" alt="">${esc(playing.title)}${icon('play')}</a>` : ''}
        <div>${actions}${trust}${quickTry ? tryOn : ''}
        <details class="profile-more"><summary aria-label="Más acciones">•••</summary>
        <div>${extra}${link}${p.userId ? `<small>ID · ${Number(p.userId)}</small>` : ''}</div></details></div>
      </div>
      <div class="profile-numbers">${counters}</div>
    </div>
  </section>
  ${editTheme ? themePicker(p, me) : ''}
  ${stripSection('Ropa actual', outfit(p.avatar, social.creatorItems || [], esc), '', 'profile-current')}
  ${stripSection('Juegos', gameList(p.createdGames))}
  ${stripSection('Favoritos', gameList(p.favorites), own ? '#biblioteca/favoritos' : '', 'profile-favorites')}
  ${stripSection('Amigos (' + p.friends + ')', (p.friendList || []).map((f) => portrait(f, games, esc)).join(''), own ? '#amigos' : '', 'profile-friends')}
  ${stripSection('Comunidades', groups, own ? '#comunidades/mias' : '', 'profile-groups')}
  ${own ? stripSection('Insignias', earnedBadges(games, esc), '#biblioteca/insignias') : ''}`;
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
  for (const menu of root.querySelectorAll('.profile-more, .profile-mutual')) {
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
  root.querySelector('[data-copy-profile]').onclick = async (e) => {
    const url = new URL(location.pathname + e.currentTarget.dataset.copyProfile, location.origin).href;
    more.open = false;
    try {
      await navigator.clipboard.writeText(url);
      toast('Enlace copiado');
    } catch {
      window.prompt('Copia el enlace al perfil', url);
    }
  };
}

export function chat(
  root,
  { api, me, slug, esc, toast, games, refresh, handle, active = () => true, panel = false },
) {
  let list = [],
    rows = [],
    open = slug,
    busy = false,
    version = 0,
    latest = '',
    more = false,
    filter = '',
    waiting = false;
  const byId = (id) => list.find((p) => p.id === id);
  const $ = (s) => root.querySelector(s);
  const lines = () => $('.chat-lines');
  root.innerHTML = `<div class="messenger ${open || !me.chat ? 'conversation' : ''}"><section class="threads"><div class="split-head"><h2>Chats</h2><a href="#configuracion/privacidad/comunicacion" aria-label="Privacidad del chat" title="Privacidad">${icon('settings')}</a></div>
 <label class="inline-search">${icon('search')}<input type="search" placeholder="Buscar amigos" aria-label="Buscar amigos"></label><div class="threads-list"></div></section>
 <section class="talk"><div class="chat-top"></div><div class="chat-lines" role="log" aria-label="Conversación"></div>
 <form class="composer" hidden><select name="game" aria-label="Compartir un juego"><option value="">+ Juego</option>${games.map((g) => `<option value="${g.id}">${esc(g.title)}</option>`).join('')}</select>
 <input type="text" name="body" maxlength="400" autocomplete="off" placeholder="Escribe un mensaje…" aria-label="Mensaje"><button class="btn primary" aria-label="Enviar mensaje">${icon('send')}</button></form>
 <small class="chat-policy">Mensajes de amigos · Se conservan 30 días. Evita compartir datos personales.</small></section></div>`;
  const form = $('.composer');
  const empty = (title, text, action) =>
    `<div class="chat-empty">${icon('message')}<h2>${title}</h2><p>${text}</p>${action}</div>`;
  function renderList() {
    const visible = list.filter((p) => p.handle.toLowerCase().includes(filter));
    const stamp = JSON.stringify([open, visible]);
    if (stamp === latest) return;
    const next =
      visible
        .map(
          (p) => `<a href="#mensajes/${p.id}" ${p.id === open ? 'aria-current="page"' : ''}>${face(p)}
   <div><strong>${markedName('@' + p.handle, p)}</strong><small>${esc(!p.chat ? 'Chat desactivado' : p.last?.body || games.find((g) => g.id === p.last?.game)?.title || 'Iniciar conversación')}</small></div>
   ${p.unread ? `<span class="count-dot">${p.unread}</span>` : ''}</a>`,
        )
        .join('') || '<p>Sin amigos en esta lista.</p><a href="#personas">Buscar jugadores ›</a>';
    $('.threads-list').innerHTML = next;
    latest = stamp;
  }
  function row(m) {
    const g = games.find((g) => g.id === m.game);
    return `<div class="line ${m.mine ? 'mine' : ''}"><div class="bubble">${g ? `<a class="chat-game" href="#juego/${g.gameId || g.id}"><img src="${esc(g.icon)}" alt=""><b>${esc(g.title)}</b>${icon('play')}</a>` : ''}${esc(m.body)}</div><small>${time(m.stamp)} · ${m.mine ? `<button type="button" data-erase="${m.id}">Borrar</button>` : `<a href="#reportar/message/${m.id}">Denunciar</a>`}</small></div>`;
  }
  async function read(older = false) {
    const p = byId(open);
    if (!p?.chat || waiting || document.hidden || !active()) return;
    waiting = true;
    try {
      const data = await api('thread', { id: open, before: older ? rows[0]?.seq : 0 });
      if (!root.isConnected || !byId(open)?.chat || !active()) return;
      const log = lines(),
        wasBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 65,
        oldHeight = log.scrollHeight;
      if (older || rows.length < 50 || !data.more) more = data.more;
      const combined = older
        ? [...data.lines, ...rows]
        : data.more
          ? [...rows.filter((m) => m.seq < data.lines[0].seq), ...data.lines]
          : data.lines;
      const checksum = combined.map((m) => m.id).join('|') + String(more);
      if (checksum !== version) {
        version = checksum;
        rows = combined;
        log.innerHTML =
          (more ? '<button data-past type="button" class="text-link">Ver mensajes anteriores</button>' : '') +
          (rows.map(row).join('') ||
            empty('Saluda a ' + markedName('@' + p.handle, p), 'Comparte un juego o escribe un mensaje.', ''));
        if (older) log.scrollTop += log.scrollHeight - oldHeight;
        else if (wasBottom || rows.at(-1)?.mine) log.scrollTop = log.scrollHeight;
      }
      p.unread = 0;
      if (me.unread !== data.unread) {
        me.unread = data.unread;
        refresh();
      }
      renderList();
    } catch (e) {
      if (e.status === 403 || e.status === 401) {
        form.hidden = true;
        p.chat = false;
        p.last = null;
        renderList();
        lines().innerHTML = '<p>La conversación ya no está disponible.</p>';
        version = 0;
        rows = [];
      } else if (root.isConnected) toast('No se pudo actualizar el chat.');
    } finally {
      waiting = false;
    }
  }
  async function inbox() {
    const result = await api('inbox');
    if (!root.isConnected || !active()) return;
    list = result.list;
    renderList();
    $('.messenger').classList.toggle('conversation', !!open || !me.chat);
    const p = byId(open);
    const goBack =
      !open || panel
        ? ''
        : '<a class="chat-back" href="#mensajes/chats" aria-label="Volver a conversaciones">' + icon('back') + '</a>';
    $('.chat-top').innerHTML = p
      ? `${goBack}<a class="id-card" href="${profile(p)}">${face(p)}<b>${markedName('@' + p.handle, p)}</b></a><a class="text-link" href="${profile(p)}">Perfil</a>`
      : goBack + '<h2>Mensajes</h2>';
    form.hidden = !p?.chat;
    if (!me.chat)
      lines().innerHTML = empty(
        'Tú decides quién te escribe',
        'Al activar el chat podrás hablar solo con amigos que también lo activen. Puedes desactivarlo en Configuración.',
        '<button type="button" class="btn primary" data-enable>Activar chat con amigos</button>',
      );
    else if (p && !p.chat)
      lines().innerHTML = empty('Chat desactivado', 'Ambas personas deben permitir el chat entre amigos.', '');
    else if (!p)
      lines().innerHTML = empty(
        list.length ? 'Selecciona un chat' : 'Habla con tus amigos',
        'Añade a un jugador y espera a que acepte tu solicitud.',
        '<a class="btn" href="#personas">Buscar personas</a>',
      );
    if (!p?.chat) {
      rows = [];
      version = 0;
      form.reset();
    }
    if (p?.chat) await read();
  }
  $('.threads input').oninput = (e) => {
    filter = e.target.value.trim().toLowerCase().replace(/^@/, '');
    renderList();
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (busy || !byId(open)?.chat) return;
    const d = Object.fromEntries(new FormData(form));
    if (!d.body.trim() && !d.game) return;
    busy = true;
    form.querySelector('button').disabled = true;
    try {
      await api('send', { id: open, ...d });
      if (!root.isConnected) return;
      if (form.elements.body.value === d.body) form.reset();
      await read();
      form.elements.body.focus();
    } catch (e) {
      toast(
        e.status === 400
          ? 'Escribe sin enlaces ni datos de contacto.'
          : e.status === 429
            ? 'Espera un minuto antes de seguir escribiendo.'
            : 'No se pudo enviar. Revisa la amistad y la privacidad.',
      );
    } finally {
      busy = false;
      form.querySelector('button').disabled = false;
    }
  };
  root.onclick = (e) => {
    if (e.target.closest('[data-past]')) return read(true);
    if (e.target.closest('[data-enable]'))
      return handle(async () => {
        await api('profilePrivacy', { field: 'chat', value: true });
        if (!root.isConnected) return;
        me.chat = true;
        refresh();
        await inbox();
        toast('Chat activado para amigos');
      });
    const line = e.target.closest('[data-erase]')?.dataset.erase;
    if (line && confirm('¿Borrar el mensaje para ambos?'))
      handle(async () => {
        await api('eraseLine', { id: open, line });
        rows = rows.filter((m) => m.id !== line);
        version = 0;
        await read();
      });
  };
  let n = 0;
  async function poll() {
    if (!root.isConnected) return;
    if (!document.hidden && active())
      try {
        if (!open || !list.length || n++ % 4 === 0) await inbox();
        else await read();
      } catch {
        if (!list.length && root.isConnected) {
          $('.messenger').classList.add('conversation');
          lines().innerHTML = '<p>Se perdió la conexión. Reintentando…</p>';
        }
      }
    if (root.isConnected) setTimeout(poll, open ? 3800 : 9000);
  }
  poll();
}

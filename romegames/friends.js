import { markedName } from './accounts.js?v=2';
import { character } from './appearance.js?v=5';
import { icon } from './icons.js?v=7';
const face = (p) =>
  `<span class="face-ball ${p.online || p.playing ? 'here' : ''}">${character(p.avatar, true)}</span>`;
const gameTitle = (games, p) => games.find((g) => g.id === p.playing)?.title;
const time = (t) =>
  new Date(t * 1000).toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const profile = (p) => `#perfil/${p.userId || p.id}`;
const groupNames = {
  friends: 'Amigos',
  received: 'Solicitudes',
  sent: 'Enviadas',
  following: 'Siguiendo',
  followers: 'Seguidores',
  blocked: 'Bloqueados',
};

export async function strip(el, { social, token, games }, esc, api) {
  if (!el) return;
  const me = token && social.profile;
  const chat = el.parentElement.querySelector('#home-chat');
  const add = '<span class="face-ball add-ball" aria-hidden="true">+</span>Añadir amigos';
  if (!me?.handle) {
    el.innerHTML = `<h2>Amigos</h2><div class="faces-track">
      ${me ? `<a href="#editar">${add}</a>` : `<button data-act="account">${add}</button>`}
      <p>${me ? 'Elige un nombre público para conectar con otros jugadores.' : 'Puedes jugar sin cuenta. Inicia sesión para añadir amigos.'}</p>
    </div>`;
    return;
  }
  try {
    const data = await api('contacts');
    if (!el.isConnected) return;
    const list = data.friends.sort((a, b) => Number(!!b.online) - Number(!!a.online));
    const row = `<h2><a href="#amigos">Amigos (${list.length}) <span aria-hidden="true">›</span></a></h2>
      <div class="faces-track"><a href="#personas">${add}</a>
      ${list
        .slice(0, 24)
        .map(
          (p) => `<a href="${profile(p)}" title="@${esc(p.handle)}">${face(p)}
        <b>${markedName(p.handle, p)}</b><small>${esc(gameTitle(games, p) || '')}</small></a>`,
        )
        .join('')}
      ${data.received.length ? `<a href="#amigos/received"><span class="face-ball add-ball">+${data.received.length}</span>Solicitudes</a>` : ''}
      </div>`;
    if (row !== el.lastRow) {
      const offset = el.querySelector('.faces-track')?.scrollLeft || 0;
      el.innerHTML = row;
      el.querySelector('.faces-track').scrollLeft = offset;
      el.lastRow = row;
    }
    if (!chat) return;
    chat.hidden = false;
    const links = list
      .filter((p) => p.chat)
      .slice(0, 8)
      .map((p) => `<a href="#mensajes/${p.id}">${face(p)}${markedName('@' + p.handle, p)}</a>`)
      .join('');
    const shortcuts =
      links ||
      (!me.chat
        ? '<a href="#mensajes">Activar el chat con amigos</a>'
        : list.length
          ? '<p>Tus amigos aún no han activado el chat.</p>'
          : '<a href="#personas">Buscar amigos</a>');
    if (shortcuts !== chat.lastLinks) {
      chat.querySelector('.chat-shortcuts').innerHTML = shortcuts;
      chat.lastLinks = shortcuts;
    }
  } catch {
    if (el.isConnected && !el.lastRow)
      el.innerHTML = '<h2>Amigos</h2><p>No se pudieron cargar tus contactos. <a href="#amigos">Ver amigos ›</a></p>';
  }
}
export async function friends({ api, slug, q, me, esc, rel, editHelp, searchBox, games, page }) {
  const find = page === 'personas';
  const list = me?.handle ? await api('contacts') : {};
  const key = find ? 'find' : Object.hasOwn(groupNames, slug) ? slug : 'friends';
  const all = find ? (await api('find', { query: q })).list : list[key] || [];
  const nav = `<div class="subnav people-tabs">${Object.entries(groupNames)
    .map(
      ([k, name]) =>
        `<a href="#amigos/${k}" ${k === key ? 'aria-current="page"' : ''}>${name} ${list[k]?.length ? '(' + list[k].length + ')' : ''}</a>`,
    )
    .join('')}<a href="#personas" ${find ? 'aria-current="page"' : ''}>Buscar personas</a></div>`;
  function card(p) {
    const blocked = key === 'blocked',
      has = (k) => list[k]?.some((r) => r.id === p.id);
    const f = list.friends?.find((r) => r.id === p.id);
    if (f) p = f;
    const msg = f ? `<a class="btn" href="#mensajes/${p.id}">${icon('message')} Chat</a>` : '';
    const stat = blocked
      ? ''
      : p.playing
        ? `<a class="who-game" href="#juego/${games.find((g) => g.id === p.playing)?.gameId || p.playing}">${icon('play')} ${esc(gameTitle(games, p) || 'Jugando')}</a>`
        : `<small>${f ? (p.online ? 'En línea' : 'Sin actividad visible') : esc(p.bio || 'Jugador de ROME')}</small>`;
    const actions = blocked
      ? rel(p.id, 'unblock')
      : !me?.handle
        ? ''
        : has('received')
          ? rel(p.id, 'accept') + rel(p.id, 'decline')
          : has('sent')
            ? rel(p.id, 'cancel')
            : f
              ? msg
              : key === 'following'
                ? rel(p.id, 'unfollow')
                : p.accepts === false
                  ? rel(p.id, has('following') ? 'unfollow' : 'follow')
                  : rel(p.id, 'ask');
    const extra =
      me?.handle && !blocked && !f && find && p.accepts !== false && !has('received')
        ? rel(p.id, has('following') ? 'unfollow' : 'follow')
        : '';
    return `<article class="friend-card"  data-who="${esc(p.handle.toLowerCase())}">
   ${blocked ? face(p) : `<a href="${profile(p)}">${face(p)}</a>`}
   <div class="friend-data">${blocked ? `<strong>${markedName('@' + p.handle, p)}</strong>` : `<a href="${profile(p)}"><strong>${markedName('@' + p.handle, p)}</strong></a>`}
   ${stat}</div>
   <div class="friend-ops">${actions}${extra}${f ? `<a class="btn" href="${profile(p)}" aria-label="Ver perfil de ${esc(p.handle)}">•••</a>` : ''}</div></article>`;
  }
  return (
    nav +
    `<div class="split-head">${find ? searchBox('Buscar por nombre de jugador', esc(q)) : '<label class="inline-search">' + icon('search') + '<input data-filter-friends type="search" placeholder="Buscar en esta lista" aria-label="Buscar en esta lista"></label><a class="btn primary" href="#personas">' + icon('follow') + ' Añadir amigos</a>'}</div>` +
    (me?.handle ? '' : editHelp()) +
    (all.length
      ? `<section class="friend-grid">${all.map(card).join('')}</section><p data-no-friends hidden>No hay coincidencias en esta lista.</p>`
      : me?.handle || find
        ? `<div class="blank-state">${icon(find ? 'search' : 'group')}<h2>${find ? 'Sin resultados' : 'Esta lista está vacía'}</h2>
    <p>${find ? 'Busca por nombre público. Solo aparecen los usuarios que han creado un perfil.' : 'Puedes conocer a otros jugadores en una comunidad o buscar a alguien por su nombre.'}</p>
    <a class="btn" href="#comunidades">Explorar comunidades</a></div>`
        : '')
  );
}

export function chat(root, { api, me, slug, esc, toast, games, refresh, handle }) {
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
  root.innerHTML = `<div class="messenger ${open || !me.chat ? 'conversation' : ''}"><section class="threads"><div class="split-head"><h2>Chats</h2><a href="#editar" aria-label="Privacidad del chat" title="Privacidad">${icon('settings')}</a></div>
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
    if (!p?.chat || waiting || document.hidden) return;
    waiting = true;
    try {
      const data = await api('thread', { id: open, before: older ? rows[0]?.seq : 0 });
      if (!root.isConnected || !byId(open)?.chat) return;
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
    if (!root.isConnected) return;
    list = result.list;
    renderList();
    $('.messenger').classList.toggle('conversation', !!open || !me.chat);
    const p = byId(open);
    const goBack = !open
      ? ''
      : '<a class="chat-back" href="#mensajes" aria-label="Volver a conversaciones">' + icon('back') + '</a>';
    $('.chat-top').innerHTML = p
      ? `${goBack}<a class="id-card" href="${profile(p)}">${face(p)}<b>${markedName('@' + p.handle, p)}</b></a><a class="text-link" href="${profile(p)}">Perfil</a>`
      : goBack + '<h2>Mensajes</h2>';
    form.hidden = !p?.chat;
    if (!me.chat)
      lines().innerHTML = empty(
        'Tú decides quién te escribe',
        'Al activar el chat podrás hablar solo con amigos que también lo activen. Puedes desactivarlo en tu perfil.',
        '<button type="button" class="btn primary" data-enable>Activar chat con amigos</button>',
      );
    else if (p && !p.chat)
      lines().innerHTML = empty('Chat desactivado', 'Ambas personas deben activar los mensajes en su perfil.', '');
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
        await api('preferences', { chat: true, online: me.showOnline });
        me.chat = true;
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
    if (!document.hidden)
      try {
        if (n++ % 4 === 0 || !open) await inbox();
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

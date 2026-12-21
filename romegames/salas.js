import { request } from './api.js?v=7';
import { escapeHtml as esc } from './accounts.js?v=5';
import { character, baseLook } from './appearance.js?v=7';
import { icon } from './icons.js?v=8';
import { proEnabled, readLocal, storeLocal } from './pro.js?v=3';

let nextRoom;
const signals = { wave: '👋', bravo: '👏', go: '🚀', star: '⭐' };
const short = (id) => '#' + id.slice(0, 6);
export function takeRoom(game) {
  const value = nextRoom;
  nextRoom = null;
  return value?.game === game.id ? value.id : null;
}
const count = (room) => (Number.isInteger(room.count) ? room.count : room.members.length);
function person(user) {
  const name = '@' + esc(user.handle);
  const signal = Object.hasOwn(signals, user.signal) ? `<i>${signals[user.signal]}</i>` : '';
  return `<a class="rp-person" href="#perfil/${Number(user.userId)}" title="${name}">
    <span class="seat">${character(user.avatar || baseLook, true)}${signal}</span>
    <span>${name}</span></a>`;
}
function roster(room) {
  const hidden = count(room) - room.members.length;
  const rest =
    hidden > 0
      ? `<small class="rp-anonymous">${icon('user')}${hidden === 1 ? '1 jugador sin identificar' : hidden + ' jugadores sin identificar'}</small>`
      : '';
  return room.members.map(person).join('') + rest;
}
function card(room) {
  const n = count(room);
  return `<article class="rp-room">
  <div class="rp-members">${n ? roster(room) : '<span class="rp-empty-room">Sala disponible</span>'}</div>
  <span>${n} de ${room.capacity} jugadores</span><progress value="${n}" max="${room.capacity}" aria-label="Ocupación"></progress>
  <div class="rp-join"><button data-join="${room.id}" ${n >= room.capacity ? 'disabled' : ''}>Unirse</button><button data-share="${room.id}">Compartir</button></div>
  <small>ID ${short(room.id)} ${room.mine ? `<button data-close="${room.id}">Cerrar sala</button>` : ''}</small></article>`;
}
export function rooms(root, g, { get, login, toast, dialog }) {
  const initial = get(),
    token = initial.token;
  const me = initial.social.profile;
  const advanced = proEnabled('servers');
  const linkID = location.hash.split('/')[3];
  const prefs = readLocal('rooms');
  const send = (op, extra = {}) => request('play', { game: g.id, op, ...extra }, token);
  let list = [],
    recent,
    sort = 'suggested',
    busy = false;
  const update = `<button data-refresh>Actualizar ${icon('restart')}</button>`;
  const toggle = advanced
    ? `<div class="rp-private-toggle"><small></small><button data-private></button></div>`
    : '';
  root.innerHTML = `${toggle}<section data-private-box>
  <h2>Servidores privados <button data-new="private">Crear servidor privado</button></h2>
  <p>Juega en una sala para tus amigos. Cada uno controla su propia partida.</p>
  <div class="rp-rooms" data-mine></div></section>
  ${advanced ? `<section hidden><h2>Mi servidor reciente</h2><div class="rp-rooms" data-recent></div></section>` : ''}
  <section hidden><h2>Servidores en los que están mis amigos ${update}</h2><div class="rp-rooms" data-friends></div></section>
  <section><h2>Otros servidores ${update}</h2>
  <div class="rp-filterbar"><label>Ordenar por <select data-order><option value="suggested">Recomendaciones para ti</option><option value="full">Más personas</option><option value="empty">Menos personas</option>${advanced ? '<option value="new">Más recientes</option><option value="old">Más antiguos</option>' : ''}</select></label>
  <label><input type="checkbox" data-skip checked> Excluir servidores llenos</label>
  ${advanced ? `<button data-more>Filtros de servidor ${icon('filter')}</button><button data-location>Ubicación · ${prefs.region === 'global' ? 'Global' : 'Todas'} ${icon('compass')}</button>` : ''}</div>
  <div data-rules hidden><label>Mínimo <input type="number" min="0" max="20" value="0" data-min></label>
  <label>Máximo <input type="number" min="0" max="20" value="20" data-max></label>
  <button data-random>Unirme al azar</button></div>
  <div class="rp-rooms" data-public></div>
  <div class="rp-bottom"><button data-new="public">Crear sala pública</button><small>Las salas comparten presencia y reacciones. El progreso es individual.</small></div>
  </section><p role="status" data-status></p>`;
  const node = (q) => root.querySelector(q),
    status = node('[data-status]');
  function togglePrivate() {
    if (!advanced) return;
    node('[data-private-box]').hidden = !!prefs.hide;
    node('[data-private]').textContent = (prefs.hide ? 'Mostrar' : 'Ocultar') + ' servidores privados';
    node('.rp-private-toggle small').textContent = prefs.hide ? 'Ocultos' : 'Visibles';
  }
  togglePrivate();
  let shown = [];
  const cards = (sel, rooms, fallback) => {
    const el = node(sel);
    if (el) el.innerHTML = rooms.map(card).join('') || (fallback ? `<p>${fallback}</p>` : '');
  };
  function draw() {
    const available = (r) =>
      (!node('[data-skip]').checked || count(r) < r.capacity) &&
      count(r) >= Number(node('[data-min]').value || 0) &&
      count(r) <= Number(node('[data-max]').value || 20);
    const friend = (r) => count(r) > 0 && r.members.some((m) => m.friend);
    const visible = (r) => !(advanced && prefs.hide && r.private);
    const cmp = {
      suggested: (a, b) => Number(friend(b)) - Number(friend(a)) || count(b) - count(a),
      full: (a, b) => count(b) - count(a),
      empty: (a, b) => count(a) - count(b),
      new: (a, b) => b.created - a.created,
      old: (a, b) => a.created - b.created,
    };
    shown = list.filter((r) => !r.private && available(r)).sort(cmp[sort]);
    cards(
      '[data-mine]',
      list.filter((r) => r.private),
      '',
    );
    const last = recent && list.find((r) => r.id === recent && count(r) > 0 && visible(r));
    const friends = list.filter((r) => visible(r) && friend(r));
    for (const [key, rows] of [
      ['[data-recent]', last ? [last] : []],
      ['[data-friends]', friends],
    ]) {
      const el = node(key);
      if (!el) continue;
      el.closest('section').hidden = !rows.length;
      cards(key, rows, '');
    }
    const rest = shown.filter((r) => !(advanced && r === last) && !friend(r));
    cards(
      '[data-public]',
      rest,
      shown.length
        ? 'Los servidores disponibles ya aparecen arriba.'
        : list.some((r) => !r.private)
          ? 'No hay servidores con estos filtros.'
          : 'No hay partidas públicas activas. Pulsa Jugar para iniciar una.',
    );
    for (const el of root.querySelectorAll('[data-join]'))
      if (el.dataset.join === linkID) el.closest('article').classList.add('rp-highlight');
  }
  async function load() {
    const data = await send('rooms');
    if (!root.isConnected) return;
    if (get().token !== token) {
      root.replaceChildren();
      return;
    }
    if (recent === data.recent && JSON.stringify(list) === JSON.stringify(data.rooms) && !linkID) return;
    list = data.rooms;
    recent = data.recent;
    draw();
    if (linkID && !list.some((r) => r.id === linkID))
      status.textContent = 'Esta sala caducó o no está disponible para tu cuenta.';
  }
  async function run(fn) {
    if (busy) return;
    busy = true;
    status.textContent = '';
    try {
      await fn();
    } catch (err) {
      if (root.isConnected && (fn === load || err.status === 401 || err.status === 403)) {
        list = [];
        recent = undefined;
        draw();
      }
      if (root.isConnected)
        status.textContent =
          err.status === 409
            ? 'Ya administras una sala de este tipo. Usa Compartir o ciérrala para crear otra.'
            : 'No se pudieron actualizar las salas. Comprueba el acceso al juego.';
    } finally {
      busy = false;
    }
  }
  function access() {
    if (!me) {
      login();
      return false;
    }
    if (!me.handle) {
      location.hash = 'editar';
      return false;
    }
    return true;
  }
  function confirmRoom(room) {
    if (!room || !access()) return;
    dialog(
      'Unirme a ' + short(room.id),
      `<p>El nombre y el avatar se muestran según tu configuración de privacidad. En salas privadas solo los verán tus amigos autorizados. Cada persona controla su propia partida.</p><button class="btn primary" data-go-room>Unirme y jugar</button>`,
    );
    document.querySelector('dialog [data-go-room]').onclick = () => {
      if (!root.isConnected || token !== get().token) return;
      nextRoom = { game: g.id, id: room.id };
      location.hash = 'jugar/' + (g.gameId || g.id);
    };
  }
  root.onchange = () => {
    sort = node('[data-order]').value;
    draw();
  };
  root.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if ('refresh' in d) run(load);
    if ('private' in d) {
      prefs.hide = !prefs.hide;
      storeLocal('rooms', prefs);
      togglePrivate();
      draw();
    }
    if ('more' in d) node('[data-rules]').hidden = !node('[data-rules]').hidden;
    if ('location' in d) {
      dialog(
        'Ubicación del servidor',
        '<p>ROME dispone de una región global para estas salas. Las partidas se ejecutan en el dispositivo de cada jugador.</p><div class="cluster"><button class="btn" data-region="all">Todas</button><button class="btn" data-region="global">Global</button></div>',
      );
      for (const choice of document.querySelectorAll('dialog [data-region]'))
        choice.onclick = () => {
          prefs.region = choice.dataset.region;
          storeLocal('rooms', prefs);
          b.textContent = 'Ubicación · ' + (prefs.region === 'global' ? 'Global' : 'Todas');
          choice.closest('dialog').close();
        };
    }
    if (d.join) confirmRoom(list.find((r) => r.id === d.join));
    if ('random' in d) {
      if (shown.length) confirmRoom(shown[Math.floor(Math.random() * shown.length)]);
      else toast('No hay salas disponibles con estos filtros.');
    }
    if (d.share) {
      const url = new URL('#juego/' + (g.gameId || g.id) + '/servidores/' + d.share, location.href).href;
      dialog(
        'Compartir sala',
        `<p>${list.find((r) => r.id === d.share)?.private ? 'Solo pueden entrar amigos del propietario.' : 'Comparte el enlace para que se unan a la sala.'}</p><input readonly value="${esc(url)}"><button class="btn" data-copy-room>Copiar enlace</button>`,
      );
      const copy = document.querySelector('[data-copy-room]');
      copy.onclick = async () => {
        try {
          await navigator.clipboard.writeText(url);
          copy.textContent = 'Copiado';
        } catch {
          copy.previousElementSibling.select();
        }
      };
    }
    if (d.close) {
      if (!b.dataset.confirm) {
        b.dataset.confirm = 'true';
        b.textContent = 'Confirmar cierre';
        return;
      }
      run(async () => {
        await send('roomClose', { id: d.close });
        await load();
      });
    }
    if (d.new && access()) {
      const priv = d.new === 'private';
      dialog(
        priv ? 'Servidor privado' : 'Sala pública',
        `<p>${priv ? 'Disponible para tus amigos.' : 'Visible en la lista de servidores.'} La sala caduca tras 15 minutos sin actividad. Cada participante controla su propia partida.</p>
       <label>Capacidad <select data-cap>${[2, 4, 6, 8, 12, 16, 20].map((n) => `<option ${n === 6 ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
       <button class="btn primary" data-create-room>Crear sala</button>`,
      );
      const create = document.querySelector('[data-create-room]');
      create.onclick = () =>
        run(async () => {
          const capacity = Number(document.querySelector('[data-cap]').value);
          create.closest('dialog').close();
          const { id } = await send('roomNew', { private: priv, capacity });
          await load();
          if (root.isConnected) confirmRoom(list.find((r) => r.id === id));
        });
    }
  };
  run(load);
  // Las listas cambian cuando se pausan las partidas, se sale o se revoca la presencia.
  const timer = setInterval(() => {
    if (!root.isConnected || token !== get().token) {
      clearInterval(timer);
      if (root.isConnected) root.replaceChildren();
    } else if (!document.hidden) run(load);
  }, 25000);
}

// El arranque normal comparte presencia solo tras el primer pulso del juego.
// Sin controles nuevos ni solicitudes de cuenta para quienes juegan como invitados.
const sessions = new WeakMap();
export async function joinAutomatic(play, ticket, life) {
  if (life.aborted) return;
  const { id } = await play('roomAuto', { ticket });
  const leave = () => play('roomExit', { ticket, id }).catch(() => {});
  if (life.aborted) return leave();
  const previous = sessions.get(life);
  if (previous?.id === id && previous.ticket === ticket) return;
  if (previous) life.removeEventListener('abort', previous.leave);
  sessions.set(life, { id, ticket, leave });
  life.addEventListener('abort', leave, { once: true });
}

export function joinParty(main, id, play, ticket, life) {
  const send = (op, signal) => play(op, { ticket, id, signal });
  const menu = document.createElement('details');
  menu.className = 'party-widget';
  menu.innerHTML = `<summary>${icon('group')} <span>Conectando…</span></summary><div><strong>Sala ${short(id)}</strong><div class="party-roster"></div>
   <div>${Object.entries(signals)
     .map(([k, s]) => `<button data-signal="${k}">${s}</button>`)
     .join('')}</div>
   <small role="status"></small><button data-leave>Salir de la sala</button></div>`;
  main.querySelector('.stage').append(menu);
  let timer,
    leaving = false;
  const status = menu.querySelector('small'),
    summary = menu.querySelector('summary span');
  function leave() {
    if (leaving) return;
    leaving = true;
    clearInterval(timer);
    menu.remove();
    send('roomExit').catch(() => {});
  }
  async function refresh(first, signal) {
    if (leaving || (!first && document.hidden)) return;
    try {
      const result = await send(first ? 'roomJoin' : 'roomBeat', signal);
      if (life.aborted || leaving) {
        if (first) send('roomExit').catch(() => {});
        return;
      }
      status.textContent = '';
      summary.textContent = `${count(result)}/${result.capacity} ${result.members.map((m) => signals[m.signal] || '').join('')}`;
      menu.querySelector('.party-roster').innerHTML = roster(result);
      if (first) timer = setInterval(() => refresh(false), 7500);
    } catch (e) {
      if (e.status === 429) {
        status.textContent = 'Espera unos segundos.';
        return;
      }
      if (first || e.status === 403 || e.status === 409) {
        clearInterval(timer);
        summary.textContent = 'Sala no disponible';
        menu.querySelector('.party-roster').replaceChildren();
        status.textContent = 'Puedes seguir jugando por tu cuenta.';
      } else status.textContent = 'Reconectando…';
    }
  }
  life.addEventListener('abort', leave, { once: true });
  menu.onclick = (e) => {
    const b = e.target.closest('button');
    if (b?.dataset.signal) refresh(false, b.dataset.signal);
    else if (b) leave();
  };
  refresh(true);
}

import {launchPanel,setupLaunch} from './studio-link.js?v=3';
import { markedName, nameError } from './accounts.js?v=5';
import { colors, names, character } from './appearance.js?v=7';
import { icon } from './icons.js?v=8';
import { dressing, preview } from './dressing.js?v=10';
import { friends, strip, retryContacts, profilePage, wireProfile, wirePeople } from './friends.js?v=9';
import { mailbox, desktopChat } from './bandeja.js?v=6';
import { readAccount } from './lecturas.js?v=1';
import { request } from './api.js?v=8';
import { cloudKey, cloudOn, cloudSupported } from './launch.js?v=16';

const pages = {
  amigos: 'Mis amistades',
  mensajes: 'Mensajes',
  mercado: 'Mercado',
  inventario: 'Inventario',
  nueva: 'Crear comunidad',
  personas: 'Buscar personas',
  perfil: 'Perfil',
  editar: 'Mi perfil',
  avatar: 'Mi avatar',
  comunidades: 'Comunidades',
  comunidad: 'Comunidad',
  crear: 'Crear',
  reportar: 'Denunciar',
  denuncias: 'Denuncias',
  partida: 'Mi partida',
};
const relations = {
  ask: 'Añadir amigo',
  accept: 'Aceptar',
  decline: 'Ignorar',
  cancel: 'Cancelar solicitud',
  remove: 'Eliminar amistad',
  follow: 'Seguir',
  unfollow: 'Dejar de seguir',
  block: 'Bloquear',
  unblock: 'Desbloquear',
};
const roles = { owner: 'Fundador', mod: 'Moderador', member: 'Miembro', request: 'Solicitud', banned: 'Expulsado' };
const when = (stamp) => new Date(stamp * 1000).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });
const btn = (action, label, id = '', value = '', style = '') =>
  `<button type="button" class="btn ${style}" data-do="${action}" data-id="${id}" data-value="${value}">${label}</button>`;
const nav = (path, label, style = '') => `<a class="btn ${style}" href="#${path}">${label}</a>`;
const report = (kind, id) => nav('reportar/' + kind + '/' + id, 'Denunciar', 'minor');
const invite = `<button class="btn primary" data-act="account">Iniciar sesión o crear cuenta</button>`;
const submit = (label) => `<button class="btn primary">${label}</button>`;
const checkbox = (name, label, on) =>
  `<label class="check"><input type="checkbox" name="${name}" ${on ? 'checked' : ''}>${label}</label>`;
const field = (name, label, limit, min = 0, value = '', area = false) =>
  `<label>${label}${area ? `<textarea rows="3" name="${name}"` : `<input name="${name}" value="${value}"`} maxlength="${limit}" ${min ? 'required minlength="' + min + '"' : ''}>${area ? value + '</textarea>' : ''}</label>`;
const form = (key, body, label, id = '') =>
  `<form class="form-ui" data-op="${key}" data-id="${id}">${body}<div>${submit(label)}</div></form>`;
const box = (body) => `<section class="surface">${body}</section>`;
const searchBox = (label, q) =>
  `<form class="finder" data-op="search"><input type="search" aria-label="${label}" placeholder="${label}" maxlength="${label.includes('comunidades') ? 40 : 26}" name="query"  value="${q}">${submit('Buscar')}</form>`;
const rel = (id, action) =>
  btn(
    'relation',
    relations[action],
    id,
    action,
    ['ask', 'accept', 'follow'].includes(action) ? 'primary' : action === 'block' ? 'minor' : '',
  );
export function socialPages({ main, get, login, toast, reload, refresh, escape: esc, route }) {
  const api = (op, fields = {}, path = 'social') => {
    const { token } = get();
    if (path === 'social' && (op === 'contacts' || op === 'profileContacts'))
      return readAccount(op, token, () => token === get().token);
    return request(path, { op, ...fields }, token);
  };
  const game = (op, fields) => api(op, fields, 'play');
  const error = (e) =>
    (e.code === 'friend_limit' && (e.friendLimit
      ? `Alcanzaste el límite de ${e.friendLimit} amigos. Elimina una amistad para añadir otra.`
      : 'Alcanzaste tu límite de amigos.')) ||
    (e.code === 'peer_friend_limit' && 'Esta persona ya alcanzó su límite de amigos.') ||
    nameError(e.code) ||
    {
      400: 'Revisa los datos. Usa un nombre válido y evita los nombres reservados.',
      401: 'Inicia sesión para continuar.',
      403: 'Tu cuenta no tiene acceso a esta acción.',
      404: 'No se encontró este contenido o perfil.',
      409: 'El nombre ya existe o se actualizó la partida. Actualiza la página.',
      429: 'Has hecho varias solicitudes. Inténtalo en un minuto.',
    }[e.status] ||
    'No se pudo conectar. Vuelve a intentarlo.';
  const person = (p, open = true) =>
    `<${open ? 'a href="#perfil/' + (p.userId || p.id) + '"' : 'span'} class="id-card"><span class="portrait">${character(p.avatar, true)}</span><span><b>${markedName('@' + p.handle, p)}</b>${p.role ? `<small>${roles[p.role]}</small>` : ''}</span></${open ? 'a' : 'span'}>`;
  const editPrompt = () => (get().social.profile ? nav('editar', 'Elegir un nombre público', 'primary') : invite);
  const editHelp = () =>
    box(
      `<h2>Tu perfil de jugador</h2><p>Con un nombre público puedes hacer amigos, seguir a otros jugadores y participar en comunidades.</p>${editPrompt()}`,
    );
  const badge = c => `<span class="club-emblem" style="--ink:${colors[c.color]}">${icon(['game','bolt','trophy','group','build','heart','compass','star'][c.emblem] || 'group')}</span>`;
  const profile = (id,me,view)=>profilePage({id,me,view,get,api,editHelp,nav,rel,report,editPrompt,esc,badge});
  // Las comunidades se cargan al entrar para no retrasar el resto del portal.
  async function create(me) {
    const instructions = launchPanel(me)+`    ${box(`<details><summary>Portadas, revisión y actualizaciones</summary>
      <p>Cualquier jugador con perfil público puede presentar una propuesta. Para actualizar un juego, indica su título y resume los cambios. El equipo confirmará la autoría antes de activar una versión.</p>
      <p>Prepara una portada de formato horizontal 16:9 con texto legible, un icono cuadrado y capturas de la partida. Estos son dos ejemplos del catálogo.</p>
      <div class="card-grid guide-covers">${get()
        .games.slice(0, 2)
        .map(
          (g) =>
            `<a href="#juego/${g.gameId || g.id}"><img loading="lazy" alt="Portada de ${esc(g.title)}" src="${esc(g.cover)}"><strong>${esc(g.title)}</strong></a>`,
        )
        .join('')}</div>
      <p>En la propuesta describe los controles, plataformas y permisos sobre los recursos. El equipo revisa el arranque, el guardado y el paquete de distribución antes de publicarlo. Conserva en privado el proyecto editable y las credenciales.</p>
    </details>`)}
    ${box('<details><summary>Cómo usar el avatar en tu juego</summary><p>Guarda ambos archivos .gd del SDK en la misma carpeta. En una exportación compatible, añade rome_player.gd en Proyecto → Ajustes del proyecto → Autoload con el nombre JugadorROME. Consulta JugadorROME.aspecto o llama a JugadorROME.aplicar(modelo) sobre un modelo compatible de ROME. Un diccionario vacío indica que debes conservar el personaje original.</p><p>En JavaScript usa <code>window.ROMEPlayer.getAvatar()</code>. Recibes los colores en hexadecimal, la vista <code>dim</code> (2 o 3), <code>motion</code> (0 a 3), la expresión y el emblema. Los campos <code>cap</code>, <code>back</code>, <code>glasses</code> y <code>jacket</code> corresponden a artículos del inventario. Cero indica una ranura vacía. El SDK monta la ropa y los accesorios en los cuerpos R6 y R15, incluida la proyección plana. En JavaScript, getWearables() entrega las mallas de creador indicadas por custom. Para premiar a un jugador usa <code>JugadorROME.conceder("res://premios/visera.glb")</code>. El recolector del SDK prepara los modelos referenciados y su manifiesto para revisión junto al juego. El pelo <code>hair</code> y su tinte <code>hairColor</code> se pueden combinar con gorros. Conserva <code>costume</code> para montar las piezas incluidas. El campo <code>hat</code> mantiene la compatibilidad con los accesorios básicos. El juego no recibe los datos de tu cuenta.</p></details>')}`;
    if (!me) return instructions + invite;
    const dash = await game('dashboard');
    return (
      instructions +
      dash.games
        .map((d) => {
          const g = get().games.find((g) => g.id === d.game);
          if (!g) return '';
          return box(`<h2>${esc(g.title)}</h2><p>${d.visits} visitas · ${d.live} jugando ahora · ${d.traffic.reduce((n, x) => n + x.visits, 0)} visitas en los últimos ${d.traffic.length} días con actividad</p>
      <div class="cluster"><a class="btn primary" href="#gestionar/${g.gameId || g.id}/ficha">Configurar juego</a><a class="btn" href="#gestionar/${g.gameId || g.id}/estadisticas">Estadísticas</a></div>
      <div class="cluster">${['public', 'invite', 'private'].map((mode, i) => btn('visibility', ['Público', 'Por invitación', 'Privado'][i], g.id, mode, mode === d.mode ? 'primary' : '')).join('')}</div>
      ${form('invite', field('handle', 'Nombre público del jugador', 24, 3), 'Invitar', g.id)}
      ${d.guests.map((p) => `<div class="cluster">${person(p)}${btn('revoke', 'Quitar acceso', g.id, p.id)}</div>`).join('')}
      <details><summary>Versiones y actividad</summary>${d.releases.map((r) => `<p>v${r.version} · ${esc(r.notes)}<br><small>${esc(r.license)} · SHA-256 <code>${r.sha}</code></small></p>`).join('')}
      ${d.traffic.map((t) => `<p>${t.day} · ${t.visits} visitas</p>`).join('')}</details>`);
        })
        .join('') +
      (me.handle
        ? box(
            '<h2>Proponer un juego</h2>' +
              form(
                'submit',
                field('title', 'Título', 60, 2) +
                  field('description', 'Descripción y controles', 600, 12, '', true) +
                  field('license', 'Autoría y permisos de uso', 100, 3),
                'Enviar propuesta',
              ),
          )
        : editHelp()) +
      dash.submissions
        .map((s) =>
          box(`<h3>${esc(s.title)} · ${esc(s.status)}</h3>${s.packageBytes?`<p>ROME Studio · ${(s.packageBytes/1048576).toFixed(1)} MB · ${s.publisher?`Comunidad ${esc(s.groupName||"no disponible")}`:"Cuenta personal"}</p>`:""}<p>${esc(s.description)}</p><small>${esc(s.license)}</small>
    ${me.moderator && s.status === 'pendiente' ? btn('review', 'Aceptar', s.id, 'aceptada') + btn('review', 'Rechazar', s.id, 'rechazada') : ''}`),
        )
        .join('')
    );
  }
  async function content(page, slug, key, me, q, view) {
    const g = get().games.find((g) => g.id === slug);
    if (page === 'crear') return create(me);
    if (page === 'perfil') return profile(slug, me, view);
    if (['avatar', 'mercado', 'inventario'].includes(page)) return '<div data-editor></div>';
    if (page === 'mensajes')
      return me?.handle
        ? '<div data-chat></div>'
        : `<section class="blank-state">${icon('message')}<h2>Conversa con tus amigos</h2><p>Crea un perfil y añade amigos para compartir juegos y mensajes. El chat se activa solo si los dos lo permiten.</p>${editPrompt()}</section>`;
    if (page === 'personas' || page === 'amigos')
      return friends({ api, slug, q, me, esc, rel, editHelp, searchBox, games: get().games, page });
    if (['comunidades', 'nueva', 'comunidad'].includes(page)) {
      const { communityPage } = await import('./comunidades.js?v=7');
      return communityPage({ page, slug, key, me, q, view, api, get, esc, icon, colors, names,
        markedName, person, roles, nav, report, btn, when, field, checkbox, editPrompt, editHelp, toast });
    }
    if (!me)
      return page === 'partida'
        ? box(
            '<h2>Guardado local y en la nube</h2><p>Los juegos se guardan en el navegador. Inicia sesión para activar una copia en tu cuenta.</p>' +
              invite,
          )
        : editHelp();
    if (page === 'editar')
      return (
        box(`<h2>Perfil público</h2><p>Los jugadores verán tu nombre, descripción y avatar. Evita compartir tu nombre real o datos de contacto.</p>
        ${form('edit', field('handle', 'Nombre público · 3 a 24 letras, números o _', 24, 3, esc(me.handle || '')) + field('bio', 'Sobre mí', 160, 0, esc(me.bio), true) + checkbox('invites', 'Aceptar solicitudes de amistad', me.invites) + checkbox('chat', 'Activar mensajes privados con amigos', me.chat) + checkbox('online', 'Mostrar a mis amigos cuándo estoy en línea y en qué juego público estoy', me.showOnline) +
          '<fieldset class="profile-visibility"><legend>Mostrar en mi perfil público</legend>' +
          checkbox('showFriends', 'Amigos y amigos en común', me.showFriends !== false) +
          '<a href="#configuracion/privacidad/visibilidad">Configurar la visibilidad de seguidores y seguidos</a>' +
          checkbox('showFavorites', 'Mis juegos públicos favoritos', me.showFavorites) +
          checkbox('showGroups', 'Mis comunidades abiertas', me.showGroups) +
          checkbox('showGames', 'Juegos públicos que administro', me.showGames) + '</fieldset>' +
          '<small>El chat requiere que ambos lo activen. Los mensajes se guardan 30 días. Puedes bloquear o denunciar a alguien desde su perfil.</small>', 'Guardar perfil')}`) +
        nav('denuncias', 'Mis denuncias')
      );
    if (page === 'partida' && g) {
      if (!cloudSupported(g)) return box(`<h2>${esc(g.title)}</h2><p>Este juego todavía no admite partidas en la nube.</p>${nav('juego/' + (g.gameId || g.id), 'Volver al juego')}`);
      const data = await game('read', { game: g.id });
      const on = cloudOn(me, g);
      return box(`<h2>${esc(g.title)}</h2><p>${data.stamp ? 'Última copia en la nube · ' + when(data.stamp) : 'Todavía no hay una copia en la nube.'}</p>
      <p>${on ? 'Guardado automático activado. Al jugar se conserva tu progreso en este navegador y en tu cuenta.' : 'Sincronización desactivada en este navegador. Tu partida se guarda aquí y la copia en la nube se conserva sin cambios.'}</p>
      <p>Si ambas partidas tienen cambios distintos, podrás elegir con cuál continuar al abrir el juego.</p>
      <div class="cluster">${btn('cloud', on ? 'Desactivar sincronización' : 'Activar sincronización', g.id, '', 'primary')}
      ${data.backup ? btn('restore', 'Recuperar copia anterior', g.id, String(data.rev)) : ''}${nav('juego/' + (g.gameId || g.id), 'Volver al juego')}</div>`);
    }
    if (
      page === 'reportar' &&
      ['person', 'game', 'club', 'post', 'message'].includes(slug) &&
      /^[a-z0-9-]{1,64}$/.test(key || '')
    ) {
      return box(`<h2>Comunicar un problema</h2><p>Describe lo que pasó. Si se trata de una copia, incluye el enlace a la obra original y la fecha de publicación. No incluyas datos personales.</p>
      ${form('report', field('reason', 'Motivo', 500, 5, '', true) + field('evidence', 'Enlace o referencia opcional', 300), 'Enviar denuncia', key)}`);
    }
    if (page === 'denuncias') {
      const data = await api('flags');
      return (
        data.list
          .map((r) =>
            box(`<h3>${esc(r.status)} · ${when(r.stamp)}</h3><p>${esc(r.reason)}</p><p>${esc(r.evidence)}</p><small>${esc(r.category)} · ${esc(r.target)}</small>
        ${me.moderator && r.status === 'pendiente' ? `<div class="cluster">${['revisado', 'descartado', 'retirado'].map((v, i) => btn('resolve', ['Marcar revisada', 'Descartar', 'Retirar contenido'][i], r.id, v)).join('')}</div>` : ''}`),
          )
          .join('') || box('No hay denuncias.')
      );
    }
    return nav('inicio', 'Volver al inicio');
  }

  async function show(page, slug, key, valid, q = '') {
    const { social } = get(),
      me = social.profile;
    main.innerHTML = '<div class="loading">Cargando…</div>';
    let html;
    const view = {};
    try {
      if (['amigos', 'personas'].includes(page) && get().token && !me && social.offline)
        throw Object.assign(new Error('Sin conexión'), {status: social.retryAt > Date.now() ? 429 : 0});
      html = await content(page, slug, key, me, q, view);
    } catch (e) {
      html = ['amigos', 'personas'].includes(page) && get().token && ![401,403].includes(e.status)
        ? box(retryContacts(e))
        : box(`<p>${error(e)}</p>${nav('inicio', 'Inicio')}`);
    }
    if (!valid()) return;
    main.innerHTML = `<div class="social-page stack page-${page}"><h1>${pages[page]}</h1>${html}</div>`;
    const g = get().games.find((g) => g.id === slug);
    const root = main.querySelector('.social-page');
    if(page==='crear')setupLaunch(root,get);
    const tab = root.querySelector('.subnav [aria-current]');
    if (tab) tab.parentElement.scrollLeft = tab.offsetLeft - 20;
    // El módulo de comunidades instala sus controles después de crear el contenido.
    let busy = false;
    const again = () => show(page, slug, key, valid, q);
    const handle = async (fn) => {
      if (busy) return;
      busy = true;
      try {
        await fn();
      } catch (e) {
        if (valid()) {
          if (e.status === 401) login();
          else toast(error(e));
        }
      } finally {
        busy = false;
      }
    };
    const node = (selector) => root.querySelector(selector);
    if (node('[data-editor]'))
      return dressing(node('[data-editor]'), { get, api, login, refresh, toast, esc, handle }, page, slug, q);
    if (node('[data-chat]'))
      return mailbox(node('[data-chat]'), {api, me, slug, key, esc, toast, get, refresh, handle});
    if (node('.profile-view')) {
      preview(node('.profile-view'),view.look);
      wireProfile(root,toast,{api,handle,view,valid});
    }
    if (page === 'amigos' || page === 'personas') {
      const filter = wirePeople(root,{api,reload,handle,again,valid,toast});
      const controls = node('.people-filters');
      if (page === 'amigos' && controls && me?.handle) {
        let read = 0;
        root.refreshContacts = async () => {
          if (busy || !valid() || !root.isConnected) return;
          const version = ++read;
          let next;
          try {
            next = await content(page, slug, key, me, q, {});
          } catch {
            return; // Mantener el listado visible si falla un refresco en segundo plano.
          }
          if (busy || !valid() || !root.isConnected || version !== read || html === next ||
              node('.people-grid :focus, .blank-state :focus')) return;
          const temp = document.createElement('template');
          temp.innerHTML = next;
          const updated = temp.content.querySelector('.people-filters');
          if (!updated) return;
          node('.people-header h2').textContent = temp.content.querySelector('.people-header h2').textContent;
          while (controls.nextSibling) controls.nextSibling.remove();
          while (updated.nextSibling) root.append(updated.nextSibling);
          html = next;
          filter();
        };
      }
    }
    if (view.bindCommunity) view.bindCommunity(root, { handle, again, valid });
    root.addEventListener('submit', (e) => {
      e.preventDefault();
      const form = e.target,
        op = form.dataset.op,
        id = form.dataset.id;
      const d = Object.fromEntries(new FormData(form));
      if (op === 'search') {
        const query = d.query.trim();
        if (page === 'personas' || (page === 'comunidades' && (!slug || slug === 'buscar'))) {
          const hash =
            '#' + page + (query ? (page === 'personas' ? '/' : '/buscar/') + encodeURIComponent(query) : '');
          if (location.hash !== hash) {
            location.hash = hash;
            return;
          }
        }
        return show(page, slug, key, valid, query);
      }
      handle(async () => {
        if (id) d.id = id;
        if (op === 'edit') {
          for (const name of ['invites','showFriends','showGroups','showFavorites','showGames']) d[name]=!!d[name];
        }
        if (op === 'editClub' || op === 'newClub') {
          d.private = !!d.private;
          d.emblem = Number(d.emblem);
        }
        if (op === 'newClub') d.color = Number(d.color);
        if (op === 'report') d.kind = slug;
        if (op === 'invite') d.game = id;
        const result = await (['submit', 'invite'].includes(op) ? game : api)(op, d);
        if (op === 'edit') {
          await api('preferences', { chat: !!d.chat, online: !!d.online });
          await reload();
        }
        if (!valid()) return;
        if (op === 'edit') location.hash = 'perfil';
        else if (op === 'report') {
          toast('Denuncia enviada.');
          location.hash = 'denuncias';
        } else if (op === 'newClub') location.hash = 'comunidad/' + (result.clubId || result.id);
        else {
          toast(op === 'submit' ? 'Propuesta enviada para revisión.' : 'Guardado');
          await again();
        }
      });
    });
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-do]');
      if (!b) return;
      const { do: op, id, value } = b.dataset;
      if (
        ['deleteClub', 'restore', 'erasePost', 'visibility', 'revoke'].includes(op) ||
        ['retirado', 'block', 'remove', 'banned'].includes(value)
      ) {
        if (!window.confirm('¿Confirmas esta acción? ' + b.textContent)) return;
      }
      handle(async () => {
        let joinedClub;
        if (op === 'cloud') {
          try {
            localStorage.setItem(cloudKey(me, g), cloudOn(me, g) ? 'off' : 'on');
          } catch {
            return toast('El navegador no permitió cambiar la preferencia de guardado.');
          }
        } else if (['restore', 'review', 'visibility', 'revoke'].includes(op)) {
          await game(op, op === 'revoke' ? { game: id, target: value } :
            { game: id, id, mode: value, handle: value, status: value, rev: Number(value) });
        } else {
          const fields =
            op === 'seat'
              ? { id: view.clubKey, target: id, role: value }
              : op === 'erasePost'
                ? { id: view.clubKey, post: id }
                : { id, action: value, status: value };
          const response = await api(op, fields);
          if (op === 'join') joinedClub = response.clubId || id;
          if (op === 'relation' || op === 'resolve') await reload();
        }
        if (!valid()) return;
        if (op === 'join' && page === 'comunidades') location.hash = 'comunidad/' + joinedClub;
        else if (op === 'deleteClub') location.hash = 'comunidades';
        else if (op === 'relation' && value === 'block') location.hash = 'amigos/blocked';
        else await again();
        const labels = {
          ask: 'Solicitud enviada',
          accept: 'Amistad aceptada',
          follow: 'Ahora sigues a este jugador',
          unfollow: 'Dejaste de seguir a este jugador',
          block: 'Jugador bloqueado',
        };
        toast(
          op === 'join'
            ? b.textContent.includes('Solicitar')
              ? 'Solicitud de acceso enviada'
              : 'Ya eres miembro de la comunidad'
            : labels[value] || 'Cambios guardados',
        );
      });
    });
  }
  return {
    dock: desktopChat({ get, api, esc, toast, refresh, error }),
    home: (el) => strip(el, get(), esc, api),
    match: (page) => (Object.hasOwn(pages, page) ? pages[page] : null),
    show,
  };
}

import { colors, character, editor } from './appearance.js?v=1';
import { request } from './api.js';
import { cloudKey, cloudOn } from './launch.js?v=1';

const pages = {
  amigos: 'Amigos',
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
  decline: 'Rechazar',
  cancel: 'Cancelar solicitud',
  remove: 'Eliminar amistad',
  follow: 'Seguir',
  unfollow: 'Dejar de seguir',
  block: 'Bloquear',
  unblock: 'Desbloquear',
};
const tabs = {
  friends: 'Amigos',
  received: 'Solicitudes',
  sent: 'Enviadas',
  followers: 'Seguidores',
  following: 'Siguiendo',
  blocked: 'Bloqueados',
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
  `<form class="finder" data-op="search"><input type="search" aria-label="${label}" placeholder="${label}" maxlength="26" name="query" value="${q}">${submit('Buscar')}</form>`;
const rel = (id, action) =>
  btn(
    'relation',
    relations[action],
    id,
    action,
    ['ask', 'accept', 'follow'].includes(action) ? 'primary' : action === 'block' ? 'minor' : '',
  );
export function socialPages({ main, get, login, toast, reload, refresh, escape: esc, route }) {
  const api = (op, fields = {}, path = 'social') => request(path, { op, ...fields }, get().token);
  const game = (op, fields) => api(op, fields, 'play');
  const error = (e) =>
    ({
      400: 'Revisa los datos. Usa un nombre válido y evita los nombres reservados.',
      401: 'Inicia sesión para continuar.',
      403: 'Tu cuenta no tiene acceso a esta acción.',
      404: 'No se encontró este contenido o perfil.',
      409: 'El nombre ya existe o se actualizó la partida. Actualiza la página.',
      429: 'Has hecho varias solicitudes. Inténtalo en un minuto.',
    })[e.status] || 'No se pudo conectar. Vuelve a intentarlo.';
  const person = (p, open = true) =>
    `<${open ? 'a href="#perfil/' + p.id + '"' : 'span'} class="id-card"><span class="portrait">${character(p.avatar, true)}</span><span><b>@${esc(p.handle)}</b>${p.role ? `<small>${roles[p.role]}</small>` : ''}</span></${open ? 'a' : 'span'}>`;
  const editPrompt = () => (get().social.profile ? nav('editar', 'Elegir un nombre público', 'primary') : invite);
  const editHelp = () =>
    box(
      `<h2>Tu perfil de jugador</h2><p>Elige un nombre público para que te encuentren, hacer amigos y participar en comunidades.</p>${editPrompt()}`,
    );
  const personCard = (p, actions = '', open = true) =>
    box(
      `<div class="cluster spread">${person(p, open)}<div class="cluster">${actions}</div></div>${p.bio ? `<p>${esc(p.bio)}</p>` : ''}`,
    );
  const actionsFor = (p, key) =>
    (
      ({ received: ['accept', 'decline'], sent: ['cancel'], blocked: ['unblock'], following: ['unfollow'] })[key] ||
      []
    )
      .map((a) => rel(p.id, a))
      .join('');
  const profile = async (id, me) => {
    if (!id && !me?.handle) return editHelp();
    const p = await api('profile', { id: id || me.id });
    const own = p.id === me?.id;
    const friends = p.friend
      ? rel(p.id, 'remove')
      : p.received
        ? actionsFor(p, 'received')
        : p.sent
          ? rel(p.id, 'cancel')
          : p.accepts
            ? rel(p.id, 'ask')
            : '';
    return `<section class="surface profile-banner"><div class="profile-view">${character(p.avatar)}</div>
      <div><h2>@${esc(p.handle)}</h2><p>${esc(p.bio)}</p>
      <div class="cluster counters">${['friends', 'followers', 'following'].map((k) => `<span><b>${p[k]}</b> ${tabs[k]}</span>`).join('')}</div>
      <div class="cluster">${own ? nav('editar', 'Editar perfil', 'primary') + nav('avatar', 'Personalizar avatar') + nav('perfil/' + p.id, 'Enlace público') : me?.handle ? friends + rel(id, p.follows ? 'unfollow' : 'follow') + rel(id, 'block') + report('person', id) : editPrompt()}</div></div></section>`;
  };
  const clubCard = (
    c,
  ) => `<a class="surface club-card" href="#comunidad/${c.id}"><span class="crest" style="--tint:${colors[c.color]}">${esc(Array.from(c.name)[0].toUpperCase())}</span>
    <div><h2>${esc(c.name)}</h2><small>${c.members} · ${c.private ? 'Con aprobación' : 'Abierta'} ${c.role ? ' · ' + roles[c.role] : ''}</small><p>${esc(c.about)}</p></div></a>`;
  const aboutClub = (c) =>
    field('about', 'Descripción', 240, 2, esc(c?.about || ''), true) +
    checkbox('private', 'Aprobar solicitudes y ocultar el muro a quienes no son miembros', c?.private);
  const member = (p, c, me) => {
    const set = (role, label) => btn('seat', label, p.id, role);
    const can = c.role === 'owner' || (c.role === 'mod' && p.role !== 'mod');
    let tools = '';
    if (can && p.id !== me.id && p.role !== 'owner') {
      if (p.role === 'banned') tools = set('remove', 'Quitar bloqueo');
      else if (p.role === 'request') tools = set('member', 'Aceptar') + set('remove', 'Rechazar');
      else {
        if (c.role === 'owner')
          tools += p.role === 'mod' ? set('member', 'Quitar rol') : set('mod', 'Hacer moderador');
        tools += set('remove', 'Expulsar') + set('banned', 'Bloquear');
      }
    }
    return `<div class="member-row">${person(p)}<div class="cluster">${tools}</div></div>`;
  };
  const club = async (id, me) => {
    const c = await api('club', { id }),
      manage = c.role === 'owner' || c.role === 'mod',
      inside = manage || c.role === 'member';
    const tools =
      c.role === 'owner'
        ? btn('deleteClub', 'Eliminar comunidad', id, '', 'minor')
        : c.role
          ? btn('leave', inside ? 'Salir del grupo' : 'Cancelar solicitud', id)
          : btn('join', c.private ? 'Solicitar acceso' : 'Unirme', id, '', 'primary');
    return `<div class="cluster spread">${nav('comunidades', '‹ Comunidades')}<div class="cluster">${me?.handle ? tools : editPrompt()}${report('club', id)}</div></div>
    ${clubCard(c)}${c.role === 'owner' ? box('<details><summary>Ajustes de la comunidad</summary>' + form('editClub', aboutClub(c), 'Guardar cambios', id) + '</details>') : ''}
    ${
      !inside && c.private
        ? box('<p>Solo los miembros pueden ver el muro y la lista de participantes.</p>')
        : `<div class="split">
    <section class="stack"><h2>Muro</h2>
    ${inside ? box(form('post', field('body', 'Comparte algo con la comunidad', 440, 1, '', true), 'Publicar', id)) : ''}
    ${
      c.posts
        .map((post) =>
          box(`<div class="cluster spread">${person(post.person)}<small>${when(post.stamp)}</small></div><p>${esc(post.body)}</p>
    <div class="cluster">${manage || post.person.id === me?.id ? btn('erasePost', 'Borrar', post.id) : ''}${report('post', post.id)}</div>`),
        )
        .join('') || box('<p>Aún no hay publicaciones.</p>')
    }</section>
    <section class="stack"><h2>Miembros · ${c.members}</h2>${box(c.people.map((p) => member(p, c, me)).join(''))}</section></div>`
    }`;
  };
  async function create(me) {
    const instructions = `<div class="surface maker"><h2>Publica tu juego en ROME</h2><p>Prepara tu proyecto, prueba el juego en web y solicita una revisión.</p>
    <div class="cluster"><a href="../ROME-Studio/" class="btn primary">Descargar ROME Studio</a>
    <a href="./sdk/rome_player.gd" download class="btn">Integración para Godot</a></div></div>
    <div class="card-grid">${box('<h3>1 · Prepara tu juego</h3><p>Conserva el proyecto original en privado. Usa recursos propios o con permiso y prepara una portada horizontal.</p>')}
    ${box('<h3>2 · Exporta para web</h3><p>Prueba controles de móvil y PC. Añade el script de avatar como autoload si tienes un personaje compatible.</p>')}
    ${box('<h3>3 · Pide una revisión</h3><p>Indica el título, cómo se juega y tus derechos de uso. El equipo revisa la propuesta antes de instalar una versión en el servidor.</p>')}</div>
    ${box(`<details><summary>Portadas, revisión y actualizaciones</summary>
      <p>Cualquier jugador con perfil público puede presentar una propuesta. Para actualizar un juego, indica su título y resume los cambios. El equipo confirmará la autoría antes de activar una versión.</p>
      <p>Prepara una portada de formato horizontal 16:9 con texto legible, un icono cuadrado y capturas de la partida. Estos son dos ejemplos del catálogo.</p>
      <div class="card-grid guide-covers">${get()
        .games.slice(0, 2)
        .map(
          (g) =>
            `<a href="#juego/${g.id}"><img loading="lazy" alt="Portada de ${esc(g.title)}" src="${esc(g.cover)}"><strong>${esc(g.title)}</strong></a>`,
        )
        .join('')}</div>
      <p>En la propuesta describe los controles, plataformas y permisos sobre los recursos. El equipo revisa el arranque, el guardado y el paquete de distribución antes de publicarlo. Conserva en privado el proyecto editable y las credenciales.</p>
    </details>`)}
    ${box('<details><summary>Cómo usar el avatar en tu juego</summary><p>En una exportación compatible, añade rome_player.gd en Proyecto → Ajustes del proyecto → Autoload con el nombre JugadorROME. Consulta JugadorROME.aspecto o llama a JugadorROME.aplicar(modelo) sobre un modelo compatible de ROME. Un diccionario vacío indica que debes conservar el personaje original.</p><p>En JavaScript usa <code>window.ROMEPlayer.getAvatar()</code>. Recibes colores en formato hexadecimal y los índices de accesorio, expresión y emblema. El juego no recibe los datos de tu cuenta.</p></details>')}`;
    if (!me) return instructions + invite;
    const dash = await game('dashboard');
    return (
      instructions +
      dash.games
        .map((d) => {
          const g = get().games.find((g) => g.id === d.game);
          if (!g) return '';
          return box(`<h2>${esc(g.title)}</h2><p>${d.visits} visitas · ${d.live} jugando ahora · ${d.traffic.reduce((n, x) => n + x.visits, 0)} visitas en los últimos ${d.traffic.length} días con actividad</p>
      <div class="cluster">${['public', 'invite', 'private'].map((mode, i) => btn('visibility', ['Público', 'Por invitación', 'Privado'][i], g.id, mode, mode === d.mode ? 'primary' : '')).join('')}</div>
      ${form('invite', field('handle', 'Nombre público del jugador', 24, 3), 'Invitar', g.id)}
      ${d.guests.map((p) => `<div class="cluster">${person(p)}${btn('revoke', 'Quitar acceso', g.id, p.handle)}</div>`).join('')}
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
          box(`<h3>${esc(s.title)} · ${s.status}</h3><p>${esc(s.description)}</p><small>${esc(s.license)}</small>
    ${me.moderator && s.status === 'pendiente' ? btn('review', 'Aceptar', s.id, 'aceptada') + btn('review', 'Rechazar', s.id, 'rechazada') : ''}`),
        )
        .join('')
    );
  }
  async function content(page, slug, key, me, q) {
    const g = get().games.find((g) => g.id === slug);
    if (page === 'crear') return create(me);
    if (page === 'perfil') return profile(slug, me);
    if (page === 'avatar') return '<div data-editor></div>';
    if (page === 'personas') {
      const data = await api('find', { query: q });
      return (
        searchBox('Nombre de jugador', esc(q)) +
        (me?.handle ? '' : editHelp()) +
        (data.list.length
          ? `<div class="card-grid">${data.list.map((p) => personCard(p)).join('')}</div>`
          : box('<p>No hay jugadores con ese nombre. Solo aparecen los perfiles públicos.</p>'))
      );
    }
    if (page === 'comunidades') {
      const data = await api('clubs', { query: q });
      return (
        searchBox('Buscar comunidades', esc(q)) +
        (me?.handle
          ? box(
              `<details><summary>Crear comunidad</summary>${form(
                'newClub',
                field('name', 'Nombre', 40, 3) +
                  aboutClub() +
                  '<label>Color de la insignia<select name="color">' +
                  [
                    'Violeta',
                    'Turquesa',
                    'Mandarina',
                    'Rosa',
                    'Sol',
                    'Azul',
                    'Lima',
                    'Perla',
                    'Noche',
                    'Cacao',
                    'Lavanda',
                    'Carmesí',
                  ]
                    .map((k, i) => `<option value="${i}">${k}</option>`)
                    .join('') +
                  '</select></label>',
                'Crear comunidad',
              )}</details>`,
            )
          : editHelp()) +
        (data.list.length
          ? `<div class="card-grid">${data.list.map(clubCard).join('')}</div>`
          : box(
              '<h2>Aún no hay comunidades aquí</h2><p>Forma un grupo para compartir estrategias, organizar partidas o enseñar tus creaciones.</p>',
            ))
      );
    }
    if (page === 'comunidad') return club(slug, me);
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
        ${form('edit', field('handle', 'Nombre público · 3 a 24 letras, números o _', 24, 3, esc(me.handle || '')) + field('bio', 'Sobre mí', 160, 0, esc(me.bio), true) + checkbox('invites', 'Aceptar solicitudes de amistad', me.invites), 'Guardar perfil')}`) +
        nav('denuncias', 'Mis denuncias')
      );
    if (page === 'amigos') {
      if (!me.handle) return editHelp();
      const all = await api('contacts'),
        tab = Object.hasOwn(tabs, slug) ? slug : 'friends';
      return `<div class="cluster">${Object.entries(tabs)
        .map(([k, v]) => nav('amigos/' + k, v + ' · ' + all[k].length, tab === k ? 'primary' : ''))
        .join('')}</div>
      ${all[tab].length ? `<div class="card-grid">${all[tab].map((p) => personCard(p, actionsFor(p, tab), tab !== 'blocked')).join('')}</div>` : box(`<p>Esta lista está vacía.</p>${nav('personas', 'Buscar jugadores', 'primary')}`)}`;
    }
    if (page === 'partida' && g) {
      const data = await game('read', { game: g.id });
      const on = cloudOn(me, g);
      return box(`<h2>${esc(g.title)}</h2><p>${data.stamp ? 'Última copia en la nube · ' + when(data.stamp) : 'Todavía no hay una copia en la nube.'}</p>
      <p>Al activar la sincronización se subirá el progreso de este navegador a tu cuenta. Hazlo solo si la partida local es tuya. Puedes desactivarla sin borrar la copia guardada.</p>
      <div class="cluster">${btn('cloud', on ? 'Desactivar sincronización' : 'Activar sincronización', g.id, '', 'primary')}
      ${data.backup ? btn('restore', 'Recuperar copia anterior', g.id, String(data.rev)) : ''}${nav('juego/' + g.id, 'Volver al juego')}</div>`);
    }
    if (
      page === 'reportar' &&
      ['person', 'game', 'club', 'post'].includes(slug) &&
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
    try {
      html = await content(page, slug, key, me, q);
    } catch (e) {
      html = box(`<p>${error(e)}</p>${nav('inicio', 'Inicio')}`);
    }
    if (!valid()) return;
    const quick = ['amigos', 'personas', 'perfil', 'editar', 'avatar', 'comunidades', 'comunidad'].includes(page)
      ? `<div class="social-links">${[
          ['amigos', 'Amigos' + (me?.requests ? ' (' + me.requests + ')' : '')],
          ['personas', 'Buscar personas'],
          ['comunidades', 'Comunidades'],
          ['perfil', 'Mi perfil'],
          ['avatar', 'Avatar'],
        ]
          .map(([k, v]) => `<a href="#${k}" ${k === page ? 'aria-current="page"' : ''}>${v}</a>`)
          .join('')}</div>`
      : '';
    main.innerHTML = `<div class="social-page stack"><h1>${pages[page]}</h1>${quick}${html}</div>`;
    const g = get().games.find((g) => g.id === slug);
    const root = main.querySelector('.social-page');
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
    const save = (avatar) =>
      handle(async () => {
        if (me) {
          await api('avatar', { avatar });
          await reload();
        } else {
          localStorage.setItem('rg.look', JSON.stringify(avatar));
          refresh();
        }
        toast('Avatar guardado. Lo usarás en tu próxima partida compatible.');
      });
    if (page === 'avatar') editor(root.querySelector('[data-editor]'), me, save);
    root.addEventListener('submit', (e) => {
      e.preventDefault();
      const form = e.target,
        op = form.dataset.op,
        id = form.dataset.id;
      const d = Object.fromEntries(new FormData(form));
      if (op === 'search') return show(page, slug, key, valid, d.query);
      handle(async () => {
        if (id) d.id = id;
        if (op === 'edit') d.invites = !!d.invites;
        if (op === 'editClub' || op === 'newClub') d.private = !!d.private;
        if (op === 'newClub') d.color = Number(d.color);
        if (op === 'report') d.kind = slug;
        if (op === 'invite') d.game = id;
        const result = await (['submit', 'invite'].includes(op) ? game : api)(op, d);
        if (op === 'edit') await reload();
        if (!valid()) return;
        if (op === 'edit') location.hash = 'perfil';
        else if (op === 'report') {
          toast('Denuncia enviada.');
          location.hash = 'denuncias';
        } else if (op === 'newClub') location.hash = 'comunidad/' + result.id;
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
        if (op === 'cloud') {
          localStorage.setItem(cloudKey(me, g), cloudOn(me, g) ? 'off' : 'on');
        } else if (['restore', 'review', 'visibility', 'revoke'].includes(op)) {
          await game(op, { game: id, id, mode: value, handle: value, status: value, rev: Number(value) });
        } else {
          const fields =
            op === 'seat'
              ? { id: slug, target: id, role: value }
              : op === 'erasePost'
                ? { id: slug, post: id }
                : { id, action: value, status: value };
          await api(op, fields);
          if (op === 'relation' || op === 'resolve') await reload();
        }
        if (!valid()) return;
        if (op === 'deleteClub') location.hash = 'comunidades';
        else if (op === 'relation' && value === 'block') location.hash = 'amigos/blocked';
        else await again();
        toast('Cambios guardados');
      });
    });
  }
  return { match: (page) => (Object.hasOwn(pages, page) ? pages[page] : null), show };
}

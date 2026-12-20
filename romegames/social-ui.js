import { markedName, nameError } from './accounts.js?v=2';
import { colors, names, character } from './appearance.js?v=5';
import { icon } from './icons.js?v=7';
import { dressing, preview } from './dressing.js?v=4';
import { friends, chat, strip } from './friends.js?v=3';
import { request } from './api.js?v=3';
import { cloudKey, cloudOn } from './launch.js?v=7-meteor4';

const pages = {
  amigos: 'Amigos',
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
  const api = (op, fields = {}, path = 'social') => request(path, { op, ...fields }, get().token);
  const game = (op, fields) => api(op, fields, 'play');
  const error = (e) =>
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
  const actionsFor = (p, key) =>
    (
      ({ received: ['accept', 'decline'], sent: ['cancel'], blocked: ['unblock'], following: ['unfollow'] })[key] ||
      []
    )
      .map((a) => rel(p.id, a))
      .join('');
  const profile = async (id, me, view) => {
    if (!id && !me?.handle) return editHelp();
    const p = await api('profile', { id: id || me.id });
    const own = p.id === me?.id;
    id = p.id;
    view.look = p.avatar;
    const playing = get().games.find((g) => g.id === p.playing);
    const friends = p.friend
      ? nav('mensajes/' + id, icon('message') + ' Mensaje', 'primary') + rel(p.id, 'remove')
      : p.received
        ? actionsFor(p, 'received')
        : p.sent
          ? rel(p.id, 'cancel')
          : p.accepts
            ? rel(p.id, 'ask')
            : '';
    return `<section class="surface profile-banner"><div class="profile-view"></div>
      <div><h2>${markedName('@' + p.handle, p)}</h2>${p.userId ? `<small>ID de usuario · ${Number(p.userId)}</small>` : ''}${playing ? nav('juego/' + (playing.gameId || playing.id), 'Jugando a ' + esc(playing.title)) : p.online ? '<span class="online-tag">En línea</span>' : ''}<p>${esc(p.bio)}</p>
      <div class="cluster counters">${['friends', 'followers', 'following'].map((k) => `<span><b>${p[k]}</b> ${tabs[k]}</span>`).join('')}</div>
      <div class="cluster">${own ? nav('editar', 'Editar perfil', 'primary') + nav('avatar', 'Personalizar avatar') + nav('perfil/' + (p.userId || p.id), 'Enlace público') : me?.handle ? friends + rel(id, p.follows ? 'unfollow' : 'follow') + rel(id, 'block') + report('person', id) : editPrompt()}</div></div></section>`;
  };
  const symbols = ['game', 'bolt', 'trophy', 'group', 'build', 'heart', 'compass', 'star'];
  const symbolNames = ['Mando', 'Rayo', 'Trofeo', 'Equipo', 'Cubo', 'Corazón', 'Brújula', 'Estrella'];
  const badge = (c = {}) =>
    `<span class="club-emblem" style="--ink:${colors[c.color || 0]}">${icon(symbols[c.emblem || 0])}</span>`;
  const clubNav = (tab) =>
    `<div class="subnav club-tabs">${[
      ['comunidades', 'Descubrir'],
      ['comunidades/mias', 'Mis comunidades'],
      ['nueva', '+ Crear comunidad'],
    ]
      .map(([k, v]) => `<a href="#${k}" ${tab === k ? 'aria-current="page"' : ''}>${v}</a>`)
      .join('')}</div>`;
  const clubCard = (c, me) => `<article class="club-tile">
    <a href="#comunidad/${c.id}"><div class="club-art" style="--ink:${colors[c.color]}">${badge(c)}</div>
    <h2>${markedName(c.name, c, true)}</h2><small>${c.members} ${c.members === 1 ? 'miembro' : 'miembros'} · ${c.private ? 'Con aprobación' : 'Abierta'}</small><p>${esc(c.about)}</p></a>
    ${me?.handle && !c.role ? btn('join', c.private ? 'Solicitar acceso' : 'Unirme', c.id, '', 'primary') : nav('comunidad/' + c.id, c.role === 'request' ? 'Solicitud enviada' : c.role ? roles[c.role] + ' · Ver grupo' : 'Ver comunidad')}</article>`;
  const aboutClub = (c = {}) =>
    field('about', 'Descripción', 240, 2, esc(c.about || ''), true) +
    `<fieldset class="emblem-picker"><legend>Insignia</legend>${symbols.map((s, i) => `<label title="${symbolNames[i]}"><input type="radio" name="emblem" value="${i}" aria-label="${symbolNames[i]}" ${(c.emblem || 0) === i ? 'checked' : ''}>${icon(s)}</label>`).join('')}</fieldset>
    ${c.id ? '' : `<fieldset class="emblem-picker colors"><legend>Color de la comunidad</legend>${colors.map((s, i) => `<label style="--tint:${s}"><input type="radio" name="color" value="${i}" aria-label="${names[i]}" ${i === 0 ? 'checked' : ''}><span></span></label>`).join('')}</fieldset>`}
    <label>Juego destacado<select name="game"><option value="">Ninguno</option>${get()
      .games.map((g) => `<option value="${g.id}" ${c.game === g.id ? 'selected' : ''}>${esc(g.title)}</option>`)
      .join('')}</select></label>` +
    checkbox('private', 'Solicitar aprobación para entrar y reservar el muro a miembros', c.private);
  const newClub = (me) =>
    clubNav('nueva') +
    (me?.handle
      ? `<div class="club-create"><section class="surface">${form('newClub', field('name', 'Nombre de la comunidad', 40, 3) + aboutClub(), 'Crear comunidad')}</section>
  <aside class="club-sample"><h2>Vista previa</h2><div data-sample></div><p>El nombre y el color se conservan al crear tu comunidad. Después podrás cambiar el emblema, la descripción, el juego y el acceso.</p></aside></div>`
      : editHelp());
  async function clubs(slug, key, me, q) {
    const mine = slug === 'mias',
      game = slug === 'juego' && get().games.find((g) => g.id === key);
    const all = (await api('clubs', { query: q, mine, game: game?.id || '' })).list;
    return (
      clubNav(mine ? 'comunidades/mias' : 'comunidades') +
      (mine && !me?.handle
        ? editHelp()
        : `<div class="club-search">${searchBox('Buscar comunidades', esc(q))}</div>
   ${
     mine
       ? ''
       : `<div class="by-game">${nav('comunidades', 'Todas', game ? '' : 'active')}${get()
           .games.map((g) =>
             nav(
               'comunidades/juego/' + g.id,
               `<img src="${esc(g.icon)}" alt="">${esc(g.title)}`,
               g === game ? 'active' : '',
             ),
           )
           .join('')}</div>`
   }
   ${
     all.length
       ? `<section class="club-grid">${all.map((c) => clubCard(c, me)).join('')}</section>`
       : `<section class="blank-state">${icon('group')}<h2>${q || game ? 'Sin coincidencias' : mine ? 'Todavía no formas parte de una comunidad' : 'Crea la primera comunidad'}</h2>
   <p>${q || game ? 'Prueba otro nombre o revisa todas las comunidades.' : 'Encuentra compañeros de juego, comparte estrategias y organiza partidas en el muro.'}</p>
   ${mine || q || game ? nav('comunidades', 'Explorar comunidades', 'primary') : nav('nueva', 'Crear comunidad', 'primary')}</section>`
   }`)
    );
  }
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
    id = c.id;
    const featured = get().games.find((g) => g.id === c.game);
    const tools =
      c.role === 'owner'
        ? '<button class="btn" data-config>Administrar</button>'
        : c.role
          ? btn('leave', inside ? 'Salir del grupo' : 'Cancelar solicitud', id)
          : btn('join', c.private ? 'Solicitar acceso' : 'Unirme', id, '', 'primary');
    return `${clubNav('comunidades')}
    <div class="club-hero" style="--ink:${colors[c.color]}">${badge(c)}<div><h2>${markedName(c.name, c, true)}</h2><small>${c.members} ${c.members === 1 ? 'miembro' : 'miembros'} · ${c.private ? 'Con aprobación' : 'Abierta'} ${c.role ? ' · ' + roles[c.role] : ''}</small><p>${esc(c.about)}</p></div>
    <div class="cluster">${me?.handle ? tools : editPrompt()}${c.role === 'owner' ? '' : report('club', id)}</div></div>
    ${featured ? `<a href="#juego/${featured.gameId || featured.id}" class="featured-game"><img src="${esc(featured.icon)}" alt=""><div><small>Juego destacado</small><b>${esc(featured.title)}</b></div>${icon('play')}</a>` : ''}
    ${c.role === 'owner' ? box('<details><summary>Ajustes de la comunidad</summary>' + form('editClub', aboutClub(c), 'Guardar cambios', id) + btn('deleteClub', 'Eliminar comunidad', id, '', 'minor') + '</details>') : ''}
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
    <a href="./sdk/rome-avatar.zip" download class="btn">SDK de avatares y premios</a></div></div>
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
    if (page === 'comunidades') return clubs(slug, key, me, q);
    if (page === 'nueva') return newClub(me);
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
        ${form('edit', field('handle', 'Nombre público · 3 a 24 letras, números o _', 24, 3, esc(me.handle || '')) + field('bio', 'Sobre mí', 160, 0, esc(me.bio), true) + checkbox('invites', 'Aceptar solicitudes de amistad', me.invites) + checkbox('chat', 'Activar mensajes privados con amigos', me.chat) + checkbox('online', 'Mostrar a mis amigos cuándo estoy en línea y en qué juego público estoy', me.showOnline) + '<small>El chat requiere que ambos lo activen. Los mensajes se guardan 30 días. Puedes bloquear o denunciar a alguien desde su perfil.</small>', 'Guardar perfil')}`) +
        nav('denuncias', 'Mis denuncias')
      );
    if (page === 'partida' && g) {
      const data = await game('read', { game: g.id });
      const on = cloudOn(me, g);
      return box(`<h2>${esc(g.title)}</h2><p>${data.stamp ? 'Última copia en la nube · ' + when(data.stamp) : 'Todavía no hay una copia en la nube.'}</p>
      <p>Al activar la sincronización se subirá el progreso de este navegador a tu cuenta. Hazlo solo si la partida local es tuya. Puedes desactivarla sin borrar la copia guardada.</p>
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
      html = await content(page, slug, key, me, q, view);
    } catch (e) {
      html = box(`<p>${error(e)}</p>${nav('inicio', 'Inicio')}`);
    }
    if (!valid()) return;
    main.innerHTML = `<div class="social-page stack page-${page}"><h1>${pages[page]}</h1>${html}</div>`;
    const g = get().games.find((g) => g.id === slug);
    const root = main.querySelector('.social-page');
    const tab = root.querySelector('.subnav [aria-current]');
    if (tab) tab.parentElement.scrollLeft = tab.offsetLeft - 20;
    const config = root.querySelector('[data-config]');
    if (config)
      config.onclick = () => {
        const options = root.querySelector('details');
        options.open = true;
        options.scrollIntoView({ block: 'center', behavior: 'smooth' });
      };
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
      return chat(node('[data-chat]'), { api, me, slug, esc, toast, games: get().games, refresh, handle });
    if (node('.profile-view')) preview(node('.profile-view'), view.look);
    if (node('[data-sample]')) {
      const f = node('[data-op="newClub"]');
      const draw = () => {
        const d = Object.fromEntries(new FormData(f));
        node('[data-sample]').innerHTML = clubCard(
          { ...d, id: '', members: 1, name: d.name || 'Tu comunidad', about: d.about || 'Escribe una descripción.' },
          null,
        );
      };
      f.addEventListener('input', draw);
      node('[data-sample]').inert = true;
      draw();
    }
    root.addEventListener('input', (e) => {
      if (!e.target.matches('[data-filter-friends]')) return;
      const q = e.target.value.trim().toLowerCase().replace(/^@/, '');
      for (const card of root.querySelectorAll('[data-who]')) card.hidden = !card.dataset.who.includes(q);
      if (node('[data-no-friends]')) node('[data-no-friends]').hidden = !!node('[data-who]:not([hidden])');
    });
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
        if (op === 'edit') d.invites = !!d.invites;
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
        if (op === 'join' && page === 'comunidades') location.hash = 'comunidad/' + id;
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
    home: (el) => strip(el, get(), esc, api),
    match: (page) => (Object.hasOwn(pages, page) ? pages[page] : null),
    show,
  };
}

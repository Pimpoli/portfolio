const symbols = ['game', 'bolt', 'trophy', 'group', 'build', 'heart', 'compass', 'star'];
const symbolsEs = ['Mando', 'Rayo', 'Trofeo', 'Equipo', 'Cubo', 'Corazón', 'Brújula', 'Estrella'];
const rankKeys = ['owner', 'mod', 'member'];
const logLabels = {
  newClub: 'Creó la comunidad',
  editClub: 'Editó la información',
  join: 'Se unió o solicitó acceso',
  leave: 'Salió o canceló una solicitud',
  post: 'Publicó en el muro',
  erasePost: 'Retiró una publicación',
  'seat:member': 'Aprobó un ingreso o cambió un rol',
  'seat:mod': 'Nombró a un moderador',
  'seat:remove': 'Retiró a un participante',
  'seat:banned': 'Bloqueó a un participante',
  clubImage: 'Actualizó una imagen',
  clubRank: 'Guardó un rol',
  removeClubRank: 'Eliminó un rol',
  assignRank: 'Asignó un rol',
  clubEvent: 'Creó un evento',
  cancelClubEvent: 'Canceló un evento',
  highlightPost: 'Actualizó los anuncios',
  'alliance:ask': 'Envió una solicitud de alianza',
  'alliance:accept': 'Aceptó una alianza',
  'alliance:remove': 'Retiró una alianza o solicitud',
};
const adminPages = [
  'configurar',
  'acceso',
  'gestionar',
  'solicitudes',
  'bloqueados',
  'roles',
  'moderacion',
  'alianzas',
  'registro',
  'datos',
];
const plain = (value) => value.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/^@/, '');
const active = (condition) => (condition ? 'aria-current="page"' : '');
const count = (c) => `${c.members} ${c.members === 1 ? 'miembro' : 'miembros'}`;
const imageUrl = (data) => `data:image/webp;base64,${data}`;
async function encodeImage(file, kind) {
  if (!file || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 4 * 1024 * 1024)
    return;
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = kind === 'icon' ? 192 : 960;
  canvas.height = kind === 'icon' ? 192 : 304;
  const ctx = canvas.getContext('2d');
  const { width: w, height: h } = canvas;
  const scale = Math.max(w / bitmap.width, h / bitmap.height);
  const bw = bitmap.width * scale,
    bh = bitmap.height * scale;
  ctx.fillStyle = '#25283b';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, (w - bw) / 2, (h - bh) / 2, bw, bh);
  bitmap.close();
  for (const quality of [0.86, 0.73, 0.6, 0.46, 0.32]) {
    const result = canvas.toDataURL('image/webp', quality);
    if (result.startsWith('data:image/webp;base64,') && result.length < 81500) return result.split(',')[1];
  }
}
export async function communityPage({
  page,
  slug,
  key,
  me,
  q,
  view,
  api,
  get,
  esc,
  icon,
  colors,
  names,
  markedName,
  person,
  roles,
  nav,
  report,
  btn,
  when,
  field,
  checkbox,
  editPrompt,
  editHelp,
  toast,
}) {
  const { games, social } = get();
  const detail = page === 'comunidad',
    create = page === 'nueva';
  const game = slug === 'juego' ? games.find((g) => g.id === key) : null;
  const mine = page === 'comunidades' && slug === 'mias';
  const ownList = me?.handle ? api('clubs', { mine: true }).then((r) => r.list) : Promise.resolve([]);
  const current = detail
    ? api('club', { id: slug })
    : create || mine
      ? Promise.resolve(null)
      : api('clubs', { query: q, game: game?.id || '' });
  const [myGroups, data] = await Promise.all([ownList, current]);
  const c = detail ? data : null;
  const manage = c?.role === 'owner' || c?.role === 'mod',
    owner = c?.role === 'owner';
  const inside = manage || c?.role === 'member';
  const privateWall = c?.private && !inside;
  const members = (c?.people || []).filter((p) => rankKeys.includes(p.role));
  const creator = members.find((p) => p.role === 'owner');
  const ranks = c?.ranks || [];
  const featured = games.find((g) => g.id === c?.game);
  const roleFor = (p) => ranks.find((r) => r.id === p.rank)?.name || roles[p.role];
  const roleTag = (p) => `<span class="cg-rank">${esc(roleFor(p) || 'Visitante')}</span>`;
  const path = (section = '') => `#comunidad/${slug}${section ? '/' + section : ''}`;
  const tabs = (entries, selected) =>
    `<div class="cg-tabs">${entries.map(([id, title]) => `<a href="${path(id)}" ${active(id === selected)}>${title}</a>`).join('')}</div>`;
  const badge = (group) =>
    `<span class="cg-badge" style="--tint:${colors[group.color || 0]}">${group.icon ? `<img alt="" src="${imageUrl(esc(group.icon))}">` : icon(symbols[group.emblem || 0])}</span>`;
  const label = (group) => markedName(group.name, group, true);
  const msg = (text) => `<p class="cg-empty">${text}</p>`;
  const action = (op, title, id = '', value = '', primary = false) =>
    `<button type="button" class="btn${primary ? ' primary' : ''}" data-caction="${op}" data-target="${id}" data-value="${value}">${title}</button>`;
  const customForm = (op, body, submit = 'Guardar cambios') =>
    `<form data-cform="${op}" class="form-ui">${body}<div class="cg-save"><button class="btn primary">${submit}</button></div></form>`;
  function sidebar() {
    const line = (
      g,
    ) => `<a class="cg-side-item" href="#comunidad/${g.id}" data-side-name="${esc(plain(g.name))}" ${active(g.id === slug)}>${badge(g)}
      <span><b>${label(g)}</b><small>${count(g)}${g.role === 'owner' ? ' · Fundador' : g.role === 'request' ? ' · Pendiente' : ''}</small></span></a>`;
    const principal = myGroups.find((g) => g.primary);
    return `<aside class="cg-side"><div class="cg-side-title"><a href="#comunidades/mias">Comunidades</a><a href="#comunidades/todas">Ver todas</a></div>
      <label class="cg-search">${icon('search')}<input type="search" aria-label="Buscar en mis comunidades" placeholder="Buscar mis comunidades" data-side-search></label>
      ${principal ? `<strong>Principal</strong>${line(principal)}` : ''}
      <strong>Mis comunidades</strong>
      ${
        myGroups.length
          ? myGroups
              .filter((g) => !g.primary)
              .map(line)
              .join('')
          : `<p>${me?.handle ? 'Únete a una comunidad para verla aquí.' : 'Inicia sesión para ver tus comunidades.'}</p>`
      }
      <p data-no-side hidden>Sin coincidencias</p>
      <a class="btn" href="#nueva">Crear comunidad</a></aside>`;
  }
  function directory() {
    const entries = mine ? myGroups : data.list;
    return `<section class="cg-directory"><div class="cg-line"><h1>${mine ? 'Mis comunidades' : 'Descubrir comunidades'}</h1>${nav('nueva', 'Crear comunidad', 'primary')}</div>
      <form class="cg-search" data-cform="search">${icon('search')}<input type="search" name="query" placeholder="Buscar comunidades" aria-label="Buscar comunidades" maxlength="40" value="${esc(q)}"><button>Buscar</button></form>
      <div class="cg-filters"><a href="#comunidades/todas" ${active(!game && !mine)}>Todas</a><a href="#comunidades/mias" ${active(mine)}>Mis comunidades</a>${games.map((g) => `<a href="#comunidades/juego/${g.id}" ${active(g.id === game?.id)}>${esc(g.title)}</a>`).join('')}</div>
      ${
        entries.length
          ? `<div class="cg-cards">${entries
              .map(
                (g) => `<article>
      <a href="#comunidad/${g.id}">${badge(g)}<div><h2>${label(g)}</h2><small>${count(g)} · ${g.private ? 'Con aprobación' : 'Abierta'}</small></div></a>
      <p>${esc(g.about)}</p>
      ${me?.handle && !g.role ? btn('join', g.private ? 'Solicitar acceso' : 'Unirme', g.id, '', 'primary') : nav('comunidad/' + g.id, g.role === 'request' ? 'Ver solicitud' : g.role ? roles[g.role] + ' · Abrir' : 'Ver comunidad')}</article>`,
              )
              .join('')}</div>`
          : `<div class="cg-guide">${icon('group')}<h2>${q || game ? 'No se encontraron comunidades' : mine ? 'Aún no tienes comunidades' : 'Crea la primera comunidad'}</h2>
      <p>${q || game ? 'Prueba con otro nombre o juego.' : 'Reúnete con otros jugadores, comparte tus partidas y organiza eventos.'}</p>
      ${mine && !me?.handle ? editPrompt() : q || game || mine ? nav('comunidades/todas', 'Explorar comunidades') : nav('nueva', 'Crear comunidad', 'primary')}</div>`
      }
      </section>`;
  }
  function infoForm(group = {}) {
    const edit = !!group.id;
    return customForm(
      edit ? 'editClub' : 'newClub',
      (edit ? '' : field('name', 'Nombre de la comunidad', 40, 3)) +
        field('about', 'Descripción', 240, 2, esc(group.about || ''), true) +
        `<fieldset class="cg-choices"><legend>Emblema ${group.icon ? 'alternativo' : ''}</legend>${symbols.map((s, i) => `<label title="${symbolsEs[i]}"><input type="radio" name="emblem" value="${i}" aria-label="${symbolsEs[i]}" ${(group.emblem || 0) === i ? 'checked' : ''}>${icon(s)}</label>`).join('')}</fieldset>` +
        (edit ? '' : colorPicker(0)) +
        `<label>Juego destacado<select name="game"><option value="">Ninguno</option>${games.map((g) => `<option value="${g.id}" ${g.id === group.game ? 'selected' : ''}>${esc(g.title)}</option>`).join('')}</select></label>` +
        (edit ? '' : accessFields(group)),
      edit ? 'Guardar información' : 'Crear comunidad',
    );
  }
  function accessFields(group) {
    return (
      checkbox('private', 'Aprobar solicitudes de ingreso y reservar el muro para miembros', group.private) +
      checkbox('restricted', 'Reservar las publicaciones para el equipo y roles con permiso', group.restricted)
    );
  }
  function colorPicker(current) {
    return `<fieldset class="cg-choices"><legend>Color</legend>${colors.map((s, i) => `<label title="${names[i]}"><input type="radio" name="color" value="${i}" aria-label="${names[i]}" ${current === i ? 'checked' : ''}><i style="background:${s}"></i></label>`).join('')}</fieldset>`;
  }
  function newPage() {
    return `<div class="cg-directory"><h1>Crear comunidad</h1>${
      me?.handle
        ? `<div class="cg-create">${infoForm()}<aside class="cg-live"><h2>Vista previa</h2><div data-preview-club></div><small>Después podrás subir una imagen y una portada desde Configurar.</small></aside></div>`
        : editHelp()
    }</div>`;
  }

  function header() {
    const more = `<details class="cg-menu"><summary aria-label="Opciones de la comunidad">•••</summary><div>
      ${manage ? `<a href="${path(owner ? 'configurar' : 'gestionar')}">${icon('settings')} Configurar comunidad</a>` : ''}
      ${inside ? action('primaryClub', c.primary ? 'Quitar de principal' : 'Marcar como principal', '', c.primary ? '0' : '1') : ''}
      ${inside && !owner ? btn('leave', 'Salir de la comunidad', c.id) : ''}
      ${action('share', icon('link') + ' Copiar enlace')}${owner ? '' : report('club', c.id)}
      </div></details>`;
    const join = inside
      ? ''
      : !me?.handle
        ? editPrompt()
        : c.role === 'request'
          ? btn('leave', 'Cancelar solicitud', c.id)
          : btn('join', c.private ? 'Solicitar acceso' : 'Unirme', c.id, '', 'primary');
    return `<div class="cg-cover" style="--tint:${colors[c.color]}">${c.cover ? `<img src="${imageUrl(esc(c.cover))}" alt="">` : `<div class="cg-brand">${icon(symbols[c.emblem])}</div>`}</div>
    <div class="cg-inner"><div class="cg-head">${badge(c)}<div class="cg-title"><h1>${label(c)}</h1>
    ${creator ? `<a href="#perfil/${creator.userId || creator.id}">De ${markedName(creator.handle, creator)}</a>` : `<small>${c.private ? 'Con aprobación' : 'Comunidad abierta'}</small>`}</div>${join}${more}</div>
    <div class="cg-pills">${privateWall ? `<span>${count(c)}</span>` : `<button data-members>${count(c)}</button>`}${c.role ? roleTag(members.find((p) => p.id === me?.id) || c) : ''}</div>
    <p class="cg-desc">${esc(c.about)}</p>
    ${tabs(
      [
        ['', 'Inicio'],
        ['publicaciones', 'Publicaciones'],
        ['eventos', 'Eventos'],
        ['tienda', 'Tienda'],
        ['afiliados', 'Afiliados'],
      ],
      key || '',
    )}`;
  }
  function postCard(post) {
    const author = members.find((p) => p.id === post.person.id);
    return `<article class="cg-post"><div class="cg-line">${person(post.person)}${author ? roleTag(author) : ''}<small>${when(post.stamp)}</small>
    <details class="cg-menu"><summary aria-label="Opciones de publicación">•••</summary><div>
    ${manage ? action('highlightPost', post.announcement ? 'Retirar de anuncios' : 'Destacar como anuncio', post.id, post.announcement ? '0' : '1') : ''}
    ${manage || post.person.id === me?.id ? btn('erasePost', 'Borrar publicación', post.id) : ''}${report('post', post.id)}
    </div></details></div><p>${esc(post.body)}</p></article>`;
  }
  function posts(announcements = false) {
    const allowed = announcements ? c.canAnnounce : c.canPost;
    const editor = customForm(
      'post',
      `<input type="hidden" name="mode" value="${announcements ? 'announcement' : 'post'}">` +
        field('body', announcements ? 'Nuevo anuncio' : 'Escribe en el muro', 440, 1, '', true),
      'Publicar',
    );
    const list = announcements ? c.posts.filter((p) => p.announcement) : c.posts;
    return `<section class="cg-block"><div class="cg-line"><h2>${announcements ? 'Anuncios' : 'Muro'}</h2>${allowed ? action('compose', announcements ? 'Crear anuncio' : 'Escribir') : ''}</div>
    ${allowed ? `<div data-compose hidden>${editor}</div>` : ''}
    ${list.map(postCard).join('') || msg(announcements ? 'Aún no hay anuncios.' : 'Aún no hay publicaciones.')}</section>`;
  }
  function events() {
    const upcoming = (c.events || []).filter((e) => e.stamp * 1000 > Date.now());
    return `<section class="cg-block"><div class="cg-line"><h2>Próximos eventos</h2>${c.canEvents ? action('compose', 'Crear evento') : ''}</div>
      ${c.canEvents ? `<div data-compose hidden>${customForm('clubEvent', field('title', 'Título', 70, 3) + '<label>Fecha y hora local<input type="datetime-local" name="stamp" required></label>' + field('body', 'Información', 240, 0, '', true), 'Crear evento')}</div>` : ''}
      ${
        upcoming
          .map(
            (
              e,
            ) => `<article class="cg-post"><small>${when(e.stamp)}</small><h3>${esc(e.title)}</h3><p>${esc(e.body)}</p><div class="cg-line">${person(e.person)}
      ${manage || me?.id === e.person.id ? action('cancelClubEvent', 'Cancelar evento', e.id) : ''}</div></article>`,
          )
          .join('') || msg('No hay eventos programados.')
      }</section>`;
  }
  function gameList() {
    return `<section class="cg-block"><h2>Juegos destacados</h2>${featured ? `<a class="cg-game" href="#juego/${featured.gameId || featured.id}"><img src="${esc(featured.icon || featured.cover)}" alt=""><b>${esc(featured.title)}</b>${icon('play')}</a>` : msg('No hay juegos destacados.')}</section>`;
  }
  function shop() {
    const rewards = featured ? (social.creatorItems || []).filter((i) => i.game === featured.id) : [];
    return `<section class="cg-block"><div class="cg-line"><h2>Artículos del juego destacado</h2><a href="#mercado">Ir al mercado ›</a></div>
      ${rewards.map((i) => `<a class="cg-game" href="#mercado/${esc(i.sku)}">${icon('inventory')}<b>${esc(i.name)}</b><small>${me?.owned?.includes(i.sku) ? 'En tu inventario' : 'Ver artículo'}</small></a>`).join('') || msg('No hay artículos de creador asociados.')}</section>`;
  }
  function actions(p) {
    if (p.role === 'owner' || p.id === me?.id || (!owner && p.role === 'mod')) return '';
    const seat = (role, title) => btn('seat', title, p.id, role);
    if (p.role === 'request') return seat('member', 'Aceptar') + seat('remove', 'Rechazar');
    if (p.role === 'banned') return seat('remove', 'Desbloquear');
    const options =
      owner && p.role === 'member' && ranks.length
        ? `<select data-assign="${p.id}" aria-label="Rol de ${esc(p.handle)}">
       <option value="">Miembro</option>${ranks.map((r) => `<option value="${r.id}" ${r.id === p.rank ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select>`
        : '';
    return (
      options +
      `<details class="cg-menu"><summary aria-label="Administrar a ${esc(p.handle)}">•••</summary><div>${owner ? (p.role === 'mod' ? seat('member', 'Quitar moderación') : seat('mod', 'Nombrar moderador')) : ''}${seat('remove', 'Expulsar') + seat('banned', 'Bloquear')}</div></details>`
    );
  }
  function directoryMembers(isAdmin = false) {
    const group = isAdmin && key === 'solicitudes' ? 'request' : isAdmin && key === 'bloqueados' ? 'banned' : '';
    const list = group ? c.people.filter((p) => p.role === group) : members;
    return `<section data-member-list class="cg-block">
      ${
        isAdmin
          ? tabs(
              [
                ['gestionar', 'Miembros'],
                ['bloqueados', 'Bloqueados'],
                ['solicitudes', `Solicitudes (${c.stats?.requests || 0})`],
              ],
              key,
            )
          : `<h2>Miembros (${c.members})</h2>`
      }
      <div class="cg-tools"><label class="cg-search">${icon('search')}<input data-filter-player type="search" placeholder="Buscar miembros" aria-label="Buscar miembros"></label>
      ${!group ? `<select data-filter-role aria-label="Filtrar roles"><option value="">Todos los roles</option>${rankKeys.map((k) => `<option value="${k}">${roles[k]}</option>`).join('')}${ranks.map((r) => `<option value="${r.id}">${esc(r.name)}</option>`).join('')}</select>` : ''}</div>
      <div>${list.map((p) => `<div class="cg-user" data-player="${esc(plain(p.handle))}" data-role="${p.rank || p.role}">${person(p)}${roleTag(p)}${isAdmin ? actions(p) : ''}</div>`).join('')}
      <p data-none ${list.length ? 'hidden' : ''}>Sin miembros en esta lista.</p></div></section>`;
  }
  function allyRow(g, controls = '') {
    return `<div class="cg-user"><a class="cg-ally" href="#comunidad/${g.id}">${badge(g)}${label(g)}</a>${controls}</div>`;
  }
  function affiliations(edit = false) {
    const all = c.allies || [];
    const section = (state, title, empty) =>
      `<section class="cg-block"><h2>${title}</h2>${
        all
          .filter((g) => g.status === state)
          .map((g) =>
            allyRow(
              g,
              !edit
                ? ''
                : (state === 'received' ? action('alliance', 'Aceptar', g.id, 'accept', true) : '') +
                    action(
                      'alliance',
                      state === 'active'
                        ? 'Retirar alianza'
                        : state === 'sent'
                          ? 'Cancelar solicitud'
                          : 'Rechazar',
                      g.id,
                      'remove',
                    ),
            ),
          )
          .join('') || msg(empty)
      }</section>`;
    const active = section('active', 'Comunidades afiliadas', 'Todavía no hay alianzas.');
    if (!edit) return active + (owner ? `<a class="btn" href="${path('alianzas')}">Gestionar alianzas</a>` : '');
    return `<h2>Buscar una comunidad</h2><form class="cg-search" data-cform="affiliates">${icon('search')}<input type="search" name="query" required maxlength="40" placeholder="Buscar por nombre" aria-label="Nombre de la comunidad"><button>Buscar</button></form>
        <div data-ally-results></div>${section('received', 'Solicitudes recibidas', 'No hay solicitudes pendientes.')}${section('sent', 'Solicitudes enviadas', 'No hay solicitudes enviadas.')}${active}`;
  }
  function publicPage() {
    const section = privateWall
      ? msg('El muro y los participantes son visibles solo para miembros.')
      : key === 'publicaciones'
        ? posts()
        : key === 'eventos'
          ? events()
          : key === 'tienda'
            ? shop()
            : key === 'afiliados'
              ? affiliations()
              : key === 'miembros'
                ? directoryMembers()
                : posts(true) +
                  gameList() +
                  `<section class="cg-block"><div class="cg-line"><h2>Publicaciones recientes</h2><a href="${path('publicaciones')}">Ver el muro ›</a></div>${
                    c.posts
                      .filter((p) => !p.announcement)
                      .slice(0, 3)
                      .map(postCard)
                      .join('') || msg('El muro todavía está vacío.')
                  }</section>`;
    return (
      header() +
      section +
      `</div>${privateWall ? '' : `<dialog class="cg-modal" aria-label="Miembros"><button class="square" data-close aria-label="Cerrar">${icon('close')}</button>${directoryMembers()}</dialog>`}`
    );
  }

  function imageField(kind, title) {
    return `<section class="cg-block"><h2>${title}</h2><label class="cg-drop" data-drop="${kind}">
      <div>${c[kind] ? `<img src="${imageUrl(esc(c[kind]))}" alt="${title}">` : badge(c)}</div>
      <div>Arrastra una imagen o selecciona un archivo<input type="file" accept="image/png,image/jpeg,image/webp" data-image="${kind}">
      <small>PNG, JPG o WebP · Hasta 4 MB · ${kind === 'icon' ? 'Cuadrada' : 'Horizontal, proporción 60 × 19'}</small></div></label>
      <div class="cg-save">${c[kind] ? action('clear', 'Eliminar imagen', kind) : ''}<button class="btn" data-caction="upload" data-target="${kind}" disabled>Guardar imagen</button></div></section>`;
  }
  function permissionsPanel(r) {
    return (
      customForm(
        'clubRank',
        `<input type="hidden" name="rank" value="${r.id || ''}">` +
          field('name', 'Nombre del rol', 22, 2, esc(r.name || '')) +
          colorPicker(r.color || 0) +
          `<h3>Permisos</h3>` +
          checkbox('publish', 'Escribir en el muro', !!r.publish) +
          checkbox('announce', 'Publicar anuncios', !!r.announce) +
          checkbox('events', 'Organizar eventos', !!r.events),
        r.id ? 'Guardar rol' : 'Crear rol',
      ) + (r.id ? action('removeClubRank', 'Eliminar rol', r.id) : '')
    );
  }
  function roleSettings() {
    const info = [
      ['owner', 'Configura el grupo, administra roles, miembros y publicaciones.'],
      ['mod', 'Gestiona ingresos, participantes, publicaciones y eventos.'],
      ['member', c.restricted ? 'Puede leer el muro.' : 'Puede leer el muro y publicar.'],
    ];
    return `<section><h2>Roles y permisos</h2><div class="cg-roles"><div>${info.map(([id]) => action('rank', roles[id], id)).join('')}
        ${ranks.map((r) => action('rank', `<i style="background:${colors[r.color]}"></i>${esc(r.name)}`, r.id)).join('')}
        ${action('rank', '+ Crear rol', 'new')}</div><div data-rank-body></div></div></section>`;
  }
  function fillRank(id) {
    const r = ranks.find((x) => x.id === id);
    if (id === 'new' || r) return permissionsPanel(r || { publish: true });
    const description = {
      owner: 'Configura el grupo y administra los roles, miembros y publicaciones.',
      mod: 'Gestiona ingresos, miembros, publicaciones y eventos.',
      member: c.restricted ? 'Puede ver el muro.' : 'Puede ver el muro y publicar.',
    };
    return `<h3>${roles[id]}</h3><p>${description[id]}</p><a href="${path('gestionar')}">Administrar miembros ›</a>`;
  }
  function admin() {
    const links = [
      ['configurar', 'Información', owner],
      ['acceso', 'Configuración', owner],
      ['gestionar', 'Miembros', true],
      ['roles', 'Roles', owner],
      ['moderacion', 'Moderación', true],
      ['alianzas', 'Afiliados', owner],
      ['registro', 'Registro de actividad', true],
      ['datos', 'Estadísticas', true],
    ].filter((x) => x[2]);
    let body;
    if (owner && key === 'configurar')
      body = imageField('icon', 'Emblema') + imageField('cover', 'Foto de portada') + infoForm(c);
    else if (owner && key === 'acceso')
      body = `<h2>Acceso y publicaciones</h2>${customForm('access', accessFields(c))}<hr><h3>Eliminar comunidad</h3><p>También se perderán los roles, eventos y publicaciones de esta comunidad.</p>${btn('deleteClub', 'Eliminar comunidad', c.id, '', 'minor')}`;
    else if (owner && key === 'roles') body = roleSettings();
    else if (owner && key === 'alianzas') body = affiliations(true);
    else if (key === 'moderacion') body = posts();
    else if (key === 'registro')
      body = `<h2>Registro de actividad</h2>${(c.audit || []).map((e) => `<div class="cg-log"><small>${when(e.stamp)}</small>${person(e.person)}<span>${logLabels[e.action] || 'Cambió la comunidad'}</span></div>`).join('') || msg('Sin actividad reciente.')}`;
    else if (key === 'datos')
      body = `<h2>Datos de la comunidad</h2><div class="cg-stats">${[
        ['Miembros', c.members],
        ['Solicitudes', c.stats?.requests],
        ['Publicaciones actuales', c.stats?.posts],
        ['Publicaciones en 30 días', c.stats?.recent],
        ['Autores en 30 días', c.stats?.authors],
        ['Próximos eventos', (c.events || []).filter((e) => e.stamp * 1000 > Date.now()).length],
      ]
        .map(([title, n]) => `<article>${title}<strong>${n ?? '—'}</strong></article>`)
        .join('')}</div>`;
    else body = directoryMembers(true);
    return `<section class="cg-settings"><div class="cg-line"><div><h1>Configurar ${label(c)}</h1>${creator ? `<small>De ${markedName(creator.handle, creator)}</small>` : ''}</div><a href="${path()}">Volver a la comunidad ›</a></div>
      <div class="cg-panels"><aside>${links.map(([k, t]) => `<a ${active(k === key || (k === 'gestionar' && ['solicitudes', 'bloqueados'].includes(key)))} href="${path(k)}">${t}</a>`).join('')}</aside><div>${body}</div></div></section>`;
  }
  view.bindCommunity = (root, { handle, again, valid }) => {
    const node = (selector) => root.querySelector(selector);
    const pics = {};
    function showRank(id) {
      node('[data-rank-body]').innerHTML = fillRank(id);
      root
        .querySelectorAll('[data-caction=rank]')
        .forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.target === id)));
    }
    if (node('[data-rank-body]')) showRank('owner');
    const createForm = node('[data-cform="newClub"]');
    if (createForm) {
      const preview = () => {
        const d = Object.fromEntries(new FormData(createForm));
        node('[data-preview-club]').innerHTML =
          badge(d) + `<h3>${esc(d.name || 'Tu comunidad')}</h3><p>${esc(d.about || 'Añade una descripción.')}</p>`;
      };
      preview();
      createForm.oninput = preview;
    }
    async function selectPhoto(kind, file) {
      const button = node(`[data-caction=upload][data-target="${kind}"]`);
      button.disabled = true;
      const data = await encodeImage(file, kind).catch(() => null);
      if (!data) return toast('Elige una imagen JPG, PNG o WebP de hasta 4 MB y vuelve a intentarlo.');
      pics[kind] = data;
      node(`[data-drop="${kind}"]>div`).innerHTML = `<img src="${imageUrl(data)}" alt="Vista previa">`;
      button.disabled = false;
    }
    root.querySelectorAll('[data-drop]').forEach((zone) => {
      zone.ondragover = (e) => e.preventDefault();
      zone.ondrop = (e) => {
        e.preventDefault();
        selectPhoto(zone.dataset.drop, e.dataTransfer.files[0]);
      };
    });
    const save = (op, fields = {}) =>
      handle(async () => {
        const result = await api(op, { ...(c ? { id: c.id } : {}), ...fields });
        if (!valid()) return;
        if (op === 'newClub') location.hash = 'comunidad/' + result.id;
        else await again();
        toast(op === 'post' ? 'Publicado' : 'Cambios guardados');
      });
    root.addEventListener('input', (e) => {
      if (e.target.matches('[data-side-search]')) {
        root
          .querySelectorAll('[data-side-name]')
          .forEach((a) => (a.hidden = !a.dataset.sideName.includes(plain(e.target.value))));
        node('[data-no-side]').hidden = !!node('[data-side-name]:not([hidden])');
      }
      const box = e.target.closest('[data-member-list]');
      if (box) {
        const term = plain(box.querySelector('[data-filter-player]').value);
        const filter = box.querySelector('[data-filter-role]')?.value;
        box
          .querySelectorAll('[data-player]')
          .forEach(
            (el) => (el.hidden = !el.dataset.player.includes(term) || (!!filter && filter !== el.dataset.role)),
          );
        box.querySelector('[data-none]').hidden = !!box.querySelector('[data-player]:not([hidden])');
      }
    });
    root.addEventListener('change', (e) => {
      const el = e.target;
      if (el.dataset.assign) save('assignRank', { target: el.dataset.assign, rank: el.value });
      if (el.dataset.image) selectPhoto(el.dataset.image, el.files[0]);
    });
    root.addEventListener('submit', (e) => {
      const f = e.target,
        op = f.dataset.cform;
      if (!op) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const d = Object.fromEntries(new FormData(f));
      if (op === 'affiliates')
        return handle(async () => {
          const { list } = await api('clubs', { query: d.query.trim() });
          if (!valid()) return;
          const known = new Set([c.id, ...(c.allies || []).map((g) => g.id)]);
          node('[data-ally-results]').innerHTML =
            list
              .filter((g) => !known.has(g.id))
              .slice(0, 12)
              .map((g) => allyRow(g, action('alliance', 'Solicitar alianza', g.id, 'ask')))
              .join('') || msg('Sin comunidades disponibles con ese nombre.');
        });
      if (op === 'search') {
        location.hash = d.query.trim()
          ? 'comunidades/buscar/' + encodeURIComponent(d.query.trim())
          : 'comunidades/todas';
        return;
      }
      if (op === 'newClub' || op === 'editClub') {
        d.emblem = Number(d.emblem);
        d.private = op === 'newClub' ? !!d.private : c.private;
        if (op === 'newClub') {
          d.color = Number(d.color);
          d.restricted = !!d.restricted;
        }
      }
      if (op === 'access')
        return save('editClub', { private: !!d.private, restricted: !!d.restricted, about: c.about });
      if (op === 'post') return save('post', { body: d.body, announcement: d.mode === 'announcement' });
      if (op === 'clubEvent') {
        d.stamp = Math.floor(new Date(d.stamp).getTime() / 1000);
        if (!(d.stamp > Date.now() / 1000 && d.stamp < Date.now() / 1000 + 366 * 86400))
          return toast('Elige una fecha futura dentro de los próximos 12 meses.');
      }
      if (op === 'clubRank') {
        d.color = Number(d.color);
        for (const k of ['publish', 'announce', 'events']) d[k] = !!d[k];
      }
      save(op, d);
    });
    root.addEventListener('click', (e) => {
      for (const menu of root.querySelectorAll('.cg-menu[open]')) if (!menu.contains(e.target)) menu.open = false;
      if (e.target.closest('[data-members]')) return node('.cg-modal').showModal();
      if (e.target.closest('[data-close]')) return node('.cg-modal').close();
      const b = e.target.closest('[data-caction]');
      if (!b) return;
      const { caction: op, target, value } = b.dataset;
      if (op === 'rank') return showRank(target);
      if (op === 'alliance') {
        if (value === 'remove' && !confirm('¿Confirmas esta acción? ' + b.textContent)) return;
        return save(op, { target, action: value });
      }
      if (op === 'compose') {
        const box = b.closest('.cg-block').querySelector('[data-compose]');
        box.hidden = !box.hidden;
        if (!box.hidden) box.querySelector('input:not([type=hidden]),textarea').focus();
        return;
      }
      if (op === 'share')
        return handle(async () => {
          const url = location.href.split('#')[0] + path();
          try {
            await navigator.clipboard.writeText(url);
            toast('Enlace copiado');
          } catch {
            prompt('Copia el enlace de la comunidad', url);
          }
        });
      if (
        ['clear', 'cancelClubEvent', 'removeClubRank'].includes(op) &&
        !confirm('¿Confirmas esta acción? ' + b.textContent)
      )
        return;
      if (op === 'clear') return save('clubImage', { kind: target, clear: true });
      if (op === 'upload')
        return handle(async () => {
          const upload = crypto.randomUUID().replaceAll('-', '').slice(0, 24);
          const parts = pics[target].match(/.{1,3400}/g);
          b.disabled = true;
          try {
            for (let part = 0; part < parts.length; part++) {
              if (!valid()) return;
              b.textContent = `Subiendo ${Math.round((100 * (part + 1)) / parts.length)} %`;
              await api('clubImage', {
                id: c.id,
                kind: target,
                upload,
                part,
                chunk: parts[part],
                last: part === parts.length - 1,
              });
            }
            if (valid()) {
              await again();
              toast('Imagen actualizada');
            }
          } finally {
            b.disabled = false;
            b.textContent = 'Guardar imagen';
          }
        });
      save(op, { target, enabled: value === '1' });
    });
  };
  if (detail && manage && adminPages.includes(key)) return admin();
  return `<div class="cg-layout">${sidebar()}<div class="cg-main">${detail ? publicPage() : create ? newPage() : directory()}</div></div>`;
}

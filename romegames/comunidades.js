import { character, items, equip, baseLook } from './appearance.js?v=7';
import { paintItems } from './items.js?v=4';
const symbols = ['game', 'bolt', 'trophy', 'group', 'build', 'heart', 'compass', 'star'];
const symbolsEs = ['Mando', 'Rayo', 'Trofeo', 'Equipo', 'Cubo', 'Corazón', 'Brújula', 'Estrella'];
const rankKeys = ['owner', 'mod', 'member'];
// A tab switch, saving changes and a refresh of the same view share one opening.
const opened = new Set();
async function openCommunity(api, id, key) {
  if (adminPages.includes(key) || opened.has(id)) return api('club', { id });
  opened.add(id);
  try {
    const club = await api('club', { id, visit: true });
    // Un enlace histórico y el público abren la misma comunidad.
    opened.add(club.id);
    if (club.clubId) opened.add(String(club.clubId));
    return club;
  } catch (error) {
    opened.delete(id);
    throw error;
  }
}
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
  'clubPublisher:grant': 'Autorizó la publicación de juegos',
  'clubPublisher:revoke': 'Retiró el permiso de publicar juegos',
  clubImage: 'Actualizó una imagen',
  clubRank: 'Guardó un rol',
  removeClubRank: 'Eliminó un rol',
  assignRank: 'Asignó un rol',
  clubEvent: 'Creó un evento',
  cancelClubEvent: 'Canceló un evento',
  highlightPost: 'Actualizó los anuncios',
  clubPolicy: 'Modificó la configuración de la comunidad',
  clubLinks: 'Actualizó los enlaces sociales',
  clubCategory: 'Modificó los foros',
  'clubOwner:offer': 'Propuso un cambio de propietario',
  'clubOwner:cancel': 'Canceló el cambio de propietario',
  'clubOwner:accept': 'Aceptó la propiedad',
  'alliance:ask': 'Envió una solicitud de alianza',
  'alliance:accept': 'Aceptó una alianza',
  'alliance:remove': 'Retiró una alianza o solicitud',
};
const adminPages = [
  'configurar',
  'acceso',
  'gestionar',
  'fondos',
  'solicitudes',
  'bloqueados',
  'roles',
  'moderacion',
  'alianzas',
  'registro',
  'datos',
  'foros',
  'propiedad',
  'enlaces',
  'nivel',
  'pausa',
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
  const { games, social, token } = get();
  const detail = page === 'comunidad',
    create = page === 'nueva';
  const game = slug === 'juego' ? games.find((g) => g.id === key) : null;
  const mine = page === 'comunidades' && slug === 'mias';
  const ownList = me?.handle ? api('clubs', { mine: true }).then((r) => r.list) : Promise.resolve([]);
  const current = detail
    ? openCommunity(api, slug, key)
    : create || mine
      ? Promise.resolve(null)
      : api('clubs', { query: q, game: game?.id || '' });
  const [myGroups, data] = await Promise.all([ownList, current]);
  const c = detail ? data : null;
  if (c) view.clubKey = c.id;
  const manage = c?.role === 'owner' || c?.role === 'mod',
    owner = c?.role === 'owner';
  const funds = owner && key === 'fondos' ? await import('./fondos.js?v=1') : null;
  const inside = manage || c?.role === 'member';
  const reserved = c?.reserved === true;
  const reservation =
    '<p class="cg-reservation">El nombre y la propiedad de esta comunidad están reservados. Puedes editar su información, sus imágenes y sus permisos.</p>';
  const privateWall = c?.private && !inside;
  const membersHidden = privateWall || (c?.hidden && !inside);
  const members = (c?.people || []).filter((p) => rankKeys.includes(p.role));
  const friendsHere = me?.handle ? members.filter((p) => p.friendAction === 'friend').length : 0;
  const creator = members.find((p) => p.role === 'owner');
  const ranks = c?.ranks || [];
  const categories = c?.categories || [];
  const topics = (c?.posts || []).filter((p) => !p.parent);
  const visitSeries =
    manage &&
    Array.isArray(c.visitDays) &&
    c.visitDays.length === 30 &&
    c.visitDays.every((v) => Number.isSafeInteger(v) && v >= 0)
      ? c.visitDays
      : [];
  const todayUtc = Date.now();
  const dateAt = (i) => new Date(todayUtc + (i - 29) * 86400000).toISOString().slice(0, 10);
  const categoryOf = (p) => (p.announcement ? 'announcements' : p.category || 'general');
  const categoryName = (id) =>
    categories.find((r) => r.id === id)?.name || (id === 'announcements' ? 'Anuncios' : 'General');
  let selectedCategory = 'general';
  let roleId = 'owner';
  // Los destacados de los grupos de fans son recomendaciones. Únicamente el
  // servidor puede atribuir publicaciones a una comunidad oficial.
  const published = reserved && c.verified && Array.isArray(c.publishedGames) ? c.publishedGames : [];
  const featured = [...new Set(reserved ? published : [c?.game])]
    .map((id) => games.find((g) => g.id === id))
    .filter((g) => g && (!social.plays?.[g.id]?.mode || social.plays[g.id].mode === 'public'));
  const gameLink = (g) => `#juego/${g.gameId || g.id}`;
  const publicGames = reserved && featured.length > 0;
  const roleName = (id) => (id === 'owner' ? 'Propietario' : roles[id]);
  const roleFor = (p) => ranks.find((r) => r.id === p.rank)?.name || roleName(p.role);
  const roleTag = (p) => {
    const rank = ranks.find((r) => r.id === p.rank);
    return `<span class="cg-rank">${rank ? `<i style="background:${colors[rank.color]}"></i>` : ''}${esc(roleFor(p) || 'Visitante')}</span>`;
  };
  const path = (section = '') => `#comunidad/${c.clubId || c.id}${section ? '/' + section : ''}`;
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
    ) => `<a class="cg-side-item" href="#comunidad/${g.clubId || g.id}" data-side-name="${esc(plain(g.name))}" ${active(g.id === c?.id)}>${badge(g)}
      <span><b>${label(g)}</b><small>${count(g)}${g.role === 'owner' ? ' · Propietario' : g.role === 'request' ? ' · Pendiente' : ''}</small></span></a>`;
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
      <form class="cg-search" data-cform="search">${icon('search')}<input type="search" name="query" placeholder="Buscar por nombre o ID" aria-label="Buscar comunidades por nombre o ID" maxlength="40" value="${esc(q)}"><button>Buscar</button></form>
      <div class="cg-filters"><a href="#comunidades/todas" ${active(!game && !mine)}>Todas</a><a href="#comunidades/mias" ${active(mine)}>Mis comunidades</a>${games.map((g) => `<a href="#comunidades/juego/${g.id}" ${active(g.id === game?.id)}>${esc(g.title)}</a>`).join('')}</div>
      ${entries.length ? `<div class="cg-tools cg-browse"><b>Filtros</b><select data-group-access aria-label="Filtrar comunidades"><option value="">Todas las comunidades</option><option value="official">Verificadas</option><option value="open">Acceso abierto</option><option value="gated">Con aprobación</option>${me?.handle ? '<option value="managed">Las que administro</option><option value="requested">Solicitudes enviadas</option>' : ''}</select><select data-group-order aria-label="Ordenar comunidades"><option value="">Orden habitual</option><option value="members">Más miembros</option><option value="az">Nombre de A a Z</option></select><small aria-live="polite" data-group-count>${entries.length} en esta lista</small></div><p data-group-empty hidden>No hay coincidencias en esta lista.</p>` : ''}
      ${
        entries.length
          ? `<div class="cg-cards">${entries
              .map(
                (g, i) => `<article data-group-index="${i}">
      <a href="#comunidad/${g.clubId || g.id}">${badge(g)}<div><h2>${label(g)}</h2><small>${count(g)} · ${g.paused ? 'En pausa' : g.private ? 'Con aprobación' : 'Abierta'}</small></div></a>
      <p>${esc(g.about)}</p>
      ${me?.handle && !g.role && !g.paused ? btn('join', g.private ? 'Solicitar acceso' : 'Unirme', g.id, '', 'primary') : nav('comunidad/' + (g.clubId || g.id), g.role === 'request' ? 'Ver solicitud' : g.role ? roleName(g.role) + ' · Abrir' : 'Ver comunidad')}</article>`,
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
      (edit
        ? ''
        : field('name', 'Nombre de la comunidad', 40, 3) + '<p id="cg-name-error" role="alert" hidden></p>') +
        field('about', 'Descripción', 240, 2, esc(group.about || ''), true) +
        `<fieldset class="cg-choices"><legend>Emblema ${group.icon ? 'alternativo' : ''}</legend>${symbols.map((s, i) => `<label title="${symbolsEs[i]}"><input type="radio" name="emblem" value="${i}" aria-label="${symbolsEs[i]}" ${(group.emblem || 0) === i ? 'checked' : ''}>${icon(s)}</label>`).join('')}</fieldset>` +
        (edit ? '' : colorPicker(0)) +
        (group.reserved
          ? `<p class="cg-reservation">Los juegos públicos de la comunidad aparecen automáticamente. ${featured.map((g) => `<a href="${gameLink(g)}">${esc(g.title)}</a>`).join(' · ')}</p>`
          : `<label>Juego destacado<select name="game"><option value="">Ninguno</option>${games.map((g) => `<option value="${g.id}" ${g.id === group.game ? 'selected' : ''}>${esc(g.title)}</option>`).join('')}</select></label>`) +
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
      ${manage ? `<a href="${path(owner ? 'configurar' : 'gestionar')}">Configurar comunidad</a>` : ''}
      ${inside ? action('primaryClub', c.primary ? 'Quitar de principal' : 'Marcar como principal', '', c.primary ? '0' : '1') : ''}
      ${inside && !owner ? btn('leave', 'Salir de la comunidad', c.id) : ''}
      ${owner && !reserved ? `<a href="${path('propiedad')}">Cambiar propietario ↗</a>` : ''}
      ${owner ? `<a href="${path('pausa')}">${c.paused ? 'Reactivar' : 'Desactivar'} grupo ↗</a>` : ''}
      ${action('share', 'Copiar enlace')}${c.clubId ? action('copyClub', 'Copiar ID · ' + c.clubId, c.clubId) : ''}${report('club', c.id)}
      </div></details>`;
    const join = inside
      ? ''
      : !me?.handle
        ? editPrompt()
        : c.role === 'request'
          ? btn('leave', 'Cancelar solicitud', c.id)
          : c.paused
            ? ''
            : btn('join', c.private ? 'Solicitar acceso' : 'Unirme', c.id, '', 'primary');
    return `<div class="cg-cover ${c.cover ? '' : 'cg-no-cover'}" style="--tint:${colors[c.color]}">${c.cover ? `<img src="${imageUrl(esc(c.cover))}" alt="">` : ''}</div>
    <div class="cg-inner"><div class="cg-head">${badge(c)}<div class="cg-title"><h1>${label(c)}</h1>
    ${creator ? `<a href="#perfil/${creator.userId || creator.id}">De ${markedName(creator.handle, creator)}</a>` : `<small>${c.private ? 'Con aprobación' : 'Comunidad abierta'}</small>`}</div>${join}${more}</div>
    <div class="cg-pills">${membersHidden ? `<span>${count(c)}</span>` : `<button data-members>${count(c)}</button>`}${c.role ? roleTag(members.find((p) => p.id === me?.id) || c) : ''}${friendsHere && !membersHidden ? `<button data-members="friends">${friendsHere} ${friendsHere === 1 ? 'amigo' : 'amigos'}</button>` : ''}</div>
    ${inside && c.canPublishGames ? '<small class="cg-publish-self">Puedes publicar juegos para esta comunidad desde ROME Studio.</small>' : ''}
    <p class="cg-desc">${esc(c.about)}</p>
    <button class="cg-more" data-caction="description" aria-expanded="false">más</button>
    <div class="cg-extra" hidden>${c.private ? 'Se requiere aprobación para entrar.' : 'Acceso abierto.'}
    ${featured.map((g) => `<a href="${gameLink(g)}">${esc(g.title)}</a>`).join('')}
    ${(c.links || []).map((x) => `<a rel="nofollow noopener noreferrer" target="_blank" href="${esc(x.url)}">${esc(x.name)} · ${esc(new URL(x.url).hostname)} ↗</a>`).join('')}</div>
    ${c.paused ? msg('Comunidad en pausa. Las publicaciones y el ingreso están desactivados.') : ''}
    ${!reserved && me?.id && c.successor === me.id ? `<div class="cg-line cg-offer">Te han ofrecido ser propietario. ${action('clubOwner', 'Aceptar', '', 'accept', true)}${action('clubOwner', 'Rechazar', '', 'cancel')}</div>` : ''}
    ${
      privateWall
        ? publicGames
          ? tabs([['', 'Inicio'], ['tienda', 'Tienda']], key === 'tienda' ? key : '')
          : ''
        : tabs(
            [
              ['', 'Inicio'],
              ['publicaciones', 'Publicaciones'],
              ['eventos', 'Eventos'],
              ['tienda', 'Tienda'],
              ['afiliados', 'Afiliados'],
            ],
            key || '',
          )
    }`;
  }

  function postCard(post) {
    const author = members.find((p) => p.id === post.person.id);
    const replies = c.posts.filter((r) => r.parent === post.id).reverse();
    const responses = !post.parent && (replies.length || c.canPost);
    const react = inside && !c.paused;
    return `<article class="cg-post ${post.announcement ? 'cg-pinned' : ''}" data-post="${post.id}">
      <div class="cg-line">${person(post.person)}${author ? roleTag(author) : ''}<small>${when(post.stamp)}</small>
      <details class="cg-menu"><summary aria-label="Opciones de publicación">•••</summary><div>
      ${manage && !post.parent ? action('highlightPost', post.announcement ? 'Retirar de anuncios' : 'Destacar como anuncio', post.id, post.announcement ? '0' : '1') : ''}
      ${manage || post.person.id === me?.id ? btn('erasePost', 'Borrar publicación', post.id) : ''}${report('post', post.id)}</div></details></div>
      ${post.title ? `<h3>${esc(post.title)}</h3>` : ''}<p>${esc(post.body)}</p>
      <div class="cg-response">${[
        ['like', '👍', 'Me gusta'],
        ['heart', '❤️', 'Me encanta'],
        ['fire', '🔥', 'Genial'],
      ]
        .map(([k, symbol, text]) =>
          react || post.reactions?.[k]
            ? `<button type="button" data-caction="react" data-value="${k}" data-target="${post.id}" aria-pressed="${post.reaction === k}" title="${text}" ${react ? '' : 'disabled'}>${symbol} ${post.reactions?.[k] || ''}</button>`
            : '',
        )
        .join('')}
      ${responses ? `<button type="button" data-caction="replies" aria-expanded="false">↩ ${c.canPost ? 'Responder' : 'Respuestas'} (${replies.length})</button>` : ''}</div>
      ${responses ? `<div class="cg-replies" hidden>${replies.map(postCard).join('')}${c.canPost ? customForm('forumPost', `<input type="hidden" name="target" value="${post.id}">` + field('body', 'Tu respuesta', 440, 1, '', true), 'Responder') : ''}</div>` : ''}
    </article>`;
  }
  function posts(announcements = false) {
    const allowed = announcements ? c.canAnnounce : c.canPost;
    const editor = customForm(
      'post',
      `<input type="hidden" name="mode" value="${announcements ? 'announcement' : 'post'}">` +
        (announcements ? field('title', 'Título', 70) : '') +
        field('body', announcements ? 'Nuevo anuncio' : 'Escribe en el muro', 440, 1, '', true),
      'Publicar',
    );
    const list = announcements ? topics.filter((p) => p.announcement).slice(0, 2) : topics;
    return `<section class="cg-block"><div class="cg-line"><h2>${announcements ? 'Anuncios' : 'Muro'}</h2>${allowed ? action('compose', announcements ? 'Crear' : 'Escribir') : ''}</div>
      ${allowed ? `<div data-compose hidden>${editor}</div>` : ''}
      ${list.map(postCard).join('') || msg(announcements ? 'Aún no hay anuncios.' : 'Aún no hay publicaciones.')}
      ${announcements ? `<a class="cg-more-posts" href="${path('publicaciones')}">Ver más publicaciones  ›</a>` : ''}</section>`;
  }
  function forumPage() {
    const choices = ['announcements', 'general', ...categories.map((g) => g.id)];
    selectedCategory = categoryOf(topics.find((p) => !p.announcement) || {});
    return `<section class="cg-block cg-forum"><div class="cg-filters">
      ${choices.map((id) => action('forum', esc(categoryName(id)), id)).join('')}
      <button data-caction="toggleSearch" aria-label="Buscar publicaciones">${icon('search')}</button>
      <button data-caction="toggleOrder" aria-label="Ordenar publicaciones">☷</button></div>
      <label hidden class="cg-search" data-forum-search>${icon('search')}<input data-query placeholder="Buscar por texto o autor" type="search" aria-label="Buscar por texto o autor"></label>
      <div class="cg-tools" hidden data-forum-sort><select aria-label="Ordenar publicaciones" data-order><option value="new">Recientes primero</option><option value="old">Antiguas primero</option><option value="top">Más reacciones</option></select></div>
      <div data-topics></div></section>`;
  }
  function topicList(term, order) {
    const ads = selectedCategory === 'announcements';
    const list = topics.filter(
      (p) =>
        categoryOf(p) === selectedCategory && plain([p.person.handle, p.title, p.body].join(' ')).includes(term),
    );
    const score = (p) => Object.values(p.reactions || {}).reduce((a, b) => a + b, 0);
    if (order === 'old') list.sort((a, b) => a.stamp - b.stamp);
    if (order === 'top') list.sort((a, b) => score(b) - score(a));
    const allowed = ads ? c.canAnnounce : c.canPost;
    const editor = ads
      ? customForm(
          'post',
          '<input type="hidden" name="mode" value="announcement">' +
            field('title', 'Título', 70) +
            field('body', 'Anuncio', 440, 1, '', true),
          'Publicar',
        )
      : customForm(
          'forumPost',
          `<input type="hidden" name="category" value="${selectedCategory === 'general' ? '' : selectedCategory}">` +
            field('title', 'Título', 70, 1) +
            field('body', 'Texto', 440, 1, '', true),
          'Publicar',
        );
    return `<div class="cg-line"><h2>${esc(categoryName(selectedCategory))}</h2>${allowed ? action('compose', ads ? 'Crear anuncio' : 'Crear publicación', '', '', true) : ''}</div>
      ${allowed ? `<div data-compose hidden>${editor}</div>` : ''}${c.slow ? `<small>Modo lento · una publicación o respuesta cada ${c.slow / 60} minutos</small>` : ''}
      ${list.map(postCard).join('') || msg(term ? 'Sin coincidencias.' : 'Todavía no hay publicaciones en esta categoría.')}`;
  }
  function events() {
    const upcoming = (c.events || []).filter((e) => e.stamp * 1000 > Date.now());
    return `<section class="cg-block"><div class="cg-line"><h2>Eventos</h2>${c.canEvents && upcoming.length ? action('compose', 'Crear evento') : ''}</div>
      ${c.canEvents ? `<div data-compose hidden>${customForm('clubEvent', field('title', 'Título', 70, 3) + '<label>Fecha y hora local<input type="datetime-local" name="stamp" required></label>' + field('body', 'Información', 240, 0, '', true), 'Crear evento')}</div>` : ''}
      ${
        upcoming
          .map(
            (
              e,
            ) => `<article class="cg-post"><small>${when(e.stamp)}</small><h3>${esc(e.title)}</h3><p>${esc(e.body)}</p><div class="cg-line">${person(e.person)}
      ${manage || me?.id === e.person.id ? action('cancelClubEvent', 'Cancelar evento', e.id) : ''}</div></article>`,
          )
          .join('') ||
        `<div class="cg-event-empty">${icon('star')}<h3>No hay eventos programados.</h3>${c.canEvents ? action('compose', 'Crear evento', '', '', true) : ''}</div>`
      }</section>`;
  }

  function gallery(title, cards, empty, limit = 6) {
    const n = Math.ceil(cards.length / limit);
    return `<section class="cg-block cg-gallery"><div class="cg-line"><h2>${title}</h2>${n ? `<div class="cg-pager"><button data-step="-1" aria-label="Anterior" disabled>‹</button><span aria-live="polite">Página <b>1</b>${n > 1 ? ' / ' + n : ''}</span><button data-step="1" aria-label="Siguiente" ${n === 1 ? 'disabled' : ''}>›</button></div>` : ''}</div>
    ${Array.from({ length: n }, (_, i) => `<div class="cg-grid" data-pg="${i + 1}" ${i ? 'hidden' : ''}>${cards.slice(i * limit, (i + 1) * limit).join('')}</div>`).join('') || msg(empty)}</section>`;
  }
  function gameList() {
    return `<section class="cg-block"><div class="cg-line"><h2>Juegos destacados</h2></div>
      ${featured.length ? `<div class="cg-releases">${featured.map((g) => {
        const live = social.plays?.[g.id]?.live;
        return `<article>
          <a class="cg-release-title" href="${gameLink(g)}">
            <img loading="lazy" src="${esc(g.cover || g.icon)}" alt="">
            <b>${esc(g.title)}</b>
          </a>
          ${Number.isSafeInteger(live) && live >= 0 ? `<small>${icon('group')}${live.toLocaleString('es-MX')} jugando</small>` : ''}
          <div class="cg-release-actions">
            <a href="#jugar/${g.gameId || g.id}" aria-label="Jugar a ${esc(g.title)}">${icon('play')} Jugar</a>
            <a href="${gameLink(g)}/tienda" aria-label="Tienda de ${esc(g.title)}">${icon('store')} Tienda</a>
          </div>
        </article>`;
      }).join('')}</div>` : msg('No hay juegos destacados.')}
    </section>`;
  }
  function shop() {
    const catalog = [...items, ...(social.creatorItems || [])];
    const stores = featured.map((g) => {
      const rewards = catalog.filter((i) => i.game === g.id);
      return gallery(
        `<a class="cg-store-title" href="${gameLink(g)}/tienda">Tienda de ${esc(g.title)} ›</a>`,
        rewards.map(
          (i) =>
            `<a href="#mercado/${encodeURIComponent(i.sku)}"><span class="cg-piece">${/^ugc[a-f0-9]{20}$/.test(i.sku) ? `<canvas data-piece-sku="${i.sku}" width="212" height="212"></canvas>` : character(equip(baseLook, i), false, i.slot)}</span><b>${esc(i.name)}</b><small>${me?.owned?.includes(i.sku) ? 'En tu inventario' : 'Premio del juego'}</small></a>`,
        ),
        'No hay artículos de creador asociados.',
        18,
      );
    }).join('');
    return (stores || msg('No hay artículos de juegos destacados.')) +
      '<a class="cg-more-posts" href="#mercado">Ir al mercado ›</a>';
  }
  function publisherButton(p) {
    return owner && typeof p.publishGranted === 'boolean'
      ? `<button type="button" class="cg-publisher" data-caction="clubPublisher" data-target="${p.id}"
          aria-pressed="${p.publishGranted}" aria-label="Permiso para que @${esc(p.handle)} publique juegos"
          ${c.paused && !p.publishGranted ? 'disabled' : ''}>
          Publicar juegos <b>${p.publishGranted ? 'Sí' : 'No'}</b></button>`
      : '';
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
      publisherButton(p) +
      `<details class="cg-menu"><summary aria-label="Administrar a ${esc(p.handle)}">•••</summary><div>${owner ? (p.role === 'mod' ? seat('member', 'Quitar moderación') : seat('mod', 'Nombrar moderador')) : ''}${seat('remove', 'Expulsar') + seat('banned', 'Bloquear')}</div></details>`
    );
  }
  function directoryMembers(isAdmin = false) {
    const contact = (p) =>
      !me?.handle
        ? ''
        : ['ask', 'accept'].includes(p.friendAction)
          ? btn('relation', p.friendAction === 'ask' ? 'Añadir' : 'Aceptar', p.id, p.friendAction, 'primary')
          : p.friendAction === 'friend'
            ? '<small>Amigos</small>'
            : p.friendAction === 'sent'
              ? '<small>Enviada</small>'
              : '';
    const countRole = (k) => members.filter((p) => (p.rank || p.role) === k).length;
    const group = isAdmin && key === 'solicitudes' ? 'request' : isAdmin && key === 'bloqueados' ? 'banned' : '';
    const list = group ? c.people.filter((p) => p.role === group) : members;
    const publishSettings = owner && isAdmin && !group;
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
      ${publishSettings ? `<p class="cg-publish-note"><strong>Publicar juegos desde ROME Studio</strong>
        ${c.paused ? 'La publicación está en pausa. Aún puedes retirar permisos.' : 'Tú y los miembros que autorices aquí podrán publicar en nombre de la comunidad. El permiso se retira al salir o al cambiar de propietario.'}</p>` : ''}
      <div class="cg-tools"><label class="cg-search">${icon('search')}<input data-filter-player type="search" placeholder="Nombre o ID" aria-label="Buscar miembros por nombre o ID"></label>
      ${!group ? `<select data-filter-role aria-label="Filtrar roles"><option value="">Todos los miembros</option>${publishSettings ? `<option value="publishers">Con permiso de publicación (${members.filter((p) => p.publishGranted).length})</option>` : ''}${friendsHere ? `<option value="friends">Mis amigos (${friendsHere})</option>` : ''}${rankKeys.map((k) => `<option value="${k}">${roleName(k)} (${countRole(k)})</option>`).join('')}${ranks.map((r) => `<option value="${r.id}">${esc(r.name)} (${countRole(r.id)})</option>`).join('')}</select>` : ''}</div>
      ${isAdmin ? `<strong class="cg-subhead">${group === 'request' ? 'Solicitudes' : group === 'banned' ? 'Bloqueados' : 'Miembros'}</strong>` : ''}
      ${!group && members.length < c.members ? `<small>Se muestran ${members.length} de ${c.members} miembros en esta lista.</small>` : ''}
      ${publishSettings && members.length < c.members ? `<details class="cg-publish-all">
        <summary>Gestionar permisos de publicación de toda la comunidad</summary>
        <form data-cform="allPublishers" class="form-ui">
          <label>Nombre o ID público<input name="query" type="search" maxlength="26"></label>
          ${checkbox('granted', 'Solo quienes tengan permiso de publicar juegos', false)}
          <button class="btn" type="submit">Buscar en toda la comunidad</button>
        </form>
        <div data-publish-results aria-live="polite"></div>
        <button class="btn" type="button" data-caction="nextPublishers" hidden>Ver más miembros</button>
      </details>` : ''}
      <div class="cg-member-rows">${list.map((p) => `<div class="cg-user" data-player="${esc(plain(p.handle))}" data-user-id="${p.userId || ''}" ${Number.isSafeInteger(p.userId) ? `style="--cg-public-id:'ID ${p.userId}'"` : ''} data-friend="${p.friendAction === 'friend'}" data-role="${p.rank || p.role}">${person(p)}${roleTag(p)}${isAdmin ? actions(p) : contact(p)}</div>`).join('')}
      <p data-none ${list.length ? 'hidden' : ''}>Sin miembros en esta lista.</p></div></section>`;
  }
  function allyRow(g, controls = '') {
    return `<div class="cg-user"><a class="cg-ally" href="#comunidad/${g.clubId || g.id}">${badge(g)}${label(g)}</a>${controls}</div>`;
  }

  function affiliations(edit = false) {
    const all = c.allies || [];
    const partners = (rival) => all.filter((g) => g.status === 'active' && !!g.rival === rival);
    const card = (g) => `<a href="#comunidad/${g.clubId || g.id}">${badge(g)}<b>${label(g)}</b><small>${count(g)}</small></a>`;
    const empty = (rival) => (rival ? 'Esta comunidad no tiene rivales.' : 'Esta comunidad no tiene alianzas.');
    if (!edit)
      return [false, true]
        .map((rival) => gallery(rival ? 'Rivales' : 'Aliados', partners(rival).map(card), empty(rival)))
        .join('');
    const requests = (state, title, empty) =>
      `<section class="cg-block"><h2>${title}</h2>${
        all
          .filter((g) => g.status === state)
          .map((g) =>
            allyRow(
              g,
              `<small>${g.rival ? 'Rivalidad' : 'Alianza'}</small>` +
                (state === 'received' ? action('alliance', 'Aceptar', g.id, 'accept', true) : '') +
                action('alliance', state === 'sent' ? 'Cancelar solicitud' : 'Rechazar', g.id, 'remove'),
            ),
          )
          .join('') || msg(empty)
      }</section>`;
    const panel = (id, title) =>
      `<button data-caction="affTab" data-target="${id}" ${active(id === 'allies')}>${title}</button>`;
    const manage = (rival) =>
      gallery(
        rival ? 'Rivales' : 'Aliados',
        partners(rival).map(
          (g) =>
            `<article>${card(g)}<details class="cg-menu"><summary aria-label="Opciones para ${esc(g.name)}">•••</summary><div>${action('alliance', rival ? 'Retirar rivalidad' : 'Retirar alianza', g.id, 'remove')}</div></details></article>`,
        ),
        empty(rival),
        12,
      );
    return `<section class="cg-partners"><div class="cg-tabs">${panel('allies', 'Aliados')}${panel('rivals', 'Rivales')}${panel('requests', `Solicitudes (${all.filter((g) => g.status === 'received').length})`)}</div>
      <div class="cg-block"><div class="cg-line"><h2>Afiliados</h2>${action('compose', 'Enviar solicitud')}</div>
      <div data-compose hidden><p>Las alianzas y rivalidades aparecen cuando ambos propietarios las aceptan.</p>
      <form class="cg-search" data-cform="affiliates">${icon('search')}<input type="search" name="query" required maxlength="40" placeholder="Buscar por nombre o ID" aria-label="Nombre o ID de la comunidad"><button>Buscar</button></form>
      <div data-ally-results></div></div></div>
      <div data-aff="allies">${manage(false)}</div><div data-aff="rivals" hidden>${manage(true)}</div>
      <div data-aff="requests" hidden>${requests('received', 'Solicitudes recibidas', 'No hay solicitudes pendientes.')}${requests('sent', 'Solicitudes enviadas', 'No hay solicitudes enviadas.')}</div></section>`;
  }
  function publicPage() {
    const section = privateWall
      ? publicGames && key === 'tienda'
        ? shop()
        : (publicGames ? gameList() : '') +
          `<section class="cg-gate">${icon('group')}<h2>${c.role === 'request' ? 'Solicitud enviada' : c.paused ? 'Ingreso en pausa' : 'Ingreso con aprobación'}</h2><p>${c.role === 'request' ? 'El equipo revisará tu solicitud.' : c.paused ? 'El equipo ha desactivado las solicitudes.' : me?.handle ? 'Solicita acceso para participar en esta comunidad.' : 'Inicia sesión y elige un nombre público para solicitar acceso.'}</p><small>Solo los miembros pueden ver las publicaciones, los eventos y el directorio.</small></section>`
      : key === 'publicaciones'
        ? forumPage()
        : key === 'eventos'
          ? events()
          : key === 'tienda'
            ? shop()
            : key === 'afiliados'
              ? affiliations()
              : key === 'miembros'
                ? membersHidden
                  ? msg('Solo los miembros pueden consultar este directorio.')
                  : directoryMembers()
                : posts(true) +
                  gameList() +
                  `<section class="cg-block"><div class="cg-line"><h2>Publicaciones recientes</h2><a href="${path('publicaciones')}">Ver el muro ›</a></div>${
                    topics
                      .filter((p) => !p.announcement)
                      .slice(0, 3)
                      .map(postCard)
                      .join('') || msg('El muro todavía está vacío.')
                  }</section>`;
    return (
      header() +
      section +
      `</div>${membersHidden ? '' : `<dialog class="cg-modal" aria-label="Miembros"><button class="square" data-close aria-label="Cerrar">${icon('close')}</button>${directoryMembers()}</dialog>`}`
    );
  }

  function imageField(kind, title) {
    return `<section class="cg-block"><h2>${title}</h2><label class="cg-drop" data-drop="${kind}">
      <div data-caption="${title}">${c[kind] ? `<img src="${imageUrl(esc(c[kind]))}" alt="${title}">` : kind === 'icon' ? badge(c) : icon('group')}</div>
      <div>Arrastra una imagen aquí<span class="cg-upload-choice">Selecciona una imagen<input type="file" aria-label="Selecciona una imagen para ${title}" accept="image/png,image/jpeg,image/webp" data-image="${kind}"></span>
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
    const fixed = (id) =>
      action(
        'rank',
        `<span class="cg-role-symbol cg-${id}">${icon(id === 'owner' ? 'star' : id === 'mod' ? 'settings' : 'group')}</span>${roleName(id)}`,
        id,
      );
    return `<section class="cg-roles" aria-label="Roles y permisos"><div>${fixed('owner')}${fixed('mod')}
      ${ranks.map((r) => action('rank', `<span class="cg-role-symbol" style="color:${colors[r.color]}">${icon('group')}</span>${esc(r.name)}`, r.id)).join('')}
      ${fixed('member')}${ranks.length < 12 ? action('rank', '+ Crear rol', 'new') : '<small>Se alcanzó el máximo de 12 roles.</small>'}</div><div data-rank-body></div></section>`;
  }
  function fillRank(id, panel = 'permissions') {
    const r = ranks.find((x) => x.id === id);
    if (id === 'new') return permissionsPanel({ publish: !c.restricted });
    const fixed = !r,
      highest = id === 'owner',
      elevated = highest || id === 'mod';
    const rows = members.filter((p) => (p.rank || p.role) === id);
    const controls = `<div class="cg-tabs">${[
      ['permissions', 'Permisos'],
      ['members', `Miembros (${rows.length})`],
      ['settings', 'Configuración'],
    ]
      .map(
        ([key, title]) =>
          `<button data-caction="roleTab" data-target="${key}" ${active(key === panel)}>${title}</button>`,
      )
      .join('')}</div>`;
    if (panel === 'members')
      return (
        controls +
        (rows.map((p) => `<div class="cg-user">${person(p)}${actions(p)}</div>`).join('') ||
          msg('Nadie tiene este rol.')) +
        `<a href="${path('gestionar')}">Administrar miembros ›</a>`
      );
    if (panel === 'settings')
      return controls + (fixed ? msg('Este rol está integrado en ROME.') : permissionsPanel(r));
    const read = (label, on, hint = '') =>
      `<label class="check"><input type="checkbox" disabled ${on ? 'checked' : ''}><span>${label}${hint ? `<small>${hint}</small>` : ''}</span></label>`;
    const rights =
      read('Administrar roles', highest, 'Crear, editar y asignar los roles personalizados.') +
      read('Nombrar o retirar moderadores', highest) +
      read('Aprobar solicitudes', elevated) +
      read('Expulsar y bloquear', elevated, 'Solo el propietario puede actuar sobre moderadores.') +
      read('Configurar la comunidad', highest, 'Editar las imágenes, la descripción y los enlaces sociales.') +
      read('Ver auditorías y datos analíticos', elevated) +
      read('Administrar aliados y rivales', highest);
    const paused = c.paused
      ? '<p class="cg-reservation">La pausa impide publicar y crear eventos. Los permisos guardados se aplicarán al reactivar la comunidad.</p>'
      : '';
    const perms = fixed
      ? `<section class="form-ui">${read('Escribir en el muro', elevated || !c.restricted)}${read('Publicar anuncios', elevated)}${read('Organizar eventos', elevated)}</section>`
      : customForm(
          'setRights',
          `<input type="hidden" name="rank" value="${id}">${checkbox('publish', 'Escribir en el muro', r.publish)}${checkbox('announce', 'Publicar anuncios', r.announce)}${checkbox('events', 'Organizar eventos', r.events)}`,
        );
    const section = (part, title) =>
      `<button data-caction="rights" data-target="${part}" aria-pressed="${part === (fixed ? 'general' : 'publish')}">${title}</button>`;
    return (
      controls +
      `<div class="cg-rights-tabs">${section('general', 'General')}${section('publish', 'Comunidad')}${section('create', 'Creación')}</div>
       <div data-rights="general" ${fixed ? '' : 'hidden'}><section class="form-ui">${rights}</section></div>
       <div data-rights="publish" ${fixed ? 'hidden' : ''}>${paused}${perms}</div>
       <div data-rights="create" hidden><section class="form-ui">${read('Crear y editar categorías del foro', highest)}${read('Elegir el juego destacado', highest)}${read('Destacar publicaciones como anuncios', elevated)}${read('Retirar publicaciones y cancelar eventos ajenos', elevated)}</section>
       <p>El propietario puede autorizar a cada persona a publicar juegos desde <a href="${path('gestionar')}">Miembros</a>.</p></div>
       ${r ? `<div class="cg-role-ref"><small>ID del rol · ${r.id}</small>${action('copyRank', 'Copiar ID', r.id)}</div>` : ''}`
    );
  }
  function ownerSettings() {
    const target = members.find((p) => p.id === c.successor);
    const candidates = members.filter((p) => p.id !== me.id);
    return `<h2>Cambiar propietario</h2><p>Selecciona un miembro de confianza. Tendrá siete días para aceptar. Al aceptar, recibirá el control de la comunidad y tú pasarás a moderador. La comunidad perderá su verificación hasta una nueva revisión.</p>
      ${c.successor ? `<div class="cg-user">${target ? person(target) : 'Oferta pendiente'}${action('clubOwner', 'Cancelar oferta', '', 'cancel')}</div>` : candidates.length ? customForm('transfer', `<label>Nuevo propietario<select name="target" required><option value="">Selecciona un miembro</option>${candidates.map((p) => `<option value="${p.id}">@${esc(p.handle)}${p.userId ? ' · ' + p.userId : ''}</option>`).join('')}</select></label>`, 'Proponer cambio') : msg('No hay otros miembros disponibles.')}`;
  }
  function moderation() {
    return `<h2>Configuración de actividad</h2>${
      owner
        ? customForm(
            'moderation',
            `<fieldset class="cg-options"><legend>Modo lento</legend><p>Se aplica a las publicaciones, respuestas y anuncios de cada participante.</p>${[0, 120, 300, 600].map((s) => `<label><input type="radio" name="slow" value="${s}" ${(c.slow || 0) === s ? 'checked' : ''}>${s ? 'Una publicación cada ' + s / 60 + ' minutos' : 'Desactivado'}</label>`).join('')}</fieldset>
     <h2>Palabras bloqueadas</h2><p>Se rechazarán los mensajes que contengan una palabra o frase de la lista. Usa * al principio o al final para admitir coincidencias parciales.</p>` +
              field(
                'words',
                'Hasta 50 frases de 32 caracteres, separadas por comas',
                1700,
                0,
                esc((c.words || []).join(', ')),
                true,
              ),
          )
        : `<p>Modo lento ${c.slow ? 'cada ' + c.slow / 60 + ' minutos' : 'desactivado'}.</p>`
    }${posts()}`;
  }
  function audit() {
    const logs = c.audit || [];
    return `<div class="cg-line"><h2>Registro de auditoría</h2><div class="cg-tools"><label class="cg-search">${icon('search')}<input type="search" data-filter-log placeholder="Buscar usuarios" aria-label="Buscar usuarios"></label>
    <select data-log-kind aria-label="Acción"><option value="">Todas las acciones</option>${Array.from(new Set(logs.map((l) => l.action)), (k) => `<option value="${esc(k)}">${logLabels[k] || 'Otros cambios'}</option>`).join('')}</select></div></div>
    <section><div class="cg-log"><b>Fecha</b><b>Usuario</b><b>Descripción</b></div>${logs.map((e) => `<div class="cg-log" data-log="${esc(e.action)}" data-name="${esc(plain(e.person.handle))}"><small>${when(e.stamp)}</small>${person(e.person)}<span>${logLabels[e.action] || 'Cambió la comunidad'}</span></div>`).join('')}<p class="cg-empty" data-no-logs ${logs.length ? 'hidden' : ''}>Sin actividad.</p></section>`;
  }
  function metrics(days) {
    const range = c.stats?.periods?.[days];
    return [
      ['Miembros actuales', c.members],
      ['Solicitudes actuales', c.stats?.requests],
      ['Publicaciones y respuestas', range?.total],
      ['Autores', range?.people],
      ['Respuestas', range?.replies],
      ['Anuncios', range?.announcements],
    ];
  }
  function visitChart() {
    if (!manage || !Number.isSafeInteger(c.visits30) || !Number.isSafeInteger(c.visitsToday)) return '';
    const peak = Math.max(1, ...visitSeries);
    return `<section class="cg-visits"><div class="cg-line"><h2>Aperturas de la comunidad</h2>${visitSeries.length ? action('visitCsv', 'Descargar por día') : ''}</div>
      <div class="cg-readings"><div>Últimos 30 días<strong>${c.visits30.toLocaleString('es')}</strong></div><div>Hoy · UTC<strong>${c.visitsToday.toLocaleString('es')}</strong></div></div>
      ${
        visitSeries.length
          ? `<div class="cg-chart" aria-label="Aperturas diarias en UTC">${visitSeries.map((v, i) => `<button type="button" data-day="${i}" aria-label="${dateAt(i)} · ${v} aperturas" aria-pressed="${i === 29}"><i style="height:${Math.max(2, Math.round((v * 100) / peak))}%;opacity:${v ? 1 : 0.2}"></i></button>`).join('')}</div>
      <div class="cg-line"><small>${dateAt(0)}</small><output data-day-readout>${dateAt(29)} · ${visitSeries[29]} aperturas</output><small>Hoy</small></div>`
          : ''
      }
      <small>Varias aperturas pueden corresponder a la misma persona.</small></section>`;
  }
  function admin() {
    const links = [
      ['configurar', 'Información', owner],
      ['nivel', 'Nivel de la comunidad', true],
      ['acceso', 'Configuración', owner],
      ['enlaces', 'Enlaces de redes sociales', owner],
      ['gestionar', 'Miembros', true],
      ['fondos', 'Fondos y pagos', owner],
      ['roles', 'Roles', owner],
      ['moderacion', 'Moderación de contenido', true],
      ['alianzas', 'Afiliados', owner],
      ['registro', 'Registro de auditoría', true],
      ['foros', 'Foros', owner],
      ['datos', 'Datos analíticos', true],
    ].filter((x) => x[2]);
    let body;
    if (owner && key === 'configurar')
      body =
        imageField('icon', 'Emblema') +
        imageField('cover', 'Foto de portada') +
        (reserved ? reservation : '') +
        infoForm(c);
    else if (owner && key === 'acceso')
      body = `<h2>Acceso y participación</h2>${customForm('access', accessFields(c))}<h2>Visibilidad</h2>${customForm('hidden', checkbox('hidden', 'Solo los miembros pueden abrir la lista de participantes', c.hidden))}${c.private ? '<small>El ingreso con aprobación ya oculta el directorio a los visitantes.</small>' : ''}<hr>${reserved ? reservation : `<a href="${path('propiedad')}">Cambiar propietario ›</a>`}<a href="${path('pausa')}">${c.paused ? 'Reactivar' : 'Desactivar'} comunidad ›</a>`;
    else if (owner && key === 'propiedad') body = reserved ? reservation : ownerSettings();
    else if (owner && key === 'pausa')
      body = `<h2>${c.paused ? 'Reactivar' : 'Desactivar'} comunidad</h2><p>Durante la pausa se conservará el contenido. No se podrá entrar, escribir, reaccionar ni crear eventos.</p>${action('pause', c.paused ? 'Reactivar' : 'Desactivar temporalmente')}<hr>${reserved ? reservation : `<h3>Eliminar comunidad</h3><p>Se perderán los roles, eventos y publicaciones.</p>${btn('deleteClub', 'Eliminar comunidad', c.id, '', 'minor')}`}`;
    else if (funds) body = funds.panel(icon);
    else if (owner && key === 'roles') body = roleSettings();
    else if (owner && key === 'alianzas') body = affiliations(true);
    else if (owner && key === 'foros')
      body = `<section class="cg-block"><div class="cg-line"><h2>Categorías</h2>${categories.length < 12 ? action('compose', 'Añadir categoría', '', '', true) : '<small>Máximo de 12 categorías</small>'}</div><div data-compose hidden>${customForm('clubCategory', field('name', 'Nueva categoría', 32, 2), 'Añadir categoría')}</div>
      ${categories.map((g) => `<details class="cg-cat"><summary>${esc(g.name)}</summary>${customForm('clubCategory', `<input type="hidden" name="target" value="${g.id}">` + field('name', 'Nombre', 32, 2, esc(g.name)))}<p>Las publicaciones pasarán a General si eliminas esta categoría.</p>${action('removeCategory', 'Eliminar categoría', g.id)}</details>`).join('') || msg('El muro incluye Anuncios y General. Puedes añadir otras categorías para organizar las conversaciones.')}</section>`;
    else if (owner && key === 'enlaces')
      body = `<h2>Enlaces sociales</h2><p>Añade hasta tres enlaces para miembros. Se admiten perfiles de X, canales de YouTube e invitaciones de discord.gg. Vacía una fila para retirarla.</p>${customForm('links', Array.from({ length: 3 }, (_, i) => `<div class="cg-link-fields">${field('url' + i, 'URL pública', 130, 0, esc(c.links?.[i]?.url || ''))}${field('name' + i, 'Texto del enlace', 35, 0, esc(c.links?.[i]?.name || ''))}</div>`).join(''))}`;
    else if (key === 'nivel')
      body = `<h2>Nivel de la comunidad</h2><p>Consulta las funciones activas para cada nivel de acceso.</p><table class="cg-level"><thead><tr><th>Funciones</th><th>Visitantes</th><th>Miembros</th><th>Equipo</th></tr></thead><tbody>${[
        ['Ver el muro', !c.private, true, true],
        ['Ver participantes', !c.private && !c.hidden, true, true],
        ['Escribir en el muro', false, !c.paused && !c.restricted, !c.paused],
        ['Reaccionar', false, !c.paused, !c.paused],
        ['Moderar', false, false, true],
        ['Ver analíticas', false, false, true],
      ]
        .map(
          ([label, ...values]) =>
            `<tr><th>${label}</th>${values.map((v) => `<td>${v ? '✓' : '—'}</td>`).join('')}</tr>`,
        )
        .join('')}</tbody></table><p>Los miembros con roles personalizados pueden tener permisos específicos.</p>`;
    else if (key === 'moderacion') body = moderation();
    else if (key === 'registro') body = audit();
    else if (key === 'datos')
      body = `<div class="cg-line cg-offer"><b>Datos analíticos</b> Exporta las métricas sin nombres de participantes. ${action('csv', 'Descargar CSV')}</div>
       ${visitChart()}<div class="cg-line"><h2>Actividad de la comunidad</h2><div class="cg-tools"><select data-days aria-label="Periodo">${[7, 30, 90].map((n) => `<option value="${n}">Últimos ${n} días</option>`).join('')}</select></div></div><section class="cg-stats"></section><small>Los totales de actividad solo cuentan publicaciones que siguen disponibles.</small>`;
    else if (['gestionar', 'solicitudes', 'bloqueados'].includes(key)) body = directoryMembers(true);
    else
      body = `<h2>Sección del propietario</h2><p>Tu rol permite administrar miembros, publicaciones y eventos, además de consultar la actividad.</p><a href="${path('gestionar')}">Administrar miembros ›</a>`;
    return `<section class="cg-settings"><div class="cg-line"><div><h1>Configurar ${label(c)}</h1>${creator ? `<small>De ${markedName(creator.handle, creator)}</small>` : ''}<small>${count(c)}</small></div><a href="${path()}">Volver a la comunidad →</a></div>
      <div class="cg-panels"><aside>${links.map(([k, t]) => `<a ${active(k === key || (k === 'gestionar' && ['solicitudes', 'bloqueados'].includes(key)) || (k === 'acceso' && ['pausa', 'propiedad'].includes(key)))} href="${path(k)}">${t}</a>`).join('')}</aside><div>${body}</div></div></section>`;
  }
  view.bindCommunity = (root, { handle, again, valid }) => {
    if (c?.clubId && slug === c.id && valid() && location.hash.split('/')[1] === slug) {
      history.replaceState(history.state, '', location.hash.replace('#comunidad/' + slug, path()));
    }
    if (page === 'comunidades' && !slug && !q && valid() && location.hash === '#comunidades') {
      const pinned = myGroups.find((g) => g.primary && rankKeys.includes(g.role));
      if (pinned) {
        location.replace('#comunidad/' + (pinned.clubId || pinned.id));
        return;
      }
    }
    const node = (selector) => root.querySelector(selector);
    if (funds && node('[data-funds]')) {
      const tab = node('.cg-panels > aside [aria-current]');
      if (tab) {
        const bar = tab.parentElement;
        bar.scrollLeft = tab.offsetLeft - bar.offsetLeft - (bar.clientWidth - tab.offsetWidth) / 2;
      }
      funds.bind(node('[data-funds]'), {
        api, clubId: c.clubId, ownerId: me?.userId, person,
        valid: () => valid() && token && get().token === token && get().social.profile?.userId === me?.userId,
      });
    }
    const pics = {};
    const selections = {};
    function showRank(id, panel) {
      roleId = id;
      node('[data-rank-body]').innerHTML = fillRank(id, panel);
      root
        .querySelectorAll('[data-caction=rank]')
        .forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.target === id)));
    }
    if (node('[data-rank-body]')) showRank('owner');
    if (node('[data-piece-sku]') && typeof IntersectionObserver !== 'undefined') paintItems(root);
    function renderTopics() {
      node('[data-topics]').innerHTML = topicList(plain(node('[data-query]').value), node('[data-order]').value);
      root
        .querySelectorAll('[data-caction=forum]')
        .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.target === selectedCategory)));
    }
    function renderStats() {
      node('.cg-stats').innerHTML = metrics(node('[data-days]').value)
        .map(([title, n]) => `<article>${title}<strong>${n ?? '—'}</strong></article>`)
        .join('');
    }
    function filterLogs() {
      const term = plain(node('[data-filter-log]').value),
        kind = node('[data-log-kind]').value;
      root
        .querySelectorAll('[data-log]')
        .forEach((r) => (r.hidden = !r.dataset.name.includes(term) || (!!kind && kind !== r.dataset.log)));
      node('[data-no-logs]').hidden = !!node('[data-log]:not([hidden])');
    }
    if (node('[data-topics]')) renderTopics();
    if (node('[data-days]')) renderStats();
    const graph = node('.cg-chart');
    if (graph) {
      const inspect = (e) => {
        const b = e.target.closest('[data-day]');
        if (!b) return;
        graph.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed', 'false');
        b.setAttribute('aria-pressed', 'true');
        node('[data-day-readout]').textContent = b.getAttribute('aria-label');
      };
      graph.onpointerover = graph.onclick = inspect;
      graph.addEventListener('focusin', inspect);
    }
    function browse() {
      const groups = mine ? myGroups : data.list;
      const order = node('[data-group-order]').value;
      const criteria = node('[data-group-access]').value;
      const cards = Array.from(root.querySelectorAll('[data-group-index]'));
      const info = (card) => groups[Number(card.dataset.groupIndex)];
      const filters = {
        official: (g) => g.verified === true,
        open: (g) => !g.private && !g.paused,
        gated: (g) => g.private && !g.paused,
        managed: (g) => ['owner', 'mod'].includes(g.role),
        requested: (g) => g.role === 'request',
      };
      cards.sort((a, b) =>
        order === 'members'
          ? info(b).members - info(a).members
          : order === 'az'
            ? info(a).name.localeCompare(info(b).name, 'es')
            : Number(a.dataset.groupIndex) - Number(b.dataset.groupIndex),
      );
      let n = 0;
      for (const card of cards) {
        card.hidden = !!criteria && !filters[criteria](info(card));
        if (!card.hidden) n++;
      }
      node('.cg-cards').replaceChildren(...cards);
      node('[data-group-count]').textContent = n + ' de ' + groups.length + ' en esta lista';
      node('[data-group-empty]').hidden = !!n;
    }
    function filterMembers(box) {
      const term = plain(box.querySelector('[data-filter-player]').value);
      const filter = box.querySelector('[data-filter-role]')?.value;
      box.querySelectorAll('[data-player]').forEach((el) => {
        const found = el.dataset.player.includes(term) || el.dataset.userId === term.replace(/^#/, '');
        const matches = !filter || (filter === 'publishers'
          ? !!el.querySelector('.cg-publisher[aria-pressed="true"]')
          : filter === 'friends' ? el.dataset.friend === 'true' : filter === el.dataset.role);
        el.hidden = !found || !matches;
      });
      box.querySelector('[data-none]').hidden = !!box.querySelector('[data-player]:not([hidden])');
    }
    const createForm = node('[data-cform="newClub"]');
    if (createForm) {
      const preview = () => {
        const d = Object.fromEntries(new FormData(createForm));
        node('[data-preview-club]').innerHTML =
          badge(d) + `<h3>${esc(d.name || 'Tu comunidad')}</h3><p>${esc(d.about || 'Añade una descripción.')}</p>`;
      };
      preview();
      createForm.oninput = (event) => {
        if (event.target.name === 'name') {
          node('#cg-name-error').hidden = true;
          event.target.removeAttribute('aria-invalid');
          event.target.removeAttribute('aria-describedby');
        }
        preview();
      };
    }
    async function selectPhoto(kind, file) {
      const button = node(`[data-caction=upload][data-target="${kind}"]`);
      const attempt = (selections[kind] = Symbol());
      button.disabled = true;
      const data = await encodeImage(file, kind).catch(() => null);
      if (!valid() || selections[kind] !== attempt) return;
      if (!data) return toast('Elige una imagen JPG, PNG o WebP de hasta 4 MB y vuelve a intentarlo.');
      pics[kind] = data;
      node(`[data-drop="${kind}"]>div`).innerHTML = `<img src="${imageUrl(data)}" alt="Vista previa">`;
      button.disabled = false;
    }
    root.querySelectorAll('[data-drop]').forEach((zone) => {
      zone.ondragover = (e) => {
        e.preventDefault();
        zone.classList.add('cg-dragging');
      };
      zone.ondragleave = () => zone.classList.remove('cg-dragging');
      zone.ondrop = (e) => {
        e.preventDefault();
        zone.classList.remove('cg-dragging');
        selectPhoto(zone.dataset.drop, e.dataTransfer.files[0]);
      };
    });
    const extraMembers = new Map();
    let publisherQuery;
    function loadPublishers(query) {
      if (!owner || !query) return;
      return handle(async () => {
        const result = await api('clubPublisherList', { id: c.id, ...query });
        if (!valid()) return;
        const list = node('[data-publish-results]');
        if (!query.after) {
          extraMembers.clear();
          list.replaceChildren();
        }
        for (const m of result.list) {
          extraMembers.set(m.id, m);
          list.insertAdjacentHTML('beforeend', `<div class="cg-user">
            <a href="#perfil/${m.userId}">@${esc(m.handle)} · ${m.userId}</a>${publisherButton(m)}</div>`);
        }
        if (!extraMembers.size) list.innerHTML = msg('No hay miembros con esos datos.');
        publisherQuery = result.next ? { ...query, after: result.next } : null;
        node('[data-caction="nextPublishers"]').hidden = !publisherQuery;
      });
    }
    const save = (op, fields = {}) =>
      handle(async () => {
        if (reserved && op === 'clubOwner') return;
        let result;
        try {
          result = await api(op, { ...(c ? { id: c.id } : {}), ...fields });
        } catch (error) {
          if (op !== 'newClub' || !['reserved', 'taken'].includes(error.code)) throw error;
          if (!valid() || createForm.elements.name.value !== fields.name) return;
          const warning = node('#cg-name-error');
          warning.textContent =
            error.code === 'reserved'
              ? 'Este nombre está reservado. Elige otro para tu comunidad.'
              : 'Ya existe una comunidad con ese nombre. Elige otro.';
          warning.hidden = false;
          const input = createForm.elements.name;
          input.setAttribute('aria-invalid', 'true');
          input.setAttribute('aria-describedby', warning.id);
          input.focus();
          return;
        }
        if (!valid()) return;
        if (op === 'newClub') location.hash = 'comunidad/' + (result.clubId || result.id);
        else await again();
        toast(['post', 'forumPost'].includes(op) ? 'Publicado' : 'Cambios guardados');
      });
    root.addEventListener('input', (e) => {
      if (e.target.matches('[data-query]')) renderTopics();
      if (e.target.matches('[data-filter-log]')) filterLogs();
      if (e.target.matches('[data-side-search]')) {
        const query = plain(e.target.value.trim());
        root
          .querySelectorAll('[data-side-name]')
          .forEach((a) => (a.hidden = !a.dataset.sideName.includes(query) && a.hash !== '#comunidad/' + query));
        node('[data-no-side]').hidden = !!node('[data-side-name]:not([hidden])');
      }
      const box = e.target.closest('[data-member-list]');
      if (box) filterMembers(box);
    });
    root.addEventListener('change', (e) => {
      const el = e.target;
      if (el.matches('[data-order]')) renderTopics();
      if (el.matches('[data-log-kind]')) filterLogs();
      if (el.matches('[data-days]')) renderStats();
      if (el.matches('[data-group-access],[data-group-order]')) browse();
      if (el.matches('[data-filter-role]')) filterMembers(el.closest('[data-member-list]'));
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
      if (op === 'allPublishers') return loadPublishers({ query: d.query, granted: !!d.granted });
      if (op === 'affiliates')
        return handle(async () => {
          const { list } = await api('clubs', { query: d.query.trim() });
          if (!valid()) return;
          const known = new Set([c.id, ...(c.allies || []).map((g) => g.id)]);
          node('[data-ally-results]').innerHTML =
            list
              .filter((g) => !known.has(g.id))
              .slice(0, 12)
              .map((g) =>
                allyRow(
                  g,
                  action('alliance', 'Solicitar alianza', g.id, 'ask') +
                    action('alliance', 'Proponer rivalidad', g.id, 'rival'),
                ),
              )
              .join('') || msg('Sin comunidades disponibles con ese nombre o ID.');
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
      if (op === 'hidden') return save('clubPolicy', { hidden: !!d.hidden });
      if (op === 'transfer') {
        const target = members.find((p) => p.id === d.target && p.id !== me.id);
        if (
          target &&
          confirm(
            `¿Ofrecer la propiedad a @${target.handle}? Si acepta, perderás el control de la comunidad y se retirará la verificación.`,
          )
        )
          save('clubOwner', { target: target.id, action: 'offer' });
        return;
      }
      if (op === 'links') {
        const links = Array.from({ length: 3 }, (_, i) => ({
          url: d['url' + i].trim(),
          name: d['name' + i].trim(),
        })).filter((l) => l.url || l.name);
        if (
          links.some(
            (l) =>
              !l.name ||
              !/^https:\/\/(?:(?:www\.)?(?:youtube\.com\/(?:@|channel\/)|x\.com\/)|discord\.gg\/)[a-zA-Z0-9_-]{2,70}$/.test(
                l.url,
              ),
          )
        )
          return toast('Completa el nombre y la URL HTTPS de cada canal con un formato admitido.');
        return save('clubLinks', { links });
      }
      if (op === 'moderation') {
        const words = [
          ...new Set(
            d.words
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
          ),
        ];
        if (
          words.length > 50 ||
          words.some((w) => w.length > 32 || !w.replace(/[\s*]/g, '') || w.slice(1, -1).includes('*'))
        )
          return toast('Revisa el límite de palabras, la longitud y los asteriscos.');
        return save('clubPolicy', { slow: Number(d.slow), words });
      }
      if (op === 'setRights') {
        const { name, color } = ranks.find((r) => r.id === d.rank);
        return save('clubRank', {
          rank: d.rank,
          name,
          color,
          publish: !!d.publish,
          announce: !!d.announce,
          events: !!d.events,
        });
      }
      if (op === 'post')
        return save('forumPost', { title: d.title || '', body: d.body, announcement: d.mode === 'announcement' });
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
      const step = e.target.closest('[data-step]');
      if (step) {
        const container = step.closest('.cg-gallery'),
          pages = container.querySelectorAll('[data-pg]');
        const n =
          Number(container.querySelector('[data-pg]:not([hidden])').dataset.pg) + Number(step.dataset.step);
        if (n < 1 || n > pages.length) return;
        pages.forEach((p) => (p.hidden = Number(p.dataset.pg) !== n));
        container.querySelector('.cg-pager b').textContent = n;
        container.querySelector('[data-step="-1"]').disabled = n === 1;
        container.querySelector('[data-step="1"]').disabled = n === pages.length;
        return;
      }
      for (const menu of root.querySelectorAll('.cg-menu[open]')) if (!menu.contains(e.target)) menu.open = false;
      const memberButton = e.target.closest('[data-members]');
      if (memberButton) {
        const modal = node('.cg-modal');
        if (!modal) return;
        modal.querySelector('[data-filter-role]').value = memberButton.dataset.members || '';
        modal.querySelector('[data-filter-player]').value = '';
        filterMembers(modal);
        modal.showModal();
        return;
      }
      if (e.target.closest('[data-close]')) return node('.cg-modal').close();
      const b = e.target.closest('[data-caction]');
      if (!b) return;
      const { caction: op, target, value } = b.dataset;
      if (op === 'nextPublishers') return loadPublishers(publisherQuery);
      if (op === 'clubPublisher') {
        const member = b.closest('[data-publish-results]') ? extraMembers.get(target) : members.find((p) => p.id === target);
        if (!owner || typeof member?.publishGranted !== 'boolean') return;
        const enabled = !member.publishGranted;
        if (enabled && c.paused) return;
        const question = enabled
          ? `¿Permitir que @${member.handle} publique juegos en nombre de ${c.name} desde ROME Studio?`
          : `¿Retirar a @${member.handle} el permiso para publicar juegos en nombre de ${c.name}?`;
        if (confirm(question)) save(op, { target, enabled });
        return;
      }
      if (op === 'rank') return showRank(target);
      if (op === 'roleTab') return showRank(roleId, target);
      if (op === 'affTab') {
        root.querySelectorAll('[data-aff]').forEach((p) => (p.hidden = p.dataset.aff !== target));
        root
          .querySelectorAll('[data-caction=affTab]')
          .forEach((el) =>
            el === b ? el.setAttribute('aria-current', 'page') : el.removeAttribute('aria-current'),
          );
        return;
      }
      if (op === 'rights') {
        root.querySelectorAll('[data-rights]').forEach((p) => (p.hidden = p.dataset.rights !== target));
        root
          .querySelectorAll('[data-caction=rights]')
          .forEach((el) => el.setAttribute('aria-pressed', String(el === b)));
        return;
      }
      if (op === 'copyRank' || op === 'copyClub') {
        return handle(async () => {
          try {
            await navigator.clipboard.writeText(target);
            toast(op === 'copyClub' ? 'ID de comunidad copiado' : 'ID de rol copiado');
          } catch {
            prompt(op === 'copyClub' ? 'Copia el ID de la comunidad' : 'Copia el ID del rol', target);
          }
        });
      }
      if (op === 'description' || op === 'replies') {
        const area = op === 'description' ? node('.cg-extra') : b.closest('.cg-post').querySelector('.cg-replies');
        area.hidden = !area.hidden;
        b.setAttribute('aria-expanded', String(!area.hidden));
        if (op === 'description') b.textContent = area.hidden ? 'más' : 'menos';
        return;
      }
      if (op === 'forum') {
        selectedCategory = target;
        return renderTopics();
      }
      if (op === 'toggleSearch' || op === 'toggleOrder') {
        const area = node(op === 'toggleSearch' ? '[data-forum-search]' : '[data-forum-sort]');
        area.hidden = !area.hidden;
        if (!area.hidden) area.querySelector('select,input').focus();
        else if (op === 'toggleSearch') {
          node('[data-query]').value = '';
          renderTopics();
        }
        return;
      }
      if (op === 'react') {
        const post = c.posts.find((p) => p.id === target),
          reaction = post.reaction === value ? '' : value;
        return handle(async () => {
          await api('clubReaction', { id: c.id, target, reaction });
          if (!valid()) return;
          post.reactions ??= {};
          const wrap = b.closest('.cg-response');
          wrap.querySelectorAll('[data-caction=react]').forEach((el) => {
            const k = el.dataset.value;
            const n = (post.reactions[k] = Math.max(
              0,
              (post.reactions[k] || 0) + Number(k === reaction) - Number(k === post.reaction),
            ));
            el.setAttribute('aria-pressed', String(k === reaction));
            el.textContent = el.textContent.trim().split(' ')[0] + ' ' + (n || '');
          });
          post.reaction = reaction;
        });
      }
      if (op === 'clubOwner') {
        if (
          confirm(
            value === 'accept'
              ? '¿Aceptar la propiedad de esta comunidad? Se retirarán la verificación y los permisos de publicación de juegos anteriores.'
              : '¿Cancelar el cambio de propietario?',
          )
        )
          save(op, { action: value });
        return;
      }
      if (op === 'pause') {
        if (confirm(c.paused ? '¿Reactivar la comunidad?' : '¿Pausar ingresos, publicaciones y eventos?'))
          save('clubPolicy', { paused: !c.paused });
        return;
      }
      if (op === 'removeCategory') {
        if (confirm('¿Quitar la categoría y mover sus publicaciones a General?'))
          save('clubCategory', { target, remove: true });
        return;
      }
      if ((op === 'csv' || op === 'visitCsv') && manage) {
        const days = node('[data-days]').value;
        const csv =
          op === 'visitCsv'
            ? ['Día UTC,Aperturas', ...visitSeries.map((n, i) => [dateAt(i), n].join(','))].join('\r\n')
            : [
                'Métrica,Días,Total',
                ...metrics(days).map(([title, n], i) => [title, i < 2 ? 'Actual' : days, n].join(',')),
              ].join('\r\n');
        const link = document.createElement('a');
        link.download = op === 'visitCsv' ? 'rome-aperturas-30d.csv' : 'rome-comunidad-' + days + 'd.csv';
        link.href = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }));
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 2000);
        return;
      }
      if (op === 'alliance') {
        if (value === 'remove' && !confirm('¿Confirmas esta acción? ' + b.textContent)) return;
        return save(op, { target, action: value === 'rival' ? 'ask' : value, rival: value === 'rival' });
      }
      if (op === 'compose') {
        const box = b.closest('.cg-block').querySelector('[data-compose]');
        box.hidden = !box.hidden;
        const empty = b.closest('.cg-event-empty');
        if (empty) empty.hidden = true;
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

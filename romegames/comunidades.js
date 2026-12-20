import { character, items, equip, baseLook } from './appearance.js?v=5';
import { paintItems } from './items.js?v=2';
import { proEnabled } from './pro.js?v=1';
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
  const membersHidden = privateWall || (c?.hidden && !inside);
  const members = (c?.people || []).filter((p) => rankKeys.includes(p.role));
  const creator = members.find((p) => p.role === 'owner');
  const ranks = c?.ranks || [];
  const categories = c?.categories || [];
  const topics = (c?.posts || []).filter((p) => !p.parent);
  const categoryOf = (p) => (p.announcement ? 'announcements' : p.category || 'general');
  const categoryName = (id) =>
    categories.find((r) => r.id === id)?.name || (id === 'announcements' ? 'Anuncios' : 'General');
  let selectedCategory = 'general';
  let roleId = 'owner';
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
      ${manage ? `<a href="${path(owner ? 'configurar' : 'gestionar')}">Configurar comunidad</a>` : ''}
      ${inside ? action('primaryClub', c.primary ? 'Quitar de principal' : 'Marcar como principal', '', c.primary ? '0' : '1') : ''}
      ${inside && !owner ? btn('leave', 'Salir de la comunidad', c.id) : ''}
      ${owner ? `<a href="${path('propiedad')}">Cambiar propietario ↗</a><a href="${path('pausa')}">${c.paused ? 'Reactivar' : 'Desactivar'} grupo ↗</a>` : ''}
      ${action('share', 'Copiar enlace')}${report('club', c.id)}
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
    <div class="cg-pills">${membersHidden ? `<span>${count(c)}</span>` : `<button data-members>${count(c)}</button>`}${c.role ? roleTag(members.find((p) => p.id === me?.id) || c) : ''}</div>
    <p class="cg-desc">${esc(c.about)}</p>
    <button class="cg-more" data-caction="description" aria-expanded="false">más</button>
    <div class="cg-extra" hidden>${c.private ? 'Se requiere aprobación para entrar.' : 'Acceso abierto.'}
    ${featured ? `<a href="#juego/${featured.gameId || featured.id}">${esc(featured.title)}</a>` : ''}
    ${(c.links || []).map((x) => `<a rel="nofollow noopener noreferrer" target="_blank" href="${esc(x.url)}">${esc(x.name)} · ${esc(new URL(x.url).hostname)} ↗</a>`).join('')}</div>
    ${c.paused ? msg('Comunidad en pausa. Las publicaciones y el ingreso están desactivados.') : ''}
    ${me?.id && c.successor === me.id ? `<div class="cg-line cg-offer">Te han ofrecido ser propietario. ${action('clubOwner', 'Aceptar', '', 'accept', true)}${action('clubOwner', 'Rechazar', '', 'cancel')}</div>` : ''}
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
    return gallery(
      'Juegos destacados',
      featured
        ? [
            `<a href="#juego/${featured.gameId || featured.id}"><img src="${esc(featured.icon || featured.cover)}" alt=""><b>${esc(featured.title)}</b><small>${icon('play')} Jugar</small></a>`,
          ]
        : [],
      'No hay juegos destacados.',
    );
  }
  function shop() {
    const rewards = featured
      ? [...items, ...(social.creatorItems || [])].filter((i) => i.game === featured.id)
      : [];
    return (
      gallery(
        'Artículos del juego destacado',
        rewards.map(
          (i) =>
            `<a href="#mercado/${encodeURIComponent(i.sku)}"><span class="cg-piece">${/^ugc[a-f0-9]{20}$/.test(i.sku) ? `<canvas data-piece-sku="${i.sku}" width="212" height="212"></canvas>` : character(equip(baseLook, i), false, i.slot)}</span><b>${esc(i.name)}</b><small>${me?.owned?.includes(i.sku) ? 'En tu inventario' : 'Premio del juego'}</small></a>`,
        ),
        'No hay artículos de creador asociados.',
        18,
      ) + `<a class="cg-more-posts" href="#mercado">Ir al mercado ›</a>`
    );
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
      ${!group ? `<select data-filter-role aria-label="Filtrar roles"><option value="">Todos los miembros</option>${rankKeys.map((k) => `<option value="${k}">${roles[k]} (${countRole(k)})</option>`).join('')}${ranks.map((r) => `<option value="${r.id}">${esc(r.name)} (${countRole(r.id)})</option>`).join('')}</select>` : ''}</div>
      <div class="cg-member-rows">${list.map((p) => `<div class="cg-user" data-player="${esc(plain(p.handle))}" data-role="${p.rank || p.role}">${person(p)}${roleTag(p)}${isAdmin ? actions(p) : contact(p)}</div>`).join('')}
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
              { ...g, name: g.name + (g.rival ? ' · Rivalidad' : ' · Alianza') },
              !edit
                ? ''
                : (state === 'received' ? action('alliance', 'Aceptar', g.id, 'accept', true) : '') +
                    action(
                      'alliance',
                      state === 'active' ? 'Retirar' : state === 'sent' ? 'Cancelar solicitud' : 'Rechazar',
                      g.id,
                      'remove',
                    ),
            ),
          )
          .join('') || msg(empty)
      }</section>`;
    const active = section('active', 'Comunidades afiliadas', 'Todavía no hay alianzas.');
    if (!edit)
      return [false, true]
        .map((rival) =>
          gallery(
            rival ? 'Rivales' : 'Aliados',
            all
              .filter((g) => g.status === 'active' && !!g.rival === rival)
              .map(
                (g) => `<a href="#comunidad/${g.id}">${badge(g)}<b>${label(g)}</b><small>${count(g)}</small></a>`,
              ),
            rival ? 'Esta comunidad no tiene rivales.' : 'Esta comunidad no tiene alianzas.',
          ),
        )
        .join('');
    return `<h2>Buscar una comunidad</h2><p>Las alianzas y rivalidades solo aparecen cuando ambos propietarios las aceptan.</p><form class="cg-search" data-cform="affiliates">${icon('search')}<input type="search" name="query" required maxlength="40" placeholder="Buscar por nombre" aria-label="Nombre de la comunidad"><button>Buscar</button></form>
        <div data-ally-results></div>${section('received', 'Solicitudes recibidas', 'No hay solicitudes pendientes.')}${section('sent', 'Solicitudes enviadas', 'No hay solicitudes enviadas.')}${active}`;
  }
  function publicPage() {
    const section = privateWall
      ? msg('El muro y los participantes son visibles solo para miembros.')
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

  function fillRank(id, panel = 'permissions') {
    const r = ranks.find((x) => x.id === id);
    if (id === 'new') return permissionsPanel({ publish: true });
    const fixed = !r;
    const elevated = ['owner', 'mod'].includes(id);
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
    const read = (label, on) =>
      `<label class="check"><input type="checkbox" disabled ${on ? 'checked' : ''}>${label}</label>`;
    const rights =
      read('Administrar roles y configurar la comunidad', id === 'owner') +
      read('Aceptar solicitudes, expulsar y bloquear', elevated) +
      read('Moderación del muro y de los eventos', elevated) +
      read('Consultar auditorías y analíticas', elevated) +
      read('Administrar aliados y rivales', id === 'owner');
    const perms = fixed
      ? `<section class="form-ui">${read('Escribir en el muro', elevated || !c.restricted)}${read('Publicar anuncios', elevated)}${read('Organizar eventos', elevated)}</section>`
      : customForm(
          'setRights',
          `<input type="hidden" name="rank" value="${id}">${checkbox('publish', 'Escribir en el muro', r.publish)}${checkbox('announce', 'Publicar anuncios', r.announce)}${checkbox('events', 'Organizar eventos', r.events)}`,
        );
    return (
      controls +
      `<h3>General</h3><section class="form-ui">${rights}</section><h3>Comunidad</h3>${perms}${r ? `<small>ID del rol · ${r.id}</small>` : ''}`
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
  function admin() {
    const links = [
      ['configurar', 'Información', owner],
      ['nivel', 'Nivel de la comunidad', true],
      ['acceso', 'Configuración', owner],
      ['enlaces', 'Enlaces de redes sociales', owner],
      ['gestionar', 'Miembros', true],
      ['roles', 'Roles', owner],
      ['moderacion', 'Moderación de contenido', true],
      ['alianzas', 'Afiliados', owner],
      ['registro', 'Registro de auditoría', true],
      ['foros', 'Foros', owner],
      ['datos', 'Datos analíticos', true],
    ].filter((x) => x[2]);
    let body;
    if (owner && key === 'configurar')
      body = imageField('icon', 'Emblema') + imageField('cover', 'Foto de portada') + infoForm(c);
    else if (owner && key === 'acceso')
      body = `<h2>Acceso y participación</h2>${customForm('access', accessFields(c))}<h2>Visibilidad</h2>${customForm('hidden', checkbox('hidden', 'Solo los miembros pueden abrir la lista de participantes', c.hidden))}<hr><a href="${path('propiedad')}">Cambiar propietario ›</a><a href="${path('pausa')}">${c.paused ? 'Reactivar' : 'Desactivar'} comunidad ›</a>`;
    else if (owner && key === 'propiedad') body = ownerSettings();
    else if (owner && key === 'pausa')
      body = `<h2>${c.paused ? 'Reactivar' : 'Desactivar'} comunidad</h2><p>Durante la pausa se conservará el contenido. No se podrá entrar, escribir, reaccionar ni crear eventos.</p>${action('pause', c.paused ? 'Reactivar' : 'Desactivar temporalmente')}<hr><h3>Eliminar comunidad</h3><p>Se perderán los roles, eventos y publicaciones.</p>${btn('deleteClub', 'Eliminar comunidad', c.id, '', 'minor')}`;
    else if (owner && key === 'roles') body = roleSettings();
    else if (owner && key === 'alianzas') body = affiliations(true);
    else if (owner && key === 'foros')
      body = `<h2>Categorías</h2>${customForm('clubCategory', field('name', 'Nueva categoría', 32, 2), 'Añadir categoría')}<p>Las publicaciones pasarán a General si eliminas su categoría.</p>${categories.map((g) => `<details class="cg-cat"><summary>${esc(g.name)}</summary>${customForm('clubCategory', `<input type="hidden" name="target" value="${g.id}">` + field('name', 'Nombre', 32, 2, esc(g.name)))}${action('removeCategory', 'Eliminar categoría', g.id)}</details>`).join('')}`;
    else if (owner && key === 'enlaces')
      body = `<h2>Enlaces sociales</h2><p>Añade hasta tres enlaces para miembros. Se admiten perfiles de X, canales de YouTube e invitaciones de discord.gg. Vacía una fila para retirarla.</p>${customForm('links', Array.from({ length: 3 }, (_, i) => `<div class="cg-link-fields">${field('url' + i, 'URL pública', 130, 0, esc(c.links?.[i]?.url || ''))}${field('name' + i, 'Texto del enlace', 35, 0, esc(c.links?.[i]?.name || ''))}</div>`).join(''))}`;
    else if (key === 'nivel')
      body = `<h2>Nivel de la comunidad</h2><p>Consulta las funciones activas para cada nivel de acceso.</p><table class="cg-level"><thead><tr><th>Funciones</th><th>Visitantes</th><th>Miembros</th><th>Equipo</th></tr></thead><tbody>${[
        ['Ver el muro', !c.private, true, true],
        ['Ver participantes', !c.private && !c.hidden, true, true],
        ['Publicar', false, !c.paused && !c.restricted, !c.paused],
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
      body = `${proEnabled('profiles') ? `<div class="cg-line cg-offer"><b>ROME Pro</b> Exporta las métricas agregadas sin nombres de participantes. ${action('csv', 'Descargar CSV')}</div>` : ''}
       <div class="cg-line"><h2>Datos analíticos</h2><div class="cg-tools"><select data-days aria-label="Periodo">${[7, 30, 90].map((n) => `<option value="${n}">Últimos ${n} días</option>`).join('')}</select></div></div><section class="cg-stats"></section><small>Los totales de actividad solo cuentan publicaciones que siguen disponibles.</small>`;
    else body = directoryMembers(true);
    return `<section class="cg-settings"><div class="cg-line"><div><h1>Configurar ${label(c)}</h1>${creator ? `<small>De ${markedName(creator.handle, creator)}</small>` : ''}<small>${count(c)}</small></div><a href="${path()}">Volver a la comunidad →</a></div>
      <div class="cg-panels"><aside>${links.map(([k, t]) => `<a ${active(k === key || (k === 'gestionar' && ['solicitudes', 'bloqueados'].includes(key)) || (k === 'acceso' && ['pausa', 'propiedad'].includes(key)))} href="${path(k)}">${t}</a>`).join('')}</aside><div>${body}</div></div></section>`;
  }
  view.bindCommunity = (root, { handle, again, valid }) => {
    if (page === 'comunidades' && !slug && !q && valid() && location.hash === '#comunidades') {
      const pinned = myGroups.find((g) => g.primary && rankKeys.includes(g.role));
      if (pinned) {
        location.replace('#comunidad/' + pinned.id);
        return;
      }
    }
    const node = (selector) => root.querySelector(selector);
    const pics = {};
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
        toast(['post', 'forumPost'].includes(op) ? 'Publicado' : 'Cambios guardados');
      });
    root.addEventListener('input', (e) => {
      if (e.target.matches('[data-query]')) renderTopics();
      if (e.target.matches('[data-filter-log]')) filterLogs();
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
      if (el.matches('[data-order]')) renderTopics();
      if (el.matches('[data-log-kind]')) filterLogs();
      if (el.matches('[data-days]')) renderStats();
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
              .map((g) =>
                allyRow(
                  g,
                  action('alliance', 'Solicitar alianza', g.id, 'ask') +
                    action('alliance', 'Proponer rivalidad', g.id, 'rival'),
                ),
              )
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
      if (e.target.closest('[data-members]')) return node('.cg-modal').showModal();
      if (e.target.closest('[data-close]')) return node('.cg-modal').close();
      const b = e.target.closest('[data-caction]');
      if (!b) return;
      const { caction: op, target, value } = b.dataset;
      if (op === 'rank') return showRank(target);
      if (op === 'roleTab') return showRank(roleId, target);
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
              ? '¿Aceptar la propiedad de esta comunidad? Se retirará la verificación anterior.'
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
      if (op === 'csv') {
        const days = node('[data-days]').value;
        const csv = ['Métrica,Días,Total', ...metrics(days).map(([title, n]) => [title, days, n].join(','))].join(
          '\r\n',
        );
        const link = document.createElement('a');
        link.download = 'rome-comunidad-' + days + 'd.csv';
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

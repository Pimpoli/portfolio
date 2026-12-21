import { character, items, equip, baseLook } from './appearance.js?v=7';
import { paintItems } from './items.js?v=4';

const symbols = ['game', 'bolt', 'trophy', 'group', 'build', 'heart', 'compass', 'star'];
const symbolsEs = ['Mando', 'Rayo', 'Trofeo', 'Equipo', 'Cubo', 'Corazón', 'Brújula', 'Estrella'];
const rankKeys = ['owner', 'mod', 'member'];
const emojiList = [
  ['heart', '❤️', 'Me encanta'],
  ['laugh', '😂', 'Divertido'],
  ['like', '👍', 'Me gusta'],
  ['fire', '🔥', 'Genial'],
  ['wow', '😮', 'Sorpresa'],
  ['sad', '😢', 'Triste'],
  ['skull', '💀', 'Épico'],
  ['angry', '😡', 'Molesto'],
];
const socialPlatforms = [
  ['x', 'X (Twitter)', 'https://x.com/'],
  ['youtube', 'YouTube', 'https://youtube.com/@'],
  ['discord', 'Discord', 'https://discord.gg/'],
  ['roblox', 'Roblox', 'https://www.roblox.com/'],
];
const socialIcons = {
  x: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M18.2 2.3h3.3l-7.2 8.3L22.8 22h-6.6l-5.2-6.8L5 22H1.7l7.7-8.8L1.3 2.3h6.8l4.7 6.2zm-1.2 17.7h1.8L7.1 4.2H5.2z"/></svg>',
  youtube: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M23 12s0-3.5-.5-5.2a3 3 0 0 0-2.1-2.1C18.6 4.2 12 4.2 12 4.2s-6.6 0-8.4.5a3 3 0 0 0-2.1 2.1C1 8.5 1 12 1 12s0 3.5.5 5.2a3 3 0 0 0 2.1 2.1c1.8.5 8.4.5 8.4.5s6.6 0 8.4-.5a3 3 0 0 0 2.1-2.1c.5-1.7.5-5.2.5-5.2ZM9.8 15.3V8.7l5.7 3.3Z"/></svg>',
  discord: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M19.3 5.3A16 16 0 0 0 15.3 4l-.5 1a14.8 14.8 0 0 0-5.6 0L8.7 4a16 16 0 0 0-4 1.3C2.2 9 1.5 12.7 1.8 16.3A16.3 16.3 0 0 0 6.8 19l1-1.7a10.5 10.5 0 0 1-1.6-.8l.4-.3a11.5 11.5 0 0 0 10.8 0l.4.3c-.5.3-1 .6-1.6.8l1 1.7a16.3 16.3 0 0 0 5-2.7c.4-4.2-.7-7.8-2.9-11ZM8.7 14.1c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Zm6.6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Z"/></svg>',
  roblox: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="m6.4 3.2 14.4 3.8-3.8 14.4-14.4-3.8Zm4.2 6.8-1 3.7 3.7 1 1-3.7Z"/></svg>',
};

const opened = new Set();
async function openCommunity(api, id, key) {
  if (adminPages.includes(key) || opened.has(id)) return api('club', { id });
  opened.add(id);
  try {
    const club = await api('club', { id, visit: true });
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
  post: 'Publicó en el foro',
  erasePost: 'Retiró una publicación',
  'seat:member': 'Aprobó un ingreso o cambió un rol',
  'seat:mod': 'Nombró a un moderador',
  'seat:remove': 'Retiró a un participante',
  'seat:banned': 'Bloquear participante',
  'clubPublisher:grant': 'Autorizó la publicación de experiencias',
  'clubPublisher:revoke': 'Retiró el permiso de publicar experiencias',
  clubImage: 'Actualizó una imagen',
  clubRank: 'Guardó un rol',
  removeClubRank: 'Eliminó un rol',
  assignRank: 'Asignó un rol',
  clubEvent: 'Creó un evento',
  cancelClubEvent: 'Canceló un evento',
  highlightPost: 'Actualizó los anuncios',
  clubPolicy: 'Modificó la configuración de la comunidad',
  clubLinks: 'Actualizó los enlaces sociales',
  clubCategory: 'Modificó las categorías del foro',
  'clubOwner:offer': 'Propuso un cambio de propietario',
  'clubOwner:cancel': 'Canceló el cambio de propietario',
  'clubOwner:accept': 'Aceptó la propiedad',
  'alliance:ask': 'Envió una solicitud de afiliación',
  'alliance:accept': 'Aceptó una afiliación',
  'alliance:remove': 'Retiró una afiliación o solicitud',
};

const adminPages = [
  'configurar',
  'acceso',
  'gestionar',
  'ingresos',
  'ventas',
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

const revenuePages = ['ingresos', 'ventas', 'fondos'];
const plain = (value) => String(value || '').trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/^@/, '');
const active = (condition) => (condition ? 'aria-current="page"' : '');
const count = (c, cap = false) => `${Number(c.members || 0).toLocaleString('es-MX')} ${c.members === 1 ? (cap ? 'Miembro' : 'miembro') : cap ? 'Miembros' : 'miembros'}`;
const imageUrl = (data) => `data:image/webp;base64,${data}`;

function detectPlatform(url) {
  const s = String(url || '').toLowerCase();
  if (s.includes('youtube.com/') || s.includes('youtu.be/')) return 'youtube';
  if (s.includes('discord.gg/') || s.includes('discord.com/')) return 'discord';
  if (s.includes('roblox.com/')) return 'roblox';
  return 'x';
}

function validSocialUrl(url) {
  return /^https:\/\/(?:(?:www\.)?(?:youtube\.com\/(?:@|channel\/)|x\.com\/)|discord\.gg\/)[a-zA-Z0-9_-]{2,70}$/.test(url) ||
    /^https:\/\/(?:www\.)?roblox\.com\/(?:[a-z]{2}\/)?(?:communities|groups|games|users)\/[a-zA-Z0-9_/-]{1,90}$/.test(url);
}

async function encodeImage(file, kind) {
  if (!file || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 4 * 1024 * 1024)
    return;
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = kind === 'icon' ? 192 : kind === 'post' ? 640 : 960;
  canvas.height = kind === 'icon' ? 192 : kind === 'post' ? 360 : 304;
  const ctx = canvas.getContext('2d');
  const { width: w, height: h } = canvas;
  const scale = Math.max(w / bitmap.width, h / bitmap.height);
  const bw = bitmap.width * scale, bh = bitmap.height * scale;
  ctx.fillStyle = '#1b1e2e';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, (w - bw) / 2, (h - bh) / 2, bw, bh);
  bitmap.close();
  for (const quality of [0.86, 0.73, 0.6, 0.46, 0.32]) {
    const result = canvas.toDataURL('image/webp', quality);
    if (result.startsWith('data:image/webp;base64,') && result.length < 81500) return result.split(',')[1];
  }
}

function localPolicy(clubId) {
  try {
    return JSON.parse(localStorage.getItem('rg.clubPrefs.' + clubId) || '{}') || {};
  } catch {
    return {};
  }
}

function saveLocalPolicy(clubId, patch) {
  try {
    const next = { ...localPolicy(clubId), ...patch };
    localStorage.setItem('rg.clubPrefs.' + clubId, JSON.stringify(next));
    return next;
  } catch {
    return patch;
  }
}

function localPostMedia(clubId) {
  try {
    return JSON.parse(localStorage.getItem('rg.clubPostMedia.' + clubId) || '{}') || {};
  } catch {
    return {};
  }
}

function saveLocalPostMedia(clubId, key, data) {
  try {
    const cur = localPostMedia(clubId);
    cur[key] = data;
    const entries = Object.entries(cur).slice(-24);
    localStorage.setItem('rg.clubPostMedia.' + clubId, JSON.stringify(Object.fromEntries(entries)));
  } catch {}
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
  const fundsMod = owner && detail && adminPages.includes(key) ? await import('./fondos.js?v=2') : null;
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
  const prefs = c ? localPolicy(c.id) : {};
  const showExperiences = c?.showGames !== undefined ? c.showGames !== false : prefs.showGames !== false;
  const showFundsPublic = c?.showFunds !== undefined ? !!c.showFunds : !!prefs.showFunds;
  const allowAffiliates = c?.allowAffiliates !== undefined ? c.allowAffiliates !== false : prefs.allowAffiliates !== false;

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
  let selectedCategory = categories[0]?.id || 'general';
  let roleId = 'owner';
  let wordPage = 1;

  // Atribución oficial en servidor para comunidades reservadas; selección manual en grupos de fans.
  const published = reserved && c.verified && Array.isArray(c.publishedGames) ? c.publishedGames : [];
  const featured = [...new Set(reserved ? published : [c?.game])]
    .map((id) => games.find((g) => g.id === id))
    .filter((g) => g && (!social.plays?.[g.id]?.mode || social.plays[g.id].mode === 'public'));
  const gameLink = (g) => `#juego/${g.gameId || g.id}`;
  const publicGames = (reserved || !!c?.game) && featured.length > 0 && showExperiences;
  const roleName = (id) => (id === 'owner' ? 'Propietario' : roles[id]);
  const roleFor = (p) => ranks.find((r) => r.id === p.rank)?.name || roleName(p.role);
  const roleColor = (p) => {
    const rank = ranks.find((r) => r.id === p.rank);
    if (rank) return colors[rank.color] || '#5edfb9';
    return p.role === 'owner' ? '#ffc961' : p.role === 'mod' ? '#b894ff' : '#5edfb9';
  };
  const roleTag = (p) => {
    const title = esc(roleFor(p) || 'Visitante');
    if (!p?.role) return `<span class="cg-rank">${title}</span>`;
    const sym = p.role === 'owner' ? 'star' : p.role === 'mod' ? 'settings' : 'group';
    return `<span class="cg-rank" style="--role-ink:${roleColor(p)}"><i class="cg-rank-ico">${icon(sym)}</i>${title}</span>`;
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
  const customForm = (op, body, submit = 'Guardar') =>
    `<form data-cform="${op}" class="form-ui">${body}<div class="cg-save"><button class="btn primary">${submit}</button></div></form>`;

  function sidebar() {
    const line = (g) => `<a class="cg-side-item" href="#comunidad/${g.clubId || g.id}" data-side-name="${esc(plain(g.name))}" ${active(g.id === c?.id)}>${badge(g)}
      <span><b>${label(g)}</b><small>${count(g)}${g.role === 'owner' ? ' · En posesión' : g.role === 'request' ? ' · Pendiente' : ''}</small></span></a>`;
    const principal = myGroups.find((g) => g.primary);
    return `<aside class="cg-side"><div class="cg-side-title"><a href="#comunidades/mias">Comunidades</a><a href="#comunidades/todas">Ver todas</a></div>
      <label class="cg-search">${icon('search')}<input type="search" aria-label="Buscar en mis comunidades" placeholder="Buscar mis comunidades" data-side-search></label>
      ${principal ? `<strong>Principal</strong>${line(principal)}` : ''}
      <strong>Mis comunidades</strong>
      ${
        myGroups.length
          ? myGroups.filter((g) => !g.primary).map(line).join('')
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
    const descVal = esc(group.about || '');
    return customForm(
      edit ? 'editClub' : 'newClub',
      (edit
        ? ''
        : field('name', 'Nombre de la comunidad', 40, 3) + '<p id="cg-name-error" role="alert" hidden></p>') +
        `<label class="cg-counted-field"><span>Descripción</span><textarea rows="4" name="about" maxlength="240" required minlength="2" data-char-count>${descVal}</textarea><small class="cg-counter">${(group.about || '').length} / 240</small></label>` +
        `<fieldset class="cg-choices"><legend>Emblema ${group.icon ? 'alternativo' : ''}</legend>${symbols.map((s, i) => `<label title="${symbolsEs[i]}"><input type="radio" name="emblem" value="${i}" aria-label="${symbolsEs[i]}" ${(group.emblem || 0) === i ? 'checked' : ''}>${icon(s)}</label>`).join('')}</fieldset>` +
        (edit ? '' : colorPicker(0)) +
        (group.reserved
          ? ''
          : `<label>Experiencia destacada<select name="game"><option value="">Ninguna</option>${games.map((g) => `<option value="${g.id}" ${g.id === group.game ? 'selected' : ''}>${esc(g.title)}</option>`).join('')}</select></label>`) +
        (edit ? '' : accessFields(group)),
      edit ? 'Guardar' : 'Crear comunidad',
    );
  }

  function accessFields(group) {
    return (
      checkbox('private', 'Aprobación manual · Se deben aceptar las solicitudes para unirse a la comunidad', group.private) +
      checkbox('restricted', 'Reservar la creación de publicaciones para el equipo y roles con permiso', group.restricted)
    );
  }

  function colorPicker(current) {
    return `<fieldset class="cg-choices cg-swatches"><legend>Color del rol</legend>${colors.map((s, i) => `<label title="${names[i]}"><input type="radio" name="color" value="${i}" aria-label="${names[i]}" ${current === i ? 'checked' : ''}><i style="background:${s}"></i></label>`).join('')}</fieldset>`;
  }

  function newPage() {
    return `<div class="cg-directory"><h1>Crear comunidad</h1>${
      me?.handle
        ? `<div class="cg-create">${infoForm()}<aside class="cg-live"><h2>Vista previa</h2><div data-preview-club></div><small>Después podrás subir un emblema y una foto de portada desde Configurar.</small></aside></div>`
        : editHelp()
    }</div>`;
  }

  function socialLinksList() {
    const all = [...(c.links || [])];
    const extraRoblox = Array.isArray(prefs.robloxLinks) ? prefs.robloxLinks : [];
    for (const r of extraRoblox) {
      if (r?.url && !all.some((x) => x.url === r.url)) all.push(r);
    }
    return all.slice(0, 3);
  }

  function socialPills(links) {
    if (!links.length) return '';
    return `<div class="cg-social-pills">${links.map((x) => {
      const kind = detectPlatform(x.url);
      return `<a class="cg-social-pill" rel="nofollow noopener noreferrer" target="_blank" href="${esc(x.url)}">${socialIcons[kind] || icon('external')}<span>${esc(x.name)}</span></a>`;
    }).join('')}</div>`;
  }

  function aboutModal() {
    const links = socialLinksList();
    return `<dialog class="cg-modal cg-about-modal" data-about-modal aria-labelledby="cg-about-title">
      <div class="cg-modal-head cg-about-head">
        <button class="square" type="button" data-close-about aria-label="Cerrar">${icon('close')}</button>
        <h2 id="cg-about-title">${label(c)}</h2>
      </div>
      <div class="cg-about-body">
        <section>
          <h3>Sobre el grupo</h3>
          <p class="cg-about-copy">${esc(c.about)}</p>
        </section>
        ${links.length ? `<section><h3>Enlaces de redes sociales</h3>${socialPills(links)}</section>` : ''}
        <section class="cg-about-facts">
          ${creator ? `<div><small>Propietario</small><a href="#perfil/${creator.userId || creator.id}">${markedName(creator.handle, creator)}</a></div>` : ''}
          <div><small>Ingreso</small><span>${c.private ? 'Requiere aprobación' : 'Abierto'}</span></div>
          ${c.clubId ? `<div><small>ID de comunidad</small><span>#${c.clubId}</span></div>` : ''}
        </section>
      </div>
    </dialog>`;
  }

  function header() {
    const more = `<details class="cg-menu"><summary aria-label="Opciones de la comunidad">•••</summary><div>
      ${manage ? `<a href="${path(owner ? 'configurar' : 'gestionar')}">Configurar comunidad</a>` : ''}
      ${inside ? action('primaryClub', c.primary ? 'Eliminar grupo principal' : 'Hacer grupo principal', '', c.primary ? '0' : '1') : ''}
      ${inside && !owner ? btn('leave', 'Salir de la comunidad', c.id) : ''}
      ${owner && !reserved ? `<a href="${path('propiedad')}">Cambiar propietario ↗</a>` : ''}
      ${owner ? `<a href="${path('pausa')}">${c.paused ? 'Reactivar' : 'Desactivar'} grupo ↗</a>` : ''}
      ${action('share', 'Copiar enlace')}
      ${!owner ? report('club', c.id) : c.clubId ? action('copyClub', 'Copiar ID · ' + c.clubId, c.clubId) : ''}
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
    const meSeat = members.find((p) => p.id === me?.id) || c;
    return `<div class="cg-cover ${c.cover ? '' : 'cg-no-cover'}" style="--tint:${colors[c.color]}">${c.cover ? `<img src="${imageUrl(esc(c.cover))}" alt="">` : ''}</div>
    <div class="cg-inner"><div class="cg-head">${badge(c)}<div class="cg-title"><h1>${label(c)}</h1>
    ${creator ? `<a href="#perfil/${creator.userId || creator.id}">De ${markedName(creator.handle, creator)}</a>` : `<small>${c.private ? 'Con aprobación' : 'Comunidad abierta'}</small>`}</div>${join}${more}</div>
    <div class="cg-pills">
      ${membersHidden ? `<span>${count(c, true)}</span>` : `<button type="button" data-members>${count(c, true)}</button>`}
      ${c.role ? roleTag(meSeat) : ''}
      ${friendsHere && !membersHidden ? `<button type="button" data-members="friends">${friendsHere} ${friendsHere === 1 ? 'amigo' : 'amigos'}</button>` : ''}
      ${showFundsPublic && Number.isSafeInteger(c.publicFunds) ? `<span class="cg-fund-pill">${icon('star')} ${c.publicFunds.toLocaleString('es-MX')}</span>` : ''}
    </div>
    <p class="cg-desc cg-desc-clamped">${esc(c.about)}</p>
    <button class="cg-more" type="button" data-caction="aboutModal">más</button>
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

  function localReactionsFor(postId) {
    try {
      return JSON.parse(localStorage.getItem('rg.postReact.' + c.id + '.' + postId) || '{}') || {};
    } catch {
      return {};
    }
  }

  function postImageFor(post) {
    if (post.image) return imageUrl(esc(post.image));
    const media = localPostMedia(c.id);
    const sig = (post.title || '') + '|' + String(post.body || '').slice(0, 40);
    return media[post.id] ? imageUrl(esc(media[post.id])) : media[sig] ? imageUrl(esc(media[sig])) : '';
  }

  function postCard(post) {
    const author = members.find((p) => p.id === post.person.id);
    const replies = c.posts.filter((r) => r.parent === post.id).reverse();
    const responses = !post.parent && (replies.length || c.canPost);
    const react = inside && !c.paused;
    const extraReacts = localReactionsFor(post.id);
    const mergedCounts = { ...(post.reactions || {}) };
    for (const [k, v] of Object.entries(extraReacts.counts || {})) {
      if (!mergedCounts[k] && v > 0) mergedCounts[k] = v;
    }
    const myReaction = post.reaction || extraReacts.mine || '';
    const imgSrc = !post.parent ? postImageFor(post) : '';

    const activeEmojis = emojiList.filter(([k]) => mergedCounts[k] > 0 || myReaction === k);
    const shownEmojis = activeEmojis.length ? activeEmojis : emojiList.slice(0, 3).filter(() => false);

    return `<article class="cg-post ${post.announcement ? 'cg-pinned' : ''}" data-post="${post.id}">
      <div class="cg-line">${person(post.person)}${author ? roleTag(author) : ''}<small>· ${when(post.stamp)}</small>
      <details class="cg-menu"><summary aria-label="Opciones de publicación">•••</summary><div>
      ${manage && !post.parent ? action('highlightPost', post.announcement ? 'Retirar de anuncios' : 'Destacar como anuncio', post.id, post.announcement ? '0' : '1') : ''}
      ${manage || post.person.id === me?.id ? btn('erasePost', 'Borrar publicación', post.id) : ''}${report('post', post.id)}</div></details></div>
      ${imgSrc ? `<div class="cg-post-media"><img loading="lazy" src="${imgSrc}" alt=""></div>` : ''}
      ${post.title ? `<h3>${esc(post.title)}</h3>` : ''}<p>${esc(post.body)}</p>
      <div class="cg-response">
        ${shownEmojis
          .map(
            ([k, symbol, text]) =>
              `<button type="button" data-caction="react" data-value="${k}" data-target="${post.id}" aria-pressed="${myReaction === k}" title="${text}" ${react ? '' : 'disabled'}>${symbol}${mergedCounts[k] ? ' ' + mergedCounts[k] : ''}</button>`,
          )
          .join('')}
        ${
          react
            ? `<details class="cg-emoji-menu">
                <summary aria-label="Añadir reacción" title="Reaccionar">😊+</summary>
                <div class="cg-emoji-popover" role="group" aria-label="Reacciones">
                  ${emojiList
                    .map(
                      ([k, symbol, text]) =>
                        `<button type="button" data-caction="react" data-value="${k}" data-target="${post.id}" aria-pressed="${myReaction === k}" title="${text}">${symbol}</button>`,
                    )
                    .join('')}
                </div>
              </details>`
            : ''
        }
        ${responses ? `<button type="button" class="cg-reply-toggle" data-caction="replies" aria-expanded="false">↩ ${c.canPost ? 'Responder' : 'Respuestas'}${replies.length ? ` (${replies.length})` : ''}</button>` : ''}
      </div>
      ${responses ? `<div class="cg-replies" hidden>${replies.map(postCard).join('')}${c.canPost ? customForm('forumPost', `<input type="hidden" name="target" value="${post.id}">` + field('body', 'Escribe una respuesta', 440, 1, '', true), 'Responder') : ''}</div>` : ''}
    </article>`;
  }

  function richComposer({ announcement = false, category = '' } = {}) {
    const catChoices = [
      ...(c.canAnnounce ? [['announcements', 'Anuncios']] : []),
      ['general', 'General'],
      ...categories.map((g) => [g.id, g.name]),
    ];
    const currentCat = announcement ? 'announcements' : category || selectedCategory || 'general';
    return `<form data-cform="richPost" class="form-ui cg-composer-card">
      <div class="cg-line">
        <h3>${announcement ? 'Crear anuncio' : 'Crear publicación'}</h3>
      </div>
      ${
        !announcement && catChoices.length > 1
          ? `<div class="cg-composer-cats"><small>Categorías</small><div class="cg-filters">
              ${catChoices
                .map(
                  ([id, name]) =>
                    `<button type="button" class="btn" data-pick-cat="${id}" aria-pressed="${id === currentCat}">${esc(name)}</button>`,
                )
                .join('')}
            </div></div>`
          : ''
      }
      <input type="hidden" name="chosenCategory" value="${esc(currentCat)}">
      <label class="cg-counted-field">
        <span>Título de la publicación</span>
        <input name="title" maxlength="70" placeholder="Título" ${announcement ? '' : 'required minlength="1"'} data-char-count>
        <small class="cg-counter">0 / 70</small>
      </label>
      <div class="cg-counted-field">
        <span>Publicar contenido</span>
        <div class="cg-editor-shell">
          <div class="cg-format-bar" role="toolbar" aria-label="Formato de texto">
            <button type="button" data-fmt="bold" title="Negrita"><b>B</b></button>
            <button type="button" data-fmt="italic" title="Cursiva"><i>I</i></button>
            <button type="button" data-fmt="list" title="Lista">• Lista</button>
            <button type="button" data-fmt="quote" title="Cita">❝</button>
            <label class="cg-attach-img" title="Adjuntar imagen">
              🖼 Imagen
              <input type="file" accept="image/png,image/jpeg,image/webp" data-post-image hidden>
            </label>
          </div>
          <textarea rows="4" name="body" maxlength="440" required minlength="1" placeholder="Escribe algo..." data-char-count></textarea>
          <div class="cg-post-preview" data-post-preview hidden></div>
        </div>
        <small class="cg-counter">0 / 440</small>
      </div>
      <div class="cg-save cg-composer-actions">
        <button type="submit" class="btn primary">Publicar</button>
        <button type="button" class="btn" data-caction="cancelCompose">Cancelar</button>
      </div>
    </form>`;
  }

  function posts(announcements = false) {
    const allowed = announcements ? c.canAnnounce : c.canPost;
    const list = announcements ? topics.filter((p) => p.announcement).slice(0, 3) : topics;
    return `<section class="cg-block"><div class="cg-line"><h2>${announcements ? 'Anuncios' : 'Publicaciones'}</h2>${allowed ? action('compose', announcements ? 'Crear' : 'Crear publicación', '', '', !announcements) : ''}</div>
      ${allowed ? `<div data-compose hidden>${richComposer({ announcement: announcements })}</div>` : ''}
      ${list.map(postCard).join('') || msg(announcements ? 'Aún no hay anuncios.' : 'Aún no hay publicaciones.')}
      ${announcements ? `<a class="cg-more-posts" href="${path('publicaciones')}">Ver más publicaciones ›</a>` : ''}</section>`;
  }

  function forumPage() {
    const choices = ['announcements', 'general', ...categories.map((g) => g.id)];
    const firstNonAd = topics.find((p) => !p.announcement);
    selectedCategory = firstNonAd ? categoryOf(firstNonAd) : categories[0]?.id || 'general';
    if (!choices.includes(selectedCategory)) selectedCategory = 'general';
    return `<section class="cg-block cg-forum"><div class="cg-filters cg-forum-bar">
      ${choices.map((id) => action('forum', esc(categoryName(id)), id)).join('')}
      <button type="button" class="cg-icon-btn" data-caction="toggleSearch" aria-label="Buscar publicaciones" title="Buscar">${icon('search')}</button>
      <button type="button" class="cg-icon-btn" data-caction="toggleOrder" aria-label="Ordenar publicaciones" title="Ordenar">${icon('filter')}</button></div>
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
    return `<div class="cg-line"><h2>${esc(categoryName(selectedCategory))}</h2>${allowed ? action('compose', ads ? 'Crear anuncio' : 'Crear publicación', '', '', true) : ''}</div>
      ${allowed ? `<div data-compose hidden>${richComposer({ announcement: ads, category: selectedCategory })}</div>` : ''}${c.slow ? `<small>Modo lento activo · una publicación o respuesta cada ${c.slow / 60} minutos</small>` : ''}
      ${list.map(postCard).join('') || msg(term ? 'Sin coincidencias.' : 'Escribe la primera publicación en esta categoría.')}`;
  }

  function events() {
    const upcoming = (c.events || []).filter((e) => e.stamp * 1000 > Date.now());
    return `<section class="cg-block"><div class="cg-line"><h2>Eventos</h2>${c.canEvents && upcoming.length ? action('compose', 'Crear evento', '', '', true) : ''}</div>
      ${c.canEvents ? `<div data-compose hidden>${customForm('clubEvent', field('title', 'Título del evento', 70, 3) + '<label>Fecha y hora local<input type="datetime-local" name="stamp" required></label>' + field('body', 'Descripción', 240, 0, '', true), 'Crear evento')}</div>` : ''}
      ${
        upcoming
          .map(
            (e) => `<article class="cg-post cg-pinned"><small>${when(e.stamp)}</small><h3>${esc(e.title)}</h3><p>${esc(e.body)}</p><div class="cg-line">${person(e.person)}
      ${manage || me?.id === e.person.id ? action('cancelClubEvent', 'Cancelar evento', e.id) : ''}</div></article>`,
          )
          .join('') ||
        `<div class="cg-event-empty">${icon('star')}<h3>No hay eventos programados.</h3>${c.canEvents ? action('compose', 'Crear evento', '', '', true) : ''}</div>`
      }</section>`;
  }

  function gallery(title, cards, empty, limit = 6, extraClass = '', footerPager = false) {
    const n = Math.ceil(cards.length / limit);
    const pager = n
      ? `<div class="cg-pager"><button type="button" data-step="-1" aria-label="Anterior" disabled>‹</button><span aria-live="polite">Página <b>1</b>${n > 1 ? ' / ' + n : ''}</span><button type="button" data-step="1" aria-label="Siguiente" ${n === 1 ? 'disabled' : ''}>›</button></div>`
      : '';
    return `<section class="cg-block cg-gallery ${extraClass}">
      <div class="cg-line"><h2>${title}</h2>${!footerPager ? pager : ''}</div>
      ${Array.from({ length: n }, (_, i) => `<div class="cg-grid" data-pg="${i + 1}" ${i ? 'hidden' : ''}>${cards.slice(i * limit, (i + 1) * limit).join('')}</div>`).join('') || msg(empty)}
      ${footerPager && n ? `<div class="cg-pager-foot">${pager}</div>` : ''}
    </section>`;
  }

  function experienceTile(g) {
    const st = social.stats?.[g.id] || { up: 0, down: 0 };
    const total = (st.up || 0) + (st.down || 0);
    const pct = total ? Math.round((100 * st.up) / total) + '%' : '—';
    const live = social.plays?.[g.id]?.live ?? 0;
    return `<a class="cg-exp-card" href="${gameLink(g)}">
      <span class="cg-exp-thumb">
        <img loading="lazy" src="${esc(g.icon || g.cover)}" alt="${esc(g.title)}">
      </span>
      <b>${esc(g.title)}</b>
      <small class="cg-exp-meta">
        <span title="${st.up || 0} votos positivos">${icon('up')}${pct}</span>
        <span title="Jugando ahora">${icon('user')}${Number(live).toLocaleString('es-MX')}</span>
      </small>
    </a>`;
  }

  function gameList() {
    if (!showExperiences) return '';
    if (!featured.length && !reserved) return '';
    return gallery(
      'Experiencias',
      featured.map(experienceTile),
      'Esta comunidad aún no tiene experiencias publicadas.',
      6,
      'cg-experiences',
    );
  }

  function shop() {
    const catalog = [...items, ...(social.creatorItems || [])];
    const gameIds = new Set(featured.map((g) => g.id));
    const allRewards = catalog.filter((i) => gameIds.has(i.game));
    const cards = allRewards.map((i) => {
      const g = featured.find((x) => x.id === i.game);
      const owned = me?.owned?.includes(i.sku);
      const priceLabel = owned
        ? 'En inventario'
        : i.price
          ? `${icon('star')} ${Number(i.price).toLocaleString('es-MX')}`
          : g
            ? `Premio · ${esc(g.title)}`
            : 'Premio del juego';
      return `<a class="cg-shop-item" href="#mercado/${encodeURIComponent(i.sku)}">
        <span class="cg-piece">${/^ugc[a-f0-9]{20}$/.test(i.sku) ? `<canvas data-piece-sku="${i.sku}" width="212" height="212"></canvas>` : character(equip(baseLook, i), false, i.slot)}</span>
        <b>${esc(i.name)}</b>
        <small>${priceLabel}</small>
      </a>`;
    });
    const banner = manage
      ? `<div class="cg-store-banner"><p>Las comunidades pueden ofrecer objetos, accesorios y pases vinculados a sus experiencias oficiales. Las ganancias en Stars se depositan en los fondos de la comunidad.</p><a href="${path('ventas')}">Ver ventas de la comunidad →</a></div>`
      : '';
    return `<section class="cg-block cg-store-wrap">
      <div class="cg-line"><h2>Tienda</h2><a class="cg-more-link" href="#mercado">Ver todo →</a></div>
      ${banner}
      ${
        cards.length
          ? gallery('', cards, 'No hay artículos asociados a esta comunidad.', 18, 'cg-store-gallery', true)
          : msg('Esta comunidad todavía no tiene objetos publicados en la tienda.')
      }
    </section>`;
  }

  function publisherButton(p) {
    return owner && typeof p.publishGranted === 'boolean'
      ? `<button type="button" class="cg-publisher" data-caction="clubPublisher" data-target="${p.id}"
          aria-pressed="${p.publishGranted}" aria-label="Permiso para que @${esc(p.handle)} publique juegos"
          ${c.paused && !p.publishGranted ? 'disabled' : ''}>
          Studio <b>${p.publishGranted ? 'Sí' : 'No'}</b></button>`
      : '';
  }

  function memberRoleControl(p) {
    if (p.role === 'owner' || p.id === me?.id || (!owner && p.role === 'mod')) return roleTag(p);
    if (!owner) return roleTag(p);
    const curVal = p.role === 'mod' ? '__mod__' : p.rank || '';
    return `<label class="cg-role-select-wrap" style="--role-ink:${roleColor(p)}">
      <i class="cg-rank-ico">${icon(p.role === 'mod' ? 'settings' : 'group')}</i>
      <select data-assign="${p.id}" data-prev-role="${p.role}" aria-label="Rol de ${esc(p.handle)}">
        <option value="__mod__" ${curVal === '__mod__' ? 'selected' : ''}>Moderador</option>
        ${ranks.map((r) => `<option value="${r.id}" ${r.id === curVal ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}
        <option value="" ${curVal === '' ? 'selected' : ''}>Miembro</option>
      </select>
    </label>`;
  }

  function actions(p) {
    if (p.role === 'owner' || p.id === me?.id || (!owner && p.role === 'mod')) return '';
    const seat = (role, title) => btn('seat', title, p.id, role);
    if (p.role === 'request') return seat('member', 'Aceptar') + seat('remove', 'Rechazar');
    if (p.role === 'banned') return seat('remove', 'Desbloquear');
    return (
      memberRoleControl(p) +
      publisherButton(p) +
      `<details class="cg-menu"><summary aria-label="Administrar a ${esc(p.handle)}">⋮</summary><div>${owner ? (p.role === 'mod' ? seat('member', 'Quitar moderación') : seat('mod', 'Nombrar moderador')) : ''}${seat('remove', 'Expulsar') + seat('banned', 'Bloquear')}</div></details>`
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
          : `<h2>Miembros (${Number(c.members || 0).toLocaleString('es-MX')})</h2>`
      }
      <div class="cg-tools"><label class="cg-search">${icon('search')}<input data-filter-player type="search" placeholder="Buscar miembro" aria-label="Buscar miembros por nombre o ID"></label>
      ${!group ? `<select data-filter-role aria-label="Filtrar roles"><option value="">Todos los roles (${members.length})</option>${publishSettings ? `<option value="publishers">Permiso Studio (${members.filter((p) => p.publishGranted).length})</option>` : ''}${friendsHere ? `<option value="friends">Mis amigos (${friendsHere})</option>` : ''}${rankKeys.map((k) => `<option value="${k}">${roleName(k)} (${countRole(k)})</option>`).join('')}${ranks.map((r) => `<option value="${r.id}">${esc(r.name)} (${countRole(r.id)})</option>`).join('')}</select>` : ''}
      ${isAdmin && group === 'request' && list.length ? `<div class="cg-req-bulk">${list.slice(0, 1).map(() => `<small>${list.length} pendientes</small>`).join('')}</div>` : ''}</div>
      ${publishSettings && members.length < c.members ? `<details class="cg-publish-all">
        <summary>Buscar permisos de ROME Studio en toda la comunidad</summary>
        <form data-cform="allPublishers" class="form-ui">
          <label>Nombre o ID público<input name="query" type="search" maxlength="26"></label>
          ${checkbox('granted', 'Solo quienes tengan permiso de publicar experiencias', false)}
          <button class="btn" type="submit">Buscar</button>
        </form>
        <div data-publish-results aria-live="polite"></div>
        <button class="btn" type="button" data-caction="nextPublishers" hidden>Ver más miembros</button>
      </details>` : ''}
      <div class="cg-member-rows">${list.map((p) => `<div class="cg-user" data-player="${esc(plain(p.handle))}" data-user-id="${p.userId || ''}" ${Number.isSafeInteger(p.userId) ? `style="--cg-public-id:'ID ${p.userId}'"` : ''} data-friend="${p.friendAction === 'friend'}" data-role="${p.rank || p.role}">${person(p)}${isAdmin && !group && owner && p.role !== 'owner' && p.id !== me?.id ? '' : roleTag(p)}${isAdmin ? actions(p) : contact(p)}</div>`).join('')}
      <p data-none ${list.length ? 'hidden' : ''}>${group === 'request' ? 'No hay solicitudes para unirse.' : group === 'banned' ? 'No hay usuarios bloqueados.' : 'Sin miembros en esta lista.'}</p></div></section>`;
  }

  function allyRow(g, controls = '') {
    return `<div class="cg-user"><a class="cg-ally" href="#comunidad/${g.clubId || g.id}">${badge(g)}<span><b>${label(g)}</b><small>${count(g)}</small></span></a>${controls}</div>`;
  }

  function affiliations(edit = false) {
    const all = c.allies || [];
    const partners = (rival) => all.filter((g) => g.status === 'active' && !!g.rival === rival);
    const card = (g) => `<a href="#comunidad/${g.clubId || g.id}">${badge(g)}<b>${label(g)}</b><small>${count(g)}</small></a>`;
    const empty = (rival) => (rival ? 'Esta comunidad no tiene enemigos.' : 'Esta comunidad no tiene aliados.');
    if (!edit)
      return `<div class="cg-partners">${[false, true]
        .map((rival) => gallery(rival ? 'Enemigos' : 'Aliados', partners(rival).map(card), empty(rival)))
        .join('')}</div>`;
    const requests = (state, title, emptyMsg) =>
      `<section class="cg-block"><h2>${title}</h2>${
        all
          .filter((g) => g.status === state)
          .map((g) =>
            allyRow(
              g,
              `<small>${g.rival ? 'Enemistad' : 'Alianza'}</small>` +
                (state === 'received' ? action('alliance', 'Aceptar', g.id, 'accept', true) : '') +
                action('alliance', state === 'sent' ? 'Cancelar solicitud' : 'Rechazar', g.id, 'remove'),
            ),
          )
          .join('') || msg(emptyMsg)
      }</section>`;
    const panelBtn = (id, title) =>
      `<button type="button" data-caction="affTab" data-target="${id}" ${active(id === 'allies')}>${title}</button>`;
    const manageGrid = (rival) =>
      gallery(
        rival ? 'Enemigos' : 'Aliados',
        partners(rival).map(
          (g) =>
            `<article>${card(g)}<details class="cg-menu"><summary aria-label="Opciones para ${esc(g.name)}">•••</summary><div>${action('alliance', rival ? 'Retirar enemistad' : 'Retirar alianza', g.id, 'remove')}</div></details></article>`,
        ),
        empty(rival),
        12,
      );
    return `<section class="cg-partners"><div class="cg-tabs">${panelBtn('allies', 'Aliados')}${panelBtn('rivals', 'Enemigos')}${panelBtn('requests', `Solicitudes (${all.filter((g) => g.status === 'received').length})`)}</div>
      <div class="cg-block"><div class="cg-line"><h2>Afiliados</h2>${allowAffiliates ? action('compose', 'Enviar solicitud', '', '', true) : '<small>Solicitudes desactivadas en Configuración</small>'}</div>
      <div data-compose hidden><p>Las alianzas y enemistades se muestran cuando ambos propietarios aceptan la relación.</p>
      <form class="cg-search" data-cform="affiliates">${icon('search')}<input type="search" name="query" required maxlength="40" placeholder="Buscar comunidad por nombre o ID" aria-label="Nombre o ID de la comunidad"><button>Buscar</button></form>
      <div data-ally-results></div></div></div>
      <div data-aff="allies">${manageGrid(false)}</div><div data-aff="rivals" hidden>${manageGrid(true)}</div>
      <div data-aff="requests" hidden>${requests('received', 'Solicitudes recibidas', 'No hay solicitudes pendientes.')}${requests('sent', 'Solicitudes enviadas', 'No hay solicitudes enviadas.')}</div></section>`;
  }

  function topCommunityPosts() {
    const score = (p) => Object.values(p.reactions || {}).reduce((a, b) => a + b, 0);
    const list = topics
      .filter((p) => !p.announcement)
      .slice()
      .sort((a, b) => score(b) - score(a) || b.stamp - a.stamp)
      .slice(0, 3);
    return `<section class="cg-block"><div class="cg-line"><h2>Principales publicaciones comunitarias</h2><a class="cg-more-link" href="${path('publicaciones')}">Ver todo →</a></div>${
      list.map(postCard).join('') || msg('Todavía no hay publicaciones comunitarias.')
    }</section>`;
  }

  function publicPage() {
    const section = privateWall
      ? publicGames && key === 'tienda'
        ? shop()
        : (publicGames ? gameList() : '') +
          `<section class="cg-gate">${icon('group')}<h2>${c.role === 'request' ? 'Solicitud enviada' : c.paused ? 'Ingreso en pausa' : 'Aprobación manual'}</h2><p>${c.role === 'request' ? 'El equipo revisará tu solicitud para entrar.' : c.paused ? 'El equipo ha pausado las solicitudes temporalmente.' : me?.handle ? 'Solicita unirte para participar en los foros y eventos de esta comunidad.' : 'Inicia sesión y elige un nombre público para solicitar acceso.'}</p><small>Solo los miembros pueden ver publicaciones, eventos y participantes.</small></section>`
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
                  ? msg('Solo los miembros pueden consultar la lista de participantes.')
                  : directoryMembers()
                : posts(true) + gameList() + topCommunityPosts();
    return (
      header() +
      section +
      aboutModal() +
      `</div>${membersHidden ? '' : `<dialog class="cg-modal cg-members-modal" data-members-modal aria-label="Miembros"><button class="square" type="button" data-close aria-label="Cerrar">${icon('close')}</button>${directoryMembers()}</dialog>`}`
    );
  }

  function imageField(kind, title) {
    const hint = kind === 'icon'
      ? 'PNG, JPG o WebP · Cuadrada recomendada (512×512)'
      : 'La foto de portada debe usar formato panorámico (720×228 o 1440×456)';
    return `<section class="cg-block cg-media-card"><h2>${title}</h2>
      <small class="cg-subcopy">${hint}</small>
      <label class="cg-drop ${kind === 'cover' ? 'cg-drop-wide' : ''}" data-drop="${kind}">
        <div data-caption="${title}">${c[kind] ? `<img src="${imageUrl(esc(c[kind]))}" alt="${title}">` : kind === 'icon' ? badge(c) : icon('group')}</div>
        <div>Arrastrar una imagen aquí<small>- o -</small><span class="cg-upload-choice">Selecciona una imagen en tu equipo<input type="file" aria-label="Selecciona una imagen para ${title}" accept="image/png,image/jpeg,image/webp" data-image="${kind}"></span></div>
      </label>
      <div class="cg-save"><button class="btn primary" type="button" data-caction="upload" data-target="${kind}" disabled>Guardar</button>${c[kind] ? action('clear', 'Eliminar', kind) : ''}</div></section>`;
  }

  function infoAdminSection() {
    return (
      imageField('icon', 'Emblema') +
      imageField('cover', 'Foto de portada') +
      `<section class="cg-block cg-info-card"><h2>Descripción</h2>${infoForm(c)}</section>` +
      `<section class="cg-block cg-info-card">
        <h2>Información</h2>
        <div class="cg-meta-row">
          <div><small>Propietario</small><b>${creator ? markedName(creator.handle, creator) : '—'}</b></div>
          <div class="cg-meta-actions">
            ${!reserved ? `<a class="btn" href="${path('propiedad')}">Cambiar propietario ↗</a>` : ''}
            <a class="btn cg-danger-outline" href="${path('pausa')}">${c.paused ? 'Reactivar grupo' : 'Desactivar grupo ↗'}</a>
          </div>
        </div>
        <div class="cg-meta-row">
          <div><small>Nombre</small><div class="cg-locked-input"><span>${esc(c.name)}</span>${icon('lock')}</div></div>
        </div>
        ${c.clubId ? `<div class="cg-meta-row"><div><small>ID de la comunidad</small><b>#${c.clubId}</b></div>${action('copyClub', 'Copiar ID', String(c.clubId))}</div>` : ''}
        ${reserved ? reservation : ''}
      </section>`
    );
  }

  function levelAdminSection() {
    const hasSocial = c.members >= 1;
    const hasPro = c.verified || (featured.length > 0 && c.members >= 2);
    const tier = hasPro ? 2 : hasSocial ? 1 : 0;
    const checkMark = (ok) => `<span class="cg-tier-mark ${ok ? 'ok' : ''}">${ok ? '✓' : '—'}</span>`;
    return `<section class="cg-block">
      <h2>Nivel de la comunidad</h2>
      <p class="cg-subcopy">Cumple los requisitos que se indican a continuación y amplía las capacidades de tu comunidad.</p>
      <div class="cg-tier-grid">
        <div class="cg-tier-labels">
          <strong>Capacidades</strong>
          <span>Anuncios, eventos y muro</span>
          <span>Foros por categorías</span>
          <span>Experiencias y tienda en Stars</span>
          <strong>Requisitos</strong>
          <span>Estado de la cuenta al día</span>
          <span>Perfil público verificado</span>
          <span>Moderación y roles activos</span>
          <span>Experiencia publicada o marca oficial</span>
        </div>
        ${[
          ['Básica', 'Comparte actualizaciones e información con tus miembros', ['Todos los miembros', '—', '—'], [true, false, false, false]],
          ['Social', 'Dale a tus seguidores foros por categoría y reacciones', ['Todos los miembros', 'Habilitado', 'Habilitado'], [true, true, true, false]],
          ['Profesional', 'Funciones completas de Studio, fondos en Stars y analítica', ['Todos los miembros', 'Permisos por rol', 'Fondos y reparto'], [true, true, true, hasPro]],
        ]
          .map(
            ([name, desc, caps, reqs], idx) => `<article class="cg-tier-col ${idx === tier ? 'is-current' : ''}">
              ${idx === tier ? '<em class="cg-tier-badge">Actual</em>' : ''}
              <header><h3>${name}</h3><small>${desc}</small></header>
              <div class="cg-tier-spacer"></div>
              <span>${caps[0]}</span>
              <span>${caps[1]}</span>
              <span>${caps[2]}</span>
              <div class="cg-tier-spacer"></div>
              ${reqs.map(checkMark).join('')}
            </article>`,
          )
          .join('')}
      </div>
    </section>`;
  }

  function settingsAdminSection() {
    return `<section class="cg-block cg-config-sections">
      <h2>Requisitos para unirse</h2>
      ${customForm(
        'access',
        `<div class="cg-switch-card">${checkbox('private', '<span><b>Aprobación manual</b><small>Se deben aceptar las solicitudes de los usuarios para que se unan a la comunidad.</small></span>', c.private)}</div>
         <div class="cg-switch-card">${checkbox('restricted', '<span><b>Publicación moderada por roles</b><small>Solo el propietario, los moderadores y los roles con permiso pueden publicar temas nuevos.</small></span>', c.restricted)}</div>`,
        'Guardar requisitos',
      )}
      <h2>Perfil de la comunidad</h2>
      <form data-cform="profilePrefs" class="form-ui">
        <div class="cg-switch-card">${checkbox('showFunds', '<span><b>Fondos de la comunidad visibles para el público</b><small>Muestra la píldora de Stars de la comunidad en la cabecera pública.</small></span>', showFundsPublic)}</div>
        <div class="cg-switch-card">${checkbox('showGames', '<span><b>Las experiencias de la comunidad son visibles en la página de Inicio de la misma</b><small>Muestra la fila de Experiencias en la pestaña Inicio.</small></span>', showExperiences)}</div>
        <div class="cg-switch-card">${checkbox('showMembers', '<span><b>Lista de miembros de la comunidad visible al público</b><small>Permite a los visitantes abrir el directorio de miembros.</small></span>', !c.hidden)}</div>
        <h2>Afiliados</h2>
        <div class="cg-switch-card">${checkbox('allowAffiliates', '<span><b>Permitir solicitudes de aliados y enemigos</b><small>Habilita el envío de nuevas solicitudes desde la sección Afiliados.</small></span>', allowAffiliates)}</div>
        <div class="cg-save"><button class="btn primary">Guardar configuración</button></div>
      </form>
      <div class="cg-line cg-danger-zone">
        <div><b>Administración avanzada</b><small>Transferencia de titularidad y estado de actividad del grupo.</small></div>
        <div class="cg-meta-actions">
          ${!reserved ? `<a class="btn" href="${path('propiedad')}">Cambiar propietario ›</a>` : ''}
          <a class="btn cg-danger-outline" href="${path('pausa')}">${c.paused ? 'Reactivar' : 'Desactivar'} comunidad ›</a>
        </div>
      </div>
    </section>`;
  }

  function socialLinksAdminSection() {
    const currentLinks = socialLinksList();
    return `<section class="cg-block">
      <h2>Enlaces sociales</h2>
      <p class="cg-subcopy">Puedes añadir hasta 3 enlaces sociales. Se admiten perfiles de X, canales de YouTube, servidores de Discord y páginas de Roblox.</p>
      <form data-cform="links" class="form-ui cg-social-editor">
        ${Array.from({ length: 3 }, (_, i) => {
          const item = currentLinks[i] || { url: '', name: '' };
          const platform = item.url ? detectPlatform(item.url) : socialPlatforms[i]?.[0] || 'x';
          return `<article class="cg-social-slot" data-link-slot="${i}">
            <input name="url${i}" type="url" maxlength="130" placeholder="${socialPlatforms.find((p) => p[0] === platform)?.[2] || 'https://'}" value="${esc(item.url)}" aria-label="URL del enlace ${i + 1}" data-social-url="${i}">
            <div class="cg-social-row2">
              <select data-social-platform="${i}" aria-label="Plataforma ${i + 1}">
                ${socialPlatforms.map(([id, labelText]) => `<option value="${id}" ${id === platform ? 'selected' : ''}>${labelText}</option>`).join('')}
              </select>
              <div class="cg-counted-field">
                <input name="name${i}" maxlength="35" placeholder="Título del enlace (ej. Noticias, Comunidad)" value="${esc(item.name)}" aria-label="Título del enlace ${i + 1}" data-char-count>
                <small class="cg-counter">${(item.name || '').length} / 35</small>
              </div>
            </div>
            <div class="cg-save">
              <button type="submit" class="btn primary">Guardar</button>
              <button type="button" class="btn" data-clear-link="${i}">Eliminar enlace</button>
            </div>
          </article>`;
        }).join('')}
      </form>
    </section>`;
  }

  function permissionsPanel(r) {
    return (
      customForm(
        'clubRank',
        `<input type="hidden" name="rank" value="${r.id || ''}">` +
          `<label class="cg-counted-field"><span>Nombre</span><input name="name" maxlength="22" required minlength="2" value="${esc(r.name || '')}" data-char-count><small class="cg-counter">${(r.name || '').length} / 22</small></label>` +
          colorPicker(r.color || 0) +
          (r.id
            ? ''
            : `<h3>Permisos iniciales</h3>` +
              checkbox('publish', 'Escribir publicaciones y respuestas en el foro', !!r.publish) +
              checkbox('announce', 'Publicar anuncios destacados en Inicio', !!r.announce) +
              checkbox('events', 'Crear y organizar eventos de la comunidad', !!r.events)),
        r.id ? 'Guardar configuración' : 'Crear rol',
      ) + (r.id ? `<div class="cg-role-danger">${action('removeClubRank', 'Eliminar rol', r.id)}</div>` : '')
    );
  }

  function roleSettings() {
    const fixed = (id) =>
      action(
        'rank',
        `<span class="cg-role-symbol cg-${id}">${icon(id === 'owner' ? 'star' : id === 'mod' ? 'settings' : 'group')}</span><span>${roleName(id)}</span>`,
        id,
      );
    return `<section class="cg-roles" aria-label="Roles y permisos">
      <div class="cg-role-sidebar">
        ${fixed('owner')}
        ${fixed('mod')}
        ${ranks.map((r) => action('rank', `<span class="cg-role-symbol" style="color:${colors[r.color]}">${icon('group')}</span><span>${esc(r.name)}</span>`, r.id)).join('')}
        ${fixed('member')}
        ${ranks.length < 12 ? action('rank', 'Crear rol', 'new') : '<small>Máximo de 12 roles alcanzado.</small>'}
      </div>
      <div data-rank-body></div>
      <dialog class="cg-modal cg-assign-modal" data-assign-modal aria-label="Agregar miembros al rol">
        <div class="cg-modal-head">
          <h3 data-assign-title>Agregar miembros</h3>
          <button type="button" class="square" data-close-assign aria-label="Cerrar">${icon('close')}</button>
        </div>
        <label class="cg-search">${icon('search')}<input type="search" data-assign-search placeholder="Buscar miembro de la comunidad"></label>
        <div class="cg-member-rows" data-assign-list></div>
      </dialog>
    </section>`;
  }

  function fillRank(id, panel = 'permissions') {
    const r = ranks.find((x) => x.id === id);
    if (id === 'new') return `<div class="cg-role-create"><h3>Crear nuevo rol</h3>${permissionsPanel({ publish: !c.restricted })}</div>`;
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
        ([tabKey, title]) =>
          `<button type="button" data-caction="roleTab" data-target="${tabKey}" ${active(tabKey === panel)}>${title}</button>`,
      )
      .join('')}</div>`;
    if (panel === 'members') {
      const canAdd = owner && (id === 'mod' || !!r);
      return (
        controls +
        `<div class="cg-tools" data-role-members-box>
          <label class="cg-search">${icon('search')}<input type="search" data-role-member-filter placeholder="Buscar miembros"></label>
          ${canAdd ? `<button type="button" class="btn primary" data-caction="openAssignModal" data-target="${id}">Agregar miembros</button>` : ''}
        </div>` +
        `<div class="cg-member-rows" data-role-rows>${
          rows.map((p) => `<div class="cg-user" data-role-person="${esc(plain(p.handle))}">${person(p)}${actions(p)}</div>`).join('') ||
          msg('Ningún miembro tiene este rol todavía.')
        }</div>`
      );
    }
    if (panel === 'settings') {
      return (
        controls +
        (fixed
          ? `<div class="cg-info-banner">${icon('lock')}<span><b>${roleName(id)}</b> es un rol base del sistema. Su color e insignia son fijos.</span></div>`
          : customForm(
              'clubRank',
              `<input type="hidden" name="rank" value="${r.id}">` +
                `<input type="hidden" name="publish" value="${r.publish ? '1' : ''}">` +
                `<input type="hidden" name="announce" value="${r.announce ? '1' : ''}">` +
                `<input type="hidden" name="events" value="${r.events ? '1' : ''}">` +
                `<label class="cg-counted-field"><span>Nombre</span><input name="name" maxlength="22" required minlength="2" value="${esc(r.name)}" data-char-count><small class="cg-counter">${r.name.length} / 22</small></label>` +
                colorPicker(r.color || 0),
              'Guardar configuración',
            ) + `<div class="cg-role-danger">${action('removeClubRank', 'Eliminar rol', r.id)}</div>`)
      );
    }
    const read = (labelText, on, hint = '') =>
      `<label class="check"><input type="checkbox" disabled ${on ? 'checked' : ''}><span>${labelText}${hint ? `<small>${hint}</small>` : ''}</span></label>`;
    const rights =
      read('Administrar roles y jerarquía', highest, 'Crear, editar colores y asignar roles personalizados.') +
      read('Nombrar o retirar moderadores', highest) +
      read('Aceptar o rechazar solicitudes para unirse', elevated) +
      read('Expulsar y bloquear miembros', elevated, 'Solo el propietario puede actuar sobre moderadores.') +
      read('Configurar perfil, imágenes y enlaces sociales', highest) +
      read('Consultar registro de auditoría y datos analíticos', elevated) +
      read('Administrar aliados y enemigos', highest);
    const paused = c.paused
      ? '<p class="cg-reservation">La pausa impide publicar y crear eventos. Los permisos guardados se aplicarán al reactivar la comunidad.</p>'
      : '';
    const perms = fixed
      ? `<section class="form-ui">${read('Publicar y responder en categorías del foro', elevated || !c.restricted)}${read('Crear anuncios en la página de Inicio', elevated)}${read('Crear y organizar eventos', elevated)}</section>`
      : customForm(
          'setRights',
          `<input type="hidden" name="rank" value="${id}">${checkbox('publish', '<span>Publicar y responder en categorías del foro<small>Permite crear publicaciones y comentarios.</small></span>', r.publish)}${checkbox('announce', '<span>Crear anuncios en la página de Inicio<small>Publica avisos destacados con imagen o texto.</small></span>', r.announce)}${checkbox('events', '<span>Crear y organizar eventos<small>Programa actividades visibles en Eventos.</small></span>', r.events)}`,
          'Guardar permisos',
        );
    const section = (part, title) =>
      `<button type="button" data-caction="rights" data-target="${part}" aria-pressed="${part === (fixed ? 'general' : 'publish')}">${title}</button>`;
    return (
      controls +
      `<div class="cg-rights-tabs">${section('general', 'General')}${section('publish', 'Foros y eventos')}${section('create', 'Experiencias y fondos')}</div>
       <div data-rights="general" ${fixed ? '' : 'hidden'}><section class="form-ui">${rights}</section></div>
       <div data-rights="publish" ${fixed ? 'hidden' : ''}>${paused}${perms}</div>
       <div data-rights="create" hidden><section class="form-ui">${read('Administrar categorías de foros', highest)}${read('Ver ganancias y enviar pagos en Stars', highest)}${read('Destacar publicaciones como anuncios', elevated)}${read('Moderar publicaciones y cancelar eventos ajenos', elevated)}</section>
       <p class="cg-subcopy">El permiso individual para publicar experiencias desde ROME Studio se asigna por miembro en <a href="${path('gestionar')}">Miembros</a>.</p></div>
       ${r ? `<div class="cg-role-ref"><small>ID del rol · ${r.id}</small>${action('copyRank', 'Copiar ID', r.id)}</div>` : ''}`
    );
  }

  function ownerSettings() {
    const target = members.find((p) => p.id === c.successor);
    const candidates = members.filter((p) => p.id !== me.id);
    return `<h2>Cambiar propietario</h2><p>Selecciona un miembro de confianza. Tendrá siete días para aceptar. Al aceptar, recibirá el control de la comunidad y tú pasarás a moderador. La comunidad perderá su verificación hasta una nueva revisión.</p>
      ${c.successor ? `<div class="cg-user">${target ? person(target) : 'Oferta pendiente'}${action('clubOwner', 'Cancelar oferta', '', 'cancel')}</div>` : candidates.length ? customForm('transfer', `<label>Nuevo propietario<select name="target" required><option value="">Selecciona un miembro</option>${candidates.map((p) => `<option value="${p.id}">@${esc(p.handle)}${p.userId ? ' · ID ' + p.userId : ''}</option>`).join('')}</select></label>`, 'Proponer cambio') : msg('No hay otros miembros disponibles.')}`;
  }

  function moderation() {
    const slowDescriptions = [
      [0, 'Desactivado', 'Sin límite adicional de espera entre publicaciones de la comunidad.'],
      [120, 'Lento', '1 publicación o respuesta cada 2 minutos por participante.'],
      [300, 'Más lento', '1 publicación o respuesta cada 5 minutos por participante.'],
      [600, 'Lo más lento', '1 publicación o respuesta cada 10 minutos por participante.'],
    ];
    return `<section class="cg-block">
      <h2>Configuración de actividad</h2>
      ${
        owner
          ? `<form data-cform="slowMode" class="form-ui">
              <fieldset class="cg-options cg-slow-options">
                <legend>Modo lento</legend>
                <p class="cg-subcopy">Los miembros tendrán restricciones de frecuencia al enviar publicaciones y respuestas en los foros de la comunidad.</p>
                ${slowDescriptions
                  .map(
                    ([s, title, hint]) =>
                      `<label class="cg-radio-row"><input type="radio" name="slow" value="${s}" ${(c.slow || 0) === s ? 'checked' : ''}><span><b>${title}</b><small>${hint}</small></span></label>`,
                  )
                  .join('')}
              </fieldset>
              <div class="cg-save"><button class="btn primary">Guardar modo lento</button></div>
            </form>
            <section class="cg-words-panel" data-words-panel>
              <h2>Palabras bloqueadas</h2>
              <p class="cg-subcopy">Las publicaciones y respuestas que contengan palabras o frases de esta lista se bloquearán automáticamente. Usa <code>*</code> al principio o al final para coincidencias parciales. Separa varias con comas (máx. 50).</p>
              <form data-cform="addBlockedWord" class="form-ui cg-word-add">
                <label class="cg-counted-field">
                  <span>Añadir palabra o frase</span>
                  <input name="newWord" maxlength="160" placeholder="Ingresa una palabra o varias separadas por comas" data-char-count>
                  <small class="cg-counter">0 / 160</small>
                </label>
                <div class="cg-save"><button type="submit" class="btn primary">Añadir</button></div>
              </form>
              <div class="cg-line cg-words-head">
                <b data-words-title>Lista activa (${(c.words || []).length})</b>
                <div class="cg-pager" data-words-pager ${(c.words || []).length > 8 ? '' : 'hidden'}>
                  <button type="button" data-word-step="-1" aria-label="Anterior">‹</button>
                  <span data-word-page>1 / 1</span>
                  <button type="button" data-word-step="1" aria-label="Siguiente">›</button>
                </div>
              </div>
              <div class="cg-words-list" data-words-list></div>
            </section>`
          : `<p>Modo lento ${c.slow ? 'activo cada ' + c.slow / 60 + ' minutos' : 'desactivado'}.</p>`
      }
    </section>`;
  }

  function audit() {
    const logs = c.audit || [];
    return `<div class="cg-line"><h2>Registro de auditoría</h2><div class="cg-tools"><label class="cg-search">${icon('search')}<input type="search" data-filter-log placeholder="Buscar usuario" aria-label="Buscar usuario"></label>
    <select data-log-kind aria-label="Filtrar por acción"><option value="">Filtrar por acción</option>${Array.from(new Set(logs.map((l) => l.action)), (k) => `<option value="${esc(k)}">${logLabels[k] || 'Otros cambios'}</option>`).join('')}</select></div></div>
    <section class="cg-audit-table"><div class="cg-log cg-log-head"><b>Fecha</b><b>Usuario</b><b>Descripción</b></div>${logs.map((e) => `<div class="cg-log" data-log="${esc(e.action)}" data-name="${esc(plain(e.person.handle))}"><small>${when(e.stamp)}</small>${person(e.person)}<span>${logLabels[e.action] || 'Cambió la comunidad'}</span></div>`).join('')}<p class="cg-empty" data-no-logs ${logs.length ? 'hidden' : ''}>Sin actividad registrada.</p></section>`;
  }

  function forumsAdminSection() {
    return `<section class="cg-block">
      <div class="cg-line">
        <h2>Categorías</h2>
        ${categories.length < 12 ? action('compose', 'Añadir categoría', '', '', true) : '<small>Máximo de 12 categorías</small>'}
      </div>
      <div data-compose hidden>${customForm('clubCategory', field('name', 'Nombre de la categoría (ej. Global Chat, Ayuda)', 32, 2), 'Añadir categoría')}</div>
      <details class="cg-cat">
        <summary><span><b>General</b> <small>· Categoría predeterminada</small></span></summary>
        <p class="cg-subcopy">Todas las comunidades incluyen <b>Anuncios</b> y <b>General</b>. Los permisos de publicación configurados en Roles se aplican automáticamente.</p>
      </details>
      ${
        categories
          .map(
            (g) => `<details class="cg-cat">
              <summary><span><b>${esc(g.name)}</b></span></summary>
              ${customForm('clubCategory', `<input type="hidden" name="target" value="${g.id}">` + field('name', 'Nombre de la categoría', 32, 2, esc(g.name)), 'Guardar nombre')}
              <div class="cg-cat-perms">
                <b>Permisos de categoría del foro</b>
                <small>Respeta los roles con permiso de publicación en el foro${c.restricted ? ' (actualmente restringido a equipo y roles autorizados)' : ' (abierto a miembros)'}.</small>
              </div>
              <div class="cg-line">
                <small>Si eliminas esta categoría, sus publicaciones pasarán a General.</small>
                ${action('removeCategory', 'Eliminar categoría', g.id)}
              </div>
            </details>`,
          )
          .join('')
      }
    </section>`;
  }

  function visitChart() {
    if (!manage || !Number.isSafeInteger(c.visits30) || !Number.isSafeInteger(c.visitsToday)) return '';
    const peak = Math.max(1, ...visitSeries);
    return `<section class="cg-visits"><div class="cg-line"><h3>Aperturas diarias (30 días)</h3>${visitSeries.length ? action('visitCsv', 'Descargar CSV diario') : ''}</div>
      <div class="cg-readings"><div>Últimos 30 días<strong>${c.visits30.toLocaleString('es-MX')}</strong></div><div>Hoy · UTC<strong>${c.visitsToday.toLocaleString('es-MX')}</strong></div></div>
      ${
        visitSeries.length
          ? `<div class="cg-chart" aria-label="Aperturas diarias en UTC">${visitSeries.map((v, i) => `<button type="button" data-day="${i}" aria-label="${dateAt(i)} · ${v} aperturas" aria-pressed="${i === 29}"><i style="height:${Math.max(2, Math.round((v * 100) / peak))}%;opacity:${v ? 1 : 0.2}"></i></button>`).join('')}</div>
      <div class="cg-line"><small>${dateAt(0)}</small><output data-day-readout>${dateAt(29)} · ${visitSeries[29]} aperturas</output><small>Hoy</small></div>`
          : ''
      }
      <small>Varias aperturas pueden corresponder a la misma persona.</small></section>`;
  }

  function analyticsAdminSection() {
    return `<section class="cg-block cg-analytics">
      <div class="cg-info-banner">
        ${icon('info')}
        <span>Consulta las métricas agregadas de participación, visitas y publicaciones de la comunidad sin exponer datos personales.</span>
        ${action('csv', 'Exportar CSV')}
      </div>
      <div class="cg-line">
        <h2>Datos analíticos</h2>
        <div class="cg-tools">
          <select data-days aria-label="Periodo">
            <option value="7">Últimos 7 días</option>
            <option value="30">Últimos 30 días</option>
            <option value="90">Últimos 90 días</option>
          </select>
        </div>
      </div>
      <div class="cg-analytics-grid" data-analytics-top></div>
      <div class="cg-analytics-cols">
        <div>
          <h3>Foros</h3>
          <div class="cg-stats" data-analytics-forums></div>
        </div>
        <div>
          <h3>Anuncios y acceso</h3>
          <div class="cg-stats" data-analytics-ads></div>
        </div>
      </div>
      ${visitChart()}
    </section>`;
  }

  function metrics(days) {
    const range = c.stats?.periods?.[days];
    const visitsPeriod = days === '7' && visitSeries.length >= 7
      ? visitSeries.slice(-7).reduce((a, b) => a + b, 0)
      : c.visits30 ?? 0;
    return [
      ['Visitas de la comunidad', visitsPeriod],
      ['Miembros', c.members],
      ['Publicaciones y respuestas', range?.total ?? 0],
      ['Autores activos', range?.people ?? 0],
      ['Comentarios / respuestas', range?.replies ?? 0],
      ['Anuncios publicados', range?.announcements ?? 0],
      ['Solicitudes pendientes', c.stats?.requests ?? 0],
    ];
  }

  function admin() {
    const revOpen = revenuePages.includes(key);
    const sideItems = [
      ['configurar', 'Información', owner],
      ['nivel', 'Nivel de la comunidad', true],
      ['acceso', 'Configuración', owner],
      ['enlaces', 'Enlaces de redes sociales', owner],
      ['__ganancias__', 'Ganancias', owner],
      ['gestionar', 'Miembros', true],
      ['roles', 'Roles', owner, 'Nuevo'],
      ['moderacion', 'Moderación de contenido', true],
      ['alianzas', 'Afiliados', owner],
      ['registro', 'Registro de auditoría', true],
      ['foros', 'Foros', owner],
      ['datos', 'Datos analíticos', true],
    ].filter((x) => x[2]);

    let body;
    if (owner && key === 'configurar') body = infoAdminSection();
    else if (key === 'nivel') body = levelAdminSection();
    else if (owner && key === 'acceso') body = settingsAdminSection();
    else if (owner && key === 'propiedad') body = reserved ? reservation : ownerSettings();
    else if (owner && key === 'pausa')
      body = `<h2>${c.paused ? 'Reactivar' : 'Desactivar'} comunidad</h2><p>Durante la pausa se conservará el contenido. No se podrá entrar, escribir, reaccionar ni crear eventos.</p>${action('pause', c.paused ? 'Reactivar comunidad' : 'Desactivar temporalmente', '', '', !c.paused)}<hr>${reserved ? reservation : `<h3>Eliminar comunidad</h3><p>Se perderán de forma permanente los roles, eventos y publicaciones.</p>${btn('deleteClub', 'Eliminar comunidad', c.id, '', 'minor')}`}`;
    else if (owner && revenuePages.includes(key) && fundsMod) body = fundsMod.panel(icon, key, esc);
    else if (owner && key === 'roles') body = roleSettings();
    else if (owner && key === 'alianzas') body = affiliations(true);
    else if (owner && key === 'foros') body = forumsAdminSection();
    else if (owner && key === 'enlaces') body = socialLinksAdminSection();
    else if (key === 'moderacion') body = moderation();
    else if (key === 'registro') body = audit();
    else if (key === 'datos') body = analyticsAdminSection();
    else if (['gestionar', 'solicitudes', 'bloqueados'].includes(key)) body = directoryMembers(true);
    else
      body = `<h2>Administración</h2><p>Tu rol permite moderar miembros, publicaciones y eventos, además de consultar la actividad.</p><a class="btn primary" href="${path('gestionar')}">Administrar miembros ›</a>`;

    const renderNavItem = ([k, t, , pill]) => {
      if (k === '__ganancias__') {
        return `<details class="cg-nav-group" ${revOpen ? 'open' : ''}>
          <summary class="${revOpen ? 'is-active' : ''}"><span>Ganancias</span><i>▾</i></summary>
          <div class="cg-nav-sub">
            <a ${active(key === 'ingresos')} href="${path('ingresos')}">Resumen</a>
            <a ${active(key === 'ventas')} href="${path('ventas')}">Ventas</a>
            <a ${active(key === 'fondos')} href="${path('fondos')}">Pagos</a>
          </div>
        </details>`;
      }
      const isAct =
        k === key ||
        (k === 'gestionar' && ['solicitudes', 'bloqueados'].includes(key)) ||
        (k === 'acceso' && ['pausa', 'propiedad'].includes(key));
      return `<a ${active(isAct)} href="${path(k)}"><span>${t}</span>${pill ? `<em class="cg-nav-pill">${pill}</em>` : ''}</a>`;
    };

    return `<section class="cg-settings">
      <div class="cg-line cg-admin-head">
        <div>
          <h1>Configurar ${label(c)}</h1>
          ${creator ? `<small>De ${markedName(creator.handle, creator)}</small>` : ''}
          ${owner && c.clubId ? `<small class="cg-head-funds">Fondos de la comunidad <span class="cg-star-amt">${icon('star')}<b data-head-funds>—</b></span></small>` : `<small>${count(c)}</small>`}
        </div>
        <a class="cg-back-link" href="${path()}">Volver a Comunidad →</a>
      </div>
      <div class="cg-panels">
        <aside>${sideItems.map(renderNavItem).join('')}</aside>
        <div>${body}</div>
      </div>
    </section>`;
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

    if (fundsMod && owner && c?.clubId) {
      const tab = node('.cg-panels > aside [aria-current]');
      if (tab) {
        const bar = tab.closest('aside');
        if (bar) bar.scrollLeft = tab.offsetLeft - bar.offsetLeft - (bar.clientWidth - tab.offsetWidth) / 2;
      }
      if (node('[data-funds]')) {
        fundsMod.bind(node('[data-funds]'), {
          api,
          clubId: c.clubId,
          clubName: c.name,
          members,
          games: featured,
          ownerId: me?.userId,
          ownerHandle: me?.handle || '',
          person,
          esc,
          icon,
          valid: () => valid() && token && get().token === token && get().social.profile?.userId === me?.userId,
        });
      } else {
        fundsMod.loadHeaderFunds({
          api,
          clubId: c.clubId,
          root,
          valid: () => valid() && token && get().token === token,
        });
      }
    }

    const pics = {};
    const selections = {};
    let pendingPostImage = '';
    let blockedWords = [...(c?.words || [])];

    function renderBlockedWords() {
      const listEl = node('[data-words-list]');
      if (!listEl) return;
      const perPage = 8;
      const pages = Math.max(1, Math.ceil(blockedWords.length / perPage));
      wordPage = Math.min(Math.max(1, wordPage), pages);
      const titleEl = node('[data-words-title]');
      if (titleEl) titleEl.textContent = `Lista activa (${blockedWords.length})`;
      const pager = node('[data-words-pager]');
      if (pager) {
        pager.hidden = blockedWords.length <= perPage;
        node('[data-word-page]').textContent = `${wordPage} / ${pages}`;
        node('[data-word-step="-1"]').disabled = wordPage <= 1;
        node('[data-word-step="1"]').disabled = wordPage >= pages;
      }
      if (!blockedWords.length) {
        listEl.innerHTML = '<p class="cg-empty">No hay palabras o frases bloqueadas.</p>';
        return;
      }
      const start = (wordPage - 1) * perPage;
      listEl.innerHTML = blockedWords
        .slice(start, start + perPage)
        .map(
          (w, idx) => `<div class="cg-word-row">
            <span>${esc(w)}</span>
            <div class="cg-word-actions">
              <button type="button" class="btn" data-edit-word="${start + idx}">Editar</button>
              <button type="button" class="btn" data-del-word="${start + idx}">Eliminar</button>
            </div>
          </div>`,
        )
        .join('');
    }
    if (node('[data-words-panel]')) renderBlockedWords();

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
      const qVal = plain(node('[data-query]')?.value || '');
      const ordVal = node('[data-order]')?.value || 'new';
      node('[data-topics]').innerHTML = topicList(qVal, ordVal);
      root
        .querySelectorAll('[data-caction=forum]')
        .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.target === selectedCategory)));
    }

    function renderStats() {
      const days = node('[data-days]').value;
      const range = c.stats?.periods?.[days] || {};
      let visitsVal = c.visits30 ?? 0;
      let deltaPct = null;
      if (days === '7' && visitSeries.length >= 14) {
        const cur7 = visitSeries.slice(-7).reduce((a, b) => a + b, 0);
        const prev7 = visitSeries.slice(-14, -7).reduce((a, b) => a + b, 0);
        visitsVal = cur7;
        deltaPct = prev7 ? Math.round(((cur7 - prev7) * 100) / prev7) : cur7 ? 100 : 0;
      }
      const pill = (pct) =>
        pct === null
          ? '<em class="cg-delta">0.0%</em>'
          : `<em class="cg-delta ${pct > 0 ? 'up' : pct < 0 ? 'down' : ''}">${pct > 0 ? '▲ ' : pct < 0 ? '▼ ' : ''}${Math.abs(pct)}%</em>`;
      const topEl = node('[data-analytics-top]');
      if (topEl) {
        topEl.innerHTML = `
          <article class="cg-stat-card"><span>Visitas de la comunidad</span><div><strong>${Number(visitsVal).toLocaleString('es-MX')}</strong>${pill(deltaPct)}</div></article>
          <article class="cg-stat-card"><span>Miembros</span><div><strong>${Number(c.members || 0).toLocaleString('es-MX')}</strong>${pill(0)}</div></article>`;
      }
      const forumsEl = node('[data-analytics-forums]');
      if (forumsEl) {
        forumsEl.innerHTML = [
          ['Publicaciones y respuestas', range.total ?? 0],
          ['Autores que participaron', range.people ?? 0],
          ['Comentarios / respuestas', range.replies ?? 0],
        ]
          .map(([t, v]) => `<article><span>${t}</span><strong>${Number(v).toLocaleString('es-MX')}</strong></article>`)
          .join('');
      }
      const adsEl = node('[data-analytics-ads]');
      if (adsEl) {
        adsEl.innerHTML = [
          ['Anuncios publicados', range.announcements ?? 0],
          ['Visitas hoy · UTC', c.visitsToday ?? 0],
          ['Solicitudes pendientes', c.stats?.requests ?? 0],
        ]
          .map(([t, v]) => `<article><span>${t}</span><strong>${Number(v).toLocaleString('es-MX')}</strong></article>`)
          .join('');
      }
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
        const matches =
          !filter ||
          (filter === 'publishers'
            ? !!el.querySelector('.cg-publisher[aria-pressed="true"]')
            : filter === 'friends'
              ? el.dataset.friend === 'true'
              : filter === el.dataset.role);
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
      const encoded = await encodeImage(file, kind).catch(() => null);
      if (!valid() || selections[kind] !== attempt) return;
      if (!encoded) return toast('Elige una imagen JPG, PNG o WebP de hasta 4 MB y vuelve a intentarlo.');
      pics[kind] = encoded;
      node(`[data-drop="${kind}"]>div`).innerHTML = `<img src="${imageUrl(encoded)}" alt="Vista previa">`;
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
          list.insertAdjacentHTML(
            'beforeend',
            `<div class="cg-user"><a href="#perfil/${m.userId}">@${esc(m.handle)} · ID ${m.userId}</a>${publisherButton(m)}</div>`,
          );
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
      const el = e.target;
      if (el.hasAttribute('data-char-count')) {
        const counter = el.closest('.cg-counted-field')?.querySelector('.cg-counter');
        if (counter) counter.textContent = `${el.value.length} / ${el.maxLength}`;
      }
      if (el.dataset.socialUrl !== undefined) {
        const idx = el.dataset.socialUrl;
        const sel = node(`[data-social-platform="${idx}"]`);
        if (sel && el.value.trim()) sel.value = detectPlatform(el.value.trim());
      }
      if (el.matches('[data-role-member-filter]')) {
        const qTerm = plain(el.value);
        root.querySelectorAll('[data-role-person]').forEach((row) => {
          row.hidden = !row.dataset.rolePerson.includes(qTerm);
        });
      }
      if (el.matches('[data-assign-search]')) {
        const qTerm = plain(el.value);
        root.querySelectorAll('[data-assign-candidate]').forEach((row) => {
          row.hidden = !row.dataset.assignCandidate.includes(qTerm);
        });
      }
      if (el.matches('[data-query]')) renderTopics();
      if (el.matches('[data-filter-log]')) filterLogs();
      if (el.matches('[data-side-search]')) {
        const query = plain(el.value.trim());
        root
          .querySelectorAll('[data-side-name]')
          .forEach((a) => (a.hidden = !a.dataset.sideName.includes(query) && a.hash !== '#comunidad/' + query));
        node('[data-no-side]').hidden = !!node('[data-side-name]:not([hidden])');
      }
      const box = el.closest('[data-member-list]');
      if (box && el.matches('[data-filter-player]')) filterMembers(box);
    });

    root.addEventListener('change', async (e) => {
      const el = e.target;
      if (el.matches('[data-order]')) renderTopics();
      if (el.matches('[data-log-kind]')) filterLogs();
      if (el.matches('[data-days]')) renderStats();
      if (el.matches('[data-group-access],[data-group-order]')) browse();
      if (el.matches('[data-filter-role]')) filterMembers(el.closest('[data-member-list]'));
      if (el.dataset.socialPlatform !== undefined) {
        const idx = el.dataset.socialPlatform;
        const urlInput = node(`[data-social-url="${idx}"]`);
        const prefix = socialPlatforms.find((p) => p[0] === el.value)?.[2] || 'https://';
        if (urlInput && !urlInput.value.trim()) urlInput.placeholder = prefix;
      }
      if (el.hasAttribute('data-post-image')) {
        const file = el.files?.[0];
        if (!file) return;
        const encoded = await encodeImage(file, 'post').catch(() => null);
        if (!encoded) return toast('Elige una imagen JPG, PNG o WebP de hasta 4 MB.');
        pendingPostImage = encoded;
        const preview = el.closest('.cg-editor-shell')?.querySelector('[data-post-preview]');
        if (preview) {
          preview.hidden = false;
          preview.innerHTML = `<img src="${imageUrl(encoded)}" alt="Adjunto"><button type="button" class="btn" data-clear-post-img>Quitar imagen</button>`;
        }
        return;
      }
      if (el.dataset.assign) {
        const target = el.dataset.assign;
        const prevRole = el.dataset.prevRole;
        const nextVal = el.value;
        if (nextVal === '__mod__') {
          if (prevRole !== 'mod') save('seat', { target, role: 'mod' });
          return;
        }
        if (prevRole === 'mod') {
          return handle(async () => {
            await api('seat', { id: c.id, target, role: 'member' });
            if (nextVal) await api('assignRank', { id: c.id, target, rank: nextVal });
            if (valid()) {
              await again();
              toast('Rol actualizado');
            }
          });
        }
        save('assignRank', { target, rank: nextVal });
      }
      if (el.dataset.image) selectPhoto(el.dataset.image, el.files[0]);
    });

    root.addEventListener('submit', (e) => {
      const f = e.target,
        op = f.dataset.cform;
      if (!op) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const d = Object.fromEntries(new FormData(f));

      if (op === 'richPost') {
        const chosen = d.chosenCategory || 'general';
        const isAd = chosen === 'announcements';
        const title = (d.title || '').trim();
        const body = (d.body || '').trim();
        if (!body) return;
        const img = pendingPostImage;
        return handle(async () => {
          const payload = {
            id: c.id,
            title,
            body,
            announcement: isAd,
            ...(isAd || chosen === 'general' ? {} : { category: chosen }),
          };
          try {
            await api('forumPost', img ? { ...payload, image: img } : payload);
          } catch (err) {
            if (img && err.status === 400) await api('forumPost', payload);
            else throw err;
          }
          if (img) saveLocalPostMedia(c.id, title + '|' + body.slice(0, 40), img);
          pendingPostImage = '';
          if (valid()) {
            await again();
            toast('Publicado');
          }
        });
      }

      if (op === 'slowMode') {
        return save('clubPolicy', { slow: Number(d.slow), words: blockedWords });
      }

      if (op === 'addBlockedWord') {
        const incoming = String(d.newWord || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        if (!incoming.length) return;
        const merged = [...new Set([...blockedWords, ...incoming])];
        if (
          merged.length > 50 ||
          incoming.some((w) => w.length > 32 || !w.replace(/[\s*]/g, '') || w.slice(1, -1).includes('*'))
        ) {
          return toast('Máximo 50 palabras de hasta 32 caracteres (* solo al inicio o final).');
        }
        blockedWords = merged;
        f.reset();
        renderBlockedWords();
        return save('clubPolicy', { slow: c.slow || 0, words: blockedWords });
      }

      if (op === 'profilePrefs') {
        saveLocalPolicy(c.id, {
          showFunds: !!d.showFunds,
          showGames: !!d.showGames,
          allowAffiliates: !!d.allowAffiliates,
        });
        return handle(async () => {
          try {
            await api('clubPolicy', {
              id: c.id,
              hidden: !d.showMembers,
              showFunds: !!d.showFunds,
              showGames: !!d.showGames,
              allowAffiliates: !!d.allowAffiliates,
            });
          } catch (err) {
            if (err.status === 400) await api('clubPolicy', { id: c.id, hidden: !d.showMembers });
            else throw err;
          }
          if (valid()) {
            await again();
            toast('Configuración guardada');
          }
        });
      }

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
                  action('alliance', 'Solicitar alianza', g.id, 'ask', true) +
                    action('alliance', 'Declarar enemistad', g.id, 'rival'),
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
          url: (d['url' + i] || '').trim(),
          name: (d['name' + i] || '').trim(),
        })).filter((l) => l.url || l.name);
        if (links.some((l) => !l.name || !validSocialUrl(l.url))) {
          return toast('Completa el título y una URL HTTPS válida de X, YouTube, Discord o Roblox.');
        }
        const robloxOnly = links.filter((l) => detectPlatform(l.url) === 'roblox');
        const standard = links.filter((l) => detectPlatform(l.url) !== 'roblox');
        return handle(async () => {
          try {
            await api('clubLinks', { id: c.id, links });
            saveLocalPolicy(c.id, { robloxLinks: [] });
          } catch (err) {
            if (robloxOnly.length && err.status === 400) {
              await api('clubLinks', { id: c.id, links: standard });
              saveLocalPolicy(c.id, { robloxLinks: robloxOnly });
            } else throw err;
          }
          if (valid()) {
            await again();
            toast('Enlaces sociales guardados');
          }
        });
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
      const pickCat = e.target.closest('[data-pick-cat]');
      if (pickCat) {
        const form = pickCat.closest('form');
        form.elements.chosenCategory.value = pickCat.dataset.pickCat;
        form.querySelectorAll('[data-pick-cat]').forEach((b) => b.setAttribute('aria-pressed', String(b === pickCat)));
        const titleInput = form.elements.title;
        if (pickCat.dataset.pickCat === 'announcements') titleInput.removeAttribute('required');
        else titleInput.setAttribute('required', '');
        return;
      }

      const fmtBtn = e.target.closest('[data-fmt]');
      if (fmtBtn) {
        const area = fmtBtn.closest('.cg-editor-shell')?.querySelector('textarea');
        if (!area) return;
        const start = area.selectionStart, end = area.selectionEnd;
        const sel = area.value.slice(start, end) || 'texto';
        const kind = fmtBtn.dataset.fmt;
        const rep = kind === 'bold' ? `**${sel}**` : kind === 'italic' ? `_${sel}_` : kind === 'list' ? `\n• ${sel}` : `\n> ${sel}`;
        if (area.value.length - (end - start) + rep.length <= area.maxLength) {
          area.setRangeText(rep, start, end, 'end');
          area.dispatchEvent(new Event('input', { bubbles: true }));
        }
        area.focus();
        return;
      }

      if (e.target.closest('[data-clear-post-img]')) {
        pendingPostImage = '';
        const preview = e.target.closest('[data-post-preview]');
        if (preview) {
          preview.hidden = true;
          preview.innerHTML = '';
        }
        return;
      }

      const clearLink = e.target.closest('[data-clear-link]');
      if (clearLink) {
        const slot = clearLink.closest('[data-link-slot]');
        slot.querySelectorAll('input').forEach((inp) => (inp.value = ''));
        slot.closest('form').requestSubmit();
        return;
      }

      const wordStep = e.target.closest('[data-word-step]');
      if (wordStep) {
        wordPage += Number(wordStep.dataset.wordStep);
        renderBlockedWords();
        return;
      }

      const delWord = e.target.closest('[data-del-word]');
      if (delWord) {
        blockedWords.splice(Number(delWord.dataset.delWord), 1);
        renderBlockedWords();
        save('clubPolicy', { slow: c.slow || 0, words: blockedWords });
        return;
      }

      const editWord = e.target.closest('[data-edit-word]');
      if (editWord) {
        const idx = Number(editWord.dataset.editWord);
        const cur = blockedWords[idx];
        const next = prompt('Editar palabra o frase bloqueada:', cur);
        if (next === null) return;
        const cleaned = next.trim();
        if (!cleaned) {
          blockedWords.splice(idx, 1);
        } else {
          if (cleaned.length > 32 || cleaned.includes(',') || !cleaned.replace(/[\s*]/g, '') || cleaned.slice(1, -1).includes('*')) {
            return toast('Máximo 32 caracteres, sin comas y con * solo al inicio o final.');
          }
          blockedWords[idx] = cleaned;
          blockedWords = [...new Set(blockedWords)];
        }
        renderBlockedWords();
        save('clubPolicy', { slow: c.slow || 0, words: blockedWords });
        return;
      }

      if (e.target.closest('[data-close-about]')) {
        node('[data-about-modal]')?.close();
        return;
      }
      if (e.target.matches('[data-about-modal]')) {
        e.target.close();
        return;
      }
      if (e.target.closest('[data-close-assign]')) {
        node('[data-assign-modal]')?.close();
        return;
      }

      const assignPick = e.target.closest('[data-assign-pick]');
      if (assignPick) {
        const target = assignPick.dataset.assignPick;
        const targetRole = assignPick.dataset.assignTo;
        node('[data-assign-modal]')?.close();
        if (targetRole === 'mod') return save('seat', { target, role: 'mod' });
        const member = members.find((m) => m.id === target);
        if (member?.role === 'mod') {
          return handle(async () => {
            await api('seat', { id: c.id, target, role: 'member' });
            await api('assignRank', { id: c.id, target, rank: targetRole });
            if (valid()) await again();
          });
        }
        return save('assignRank', { target, rank: targetRole });
      }

      const step = e.target.closest('[data-step]');
      if (step) {
        const container = step.closest('.cg-gallery'),
          pages = container.querySelectorAll('[data-pg]');
        const n =
          Number(container.querySelector('[data-pg]:not([hidden])').dataset.pg) + Number(step.dataset.step);
        if (n < 1 || n > pages.length) return;
        pages.forEach((p) => (p.hidden = Number(p.dataset.pg) !== n));
        container.querySelectorAll('.cg-pager b').forEach((b) => (b.textContent = n));
        container.querySelectorAll('[data-step="-1"]').forEach((b) => (b.disabled = n === 1));
        container.querySelectorAll('[data-step="1"]').forEach((b) => (b.disabled = n === pages.length));
        return;
      }

      for (const menu of root.querySelectorAll('.cg-menu[open], .cg-emoji-menu[open]')) {
        if (!menu.contains(e.target)) menu.open = false;
      }

      const memberButton = e.target.closest('[data-members]');
      if (memberButton) {
        const modal = node('[data-members-modal]');
        if (!modal) return;
        modal.querySelector('[data-filter-role]').value = memberButton.dataset.members || '';
        modal.querySelector('[data-filter-player]').value = '';
        filterMembers(modal);
        modal.showModal();
        return;
      }
      if (e.target.closest('[data-close]')) return node('[data-members-modal]')?.close();

      const b = e.target.closest('[data-caction]');
      if (!b) return;
      const { caction: op, target, value } = b.dataset;

      if (op === 'aboutModal') {
        node('[data-about-modal]')?.showModal();
        return;
      }

      if (op === 'cancelCompose') {
        const box = b.closest('[data-compose]');
        if (box) box.hidden = true;
        return;
      }

      if (op === 'openAssignModal') {
        const modal = node('[data-assign-modal]');
        if (!modal) return;
        const rName = target === 'mod' ? 'Moderador' : ranks.find((x) => x.id === target)?.name || 'Rol';
        node('[data-assign-title]').textContent = `Agregar miembros a ${rName}`;
        const candidates = members.filter((m) => m.role !== 'owner' && (m.rank || m.role) !== target);
        node('[data-assign-list]').innerHTML =
          candidates
            .map(
              (m) =>
                `<div class="cg-user" data-assign-candidate="${esc(plain(m.handle))}">${person(m, false)}${roleTag(m)}<button type="button" class="btn primary" data-assign-pick="${m.id}" data-assign-to="${target}">Asignar</button></div>`,
            )
            .join('') || msg('Todos los miembros elegibles ya tienen este rol.');
        node('[data-assign-search]').value = '';
        modal.showModal();
        return;
      }

      if (op === 'nextPublishers') return loadPublishers(publisherQuery);
      if (op === 'clubPublisher') {
        const member = b.closest('[data-publish-results]')
          ? extraMembers.get(target)
          : members.find((p) => p.id === target);
        if (!owner || typeof member?.publishGranted !== 'boolean') return;
        const enabled = !member.publishGranted;
        if (enabled && c.paused) return;
        const question = enabled
          ? `¿Permitir que @${member.handle} publique experiencias en nombre de ${c.name} desde ROME Studio?`
          : `¿Retirar a @${member.handle} el permiso para publicar experiencias en nombre de ${c.name}?`;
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
      if (op === 'replies') {
        const area = b.closest('.cg-post').querySelector('.cg-replies');
        area.hidden = !area.hidden;
        b.setAttribute('aria-expanded', String(!area.hidden));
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
        const post = c.posts.find((p) => p.id === target);
        if (!post) return;
        const extra = localReactionsFor(post.id);
        const currentMine = post.reaction || extra.mine || '';
        const reaction = currentMine === value ? '' : value;
        const popover = b.closest('.cg-emoji-menu');
        if (popover) popover.open = false;
        return handle(async () => {
          let serverSaved = true;
          try {
            await api('clubReaction', { id: c.id, target, reaction });
          } catch (err) {
            if (err.status === 400 && !['like', 'heart', 'fire', ''].includes(reaction)) {
              serverSaved = false;
            } else throw err;
          }
          if (!valid()) return;
          post.reactions ??= {};
          if (serverSaved) {
            if (currentMine) post.reactions[currentMine] = Math.max(0, (post.reactions[currentMine] || 1) - 1);
            if (reaction) post.reactions[reaction] = (post.reactions[reaction] || 0) + 1;
            post.reaction = reaction;
            try {
              localStorage.removeItem('rg.postReact.' + c.id + '.' + post.id);
            } catch {}
          } else {
            if (post.reaction) {
              await api('clubReaction', { id: c.id, target, reaction: '' }).catch(() => {});
              post.reactions[post.reaction] = Math.max(0, (post.reactions[post.reaction] || 1) - 1);
              post.reaction = '';
            }
            const counts = { ...(extra.counts || {}) };
            if (extra.mine) counts[extra.mine] = Math.max(0, (counts[extra.mine] || 1) - 1);
            if (reaction) counts[reaction] = (counts[reaction] || 0) + 1;
            try {
              localStorage.setItem('rg.postReact.' + c.id + '.' + post.id, JSON.stringify({ mine: reaction, counts }));
            } catch {}
          }
          const cardEl = b.closest('[data-post]');
          if (cardEl) cardEl.outerHTML = postCard(post);
        });
      }
      if (op === 'clubOwner') {
        if (
          confirm(
            value === 'accept'
              ? '¿Aceptar la propiedad de esta comunidad? Se retirarán la verificación y los permisos de publicación anteriores.'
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
        const days = node('[data-days]')?.value || '30';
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
        const box = b.closest('.cg-block, section')?.querySelector('[data-compose]');
        if (!box) return;
        box.hidden = !box.hidden;
        const empty = b.closest('.cg-event-empty');
        if (empty) empty.hidden = true;
        if (!box.hidden) box.querySelector('input:not([type=hidden]),textarea')?.focus();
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
            b.textContent = 'Guardar';
          }
        });
      save(op, { target, enabled: value === '1' });
    });
  };

  if (detail && manage && adminPages.includes(key)) return admin();
  return `<div class="cg-layout">${sidebar()}<div class="cg-main">${detail ? publicPage() : create ? newPage() : directory()}</div></div>`;
}

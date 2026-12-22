import { region, tr, trApi } from './idioma.js?v=1';
import { character, items, equip, baseLook, tinta, deTinta, legible } from './appearance.js?v=22';
import { paintItems } from './items.js?v=22';
import { imagen } from './imagen.js?v=2';
import { publicaciones } from './comunidad-publicaciones.js?v=11';
import { resaltar } from './texto.js?v=8';
import { ajustes } from './comunidad-ajustes.js?v=4';
import {
  symbols,
  symbolsEs,
  rankKeys,
  socialPlatforms,
  socialIcons,
  logLabels,
  adminPages,
  revenuePages,
  plain,
  active,
  count,
  imageUrl,
  detectPlatform,
  validSocialUrl,
  prepararFoto,
  subirFoto,
  vista,
  localPolicy,
  saveLocalPolicy,
} from './comunidad-comun.js?v=4';
import { abrirRueda } from './rueda.js?v=1';

// Al cambiar de pestaña en la misma comunidad se usa lo que ya esta cargado
let salto = null;

// Solo la comunidad oficial tiene su texto en los dos idiomas
const sobre = (c) => (c.verified ? trApi(c.about) : c.about);
const calendario =
  '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4.500h14q1.500 0 1.500 1.500v13q0 1.500-1.500 1.500H5q-1.500 0-1.500-1.500V6q0-1.500 1.500-1.500ZM8 2.500v4m8-4v4M3.500 9.500h17m-8.500 2 1 2.100 2.300.300-1.700 1.600.400 2.300-2-1.100-2 1.100.400-2.300-1.700-1.600 2.300-.300Z"/></svg>';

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
  markedName,
  person: personCard,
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
  const person = (p, open) => personCard(p, open).replace(/<b>((?:<[^>]+>)*)@/, '<b>$1');
  const parte = location.hash.split('/')[3] || '';
  const detail = page === 'comunidad',
    create = page === 'nueva';
  const game = slug === 'juego' ? games.find((g) => g.id === key) : null;
  const mine = page === 'comunidades' && slug === 'mias';
  const rapido = salto && detail && salto.slug === slug && Date.now() - salto.leido < 60000 ? salto : null;
  salto = null;
  const leido = rapido?.leido || Date.now();
  const ownList = rapido ? rapido.myGroups : me?.handle ? api('clubs', { mine: true }).then((r) => r.list) : Promise.resolve([]);
  const current = rapido
    ? rapido.c
    : detail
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
    `<p class="cg-reservation">${tr`El nombre y la propiedad de esta comunidad están reservados. Puedes editar su información, sus imágenes y sus permisos.`}</p>`;
  const privateWall = c?.private && !inside;
  const membersHidden = privateWall || (c?.hidden && !inside);
  const members = (c?.people || []).filter((p) => rankKeys.includes(p.role));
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
  let roleId = 'owner';
  let wordPage = 1;

  // Atribución oficial en servidor para comunidades reservadas; selección manual en grupos de fans.
  const published = reserved && c.verified && Array.isArray(c.publishedGames) ? c.publishedGames : [];
  const featured = [...new Set(reserved ? published : [c?.game])]
    .map((id) => games.find((g) => g.id === id))
    .filter((g) => g && (!social.plays?.[g.id]?.mode || social.plays[g.id].mode === 'public'));
  const gameLink = (g) => `#juego/${g.gameId || g.id}`;
  const publicGames = (reserved || !!c?.game) && featured.length > 0 && showExperiences;
  const roleName = (id) => (id === 'owner' ? tr`Propietario` : roles[id]);
  const roleFor = (p) => ranks.find((r) => r.id === p.rank)?.name || roleName(p.role);
  const roleColor = (p) => {
    const rank = ranks.find((r) => r.id === p.rank);
    if (rank) return legible(tinta(rank.color));
    return p.role === 'owner' ? '#ffc961' : p.role === 'mod' ? '#b894ff' : '#5edfb9';
  };
  const roleTag = (p) => {
    const title = esc(roleFor(p) || tr`Visitante`);
    if (!p?.role) return `<span class="cg-rank">${title}</span>`;
    const sym = p.role === 'owner' ? 'star' : p.role === 'mod' ? 'settings' : 'group';
    return `<span class="cg-rank" style="--role-ink:${roleColor(p)}"><i class="cg-rank-ico">${icon(sym)}</i>${title}</span>`;
  };

  const path = (section = '') => `#comunidad/${c.clubId || c.id}${section ? '/' + section : ''}`;
  const tabs = (entries, selected) =>
    `<div class="cg-tabs">${entries.map(([id, title]) => `<a href="${path(id)}" ${active(id === selected)}>${title}</a>`).join('')}</div>`;
  const badge = (group) =>
    `<span class="cg-badge" style="--tint:${tinta(group.color || 0)}">${group.icon ? imagen(imageUrl(group.icon), { ancho: '110px' }) : icon(symbols[group.emblem || 0])}</span>`;
  const label = (group) => markedName(group.name, group, true);
  const msg = (text) => `<p class="cg-empty">${text}</p>`;
  const action = (op, title, id = '', value = '', primary = false) =>
    `<button type="button" class="btn${primary ? ' primary' : ''}" data-caction="${op}" data-target="${id}" data-value="${value}">${title}</button>`;
  const customForm = (op, body, submit = tr`Guardar`) =>
    `<form data-cform="${op}" class="form-ui">${body}<div class="cg-save"><button class="btn primary">${submit}</button></div></form>`;

  const foro = publicaciones({
    c,
    me,
    manage,
    inside,
    members,
    categories,
    topics,
    parte,
    path,
    action,
    btn,
    report,
    person,
    roleTag,
    when,
    esc,
    icon,
    msg,
  });

  function sidebar() {
    const line = (g) => `<a class="cg-side-item" href="#comunidad/${g.clubId || g.id}" data-side-name="${esc(plain(g.name))}" ${active(g.id === c?.id)}>${badge(g)}
      <span><b>${label(g)}</b><small>${count(g)}${g.role === 'owner' ? tr` · En posesión` : g.role === 'request' ? tr` · Pendiente` : ''}</small></span></a>`;
    const principal = myGroups.find((g) => g.primary);
    return `<aside class="cg-side"><div class="cg-side-title"><a href="#comunidades/mias">${tr`Comunidades`}</a><a href="#comunidades/todas">${tr`Ver todas`}</a></div>
      <label class="cg-search">${icon('search')}<input type="search" aria-label="${tr`Buscar en mis comunidades`}" placeholder="${tr`Buscar mis comunidades`}" data-side-search></label>
      ${principal ? `<strong>${tr`Principal`}</strong>${line(principal)}` : ''}
      <strong>${tr`Mis comunidades`}</strong>
      ${
        myGroups.length
          ? myGroups.filter((g) => !g.primary).map(line).join('')
          : `<p>${me?.handle ? tr`Únete a una comunidad para verla aquí.` : tr`Inicia sesión para ver tus comunidades.`}</p>`
      }
      <p data-no-side hidden>${tr`Sin coincidencias`}</p>
      <a class="btn" href="#nueva">${tr`Crear comunidad`}</a></aside>`;
  }

  function directory() {
    const entries = mine ? myGroups : data.list;
    return `<section class="cg-directory"><div class="cg-line"><h1>${mine ? tr`Mis comunidades` : tr`Descubrir comunidades`}</h1>${nav('nueva', tr`Crear comunidad`, 'primary')}</div>
      <form class="cg-search" data-cform="search">${icon('search')}<input type="search" name="query" placeholder="${tr`Buscar por nombre o ID`}" aria-label="${tr`Buscar comunidades por nombre o ID`}" maxlength="40" value="${esc(q)}"><button>${tr`Buscar`}</button></form>
      <div class="cg-filters"><a href="#comunidades/todas" ${active(!game && !mine)}>${tr`Todas`}</a><a href="#comunidades/mias" ${active(mine)}>${tr`Mis comunidades`}</a>${games.map((g) => `<a href="#comunidades/juego/${g.id}" ${active(g.id === game?.id)}>${esc(g.title)}</a>`).join('')}</div>
      ${entries.length ? `<div class="cg-tools cg-browse"><b>${tr`Filtros`}</b><select data-group-access aria-label="${tr`Filtrar comunidades`}"><option value="">${tr`Todas las comunidades`}</option><option value="official">${tr`Verificadas`}</option><option value="open">${tr`Acceso abierto`}</option><option value="gated">${tr`Con aprobación`}</option>${me?.handle ? `<option value="managed">${tr`Las que administro`}</option><option value="requested">${tr`Solicitudes enviadas`}</option>` : ''}</select><select data-group-order aria-label="${tr`Ordenar comunidades`}"><option value="">${tr`Orden habitual`}</option><option value="members">${tr`Más miembros`}</option><option value="az">${tr`Nombre de A a Z`}</option></select><small aria-live="polite" data-group-count>${tr`${entries.length} en esta lista`}</small></div><p data-group-empty hidden>${tr`No hay coincidencias en esta lista.`}</p>` : ''}
      ${
        entries.length
          ? `<div class="cg-cards">${entries
              .map(
                (g, i) => `<article data-group-index="${i}">
      <a href="#comunidad/${g.clubId || g.id}">${badge(g)}<div><h2>${label(g)}</h2><small>${count(g)} · ${g.paused ? tr`En pausa` : g.private ? tr`Con aprobación` : tr`Abierta`}</small></div></a>
      <p>${esc(sobre(g))}</p>
      ${me?.handle && !g.role && !g.paused ? btn('join', g.private ? tr`Solicitar acceso` : tr`Unirse`, g.id, '', 'primary') : nav('comunidad/' + (g.clubId || g.id), g.role === 'request' ? tr`Ver solicitud` : g.role ? tr`${roleName(g.role)} · Abrir` : tr`Ver comunidad`)}</article>`,
              )
              .join('')}</div>`
          : `<div class="cg-guide">${icon('group')}<h2>${q || game ? tr`No se encontraron comunidades` : mine ? tr`Aún no tienes comunidades` : tr`Crea la primera comunidad`}</h2>
      <p>${q || game ? tr`Prueba con otro nombre o juego.` : tr`Reúnete con otros jugadores, comparte tus partidas y organiza eventos.`}</p>
      ${mine && !me?.handle ? editPrompt() : q || game || mine ? nav('comunidades/todas', tr`Explorar comunidades`) : nav('nueva', tr`Crear comunidad`, 'primary')}</div>`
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
        : field('name', tr`Nombre de la comunidad`, 40, 3) + '<p id="cg-name-error" role="alert" hidden></p>') +
        `<label class="cg-counted-field">${edit ? '' : `<span>${tr`Descripción`}</span>`}<textarea rows="4" name="about" aria-label="${tr`Descripción`}" maxlength="240" required minlength="2" data-char-count>${descVal}</textarea><small class="cg-counter">${(group.about || '').length}/240</small></label>` +
        `<fieldset class="cg-choices"><legend>${group.icon ? tr`Emblema alternativo` : tr`Emblema`}</legend>${symbols.map((s, i) => `<label title="${symbolsEs[i]}"><input type="radio" name="emblem" value="${i}" aria-label="${symbolsEs[i]}" ${(group.emblem || 0) === i ? 'checked' : ''}>${icon(s)}</label>`).join('')}</fieldset>` +
        (edit ? '' : colorPicker(0, tr`Color de la comunidad`)) +
        (group.reserved
          ? ''
          : `<label>${tr`Experiencia destacada`}<select name="game"><option value="">${tr`Ninguna`}</option>${games.map((g) => `<option value="${g.id}" ${g.id === group.game ? 'selected' : ''}>${esc(g.title)}</option>`).join('')}</select></label>`) +
        (edit ? '' : accessFields(group)),
      edit ? tr`Guardar` : tr`Crear comunidad`,
    );
  }

  function accessFields(group) {
    return (
      checkbox('private', tr`Aprobación manual · Se deben aceptar las solicitudes para unirse a la comunidad`, group.private) +
      checkbox('restricted', tr`Reservar la creación de publicaciones para el equipo y roles con permiso`, group.restricted)
    );
  }

  function colorPicker(current, titulo) {
    return `<div class="cg-tinte"><span>${titulo}</span><input type="hidden" name="color" value="${current}">
      <button type="button" data-tinte="${titulo}" style="--tone:${tinta(current)}"><i></i>${tr`Elegir color`}</button></div>`;
  }
  function elegirTinte(b) {
    const campo = b.previousElementSibling;
    const poner = (color) => {
      b.style.setProperty('--tone', color);
      campo.value = deTinta(color);
      campo.dispatchEvent(new Event('input', { bubbles: true }));
    };
    abrirRueda(b, { titulo: b.dataset.tinte, color: tinta(+campo.value), colores: colors, alMover: poner, alElegir: poner });
  }

  function newPage() {
    return `<div class="cg-directory"><h1>${tr`Crear comunidad`}</h1>${
      me?.handle
        ? `<div class="cg-create">${infoForm()}<aside class="cg-live"><h2>${tr`Vista previa`}</h2><div data-preview-club></div><small>${tr`Después podrás subir un emblema y una foto de portada desde Configurar.`}</small></aside></div>`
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
        <button class="square" type="button" data-close-about aria-label="${tr`Cerrar`}">${icon('close')}</button>
        <h2 id="cg-about-title">${label(c)}</h2>
      </div>
      <div class="cg-about-body">
        <section>
          <h3>${tr`Sobre el grupo`}</h3>
          <p class="cg-about-copy">${esc(sobre(c))}</p>
        </section>
        ${links.length ? `<section><h3>${tr`Enlaces de redes sociales`}</h3>${socialPills(links)}</section>` : ''}
        <section class="cg-about-facts">
          ${creator ? `<div><small>${tr`Propietario`}</small><a href="#perfil/${creator.userId || creator.id}">${markedName(creator.handle, creator)}</a></div>` : ''}
          <div><small>${tr`Ingreso`}</small><span>${c.private ? tr`Requiere aprobación` : tr`Abierto`}</span></div>
          ${c.clubId ? `<div><small>${tr`ID de comunidad`}</small><span>#${c.clubId}</span></div>` : ''}
        </section>
      </div>
    </dialog>`;
  }

  function header() {
    const more = `<details class="cg-menu"><summary aria-label="${tr`Opciones de la comunidad`}">•••</summary><div>
      ${manage ? `<a href="${path(owner ? 'configurar' : 'gestionar')}">${tr`Configurar comunidad`}</a>` : ''}
      ${inside ? action('primaryClub', c.primary ? tr`Eliminar grupo principal` : tr`Hacer grupo principal`, '', c.primary ? '0' : '1') : ''}
      ${inside && !owner ? btn('leave', tr`Salir de la comunidad`, c.id) : ''}
      ${owner && !reserved ? `<a href="${path('propiedad')}">${tr`Cambiar propietario ↗`}</a>` : ''}
      ${owner ? `<a href="${path('pausa')}">${tr`${c.paused ? tr`Reactivar` : tr`Desactivar`} grupo ↗`}</a>` : ''}
      ${action('share', tr`Copiar enlace`)}
      ${!owner ? report('club', c.id) : c.clubId ? action('copyClub', tr`Copiar ID · ${c.clubId}`, c.clubId) : ''}
      </div></details>`;
    const join = inside
      ? ''
      : !me?.handle
        ? editPrompt()
        : c.role === 'request'
          ? btn('leave', tr`Cancelar solicitud`, c.id)
          : c.paused
            ? ''
            : btn('join', c.private ? tr`Solicitar acceso` : tr`Unirse`, c.id, '', 'primary');
    const meSeat = members.find((p) => p.id === me?.id) || c;
    return `<div class="cg-cover ${c.cover ? '' : 'cg-no-cover'}" style="--tint:${tinta(c.color)}">${c.cover ? imagen(imageUrl(c.cover), { forma: 960 / 304 }) : ''}</div>
    <div class="cg-inner"><div class="cg-head">${badge(c)}<div class="cg-title"><h1>${label(c)}</h1>
    ${creator ? `<a href="#perfil/${creator.userId || creator.id}">${tr`De ${markedName(creator.handle, creator)}`}</a>` : `<small>${c.private ? tr`Con aprobación` : tr`Comunidad abierta`}</small>`}</div>${join}${more}</div>
    <div class="cg-pills">
      ${membersHidden ? `<span>${count(c, true)}</span>` : `<button type="button" data-members>${count(c, true)}</button>`}
      ${c.role ? roleTag(meSeat) : ''}
      ${showFundsPublic && Number.isSafeInteger(c.publicFunds) ? `<span class="cg-fund-pill">${icon('star')} ${c.publicFunds.toLocaleString(region)}</span>` : ''}
    </div>
    <p class="cg-desc cg-desc-clamped">${esc(sobre(c))}</p>
    <button class="cg-more" type="button" data-caction="aboutModal">${tr`más`}</button>
    ${c.paused ? msg(tr`Comunidad en pausa. Las publicaciones y el ingreso están desactivados.`) : ''}
    ${!reserved && me?.id && c.successor === me.id ? `<div class="cg-line cg-offer">${tr`Te han ofrecido ser propietario. ${action('clubOwner', tr`Aceptar`, '', 'accept', true)}${action('clubOwner', tr`Rechazar`, '', 'cancel')}`}</div>` : ''}
    ${
      privateWall
        ? publicGames
          ? tabs([['', tr`Inicio`], ['tienda', tr`Tienda`]], key === 'tienda' ? key : '')
          : ''
        : tabs(
            [
              ['', tr`Inicio`],
              ['publicaciones', tr`Publicaciones`],
              ['eventos', tr`Eventos`],
              ['tienda', tr`Tienda`],
              ['afiliados', tr`Afiliados`],
            ],
            key || '',
          )
    }`;
  }

  function events() {
    const upcoming = (c.events || []).filter((e) => e.stamp * 1000 > Date.now());
    return `<section class="cg-block"><div class="cg-line"><h2>${tr`Eventos`}</h2>${c.canEvents && upcoming.length ? action('compose', tr`Crear evento`, '', '', true) : ''}</div>
      ${c.canEvents ? `<div data-compose hidden>${customForm('clubEvent', field('title', tr`Título del evento`, 70, 3) + `<label>${tr`Fecha y hora local`}<input type="datetime-local" name="stamp" required></label>` + field('body', tr`Descripción`, 240, 0, '', true), tr`Crear evento`)}</div>` : ''}
      ${
        upcoming
          .map(
            (e) => `<article class="cg-post cg-pinned"><small>${when(e.stamp)}</small><h3>${esc(e.title)}</h3><p>${resaltar(e.body)}</p><div class="cg-line">${person(e.person)}
      ${manage || me?.id === e.person.id ? action('cancelClubEvent', tr`Cancelar evento`, e.id) : ''}</div></article>`,
          )
          .join('') ||
        `<div class="cg-event-empty"><i>${calendario}</i><h3>${c.canEvents ? tr`Involucra a tu comunidad con eventos` : tr`No hay eventos programados`}</h3><p>${c.canEvents ? tr`Crea un evento para que tus miembros sepan cuándo jugar juntos.` : tr`Cuando la comunidad programe uno, aparecerá aquí.`}</p>${c.canEvents ? action('compose', tr`Crear evento`, '', '', true) : ''}</div>`
      }</section>`;
  }

  function gallery(title, cards, empty, limit = 6, extraClass = '', footerPager = false) {
    const n = Math.ceil(cards.length / limit);
    const pager = n
      ? `<div class="cg-pager"><button type="button" data-step="-1" aria-label="${tr`Anterior`}" disabled>‹</button><span aria-live="polite">${tr`Página <b>1</b>${n > 1 ? ' / ' + n : ''}`}</span><button type="button" data-step="1" aria-label="${tr`Siguiente`}" ${n === 1 ? 'disabled' : ''}>›</button></div>`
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
        <span title="${tr`${st.up || 0} votos positivos`}">${icon('up')}${pct}</span>
        <span title="${tr`Jugando ahora`}">${icon('user')}${Number(live).toLocaleString(region)}</span>
      </small>
    </a>`;
  }

  function gameList() {
    if (!showExperiences) return '';
    if (!featured.length && !reserved) return '';
    return gallery(
      tr`Experiencias`,
      featured.map(experienceTile),
      tr`Esta comunidad aún no tiene experiencias publicadas.`,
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
        ? tr`En inventario`
        : i.price
          ? `${icon('star')} ${Number(i.price).toLocaleString(region)}`
          : g
            ? tr`Premio · ${esc(g.title)}`
            : tr`Premio del juego`;
      return `<a class="cg-shop-item" href="#mercado/${encodeURIComponent(i.sku)}">
        <span class="cg-piece">${/^ugc[a-f0-9]{20}$/.test(i.sku) ? `<canvas data-piece-sku="${i.sku}" width="212" height="212"></canvas>` : character(equip(baseLook, i), false, i.slot)}</span>
        <b>${esc(i.name)}</b>
        <small>${priceLabel}</small>
      </a>`;
    });
    const banner = manage
      ? `<div class="cg-store-banner"><p>${tr`Las comunidades pueden ofrecer objetos, accesorios y pases vinculados a sus experiencias oficiales. Las ganancias en Stars se depositan en los fondos de la comunidad.`}</p><a href="${path('ventas')}">${tr`Ver ventas de la comunidad →`}</a></div>`
      : '';
    return `<section class="cg-block cg-store-wrap">
      <div class="cg-line"><h2>${tr`Tienda`}</h2><a class="cg-more-link" href="#mercado">${tr`Ver todo →`}</a></div>
      ${banner}
      ${
        cards.length
          ? gallery('', cards, tr`No hay artículos asociados a esta comunidad.`, 18, 'cg-store-gallery', true)
          : msg(tr`Esta comunidad todavía no tiene objetos publicados en la tienda.`)
      }
    </section>`;
  }

  function publisherButton(p) {
    return owner && typeof p.publishGranted === 'boolean'
      ? `<button type="button" class="cg-publisher" data-caction="clubPublisher" data-target="${p.id}"
          aria-pressed="${p.publishGranted}" aria-label="${tr`Permiso para que @${esc(p.handle)} publique juegos`}"
          ${c.paused && !p.publishGranted ? 'disabled' : ''}>
          ${tr`Studio <b>${p.publishGranted ? tr`Sí` : tr`No`}</b>`}</button>`
      : '';
  }

  function memberRoleControl(p) {
    if (p.role === 'owner' || p.id === me?.id || (!owner && p.role === 'mod')) return roleTag(p);
    if (!owner) return roleTag(p);
    const curVal = p.role === 'mod' ? '__mod__' : p.rank || '';
    return `<label class="cg-role-select-wrap" style="--role-ink:${roleColor(p)}">
      <i class="cg-rank-ico">${icon(p.role === 'mod' ? 'settings' : 'group')}</i>
      <select data-assign="${p.id}" data-prev-role="${p.role}" aria-label="${tr`Rol de ${esc(p.handle)}`}">
        <option value="__mod__" ${curVal === '__mod__' ? 'selected' : ''}>${tr`Moderador`}</option>
        ${ranks.map((r) => `<option value="${r.id}" ${r.id === curVal ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}
        <option value="" ${curVal === '' ? 'selected' : ''}>${tr`Miembro`}</option>
      </select>
    </label>`;
  }

  function actions(p) {
    if (p.role === 'owner' || p.id === me?.id || (!owner && p.role === 'mod')) return '';
    const seat = (role, title) => btn('seat', title, p.id, role);
    if (p.role === 'request') return seat('member', tr`Aceptar`) + seat('remove', tr`Rechazar`);
    if (p.role === 'banned') return seat('remove', tr`Desbloquear`);
    return (
      memberRoleControl(p) +
      publisherButton(p) +
      `<details class="cg-menu"><summary aria-label="${tr`Administrar a ${esc(p.handle)}`}">⋮</summary><div>${owner ? (p.role === 'mod' ? seat('member', tr`Quitar moderación`) : seat('mod', tr`Nombrar moderador`)) : ''}${seat('remove', tr`Expulsar`) + seat('banned', tr`Bloquear`)}</div></details>`
    );
  }

  function directoryMembers(isAdmin = false) {
    const contact = (p) =>
      !me?.handle
        ? ''
        : ['ask', 'accept'].includes(p.friendAction)
          ? btn('relation', p.friendAction === 'ask' ? tr`Añadir` : tr`Aceptar`, p.id, p.friendAction, 'primary')
          : p.friendAction === 'friend'
            ? `<small>${tr`Amigos`}</small>`
            : p.friendAction === 'sent'
              ? `<small>${tr`Enviada`}</small>`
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
                ['gestionar', tr`Miembros`],
                ['bloqueados', tr`Bloqueados`],
                ['solicitudes', tr`Solicitudes (${c.stats?.requests || 0})`],
              ],
              key,
            )
          : `<h2>${tr`Miembros (${Number(c.members || 0).toLocaleString(region)})`}</h2>`
      }
      <div class="cg-tools"><label class="cg-search">${icon('search')}<input data-filter-player type="search" placeholder="${tr`Buscar miembro`}" aria-label="${tr`Buscar miembros por nombre o ID`}"></label>
      ${!group ? `<select data-filter-role aria-label="${tr`Filtrar roles`}"><option value="">${tr`Todos los roles (${members.length})`}</option>${publishSettings ? `<option value="publishers">${tr`Permiso Studio (${members.filter((p) => p.publishGranted).length})`}</option>` : ''}${rankKeys.map((k) => `<option value="${k}">${roleName(k)} (${countRole(k)})</option>`).join('')}${ranks.map((r) => `<option value="${r.id}">${esc(r.name)} (${countRole(r.id)})</option>`).join('')}</select>` : ''}
      ${isAdmin && group === 'request' && list.length ? `<div class="cg-req-bulk">${list.slice(0, 1).map(() => `<small>${tr`${list.length} pendientes`}</small>`).join('')}</div>` : ''}</div>
      ${publishSettings && members.length < c.members ? `<details class="cg-publish-all">
        <summary>${tr`Buscar permisos de ROME Studio en toda la comunidad`}</summary>
        <form data-cform="allPublishers" class="form-ui">
          <label>${tr`Nombre o ID público`}<input name="query" type="search" maxlength="26"></label>
          ${checkbox('granted', tr`Solo quienes tengan permiso de publicar experiencias`, false)}
          <button class="btn" type="submit">${tr`Buscar`}</button>
        </form>
        <div data-publish-results aria-live="polite"></div>
        <button class="btn" type="button" data-caction="nextPublishers" hidden>${tr`Ver más miembros`}</button>
      </details>` : ''}
      <div class="cg-member-rows">${list.map((p) => `<div class="cg-user" data-player="${esc(plain(p.handle))}" data-user-id="${p.userId || ''}" ${Number.isSafeInteger(p.userId) ? `style="--cg-public-id:'ID ${p.userId}'"` : ''} data-role="${p.rank || p.role}">${person(p)}${isAdmin && !group && owner && p.role !== 'owner' && p.id !== me?.id ? '' : roleTag(p)}${isAdmin ? actions(p) : contact(p)}</div>`).join('')}
      <p data-none ${list.length ? 'hidden' : ''}>${group === 'request' ? tr`No hay solicitudes para unirse.` : group === 'banned' ? tr`No hay usuarios bloqueados.` : tr`Sin miembros en esta lista.`}</p></div></section>`;
  }

  function allyRow(g, controls = '') {
    return `<div class="cg-user"><a class="cg-ally" href="#comunidad/${g.clubId || g.id}">${badge(g)}<span><b>${label(g)}</b><small>${count(g)}</small></span></a>${controls}</div>`;
  }

  function affiliations(edit = false) {
    const all = c.allies || [];
    const partners = (rival) => all.filter((g) => g.status === 'active' && !!g.rival === rival);
    const card = (g) => `<a href="#comunidad/${g.clubId || g.id}">${badge(g)}<b>${label(g)}</b><small>${count(g)}</small></a>`;
    const empty = (rival) => (rival ? tr`Esta comunidad no tiene enemigos.` : tr`Esta comunidad no tiene aliados.`);
    if (!edit)
      return `<div class="cg-partners">${[false, true]
        .map((rival) => gallery(rival ? tr`Enemigos` : tr`Aliados`, partners(rival).map(card), empty(rival)))
        .join('')}</div>`;
    const rival = parte === 'enemigos';
    const suyos = all.filter((g) => !!g.rival === rival);
    const recibidas = suyos.filter((g) => g.status === 'received').length;
    const requests = (state, title, emptyMsg) =>
      `<section class="cg-block"><h2>${title}</h2>${
        suyos
          .filter((g) => g.status === state)
          .map((g) =>
            allyRow(
              g,
              (state === 'received' ? action('alliance', tr`Aceptar`, g.id, 'accept', true) : '') +
                action('alliance', state === 'sent' ? tr`Cancelar solicitud` : tr`Rechazar`, g.id, 'remove'),
            ),
          )
          .join('') || msg(emptyMsg)
      }</section>`;
    const panelBtn = (id, title) =>
      `<button type="button" data-caction="affTab" data-target="${id}" ${active(id === 'list')}>${title}</button>`;
    const nombre = rival ? tr`Enemigos` : tr`Aliados`;
    return `<section class="cg-partners"><div class="cg-tabs">${panelBtn('list', nombre)}${panelBtn('requests', tr`Solicitudes${recibidas ? ` (${recibidas})` : ''}`)}</div>
      <div data-aff="list">
        <div class="cg-block"><div>${allowAffiliates ? action('compose', rival ? tr`Declarar enemigo` : tr`Enviar solicitud de aliado`) : `<small>${tr`Las solicitudes están desactivadas en Configuración.`}</small>`}</div>
        <div data-compose hidden><p>${tr`La relación se muestra cuando la acepta el propietario de la otra comunidad.`}</p>
        <form class="cg-search" data-cform="affiliates">${icon('search')}<input type="search" name="query" required maxlength="40" placeholder="${tr`Buscar comunidad por nombre o ID`}" aria-label="${tr`Nombre o ID de la comunidad`}"><button>${tr`Buscar`}</button></form>
        <div data-ally-results></div></div></div>
        ${gallery(
          nombre,
          partners(rival).map(
            (g) =>
              `<article>${card(g)}<details class="cg-menu"><summary aria-label="${tr`Opciones para ${esc(g.name)}`}">•••</summary><div>${action('alliance', rival ? tr`Retirar enemistad` : tr`Retirar alianza`, g.id, 'remove')}</div></details></article>`,
          ),
          empty(rival),
          12,
          '',
          true,
        )}</div>
      <div data-aff="requests" hidden>${requests('received', tr`Solicitudes recibidas`, tr`No hay solicitudes pendientes.`)}${requests('sent', tr`Solicitudes enviadas`, tr`No hay solicitudes enviadas.`)}</div></section>`;
  }

  function publicPage() {
    const section = privateWall
      ? publicGames && key === 'tienda'
        ? shop()
        : (publicGames ? gameList() : '') +
          `<section class="cg-gate">${icon('group')}<h2>${c.role === 'request' ? tr`Solicitud enviada` : c.paused ? tr`Ingreso en pausa` : tr`Aprobación manual`}</h2><p>${c.role === 'request' ? tr`El equipo revisará tu solicitud para entrar.` : c.paused ? tr`El equipo ha pausado las solicitudes temporalmente.` : me?.handle ? tr`Solicita unirte para participar en los foros y eventos de esta comunidad.` : tr`Inicia sesión y elige un nombre público para solicitar acceso.`}</p><small>${tr`Solo los miembros pueden ver publicaciones, eventos y participantes.`}</small></section>`
      : key === 'publicaciones'
        ? foro.foro()
        : key === 'eventos'
          ? events()
          : key === 'tienda'
            ? shop()
            : key === 'afiliados'
              ? affiliations()
              : key === 'miembros'
                ? membersHidden
                  ? msg(tr`Solo los miembros pueden consultar la lista de participantes.`)
                  : directoryMembers()
                : foro.anuncios() + gameList() + foro.principales();
    return (
      header() +
      section +
      aboutModal() +
      `</div>${membersHidden ? '' : `<dialog class="cg-modal cg-members-modal" data-members-modal aria-label="${tr`Miembros`}"><button class="square" type="button" data-close aria-label="${tr`Cerrar`}">${icon('close')}</button>${directoryMembers()}</dialog>`}`
    );
  }

  function imageField(kind, title) {
    const hint = kind === 'icon'
      ? ''
      : tr`La foto de portada es panorámica. Para que se vea nítida, súbela de 1920×608 o más`;
    return `<section class="cg-block cg-media-card"><h2>${title}</h2>
      ${hint ? `<small class="cg-subcopy">${hint}</small>` : ''}
      <label title="${tr`PNG, JPG o WebP`}" class="cg-drop ${kind === 'cover' ? 'cg-drop-wide' : ''}" data-drop="${kind}">
        <div data-caption="${title}">${c[kind] ? imagen(imageUrl(c[kind]), { forma: kind === 'icon' ? 1 : 960 / 304, ancho: '175px', alt: title }) : kind === 'icon' ? badge(c) : icon('group')}</div>
        <div>${tr`Arrastrar una imagen aquí`}<small>${tr`- o -`}</small><span class="cg-upload-choice">${tr`Selecciona una imagen en tu equipo`}<input type="file" aria-label="${tr`Selecciona una imagen para ${title}`}" accept="image/png,image/jpeg,image/webp" data-image="${kind}"></span></div>
      </label>
      <div class="cg-save"><button class="btn primary" type="button" data-caction="upload" data-target="${kind}" disabled>${tr`Guardar`}</button>${c[kind] ? action('clear', tr`Eliminar`, kind) : ''}</div></section>`;
  }

  function infoAdminSection() {
    return (
      imageField('icon', tr`Emblema`) +
      imageField('cover', tr`Foto de portada`) +
      `<section class="cg-block cg-info-card"><h2>${tr`Descripción`}</h2>${infoForm(c)}</section>` +
      `<section class="cg-block cg-info-card">
        <h2>${tr`Información`}</h2>
        <div class="cg-meta-row">
          <div><small>${tr`Propietario`}</small><b>${creator ? markedName(creator.handle, creator) : '—'}</b></div>
          <div class="cg-meta-actions">
            ${!reserved ? `<a class="btn" href="${path('propiedad')}">${tr`Cambiar propietario ↗`}</a>` : ''}
            <a class="btn cg-danger-outline" href="${path('pausa')}">${c.paused ? tr`Reactivar grupo` : tr`Desactivar grupo ↗`}</a>
          </div>
        </div>
        <div class="cg-meta-row">
          <div><small>${tr`Nombre`}</small><div class="cg-locked-input"><span>${esc(c.name)}</span>${icon('lock')}</div></div>
        </div>
        ${c.clubId ? `<div class="cg-meta-row"><div><small>${tr`ID de la comunidad`}</small><b>#${c.clubId}</b></div>${action('copyClub', tr`Copiar ID`, String(c.clubId))}</div>` : ''}
        ${reserved ? reservation : ''}
      </section>`
    );
  }

  function permissionsPanel(r) {
    return (
      customForm(
        'clubRank',
        `<input type="hidden" name="rank" value="${r.id || ''}">` +
          `<label class="cg-counted-field"><span>${tr`Nombre`}</span><input name="name" maxlength="22" required minlength="2" value="${esc(r.name || '')}" data-char-count><small class="cg-counter">${(r.name || '').length}/22</small></label>` +
          colorPicker(r.color || 0, tr`Color del rol`) +
          (r.id
            ? ''
            : `<h3>${tr`Permisos iniciales`}</h3>` +
              checkbox('publish', tr`Escribir publicaciones y respuestas en el foro`, !!r.publish) +
              checkbox('announce', tr`Publicar anuncios destacados en Inicio`, !!r.announce) +
              checkbox('events', tr`Crear y organizar eventos de la comunidad`, !!r.events)),
        r.id ? tr`Guardar configuración` : tr`Crear rol`,
      ) + (r.id ? `<div class="cg-role-danger">${action('removeClubRank', tr`Eliminar rol`, r.id)}</div>` : '')
    );
  }

  function roleSettings() {
    const fixed = (id) =>
      action(
        'rank',
        `<span class="cg-role-symbol cg-${id}">${icon(id === 'owner' ? 'star' : id === 'mod' ? 'settings' : 'group')}</span><span>${roleName(id)}</span>`,
        id,
      );
    return `<section class="cg-roles" aria-label="${tr`Roles y permisos`}">
      <div class="cg-role-sidebar">
        ${fixed('owner')}
        ${fixed('mod')}
        ${ranks.map((r) => action('rank', `<span class="cg-role-symbol" style="color:${legible(tinta(r.color))}">${icon('group')}</span><span>${esc(r.name)}</span>`, r.id)).join('')}
        ${fixed('member')}
        ${ranks.length < 12 ? action('rank', tr`Crear rol`, 'new') : `<small>${tr`Máximo de 12 roles alcanzado.`}</small>`}
      </div>
      <div data-rank-body></div>
      <dialog class="cg-modal cg-assign-modal" data-assign-modal aria-label="${tr`Agregar miembros al rol`}">
        <div class="cg-modal-head">
          <h3 data-assign-title>${tr`Agregar miembros`}</h3>
          <button type="button" class="square" data-close-assign aria-label="${tr`Cerrar`}">${icon('close')}</button>
        </div>
        <label class="cg-search">${icon('search')}<input type="search" data-assign-search placeholder="${tr`Buscar miembro de la comunidad`}"></label>
        <div class="cg-member-rows" data-assign-list></div>
      </dialog>
    </section>`;
  }

  function fillRank(id, panel = 'permissions') {
    const r = ranks.find((x) => x.id === id);
    if (id === 'new') return `<div class="cg-role-create"><h3>${tr`Crear nuevo rol`}</h3>${permissionsPanel({ publish: !c.restricted })}</div>`;
    const fixed = !r,
      highest = id === 'owner',
      elevated = highest || id === 'mod';
    const rows = members.filter((p) => (p.rank || p.role) === id);
    const controls = `<div class="cg-tabs">${[
      ['permissions', tr`Permisos`],
      ['members', tr`Miembros (${rows.length})`],
      ['settings', tr`Configuración`],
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
          <label class="cg-search">${icon('search')}<input type="search" data-role-member-filter placeholder="${tr`Buscar miembros`}"></label>
          ${canAdd ? `<button type="button" class="btn primary" data-caction="openAssignModal" data-target="${id}">${tr`Agregar miembros`}</button>` : ''}
        </div>` +
        `<div class="cg-member-rows" data-role-rows>${
          rows.map((p) => `<div class="cg-user" data-role-person="${esc(plain(p.handle))}">${person(p)}${actions(p)}</div>`).join('') ||
          msg(tr`Ningún miembro tiene este rol todavía.`)
        }</div>`
      );
    }
    if (panel === 'settings') {
      return (
        controls +
        (fixed
          ? `<div class="cg-info-banner">${icon('lock')}<span>${tr`<b>${roleName(id)}</b> es un rol base del sistema. Su color e insignia son fijos.`}</span></div>`
          : customForm(
              'clubRank',
              `<input type="hidden" name="rank" value="${r.id}">` +
                `<input type="hidden" name="publish" value="${r.publish ? '1' : ''}">` +
                `<input type="hidden" name="announce" value="${r.announce ? '1' : ''}">` +
                `<input type="hidden" name="events" value="${r.events ? '1' : ''}">` +
                `<label class="cg-counted-field"><span>${tr`Nombre`}</span><input name="name" maxlength="22" required minlength="2" value="${esc(r.name)}" data-char-count><small class="cg-counter">${r.name.length}/22</small></label>` +
                colorPicker(r.color || 0, tr`Color del rol`),
              tr`Guardar configuración`,
            ) + `<div class="cg-role-danger">${action('removeClubRank', tr`Eliminar rol`, r.id)}</div>`)
      );
    }
    const read = (labelText, on, hint = '') =>
      `<label class="check"><input type="checkbox" disabled ${on ? 'checked' : ''}><span>${labelText}${hint ? `<small>${hint}</small>` : ''}</span></label>`;
    const rights =
      read(tr`Administrar roles y jerarquía`, highest, tr`Crear, editar colores y asignar roles personalizados.`) +
      read(tr`Nombrar o retirar moderadores`, highest) +
      read(tr`Aceptar o rechazar solicitudes para unirse`, elevated) +
      read(tr`Expulsar y bloquear miembros`, elevated, tr`Solo el propietario puede actuar sobre moderadores.`) +
      read(tr`Configurar perfil, imágenes y enlaces sociales`, highest) +
      read(tr`Consultar registro de auditoría y datos analíticos`, elevated) +
      read(tr`Administrar aliados y enemigos`, highest);
    const paused = c.paused
      ? `<p class="cg-reservation">${tr`La pausa impide publicar y crear eventos. Los permisos guardados se aplicarán al reactivar la comunidad.`}</p>`
      : '';
    const perms = fixed
      ? `<section class="form-ui">${read(tr`Publicar y responder en categorías del foro`, elevated || !c.restricted)}${read(tr`Crear anuncios en la página de Inicio`, elevated)}${read(tr`Crear y organizar eventos`, elevated)}</section>`
      : customForm(
          'setRights',
          `<input type="hidden" name="rank" value="${id}">${checkbox('publish', `<span>${tr`Publicar y responder en categorías del foro`}<small>${tr`Permite crear publicaciones y comentarios.`}</small></span>`, r.publish)}${checkbox('announce', `<span>${tr`Crear anuncios en la página de Inicio`}<small>${tr`Publica avisos destacados con imagen o texto.`}</small></span>`, r.announce)}${checkbox('events', `<span>${tr`Crear y organizar eventos`}<small>${tr`Programa actividades visibles en Eventos.`}</small></span>`, r.events)}<button type="reset" class="btn">${tr`Cancelar`}</button>`,
          tr`Guardar`,
        );
    const section = (part, title) =>
      `<button type="button" data-caction="rights" data-target="${part}" aria-pressed="${part === (fixed ? 'general' : 'publish')}">${title}</button>`;
    return (
      controls +
      `<div class="cg-rights-tabs">${section('general', tr`General`)}${section('publish', tr`Comunidad`)}${section('create', tr`Creación`)}</div>
       <div data-rights="general" ${fixed ? '' : 'hidden'}><section class="form-ui">${rights}</section></div>
       <div data-rights="publish" ${fixed ? 'hidden' : ''}>${paused}${perms}</div>
       <div data-rights="create" hidden><section class="form-ui">${read(tr`Administrar categorías de foros`, highest)}${read(tr`Ver ganancias y enviar pagos en Stars`, highest)}${read(tr`Destacar publicaciones como anuncios`, elevated)}${read(tr`Moderar publicaciones y cancelar eventos ajenos`, elevated)}</section>
       <p class="cg-subcopy">${tr`El permiso individual para publicar experiencias desde ROME Studio se asigna por miembro en <a href="${path('gestionar')}">Miembros</a>`}.</p></div>
       ${r ? `<div class="cg-role-ref"><small>${tr`ID del rol · ${r.id}`}</small>${action('copyRank', tr`Copiar ID`, r.id)}</div>` : ''}`
    );
  }

  function ownerSettings() {
    const target = members.find((p) => p.id === c.successor);
    const candidates = members.filter((p) => p.id !== me.id);
    return `<h2>${tr`Cambiar propietario`}</h2><p>${tr`Selecciona un miembro de confianza. Tendrá siete días para aceptar. Al aceptar, recibirá el control de la comunidad y tú pasarás a moderador. La comunidad perderá su verificación hasta una nueva revisión.`}</p>
      ${c.successor ? `<div class="cg-user">${target ? person(target) : tr`Oferta pendiente`}${action('clubOwner', tr`Cancelar oferta`, '', 'cancel')}</div>` : candidates.length ? customForm('transfer', `<label>${tr`Nuevo propietario`}<select name="target" required><option value="">${tr`Selecciona un miembro`}</option>${candidates.map((p) => `<option value="${p.id}">@${esc(p.handle)}${p.userId ? ' · ID ' + p.userId : ''}</option>`).join('')}</select></label>`, tr`Proponer cambio`) : msg(tr`No hay otros miembros disponibles.`)}`;
  }

  function moderation() {
    const slowDescriptions = [
      [0, tr`Desactivado`, tr`Sin límite adicional de espera entre publicaciones de la comunidad.`],
      [120, tr`Lento`, tr`1 publicación o respuesta cada 2 minutos por participante.`],
      [300, tr`Más lento`, tr`1 publicación o respuesta cada 5 minutos por participante.`],
      [600, tr`Lo más lento`, tr`1 publicación o respuesta cada 10 minutos por participante.`],
    ];
    return `<section class="cg-block">
      <h2>${tr`Configuración de actividad`}</h2>
      ${
        owner
          ? `<form data-cform="slowMode" class="form-ui">
              <fieldset class="cg-options cg-slow-options">
                <legend>${tr`Modo lento`}</legend>
                <p class="cg-subcopy">${tr`Los miembros tendrán restricciones de frecuencia al enviar publicaciones y respuestas en los foros de la comunidad.`}</p>
                ${slowDescriptions
                  .map(
                    ([s, title, hint]) =>
                      `<label class="cg-radio-row"><input type="radio" name="slow" value="${s}" ${(c.slow || 0) === s ? 'checked' : ''}><span><b>${title}</b><small>${hint}</small></span></label>`,
                  )
                  .join('')}
              </fieldset>
              <div class="cg-save"><button class="btn primary">${tr`Guardar modo lento`}</button></div>
            </form>
            <section class="cg-words-panel" data-words-panel>
              <h2>${tr`Palabras bloqueadas`}</h2>
              <p class="cg-subcopy">${tr`Las publicaciones y respuestas que contengan palabras o frases de esta lista se bloquearán automáticamente. Usa <code>*</code> al principio o al final para coincidencias parciales. Separa varias con comas (máx. 50).`}</p>
              <form data-cform="addBlockedWord" class="form-ui cg-word-add">
                <label class="cg-counted-field">
                  <span>${tr`Añadir palabra o frase`}</span>
                  <input name="newWord" maxlength="160" placeholder="${tr`Ingresa una palabra o varias separadas por comas`}" data-char-count>
                  <small class="cg-counter">0/160</small>
                </label>
                <div class="cg-save"><button type="submit" class="btn primary">${tr`Añadir`}</button></div>
              </form>
              <div class="cg-line cg-words-head">
                <b data-words-title>${tr`Lista activa (${(c.words || []).length})`}</b>
                <div class="cg-pager" data-words-pager ${(c.words || []).length > 8 ? '' : 'hidden'}>
                  <button type="button" data-word-step="-1" aria-label="${tr`Anterior`}">‹</button>
                  <span data-word-page>1 / 1</span>
                  <button type="button" data-word-step="1" aria-label="${tr`Siguiente`}">›</button>
                </div>
              </div>
              <div class="cg-words-list" data-words-list></div>
            </section>`
          : `<p>${tr`Modo lento ${c.slow ? tr`activo cada ${c.slow / 60} minutos` : tr`desactivado`}.`}</p>`
      }
    </section>`;
  }

  function audit() {
    const logs = c.audit || [];
    return `<div class="cg-line"><h2>${tr`Registro de auditoría`}</h2><div class="cg-tools"><label class="cg-search">${icon('search')}<input type="search" data-filter-log placeholder="${tr`Buscar usuario`}" aria-label="${tr`Buscar usuario`}"></label>
    <select data-log-kind aria-label="${tr`Filtrar por acción`}"><option value="">${tr`Filtrar por acción`}</option>${Array.from(new Set(logs.map((l) => l.action)), (k) => `<option value="${esc(k)}">${logLabels[k] || tr`Otros cambios`}</option>`).join('')}</select></div></div>
    <section class="cg-audit-table"><div class="cg-log cg-log-head"><b>${tr`Fecha`}</b><b>${tr`Usuario@@tabla`}</b><b>${tr`Descripción`}</b></div>${logs.map((e) => `<div class="cg-log" data-log="${esc(e.action)}" data-name="${esc(plain(e.person.handle))}"><small>${when(e.stamp)}</small>${person(e.person)}<span>${logLabels[e.action] || tr`Cambió la comunidad`}</span></div>`).join('')}<p class="cg-empty" data-no-logs ${logs.length ? 'hidden' : ''}>${tr`Sin actividad registrada.`}</p></section>`;
  }

  function forumsAdminSection() {
    return `<section class="cg-block">
      <div class="cg-line">
        <h2>${tr`Categorías`}</h2>
        ${categories.length < 12 ? action('compose', tr`Añadir categoría`, '', '', true) : `<small>${tr`Máximo de 12 categorías`}</small>`}
      </div>
      <div data-compose hidden>${customForm('clubCategory', field('name', tr`Nombre de la categoría (ej. Global Chat, Ayuda)`, 32, 2), tr`Añadir categoría`)}</div>
      <details class="cg-cat">
        <summary><span><b>${tr`General`}</b> <small>${tr`· Categoría predeterminada`}</small></span></summary>
        <p class="cg-subcopy">${tr`Todas las comunidades incluyen <b>Anuncios</b> y <b>General</b>. Los permisos de publicación configurados en Roles se aplican automáticamente.`}</p>
      </details>
      ${
        categories
          .map(
            (g) => `<details class="cg-cat">
              <summary><span><b>${esc(g.name)}</b></span></summary>
              ${customForm('clubCategory', `<input type="hidden" name="target" value="${g.id}">` + field('name', tr`Nombre de la categoría`, 32, 2, esc(g.name)), tr`Guardar nombre`)}
              <div class="cg-cat-perms">
                <b>${tr`Permisos de categoría del foro`}</b>
                <small>${tr`Respeta los roles con permiso de publicación en el foro${c.restricted ? tr` (actualmente restringido a equipo y roles autorizados)` : tr` (abierto a miembros)`}.`}</small>
              </div>
              <div class="cg-line">
                <small>${tr`Si eliminas esta categoría, sus publicaciones pasarán a General.`}</small>
                ${action('removeCategory', tr`Eliminar categoría`, g.id)}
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
    return `<section class="cg-visits"><div class="cg-line"><h3>${tr`Aperturas diarias (30 días)`}</h3>${visitSeries.length ? action('visitCsv', tr`Descargar CSV diario`) : ''}</div>
      <div class="cg-readings"><div>${tr`Últimos 30 días`}<strong>${c.visits30.toLocaleString(region)}</strong></div><div>${tr`Hoy · UTC`}<strong>${c.visitsToday.toLocaleString(region)}</strong></div></div>
      ${
        visitSeries.length
          ? `<div class="cg-chart" aria-label="${tr`Aperturas diarias en UTC`}">${visitSeries.map((v, i) => `<button type="button" data-day="${i}" aria-label="${tr`${dateAt(i)} · ${v} aperturas`}" aria-pressed="${i === 29}"><i style="height:${Math.max(2, Math.round((v * 100) / peak))}%;opacity:${v ? 1 : 0.2}"></i></button>`).join('')}</div>
      <div class="cg-line"><small>${dateAt(0)}</small><output data-day-readout>${tr`${dateAt(29)} · ${visitSeries[29]} aperturas`}</output><small>${tr`Hoy`}</small></div>`
          : ''
      }
      <small>${tr`Varias aperturas pueden corresponder a la misma persona.`}</small></section>`;
  }

  function analyticsAdminSection() {
    return `<section class="cg-block cg-analytics">
      <div class="cg-info-banner">
        ${icon('info')}
        <span>${tr`Consulta las métricas agregadas de participación, visitas y publicaciones de la comunidad sin exponer datos personales.`}</span>
        ${action('csv', tr`Exportar CSV`)}
      </div>
      <div class="cg-line">
        <h2>${tr`Datos analíticos`}</h2>
        <div class="cg-tools">
          <select data-days aria-label="${tr`Periodo`}">
            <option value="7">${tr`Últimos 7 días`}</option>
            <option value="30">${tr`Últimos 30 días`}</option>
            <option value="90">${tr`Últimos 90 días`}</option>
          </select>
        </div>
      </div>
      <div class="cg-analytics-grid" data-analytics-top></div>
      <div class="cg-analytics-cols">
        <div>
          <h3>${tr`Foros`}</h3>
          <div class="cg-stats" data-analytics-forums></div>
        </div>
        <div>
          <h3>${tr`Anuncios y acceso`}</h3>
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
      [tr`Visitas de la comunidad`, visitsPeriod],
      [tr`Miembros`, c.members],
      [tr`Publicaciones y respuestas`, range?.total ?? 0],
      [tr`Autores activos`, range?.people ?? 0],
      [tr`Comentarios / respuestas`, range?.replies ?? 0],
      [tr`Anuncios publicados`, range?.announcements ?? 0],
      [tr`Solicitudes pendientes`, c.stats?.requests ?? 0],
    ];
  }

  function admin() {
    const paginas = ajustes({ c, featured, links: socialLinksList(), checkbox, path, esc, action, customForm });
    const sideItems = [
      ['configurar', tr`Información`, owner],
      ['nivel', tr`Nivel de la comunidad`, true],
      ['acceso', tr`Configuración`, owner],
      ['enlaces', tr`Enlaces de redes sociales`, owner],
      ['ingresos', tr`Ganancias`, owner],
      ['gestionar', tr`Miembros`, true],
      ['roles', tr`Roles`, owner, tr`Nuevo`],
      ['moderacion', tr`Moderación de contenido`, true],
      ['alianzas', tr`Afiliados`, owner],
      ['registro', tr`Registro de auditoría`, true],
      ['foros', tr`Foros`, owner],
      ['datos', tr`Datos analíticos`, true],
    ].filter((x) => x[2]);

    let body;
    if (owner && key === 'configurar') body = infoAdminSection();
    else if (key === 'nivel') body = paginas.nivel();
    else if (owner && key === 'acceso') body = paginas.configuracion({ showFunds: showFundsPublic, showGames: showExperiences, allowAffiliates, reserved });
    else if (owner && key === 'propiedad') body = reserved ? reservation : ownerSettings();
    else if (owner && key === 'pausa')
      body = `<h2>${c.paused ? tr`Reactivar comunidad` : tr`Desactivar comunidad`}</h2><p>${tr`Durante la pausa se conservará el contenido. No se podrá entrar, escribir, reaccionar ni crear eventos.`}</p>${action('pause', c.paused ? tr`Reactivar comunidad` : tr`Desactivar temporalmente`, '', '', !c.paused)}<hr>${reserved ? reservation : `<h3>${tr`Eliminar comunidad`}</h3><p>${tr`Se perderán de forma permanente los roles, eventos y publicaciones.`}</p>${btn('deleteClub', tr`Eliminar comunidad`, c.id, '', 'minor')}`}`;
    else if (owner && revenuePages.includes(key) && fundsMod) body = fundsMod.panel(icon, key, esc);
    else if (owner && key === 'roles') body = roleSettings();
    else if (owner && key === 'alianzas') body = affiliations(true);
    else if (owner && key === 'foros') body = forumsAdminSection();
    else if (owner && key === 'enlaces') body = paginas.enlaces();
    else if (key === 'moderacion') body = moderation();
    else if (key === 'registro') body = audit();
    else if (key === 'datos') body = analyticsAdminSection();
    else if (['gestionar', 'solicitudes', 'bloqueados'].includes(key)) body = directoryMembers(true);
    else
      body = `<h2>${tr`Administración`}</h2><p>${tr`Tu rol permite moderar miembros, publicaciones y eventos, además de consultar la actividad.`}</p><a class="btn primary" href="${path('gestionar')}">${tr`Administrar miembros ›`}</a>`;

    const submenus = {
      ingresos: [
        ['ingresos', tr`Resumen`],
        ['ventas', tr`Ventas`],
        ['fondos', tr`Pagos`],
      ],
      alianzas: [
        ['alianzas', tr`Aliados`],
        ['alianzas/enemigos', tr`Enemigos`],
      ],
    };
    const abierta = key + (parte ? '/' + parte : '');
    const renderNavItem = ([k, t, , pill]) => {
      const sub = submenus[k];
      const isAct =
        k === key ||
        (k === 'ingresos' && revenuePages.includes(key)) ||
        (k === 'gestionar' && ['solicitudes', 'bloqueados'].includes(key)) ||
        (k === 'acceso' && ['pausa', 'propiedad'].includes(key));
      const link = `<a ${active(isAct)} href="${path(k)}"><span>${t}</span>${pill ? `<em class="cg-nav-pill">${pill}</em>` : sub ? icon('next') : ''}</a>`;
      if (!sub) return link;
      return `<div class="cg-nav-group">${link}<div class="cg-nav-sub">${sub.map(([id, name]) => `<a ${active(id === abierta)} href="${path(id)}">${name}</a>`).join('')}</div></div>`;
    };

    return `<section class="cg-settings">
      <div class="cg-line cg-admin-head">
        <div>
          <h1>${tr`Configurar ${label(c)}`}</h1>
          ${creator ? `<small>${tr`De ${markedName(creator.handle, creator)}`}</small>` : ''}
          ${owner && c.clubId ? `<small class="cg-head-funds">${tr`Fondos de la comunidad`} <span class="cg-star-amt">${icon('star')}<b data-head-funds>—</b></span></small>` : `<small>${count(c)}</small>`}
        </div>
        <a class="cg-back-link" href="${path()}">${tr`Volver a Comunidad →`}</a>
      </div>
      <div class="cg-panels">
        <aside>${sideItems.map(renderNavItem).join('')}</aside>
        <div>${body}</div>
      </div>
    </section>`;
  }

  view.bindCommunity = (root, { handle, again: recargar, valid }) => {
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
    const again = async () => {
      const y = scrollY;
      await recargar();
      scrollTo(0, y);
    };
    if (rapido) {
      const barra = node('.cg-inner .cg-tabs') || node('.cg-panels');
      if (barra && !!node('.cg-settings') === rapido.config)
        scrollTo(0, Math.min(rapido.y, barra.getBoundingClientRect().top + scrollY - 44));
    }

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
    let pendingPostImage = null;
    const subir = (kind, archivo) => subirFoto(c.id, kind, archivo, get().token, toast);
    let blockedWords = [...(c?.words || [])];

    function renderBlockedWords() {
      const listEl = node('[data-words-list]');
      if (!listEl) return;
      const perPage = 8;
      const pages = Math.max(1, Math.ceil(blockedWords.length / perPage));
      wordPage = Math.min(Math.max(1, wordPage), pages);
      const titleEl = node('[data-words-title]');
      if (titleEl) titleEl.textContent = tr`Lista activa (${blockedWords.length})`;
      const pager = node('[data-words-pager]');
      if (pager) {
        pager.hidden = blockedWords.length <= perPage;
        node('[data-word-page]').textContent = `${wordPage} / ${pages}`;
        node('[data-word-step="-1"]').disabled = wordPage <= 1;
        node('[data-word-step="1"]').disabled = wordPage >= pages;
      }
      if (!blockedWords.length) {
        listEl.innerHTML = `<p class="cg-empty">${tr`No hay palabras o frases bloqueadas.`}</p>`;
        return;
      }
      const start = (wordPage - 1) * perPage;
      listEl.innerHTML = blockedWords
        .slice(start, start + perPage)
        .map(
          (w, idx) => `<div class="cg-word-row">
            <span>${esc(w)}</span>
            <div class="cg-word-actions">
              <button type="button" class="btn" data-edit-word="${start + idx}">${tr`Editar`}</button>
              <button type="button" class="btn" data-del-word="${start + idx}">${tr`Eliminar`}</button>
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
      node('[data-topics]').innerHTML = foro.topicList(qVal, ordVal);
      root
        .querySelectorAll('[data-caction=forum]')
        .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.target === foro.abierta())));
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
          <article class="cg-stat-card"><span>${tr`Visitas de la comunidad`}</span><div><strong>${Number(visitsVal).toLocaleString(region)}</strong>${pill(deltaPct)}</div></article>
          <article class="cg-stat-card"><span>${tr`Miembros`}</span><div><strong>${Number(c.members || 0).toLocaleString(region)}</strong>${pill(0)}</div></article>`;
      }
      const forumsEl = node('[data-analytics-forums]');
      if (forumsEl) {
        forumsEl.innerHTML = [
          [tr`Publicaciones y respuestas`, range.total ?? 0],
          [tr`Autores que participaron`, range.people ?? 0],
          [tr`Comentarios / respuestas`, range.replies ?? 0],
        ]
          .map(([t, v]) => `<article><span>${t}</span><strong>${Number(v).toLocaleString(region)}</strong></article>`)
          .join('');
      }
      const adsEl = node('[data-analytics-ads]');
      if (adsEl) {
        adsEl.innerHTML = [
          [tr`Anuncios publicados`, range.announcements ?? 0],
          [tr`Visitas hoy · UTC`, c.visitsToday ?? 0],
          [tr`Solicitudes pendientes`, c.stats?.requests ?? 0],
        ]
          .map(([t, v]) => `<article><span>${t}</span><strong>${Number(v).toLocaleString(region)}</strong></article>`)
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
            ? info(a).name.localeCompare(info(b).name, idioma)
            : Number(a.dataset.groupIndex) - Number(b.dataset.groupIndex),
      );
      let n = 0;
      for (const card of cards) {
        card.hidden = !!criteria && !filters[criteria](info(card));
        if (!card.hidden) n++;
      }
      node('.cg-cards').replaceChildren(...cards);
      node('[data-group-count]').textContent = tr`${n} de ${groups.length} en esta lista`;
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
          badge(d) + `<h3>${esc(d.name || tr`Tu comunidad`)}</h3><p>${esc(d.about || tr`Añade una descripción.`)}</p>`;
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
      const archivo = await prepararFoto(file, kind).catch((err) => toast(err.message));
      if (!archivo || !valid() || selections[kind] !== attempt) return;
      pics[kind] = archivo;
      node(`[data-drop="${kind}"]>div`).innerHTML = `<img src="${vista(kind, archivo)}" alt="${tr`Vista previa`}">`;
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
        if (!extraMembers.size) list.innerHTML = msg(tr`No hay miembros con esos datos.`);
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
              ? tr`Este nombre está reservado. Elige otro para tu comunidad.`
              : tr`Ya existe una comunidad con ese nombre. Elige otro.`;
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
        toast(['post', 'forumPost'].includes(op) ? tr`Publicado` : tr`Cambios guardados`);
      });

    // Publicar se activa cuando ya hay algo escrito
    const revisarEnvio = (form) => {
      const listo = form.elements.body.value.trim() && (!form.elements.title?.required || form.elements.title.value.trim());
      form.querySelector('.btn.primary').disabled = !listo;
    };

    root.addEventListener('input', (e) => {
      const el = e.target;
      if (el.form?.matches('[data-cform=richPost], .cg-comment-form')) revisarEnvio(el.form);
      if (el.hasAttribute('data-comment')) {
        el.style.height = 'auto';
        el.style.height = el.scrollHeight + 2 + 'px';
      }
      if (el.hasAttribute('data-char-count')) {
        const counter = el.closest('.cg-counted-field')?.querySelector('.cg-counter');
        if (counter) counter.textContent = `${el.value.length}/${el.maxLength}`;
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
        const archivo = await prepararFoto(file, 'post').catch((err) => toast(err.message));
        if (!archivo || !valid()) return;
        pendingPostImage = { archivo };
        const preview = el.closest('.cg-editor-shell')?.querySelector('[data-post-preview]');
        if (preview) {
          preview.hidden = false;
          preview.innerHTML = `<img src="${vista('post', archivo)}" alt="${tr`Adjunto`}"><button type="button" class="btn" data-clear-post-img>${tr`Quitar imagen`}</button>`;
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
              toast(tr`Rol actualizado`);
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
          // Si ya se subio y fallo lo demas, no la volvemos a subir
          if (img && !img.nombre) {
            const subida = await subir('post', img.archivo);
            if (!subida) return;
            img.nombre = subida.image;
          }
          try {
            await api('forumPost', img ? { ...payload, image: img.nombre } : payload);
          } catch (err) {
            if (!img || err.status !== 400) throw err;
            delete img.nombre;
            return toast(tr`No se pudo publicar la imagen. Vuelve a intentarlo o quítala.`);
          }
          pendingPostImage = null;
          if (valid()) {
            foro.elegir(chosen);
            location.hash = path(isAd ? '' : 'publicaciones');
            toast(tr`Publicado`);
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
          return toast(tr`Máximo 50 palabras de hasta 32 caracteres (* solo al inicio o final).`);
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
            toast(tr`Configuración guardada`);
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
                  parte === 'enemigos'
                    ? action('alliance', tr`Declarar enemigo`, g.id, 'rival')
                    : action('alliance', tr`Solicitar alianza`, g.id, 'ask', true),
                ),
              )
              .join('') || msg(tr`Sin comunidades disponibles con ese nombre o ID.`);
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
            tr`¿Ofrecer la propiedad a @${target.handle}? Si acepta, perderás el control de la comunidad y se retirará la verificación.`,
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
          return toast(tr`Completa el título y una URL HTTPS válida de X, YouTube, Discord o Roblox.`);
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
            toast(tr`Enlaces sociales guardados`);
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
          return toast(tr`Elige una fecha futura dentro de los próximos 12 meses.`);
      }
      if (op === 'clubRank') {
        d.color = Number(d.color);
        for (const k of ['publish', 'announce', 'events']) d[k] = !!d[k];
      }
      save(op, d);
    });

    root.addEventListener('click', (e) => {
      const tinte = e.target.closest('[data-tinte]');
      if (tinte) return elegirTinte(tinte);
      const enlace = e.target.closest('a[href]');
      if (enlace && c && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
        if (enlace.dataset.crumb) foro.elegir(enlace.dataset.crumb);
        if ((enlace.hash + '/').startsWith(path() + '/'))
          salto = { slug: path().split('/')[1], c, myGroups, leido, y: scrollY, config: !!node('.cg-settings') };
        return;
      }
      const fila = e.target.closest('.cg-post-fila');
      if (fila && !e.target.closest('button, details') && !String(getSelection())) {
        fila.querySelector('.cg-reply-link').click();
        return;
      }

      const pickCat = e.target.closest('[data-pick-cat]');
      if (pickCat) {
        const form = pickCat.closest('form');
        form.elements.chosenCategory.value = pickCat.dataset.pickCat;
        form.querySelectorAll('[data-pick-cat]').forEach((b) => b.setAttribute('aria-pressed', String(b === pickCat)));
        const titleInput = form.elements.title;
        if (pickCat.dataset.pickCat === 'announcements') titleInput.removeAttribute('required');
        else titleInput.setAttribute('required', '');
        revisarEnvio(form);
        return;
      }

      const fmtBtn = e.target.closest('[data-fmt]');
      if (fmtBtn) {
        const area = fmtBtn.closest('.cg-editor-shell')?.querySelector('textarea');
        if (!area) return;
        const start = area.selectionStart, end = area.selectionEnd;
        const sel = area.value.slice(start, end) || 'texto';
        const kind = fmtBtn.dataset.fmt;
        const marca = { bold: '**', italic: '_', underline: '__', strike: '~~', code: '`' }[kind];
        const lineas = sel.split('\n');
        const rep = marca
          ? marca + sel + marca
          : (start ? '\n' : '') +
            lineas.map((t, i) => (kind === 'numbers' ? `${i + 1}. ` : kind === 'list' ? '• ' : '> ') + t).join('\n');
        if (area.value.length - (end - start) + rep.length <= area.maxLength) {
          area.setRangeText(rep, start, end, 'end');
          area.dispatchEvent(new Event('input', { bubbles: true }));
        }
        area.focus();
        return;
      }

      if (e.target.closest('[data-clear-post-img]')) {
        pendingPostImage = null;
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
        const next = prompt(tr`Editar palabra o frase bloqueada:`, cur);
        if (next === null) return;
        const cleaned = next.trim();
        if (!cleaned) {
          blockedWords.splice(idx, 1);
        } else {
          if (cleaned.length > 32 || cleaned.includes(',') || !cleaned.replace(/[\s*]/g, '') || cleaned.slice(1, -1).includes('*')) {
            return toast(tr`Máximo 32 caracteres, sin comas y con * solo al inicio o final.`);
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

      if (op === 'recheck')
        return handle(async () => {
          await again();
          toast(tr`Nivel comprobado`);
        });

      if (op === 'formatBar') {
        const barra = b.closest('.cg-editor-shell').querySelector('.cg-format-bar');
        barra.hidden = !barra.hidden;
        return;
      }

      if (op === 'openAssignModal') {
        const modal = node('[data-assign-modal]');
        if (!modal) return;
        const rName = target === 'mod' ? tr`Moderador` : ranks.find((x) => x.id === target)?.name || tr`Rol`;
        node('[data-assign-title]').textContent = tr`Agregar miembros a ${rName}`;
        const candidates = members.filter((m) => m.role !== 'owner' && (m.rank || m.role) !== target);
        node('[data-assign-list]').innerHTML =
          candidates
            .map(
              (m) =>
                `<div class="cg-user" data-assign-candidate="${esc(plain(m.handle))}">${person(m, false)}${roleTag(m)}<button type="button" class="btn primary" data-assign-pick="${m.id}" data-assign-to="${target}">${tr`Asignar`}</button></div>`,
            )
            .join('') || msg(tr`Todos los miembros elegibles ya tienen este rol.`);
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
          ? tr`¿Permitir que @${member.handle} publique experiencias en nombre de ${c.name} desde ROME Studio?`
          : tr`¿Retirar a @${member.handle} el permiso para publicar experiencias en nombre de ${c.name}?`;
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
            toast(op === 'copyClub' ? tr`ID de comunidad copiado` : tr`ID de rol copiado`);
          } catch {
            prompt(op === 'copyClub' ? tr`Copia el ID de la comunidad` : tr`Copia el ID del rol`, target);
          }
        });
      }
      if (op === 'forum') {
        foro.elegir(target);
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
        const extra = foro.localReactionsFor(post.id);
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
          if (cardEl) cardEl.outerHTML = foro.postCard(post, cardEl.dataset.modo);
        });
      }
      if (op === 'clubOwner') {
        if (
          confirm(
            value === 'accept'
              ? tr`¿Aceptar la propiedad de esta comunidad? Se retirarán la verificación y los permisos de publicación anteriores.`
              : tr`¿Cancelar el cambio de propietario?`,
          )
        )
          save(op, { action: value });
        return;
      }
      if (op === 'pause') {
        if (confirm(c.paused ? tr`¿Reactivar la comunidad?` : tr`¿Pausar ingresos, publicaciones y eventos?`))
          save('clubPolicy', { paused: !c.paused });
        return;
      }
      if (op === 'removeCategory') {
        if (confirm(tr`¿Quitar la categoría y mover sus publicaciones a General?`))
          save('clubCategory', { target, remove: true });
        return;
      }
      if ((op === 'csv' || op === 'visitCsv') && manage) {
        const days = node('[data-days]')?.value || '30';
        const csv =
          op === 'visitCsv'
            ? [tr`Día UTC,Aperturas`, ...visitSeries.map((n, i) => [dateAt(i), n].join(','))].join('\r\n')
            : [
                tr`Métrica,Días,Total`,
                ...metrics(days).map(([title, n], i) => [title, i < 2 ? tr`Actual` : days, n].join(',')),
              ].join('\r\n');
        const link = document.createElement('a');
        link.download = op === 'visitCsv' ? 'rome-aperturas-30d.csv' : 'rome-comunidad-' + days + 'd.csv';
        link.href = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }));
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 2000);
        return;
      }
      if (op === 'alliance') {
        if (value === 'remove' && !confirm(tr`¿Confirmas esta acción? ${b.textContent}`)) return;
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
            toast(tr`Enlace copiado`);
          } catch {
            prompt(tr`Copia el enlace de la comunidad`, url);
          }
        });
      if (
        ['clear', 'cancelClubEvent', 'removeClubRank'].includes(op) &&
        !confirm(tr`¿Confirmas esta acción? ${b.textContent}`)
      )
        return;
      if (op === 'clear') return save('clubImage', { kind: target, clear: true });
      if (op === 'upload')
        return handle(async () => {
          b.disabled = true;
          b.textContent = tr`Subiendo…`;
          try {
            const subida = await subir(target, pics[target]);
            if (subida && valid()) {
              await again();
              toast(tr`Imagen actualizada`);
            }
          } finally {
            b.disabled = false;
            b.textContent = tr`Guardar`;
          }
        });
      save(op, { target, enabled: value === '1' });
    });
  };

  if (detail && manage && adminPages.includes(key)) return admin();
  return `<div class="cg-layout">${sidebar()}<div class="cg-main">${detail ? publicPage() : create ? newPage() : directory()}</div></div>`;
}

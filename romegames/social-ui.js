import { region, tr, trApi } from './idioma.js?v=1';
import {launchPanel,setupLaunch} from './studio-link.js?v=27';
import { markedName, nameError } from './accounts.js?v=26';
import { colors, tinta, character } from './appearance.js?v=24';
import { icon } from './icons.js?v=9';
import { imagen, fondo } from './imagen.js?v=2';
import { dressing } from './dressing.js?v=32';
import { preview } from './visor.js?v=4';
import { friends, face, localDisplayName, strip, retryContacts, profilePage, wireProfile, wirePeople } from './friends.js?v=33';
import { landscape, sceneLabels } from './escenas.js?v=4';
import { applySkin, defaults, normalizeTheme, savedTheme, styles } from './temas.js?v=25';
import { mailbox } from './bandeja.js?v=30';
import { central } from './chat-comun.js?v=13';
import { muelle } from './chat-muelle.js?v=13';
import { readAccount } from './lecturas.js?v=5';
import { request } from './api.js?v=13';
import { cloudKey, cloudOn, cloudSupported } from './launch.js?v=42';

const pages = {
  amigos: tr`Mis amistades`,
  mensajes: tr`Mensajes`,
  mercado: tr`Mercado`,
  inventario: tr`Inventario`,
  nueva: tr`Crear comunidad`,
  personas: tr`Buscar personas`,
  perfil: tr`Perfil`,
  editar: tr`Mi perfil`,
  avatar: tr`Mi Personaje`,
  comunidades: tr`Comunidades`,
  comunidad: tr`Comunidad`,
  crear: tr`Crear`,
  reportar: tr`Denunciar`,
  denuncias: tr`Denuncias`,
  partida: tr`Mi partida`,
};
const relations = {
  ask: tr`Añadir amigo`,
  accept: tr`Aceptar`,
  decline: tr`Ignorar`,
  cancel: tr`Cancelar solicitud`,
  remove: tr`Eliminar amistad`,
  follow: tr`Seguir`,
  unfollow: tr`Dejar de seguir`,
  block: tr`Bloquear`,
  unblock: tr`Desbloquear`,
};
const skeleton = `<div class="cg-skeleton" role="status" aria-label="${tr`Cargando la comunidad`}"><i></i><i></i><i></i><i></i><i></i></div>`;
const roles = { owner: tr`Fundador`, mod: tr`Moderador`, member: tr`Miembro`, request: tr`Solicitud`, banned: tr`Expulsado` };
const when = (stamp) => new Date(stamp * 1000).toLocaleString(region, { dateStyle: 'medium', timeStyle: 'short' });
const btn = (action, label, id = '', value = '', style = '') =>
  `<button type="button" class="btn ${style}" data-do="${action}" data-id="${id}" data-value="${value}">${label}</button>`;
const nav = (path, label, style = '') => `<a class="btn ${style}" href="#${path}">${label}</a>`;
const report = (kind, id) => nav('reportar/' + kind + '/' + id, tr`Denunciar`, 'minor');
const invite = `<button class="btn primary" data-act="account">${tr`Iniciar sesión o crear cuenta`}</button>`;
const submit = (label) => `<button class="btn primary">${label}</button>`;
const checkbox = (name, label, on) =>
  `<label class="check"><input type="checkbox" name="${name}" ${on ? 'checked' : ''}>${label}</label>`;
const field = (name, label, limit, min = 0, value = '', area = false) =>
  `<label>${label}${area ? `<textarea rows="3" name="${name}"` : `<input name="${name}" value="${value}"`} maxlength="${limit}" ${min ? 'required minlength="' + min + '"' : ''}>${area ? value + '</textarea>' : ''}</label>`;
const form = (key, body, label, id = '') =>
  `<form class="form-ui" data-op="${key}" data-id="${id}">${body}<div>${submit(label)}</div></form>`;
const box = (body) => `<section class="surface">${body}</section>`;
const searchBox = (label, q) =>
  `<form class="finder" data-op="search"><input type="search" aria-label="${label}" placeholder="${label}" maxlength="${label.includes('comunidades') ? 40 : 26}" name="query"  value="${q}">${submit(tr`Buscar`)}</form>`;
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
  const centro = central({ get, api, refresh });
  const game = (op, fields) => api(op, fields, 'play');
  const error = (e) =>
    (e.code === 'friend_limit' && (e.friendLimit
      ? tr`Alcanzaste el límite de ${e.friendLimit} amigos. Elimina una amistad para añadir otra.`
      : tr`Alcanzaste tu límite de amigos.`)) ||
    (e.code === 'peer_friend_limit' && tr`Esta persona ya alcanzó su límite de amigos.`) ||
    nameError(e.code) ||
    {
      400: tr`Revisa los datos. Usa un nombre válido y evita los nombres reservados.`,
      401: tr`Inicia sesión para continuar.`,
      403: tr`Tu cuenta no tiene acceso a esta acción.`,
      404: tr`No se encontró este contenido o perfil.`,
      409: tr`El nombre ya existe o se actualizó la partida. Actualiza la página.`,
      429: tr`Has hecho varias solicitudes. Inténtalo en un minuto.`,
    }[e.status] ||
    tr`No se pudo conectar. Vuelve a intentarlo.`;
  const person = (p, open = true) =>
    `<${open ? 'a href="#perfil/' + (p.userId || p.id) + '"' : 'span'} class="id-card"><span class="portrait">${character(p.avatar, true)}</span><span><b>${markedName('@' + p.handle, p)}</b>${p.role ? `<small>${roles[p.role]}</small>` : ''}</span></${open ? 'a' : 'span'}>`;
  const editPrompt = () => (get().social.profile ? nav('editar', tr`Elegir un nombre público`, 'primary') : invite);
  const editHelp = () =>
    box(
      `<h2>${tr`Tu perfil de jugador`}</h2><p>${tr`Con un nombre público puedes hacer amigos, seguir a otros jugadores y participar en comunidades.`}</p>${editPrompt()}`,
    );
  const badge = c => `<span class="club-emblem" style="--ink:${tinta(c.color)}">${icon(['game','bolt','trophy','group','build','heart','compass','star'][c.emblem] || 'group')}</span>`;
  const profile = (id,me,view)=>profilePage({id,me,view,get,api,editHelp,nav,rel,report,editPrompt,esc,badge});
  // Las comunidades se cargan al entrar para no retrasar el resto del portal.
  async function create(me) {
    const instructions = launchPanel(me)+`    ${box(`<details><summary>${tr`Portadas, revisión y actualizaciones`}</summary>
      <p>${tr`Cualquier jugador con perfil público puede presentar una propuesta. Para actualizar un juego, indica su título y resume los cambios. El equipo confirmará la autoría antes de activar una versión.`}</p>
      <p>${tr`Prepara una portada de formato horizontal 16:9 con texto legible, un icono cuadrado y capturas de la partida. Estos son dos ejemplos del catálogo.`}</p>
      <div class="card-grid guide-covers">${get()
        .games.slice(0, 2)
        .map(
          (g) =>
            `<a href="#juego/${g.gameId || g.id}">${imagen(g.cover, { forma: 16 / 9, ancho: '420px', alt: tr`Portada de ${g.title}` })}<strong>${esc(g.title)}</strong></a>`,
        )
        .join('')}</div>
      <p>${tr`En la propuesta describe los controles, plataformas y permisos sobre los recursos. El equipo revisa el arranque, el guardado y el paquete de distribución antes de publicarlo. Conserva en privado el proyecto editable y las credenciales.`}</p>
    </details>`)}
    ${box(`<details><summary>${tr`Cómo usar el Personaje en tu juego`}</summary><p>${tr`Guarda ambos archivos .gd del SDK en la misma carpeta. En una exportación compatible, añade rome_player.gd en Proyecto → Ajustes del proyecto → Autoload con el nombre JugadorROME. Consulta JugadorROME.aspecto o llama a JugadorROME.aplicar(modelo) sobre un modelo compatible de Romevox. Un diccionario vacío indica que debes conservar el personaje original.`}</p><p>${tr`En JavaScript usa <code>window.ROMEPlayer.getAvatar()</code>. Recibes los colores en hexadecimal, la vista <code>dim</code> (2 o 3), <code>motion</code> (0 a 3), la expresión y el emblema. Los campos <code>cap</code>, <code>back</code>, <code>glasses</code> y <code>jacket</code> corresponden a artículos del inventario. Cero indica una ranura vacía. El SDK monta la ropa y los accesorios en los cuerpos R6 y R15, incluida la proyección plana. En JavaScript, getWearables() entrega las mallas de creador indicadas por custom. Para premiar a un jugador usa <code>JugadorROME.conceder("res://premios/visera.glb")</code>. El recolector del SDK prepara los modelos referenciados y su manifiesto para revisión junto al juego. El pelo <code>hair</code> y su tinte <code>hairColor</code> se pueden combinar con gorros. Conserva <code>costume</code> para montar las piezas incluidas. El campo <code>hat</code> mantiene la compatibilidad con los accesorios básicos. El juego no recibe los datos de tu cuenta.`}</p></details>`)}`;
    if (!me) return instructions + invite;
    const dash = await game('dashboard');
    return (
      instructions +
      dash.games
        .map((d) => {
          const g = get().games.find((g) => g.id === d.game);
          if (!g) return '';
          return box(`<h2>${esc(g.title)}</h2><p>${tr`${d.visits} visitas · ${d.live} jugando ahora · ${d.traffic.reduce((n, x) => n + x.visits, 0)} visitas en los últimos ${d.traffic.length} días con actividad`}</p>
      <div class="cluster"><a class="btn primary" href="#gestionar/${g.gameId || g.id}/ficha">${tr`Configurar juego`}</a><a class="btn" href="#gestionar/${g.gameId || g.id}/estadisticas">${tr`Estadísticas`}</a></div>
      <div class="cluster">${['public', 'invite', 'private'].map((mode, i) => btn('visibility', [tr`Público`, tr`Por invitación`, tr`Privado`][i], g.id, mode, mode === d.mode ? 'primary' : '')).join('')}</div>
      ${form('invite', field('handle', tr`Nombre público del jugador`, 24, 3), tr`Invitar`, g.id)}
      ${d.guests.map((p) => `<div class="cluster">${person(p)}${btn('revoke', tr`Quitar acceso`, g.id, p.id)}</div>`).join('')}
      <details><summary>${tr`Versiones y actividad`}</summary>${d.releases.map((r) => `<p>${tr`v${r.version} · ${esc(trApi(r.notes))}`}<br><small>${tr`${esc(trApi(r.license))} · SHA-256 <code>${r.sha}</code>`}</small></p>`).join('')}
      ${d.traffic.map((t) => `<p>${tr`${t.day} · ${t.visits} visitas`}</p>`).join('')}</details>`);
        })
        .join('') +
      (me.handle
        ? box(
            `<h2>${tr`Proponer un juego`}</h2>` +
              form(
                'submit',
                field('title', tr`Título`, 60, 2) +
                  field('description', tr`Descripción y controles`, 600, 12, '', true) +
                  field('license', tr`Autoría y permisos de uso`, 100, 3),
                tr`Enviar propuesta`,
              ),
          )
        : editHelp()) +
      dash.submissions
        .map((s) =>
          box(`<h3>${esc(s.title)} · ${esc(trApi(s.status))}</h3>${s.packageBytes?`<p>${tr`Romevox Studio · ${(s.packageBytes/1048576).toFixed(1)} MB · ${s.publisher?tr`Comunidad ${esc(s.groupName||tr`no disponible`)}`:tr`Cuenta personal`}`}</p>`:""}<p>${esc(s.description)}</p><small>${esc(s.license)}</small>
    ${s.note && s.note.action !== 'aceptada' ? `<p><b>${tr`Lo que dice quien lo revisó:`}</b> ${esc(s.note.reason)}</p>` : ''}
    ${s.own && s.packageBytes && s.status === 'pendiente' ? `<p><a class="btn primary" href="#envio/${esc(s.id)}">${tr`Jugar en privado`}</a></p>` : ''}`),
        )
        .join('')
    );
  }
  const editCovers = {
    slate: tr`Grafito`,
    aurora: tr`Aurora`,
    sunset: tr`Atardecer`,
    orbit: tr`Órbita`,
    sakura: tr`Flor de cerezo`,
    pixel: tr`Arcade`,
    ocean: tr`Océano`,
    eclipse: tr`Eclipse`,
  };

  let studioCheckAt = 0;
  async function refreshStudioPresence() {
    const { token, social } = get();
    if (!token || !social?.profile?.handle) return false;
    if (Date.now() - studioCheckAt < 45000 && typeof social.studioConnected === 'boolean') {
      return social.studioConnected;
    }
    studioCheckAt = Date.now();
    try {
      const res = await request('studio', { op: 'status' }, token);
      social.studioConnected = Number(res?.connected) > 0;
    } catch {
      social.studioConnected = false;
    }
    return social.studioConnected;
  }

  async function renderEditProfile(me, view) {
    const [{ social }] = [get(), await refreshStudioPresence()];
    const full = me.handle ? await api('profile', { id: me.id }).catch(() => null) : null;
    const rawTheme = full?.theme || {};
    const curCover = rawTheme.cover || 'slate';
    const curSkin = rawTheme.skin && Object.hasOwn(sceneLabels, rawTheme.skin.scene) ? normalizeTheme(rawTheme.skin) : null;
    const curFrame = rawTheme.frame || 'none';
    const curZoom = Number.isInteger(rawTheme.zoom) ? rawTheme.zoom : 100;
    const curLastSeen = !!full?.shareLastSeen;
    const disp = localDisplayName(me);
    const vis = me.presence || (me.showOnline ? 'friends' : 'none');
    const meWithStatus = {
      ...me,
      online: vis !== 'none',
      studio: vis !== 'none' && !!social.studioConnected,
      playing: vis !== 'none' && document.body.classList.contains('playing') ? 'active' : '',
    };

    const isScene = curCover === 'theme' ? !!curSkin : Object.hasOwn(sceneLabels, curCover);
    const sceneId = curCover === 'theme' && curSkin ? curSkin.scene : isScene ? curCover : '';
    const bgName = curCover === 'theme' && curSkin
      ? `${sceneLabels[curSkin.scene]} · ${styles[curSkin.pattern] || tr`Paisaje`}`
      : sceneLabels[curCover] || editCovers[curCover] || tr`Grafito`;
    const dotAttr = sceneId
      ? `data-foto="${landscape(sceneId)}" style="background-image:url('${landscape(sceneId)}')"`
      : `data-cover="${esc(editCovers[curCover] ? curCover : 'slate')}"`;

    view.editState = { me, disp, curCover, curSkin, curFrame, curZoom, curLastSeen };

    return `<section class="pe-wrap">
      <div class="pe-top">
        <a class="pe-back" href="${me.handle ? '#perfil' : '#inicio'}">${icon('back')} ${tr`Volver`}</a>
      </div>
      <div class="pe-hero">
        <button type="button" class="pe-avatar-btn" data-pe-open="background" title="${tr`Cambiar fondo del perfil`}">
          <span class="pe-avatar-bg" ${dotAttr}></span>
          ${face(meWithStatus)}
        </button>
      </div>

      <div class="pe-card" role="list">
        <button type="button" class="pe-row" data-pe-open="displayName" role="listitem">
          <span class="pe-label">${tr`Nombre de visualización`}</span>
          <span class="pe-val"><b data-pe-val="displayName">${esc(disp || tr`Sin definir`)}</b>${icon('next')}</span>
        </button>
        <button type="button" class="pe-row" data-pe-open="handle" role="listitem">
          <span class="pe-label">${tr`Nombre de usuario`}</span>
          <span class="pe-val"><b data-pe-val="handle">${me.handle ? '@' + esc(me.handle) : tr`Elegir nombre`}</b>${icon('next')}</span>
        </button>
        <button type="button" class="pe-row" data-pe-open="bio" role="listitem">
          <span class="pe-label">${tr`Biografía`}</span>
          <span class="pe-val"><span class="pe-bio-clip" data-pe-val="bio">${esc(me.bio || tr`Añade una biografía`)}</span>${icon('next')}</span>
        </button>
        <a class="pe-row" href="#avatar" role="listitem">
          <span class="pe-label">${tr`Editar Personaje`}</span>
          <span class="pe-val">${icon('next')}</span>
        </a>
      </div>

      <div class="pe-card" role="list">
        <button type="button" class="pe-row" data-pe-open="background" role="listitem">
          <span class="pe-label">${tr`Fondo del perfil`}</span>
          <span class="pe-val">
            <span class="pe-bg-preview">
              <small data-pe-val="bgName">${esc(bgName)}</small>
              <i class="pe-bg-ring" data-pe-swatch ${dotAttr}></i>
            </span>
            ${icon('next')}
          </span>
        </button>
      </div>

      <div class="pe-foot-links">
        <a href="#configuracion/privacidad">${icon('settings')} ${tr`Privacidad, quién puede unirse y estado de conexión ›`}</a>
      </div>

      <dialog class="pe-dialog" data-pe-modal="displayName" aria-labelledby="pe-title-disp">
        <form data-pe-form="displayName">
          <div class="pe-dialog-head">
            <h2 id="pe-title-disp">${tr`Nombre de visualización`}</h2>
            <button type="button" class="square" data-pe-close aria-label="${tr`Cerrar`}">${icon('close')}</button>
          </div>
          <p class="pe-hint">${tr`Tu nombre de visualización aparece destacado en tu perfil y en la lista de amigos. Tu @nombre de usuario sigue siendo tu identificador único.`}</p>
          <label class="pe-field">
            <span>${tr`Nombre de visualización`}</span>
            <input name="displayName" maxlength="24" minlength="2" required value="${esc(disp)}" placeholder="${esc(me.handle || tr`Tu nombre`)}">
            <small class="pe-count">${disp.length} / 24</small>
          </label>
          <div class="pe-dialog-actions">
            <button type="button" class="btn" data-pe-close>${tr`Cancelar`}</button>
            <button type="submit" class="btn primary">${tr`Guardar`}</button>
          </div>
        </form>
      </dialog>

      <dialog class="pe-dialog" data-pe-modal="handle" aria-labelledby="pe-title-handle">
        <form data-pe-form="handle">
          <div class="pe-dialog-head">
            <h2 id="pe-title-handle">${tr`Nombre de usuario`}</h2>
            <button type="button" class="square" data-pe-close aria-label="${tr`Cerrar`}">${icon('close')}</button>
          </div>
          <p class="pe-hint">${tr`Usa de 3 a 24 letras, números o guiones bajos (_), empezando por una letra.`}</p>
          <label class="pe-field">
            <span>${tr`Nombre de usuario`}</span>
            <input name="handle" maxlength="24" minlength="3" required pattern="[A-Za-z][A-Za-z0-9_]{2,23}" value="${esc(me.handle || '')}" placeholder="${tr`Ej. PimpoliDev`}">
            <small class="pe-count">${(me.handle || '').length} / 24</small>
          </label>
          <div class="pe-dialog-actions">
            <button type="button" class="btn" data-pe-close>${tr`Cancelar`}</button>
            <button type="submit" class="btn primary">${tr`Guardar`}</button>
          </div>
        </form>
      </dialog>

      <dialog class="pe-dialog" data-pe-modal="bio" aria-labelledby="pe-title-bio">
        <form data-pe-form="bio">
          <div class="pe-dialog-head">
            <h2 id="pe-title-bio">${tr`Biografía`}</h2>
            <button type="button" class="square" data-pe-close aria-label="${tr`Cerrar`}">${icon('close')}</button>
          </div>
          <p class="pe-hint">${tr`Los jugadores verán esta descripción en tu perfil. Evita compartir datos personales o de contacto.`}</p>
          <label class="pe-field">
            <span>${tr`Acerca de ti`}</span>
            <textarea name="bio" rows="4" maxlength="160" placeholder="${tr`Cuéntale a la comunidad qué te gusta crear o jugar...`}">${esc(me.bio || '')}</textarea>
            <small class="pe-count">${(me.bio || '').length} / 160</small>
          </label>
          <div class="pe-dialog-actions">
            <button type="button" class="btn" data-pe-close>${tr`Cancelar`}</button>
            <button type="submit" class="btn primary">${tr`Guardar`}</button>
          </div>
        </form>
      </dialog>

      <dialog class="pe-dialog pe-bg-dialog" data-pe-modal="background" aria-labelledby="pe-title-bg">
        <form data-pe-form="background">
          <div class="pe-dialog-head">
            <h2 id="pe-title-bg">${tr`Fondo del perfil`}</h2>
            <button type="button" class="square" data-pe-close aria-label="${tr`Cerrar`}">${icon('close')}</button>
          </div>
          <div class="pe-bg-stage" data-pe-stage ${dotAttr}>
            ${face(meWithStatus)}
          </div>
          <h3>${tr`Paisajes en pixel art`}</h3>
          <div class="pe-bg-grid">
            ${Object.entries(sceneLabels)
              .map(([id, title]) => {
                const checked = (curCover === id || (curCover === 'theme' && curSkin?.scene === id));
                return `<label class="pe-bg-choice">
                  <input type="radio" name="bgChoice" value="scene:${id}" ${checked ? 'checked' : ''}>
                  <span data-foto="${landscape(id)}" style="background-image:url('${landscape(id)}')"></span>
                  <small>${esc(title)}</small>
                </label>`;
              })
              .join('')}
          </div>
          <h3>${tr`Fondos degradados`}</h3>
          <div class="pe-bg-grid pe-bg-gradients">
            ${Object.entries(editCovers)
              .map(([id, title]) => {
                const checked = curCover === id;
                return `<label class="pe-bg-choice">
                  <input type="radio" name="bgChoice" value="cover:${id}" ${checked ? 'checked' : ''}>
                  <span data-cover="${id}"></span>
                  <small>${esc(title)}</small>
                </label>`;
              })
              .join('')}
          </div>
          <div class="pe-bg-options">
            <label>${tr`Zoom del fondo`}
              <input type="range" name="zoom" min="100" max="180" step="5" value="${curZoom}">
            </label>
            <a href="#temas">${tr`Personalizar colores en Estudio de Temas ›`}</a>
          </div>
          <div class="pe-dialog-actions">
            <button type="button" class="btn" data-pe-close>${tr`Cancelar`}</button>
            <button type="submit" class="btn primary">${tr`Guardar fondo`}</button>
          </div>
        </form>
      </dialog>
    </section>`;
  }

  async function content(page, slug, key, me, q, view) {
    const g = get().games.find((g) => g.id === slug);
    if (page === 'crear') return create(me);
    if (page === 'perfil') {
      if (me?.handle && (!slug || slug === me.id || String(slug) === String(me.userId))) {
        await refreshStudioPresence();
      }
      return profile(slug, me, view);
    }
    if (['avatar', 'mercado', 'inventario'].includes(page)) return '<div data-editor></div>';
    if (page === 'mensajes')
      return me?.handle
        ? '<div data-chat></div>'
        : `<section class="blank-state">${icon('message')}<h2>${tr`Conversa con tus amigos`}</h2><p>${tr`Crea un perfil y añade amigos para compartir juegos y mensajes. El chat se activa solo si los dos lo permiten.`}</p>${editPrompt()}</section>`;
    if (page === 'personas' || page === 'amigos')
      return friends({ api, slug, q, me, esc, rel, editHelp, searchBox, games: get().games, page });
    if (['comunidades', 'nueva', 'comunidad'].includes(page)) {
      const { communityPage } = await import('./comunidades.js?v=30');
      return communityPage({ page, slug, key, me, q, view, api, get, esc, icon, colors,
        markedName, person, roles, nav, report, btn, when, field, checkbox, editPrompt, editHelp, toast });
    }
    if (!me)
      return page === 'partida'
        ? box(
            `<h2>${tr`Guardado local y en la nube`}</h2><p>${tr`Los juegos se guardan en el navegador. Inicia sesión para activar una copia en tu cuenta.`}</p>` +
              invite,
          )
        : editHelp();
    if (page === 'editar') return renderEditProfile(me, view);
    if (page === 'partida' && g) {
      if (!cloudSupported(g)) return box(`<h2>${esc(g.title)}</h2><p>${tr`Este juego todavía no admite partidas en la nube.`}</p>${nav('juego/' + (g.gameId || g.id), tr`Volver al juego`)}`);
      const data = await game('read', { game: g.id });
      const on = cloudOn(me, g);
      return box(`<h2>${esc(g.title)}</h2><p>${data.stamp ? tr`Última copia en la nube · ${when(data.stamp)}` : tr`Todavía no hay una copia en la nube.`}</p>
      <p>${on ? tr`Guardado automático activado. Al jugar se conserva tu progreso en este navegador y en tu cuenta.` : tr`Sincronización desactivada en este navegador. Tu partida se guarda aquí y la copia en la nube se conserva sin cambios.`}</p>
      <p>${tr`Si ambas partidas tienen cambios distintos, podrás elegir con cuál continuar al abrir el juego.`}</p>
      <div class="cluster">${btn('cloud', on ? tr`Desactivar sincronización` : tr`Activar sincronización`, g.id, '', 'primary')}
      ${data.backup ? btn('restore', tr`Recuperar copia anterior`, g.id, String(data.rev)) : ''}${nav('juego/' + (g.gameId || g.id), tr`Volver al juego`)}</div>`);
    }
    if (
      page === 'reportar' &&
      ['person', 'game', 'club', 'post', 'message'].includes(slug) &&
      /^[a-z0-9-]{1,64}$/.test(key || '')
    ) {
      return box(`<h2>${tr`Comunicar un problema`}</h2><p>${tr`Describe lo que pasó. Si se trata de una copia, incluye el enlace a la obra original y la fecha de publicación. No incluyas datos personales.`}</p>
      ${form('report', field('reason', tr`Motivo`, 500, 5, '', true) + field('evidence', tr`Enlace o referencia opcional`, 300), tr`Enviar denuncia`, key)}`);
    }
    if (page === 'denuncias') {
      const data = await api('flags');
      return (
        data.list
          .map((r) =>
            box(`<h3>${esc(trApi(r.status))} · ${when(r.stamp)}</h3><p>${esc(r.reason)}</p><p>${esc(r.evidence)}</p><small>${esc(trApi(r.category))} · ${esc(r.target)}</small>`),
          )
          .join('') || box(tr`No hay denuncias.`)
      );
    }
    return nav('inicio', tr`Volver al inicio`);
  }

  async function show(page, slug, key, valid, q = '') {
    const { social } = get(),
      me = social.profile;
    main.innerHTML = page === 'comunidad' ? skeleton : `<div class="loading">${tr`Cargando…`}</div>`;
    let html;
    const view = {};
    try {
      if (['amigos', 'personas'].includes(page) && get().token && !me && social.offline)
        throw Object.assign(new Error(tr`Sin conexión`), {status: social.retryAt > Date.now() ? 429 : 0});
      html = await content(page, slug, key, me, q, view);
    } catch (e) {
      html = ['amigos', 'personas'].includes(page) && get().token && ![401,403].includes(e.status)
        ? box(retryContacts(e))
        : box(`<p>${error(e)}</p>${nav('inicio', tr`Inicio`)}`);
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
      return mailbox(node('[data-chat]'), {api, me, slug, key, esc, toast, get, refresh, handle, centro});
    if (node('.profile-view')) {
      preview(node('.profile-view'),view.look);
      wireProfile(root,toast,{api,handle,view,valid,get,refresh});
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
    if (page === 'editar' && view.editState) {
      const st = view.editState;
      const openDialog = (kind) => {
        const dlg = root.querySelector(`[data-pe-modal="${kind}"]`);
        if (dlg && !dlg.open) dlg.showModal();
      };
      if (!st.me.handle) openDialog('handle');
      root.addEventListener('input', (ev) => {
        const inp = ev.target;
        const countEl = inp.closest('.pe-field')?.querySelector('.pe-count');
        if (countEl && inp.maxLength > 0) countEl.textContent = `${inp.value.length} / ${inp.maxLength}`;
        if (inp.name === 'bgChoice') {
          const stage = root.querySelector('[data-pe-stage]');
          if (!stage) return;
          const [kind, id] = inp.value.split(':');
          if (kind === 'scene') {
            stage.removeAttribute('data-cover');
            fondo(stage, landscape(id));
          } else {
            fondo(stage);
            stage.setAttribute('data-cover', id);
          }
        }
      });
      root.addEventListener('click', (ev) => {
        const opener = ev.target.closest('[data-pe-open]');
        if (opener) {
          openDialog(opener.dataset.peOpen);
          return;
        }
        if (ev.target.closest('[data-pe-close]')) {
          ev.target.closest('dialog')?.close();
          return;
        }
        if (ev.target.matches('dialog.pe-dialog')) {
          ev.target.close();
        }
      });
      root.addEventListener('submit', (ev) => {
        const f = ev.target.closest('[data-pe-form]');
        if (!f) return;
        ev.preventDefault();
        ev.stopImmediatePropagation();
        const kind = f.dataset.peForm;
        const fd = Object.fromEntries(new FormData(f));
        handle(async () => {
          if (kind === 'background') {
            if (!st.me.handle) {
              f.closest('dialog')?.close();
              openDialog('handle');
              return toast(tr`Elige primero tu @nombre de usuario.`);
            }
            const [mode, id] = String(fd.bgChoice || 'cover:slate').split(':');
            const zoom = Math.max(100, Math.min(180, Number(fd.zoom) || 100));
            const payload = mode === 'scene'
              ? {
                  cover: 'theme',
                  frame: st.curFrame,
                  zoom,
                  lastSeen: st.curLastSeen,
                  skin: defaults(id),
                }
              : {
                  cover: id,
                  frame: st.curFrame,
                  zoom,
                  lastSeen: st.curLastSeen,
                  skin: null,
                };
            await api('profileTheme', payload);
            f.closest('dialog')?.close();
            if (valid()) {
              toast(tr`Fondo del perfil actualizado`);
              await again();
            }
            return;
          }
          const nextHandle = kind === 'handle' ? fd.handle.trim() : (st.me.handle || '');
          if (!nextHandle) {
            f.closest('dialog')?.close();
            openDialog('handle');
            return toast(tr`Elige primero tu @nombre de usuario.`);
          }
          const nextDisp = kind === 'displayName' ? fd.displayName.trim() : localDisplayName(st.me);
          const nextBio = kind === 'bio' ? fd.bio.trim() : (st.me.bio || '');
          const editPayload = {
            handle: nextHandle,
            bio: nextBio,
            invites: st.me.invites !== false,
            showFriends: st.me.showFriends !== false,
            showGroups: !!st.me.showGroups,
            showFavorites: !!st.me.showFavorites,
            showGames: !!st.me.showGames,
          };
          try {
            await api('edit', { ...editPayload, displayName: nextDisp });
          } catch (err) {
            if (err.status === 400 && kind === 'displayName') {
              await api('edit', editPayload);
            } else throw err;
          }
          try {
            if (nextDisp && nextDisp !== nextHandle) {
              localStorage.setItem('rome.displayName.' + st.me.id, nextDisp);
            } else {
              localStorage.removeItem('rome.displayName.' + st.me.id);
            }
          } catch {}
          await reload();
          f.closest('dialog')?.close();
          if (valid()) {
            toast(tr`Perfil actualizado`);
            await again();
          }
        });
      });
    }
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
          toast(tr`Denuncia enviada.`);
          location.hash = 'denuncias';
        } else if (op === 'newClub') location.hash = 'comunidad/' + (result.clubId || result.id);
        else {
          toast(op === 'submit' ? tr`Propuesta enviada para revisión.` : tr`Guardado`);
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
        if (!window.confirm(tr`¿Confirmas esta acción? ${b.textContent}`)) return;
      }
      handle(async () => {
        let joinedClub;
        if (op === 'cloud') {
          try {
            localStorage.setItem(cloudKey(me, g), cloudOn(me, g) ? 'off' : 'on');
          } catch {
            return toast(tr`El navegador no permitió cambiar la preferencia de guardado.`);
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
          ask: tr`Solicitud enviada`,
          accept: tr`Amistad aceptada`,
          follow: tr`Ahora sigues a este jugador`,
          unfollow: tr`Dejaste de seguir a este jugador`,
          block: tr`Jugador bloqueado`,
        };
        toast(
          op === 'join'
            ? b.textContent.includes(tr`Solicitar`)
              ? tr`Solicitud de acceso enviada`
              : tr`Ya eres miembro de la comunidad`
            : labels[value] || tr`Cambios guardados`,
        );
      });
    });
  }
  return {
    centro,
    dock: muelle({ get, api, toast, refresh, centro }),
    home: (el) => strip(el, get(), esc, api),
    match: (page) => (Object.hasOwn(pages, page) ? pages[page] : null),
    show,
  };
}

import { idioma, idiomas, region, tr, trApi } from './idioma.js?v=1';
import { tradePanel, comparison, starsText } from './panel-pro.js?v=25';
import { request } from './api.js?v=13';
import { paginaRegalos } from './regalos.js?v=13';
import { escapeHtml as esc, markedName } from './accounts.js?v=26';
import { items, character, baseLook, equip, equippedItem } from './appearance.js?v=24';
import { icon } from './icons.js?v=9';
import { modes, preference } from './graphics.js?v=3';
import { playtime, proEnabled } from './pro.js?v=28';

function read(key) {
  try {
    return JSON.parse(localStorage.getItem('rome.' + key)) || {};
  } catch {
    return {};
  }
}
function save(key, value) {
  try {
    localStorage.setItem('rome.' + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
const themes = {
  Dinámico: { violeta: [tr`Órbita`, '#634df3'], fuego: [tr`Meteoro`, '#c24436'] },
  Tranquilo: { azul: [tr`Océano`, '#326dc5'], bosque: [tr`Bosque`, '#067a64'] },
  Especial: { rosa: [tr`Aurora`, '#af3577'], indigo: [tr`Medianoche`, '#4b45b0'] },
};
const allThemes = Object.assign({}, ...Object.values(themes));
export function browserTheme(config = read('theme')) {
  const root = document.documentElement;
  const color = Object.hasOwn(allThemes, config.theme) ? allThemes[config.theme][1] : null;
  if (color) root.style.setProperty('--accent', color);
  else root.style.removeProperty('--accent');
  root.dataset.mode = config.mode === 'contraste' ? 'contraste' : 'oscuro';
  root.toggleAttribute('data-still', !!config.still);
  // Encendido de fabrica. En alto contraste no sale, para que se lea bien
  root.toggleAttribute('data-fondo', config.fondo !== false && config.mode !== 'contraste');
}
function noticePrefs(me) {
  return {
    friends: true,
    messages: true,
    trades: true,
    muted: false,
    ...read('notice.' + (me?.id || 'guest')),
  };
}
export function inboxSettings(me) {
  const prefs = noticePrefs(me);
  return prefs.muted ? { ...prefs, friends: false, messages: false, trades: false } : prefs;
}
const sections = {
  cuenta: tr`Información de la cuenta`,
  seguridad: tr`Seguridad`,
  privacidad: tr`Restricciones de privacidad y contenido`,
  notificaciones: tr`Notificaciones`,
  estrellas: tr`Mis Stars`,
  pagos: tr`Cómo ganar Stars`,
  herramientas: tr`Herramientas`,
  familia: tr`Controles parentales`,
  permisos: tr`Permisos de la aplicación`,
  navegador: tr`Preferencias del navegador`,
};
const subpages = {
  contenido: tr`Madurez de contenido`,
  tiempo: tr`Tiempo en pantalla`,
  comunicacion: tr`Comunicación`,
  actividad: tr`Visibilidad y servidores privados`,
  amigos: tr`Amigos y contactos`,
  inventario: tr`Intercambio e inventario`,
  avisos: tr`Avisos y notificaciones`,
  bloqueados: tr`Usuarios bloqueados`,
  datos: tr`Datos de la cuenta, desactivación y eliminación`,
};
const heading = (txt) => `<h3>${txt}</h3>`;
const action = (id, title) => `<button data-act="${id}">${title}</button>`;
const row = (k, v) => `<div class="cfg-row"><span>${k}</span><span>${v}</span></div>`;
const toggle = (id, text, on) =>
  `<label class="cfg-row"><span>${text}</span><input type="checkbox" role="switch" data-pref="${id}" ${on ? 'checked' : ''}></label>`;

const starBalance = () => `<div class="cfg-stars">
  <div class="cfg-stars-summary">
    <div class="cfg-star-orbit" aria-hidden="true">${icon('star')}${icon('star')}${icon('star')}</div>
    <span>${tr`Saldo disponible`}</span>
    <strong data-stars="balance" aria-live="polite">—</strong>
    <a href="#mercado">${tr`Ir al mercado ${icon('arrow')}`}</a>
    <div class="cfg-star-progress">
      <div><span>${tr`Próxima Star jugando`}</span><span data-stars="time"></span></div>
      <progress max="60" value="0" aria-label="${tr`Progreso hacia la próxima Star`}"></progress>
    </div>
  </div>
  ${heading(tr`Ganancias acumuladas`)}
  <div class="cfg-star-totals">
    <a href="#descubrir">
      <span>${icon('game')} ${tr`Jugando`}</span>
      <strong data-stars="player">—</strong>
      <small>${tr`Ganas 1 Star por cada minuto que juegas en cualquier juego.`}</small>
      <b>${tr`Descubrir juegos ${icon('arrow')}`}</b>
    </a>
    <a href="#crear">
      <span>${icon('build')} ${tr`Como creador`}</span>
      <strong data-stars="creator">—</strong>
      <small>${tr`Recibes 1 Star por cada minuto que cada jugador pasa en tus juegos.`}</small>
      <b>${tr`Crear un juego ${icon('arrow')}`}</b>
    </a>
  </div>
  <p>${tr`Las ganancias se cuentan por separado de las 20 Stars de bienvenida. Usar Stars en el mercado solo reduce el saldo disponible.`}</p>
</div>`;

export function updateStars(root, me) {
  const panel = root?.querySelector('.cfg-stars');
  if (!panel) return;
  const stats = me?.starStats || {};
  const set = (key, label) => {
    const el = panel.querySelector(`[data-stars="${key}"]`);
    if (el.textContent !== label) el.textContent = label;
  };
  set('balance', starsText(me?.stars));
  set('player', starsText(stats.player));
  set('creator', starsText(stats.creator));
  const progress = panel.querySelector('progress');
  const seconds = stats.seconds;
  if (!Number.isInteger(seconds) || seconds < 0 || seconds >= 60) {
    set('time', tr`Sin datos`);
    progress.hidden = true;
    return;
  }
  const remaining = 60 - seconds;
  set('time', remaining === 1 ? tr`Falta 1 segundo` : tr`Faltan ${remaining} segundos`);
  progress.hidden = false;
  progress.value = seconds;
  progress.setAttribute('aria-valuetext', tr`${seconds} de 60 segundos`);
}

export async function portalAccount(ctx) {
  const { get, main, slug, page, key, login, valid, toast, route, loadState, refresh } = ctx;
  const { social, token, games } = get(),
    me = social.profile;
  const api = (op, extra = {}) => request('social', { op, ...extra }, token);
  if (page === 'regalos') {
    main.innerHTML = `<section class="cfg rg-pagina"><h1>${tr`Regalos`}</h1><div data-regalos><p class="ch-vacio">${tr`Cargando…`}</p></div></section>`;
    const lugar = main.querySelector('[data-regalos]');
    if (!me?.handle) {
      lugar.innerHTML = me ? `<a class="btn primary" href="#editar">${tr`Elegir nombre público`}</a>` : `<button class="btn primary" data-act="account">${tr`Iniciar sesión`}</button>`;
      return;
    }
    return paginaRegalos(lugar, { api, get, refresh, toast, valid });
  }
  if (page === 'intercambio' && slug === 'panel') return tradePanel(ctx, api, me);
  if (page === 'intercambio') return tradePage(ctx, api, me);
  const tab = Object.hasOwn(sections, slug) ? slug : 'cuenta';
  const nav = Object.entries(sections)
    .map(
      ([id, text]) => `<a href="#configuracion/${id}" ${id === tab ? 'aria-current="page"' : ''}>${text}</a>`,
    )
    .join('');
  const prefs = noticePrefs(me),
    config = read('theme');
  let family = Object.keys(themes).find((k) => Object.hasOwn(themes[k], config.theme)) || Object.keys(themes)[0];
  const edit = `<a href="#editar" class="cfg-edit">${tr`Editar`}</a>`;
  const provider = { rome: 'Romevox', google: 'Google', discord: 'Discord' }[social.provider] || 'Romevox';
  function themeOptions() {
    return `<div class="cfg-pills">${Object.keys(themes)
      .map((k) => `<button data-group="${k}" aria-pressed="${k === family}">${tr(k)}</button>`)
      .join('')}</div>
    <div class="cfg-choices">${Object.entries(themes[family])
      .map(
        ([id, [name, color]]) =>
          `<button data-theme="${id}" aria-pressed="${config.theme === id}"><i style="background:${color}"></i>${name}</button>`,
      )
      .join('')}</div>`;
  }
  const audience = {
    everyone: tr`Todos`,
    friends_followers_following: tr`Amigos, seguidores y usuarios que sigo`,
    friends_following: tr`Amigos y usuarios que sigo`,
    friends: tr`Amigos`,
    none: tr`Nadie`,
  };
  const chatChoices = { friends: tr`Amigos`, none: tr`Nadie` };
  const inviteChoices = { everyone: tr`Todos`, none: tr`Nadie` };
  const localPriv = me?.id ? read('privacy.' + me.id) : {};
  const effectiveAudience = (field, serverVal, fallback) => {
    if (serverVal && serverVal !== 'friends' && Object.hasOwn(audience, serverVal)) return serverVal;
    if (serverVal === 'none') return 'none';
    const cached = localPriv[field];
    if (cached && cached !== 'none' && Object.hasOwn(audience, cached) && serverVal !== 'none') return cached;
    return Object.hasOwn(audience, serverVal) ? serverVal : fallback;
  };
  const dispName = () => {
    if (me?.displayName) return me.displayName;
    try {
      const saved = localStorage.getItem('rome.displayName.' + (me?.id || ''));
      if (saved && saved.trim().length >= 2) return saved.trim().slice(0, 24);
    } catch {}
    return me?.handle || tr`Sin nombre`;
  };
  const note = (title, desc) => `<div class="cfg-text">${title}${desc ? `<small>${desc}</small>` : ''}</div>`;
  const idiomaDeLaWeb = (desc) => `<label class="cfg-mode">${note(tr`Idioma`, desc)}<select data-idioma>
      ${Object.entries(idiomas).map(([k, v]) => `<option value="${k}" lang="${k}" ${k === idioma ? 'selected' : ''}>${v}</option>`).join('')}</select></label>`;
  const card = (title, desc = '', control = '') => `<div class="cfg-card">${note(title, desc)}${control}</div>`;
  const switchRow = (
    field,
    name,
    desc,
    on,
    group = 'pref',
    disabled = false,
  ) => `<label class="cfg-card cfg-switch">
    ${note(name, desc)}<input type="checkbox" role="switch" data-${group}="${field}" ${on ? 'checked' : ''} ${disabled ? 'disabled' : ''}></label>`;
  // Solo llega de la API a quien tiene insignia
  const badgeSwitch = () =>
    typeof me.hideBadge !== 'boolean'
      ? ''
      : heading(tr`Tu insignia en los juegos`) +
        switchRow(
          'hideBadge',
          tr`Ocultar mi insignia en los juegos`,
          (me.hideBadge
            ? tr`Está oculta: ni los demás jugadores ni el juego saben que la tienes.`
            : tr`Los demás jugadores la ven junto a tu nombre.`) +
            ' ' +
            tr`El cambio se aplica desde la próxima partida a la que entres. Tu perfil público la sigue enseñando.`,
          me.hideBadge,
          'visibility',
        );
  const back = (href, title) =>
    `<a class="cfg-back" href="${href}" aria-label="${tr`${title}. Volver a la sección anterior`}">${icon('back')}${title}</a>`;
  const sublink = (href, title, desc = '') =>
    `<a class="cfg-menu" href="${href}">${note(title, desc)}${icon('next')}</a>`;
  const gameLink = (g) => '#juego/' + (g.gameId || g.id);
  const credential = () =>
    social.provider === 'rome'
      ? card(
          tr`Correo electrónico`,
          social.verified
            ? tr`Verificado`
            : social.mail
              ? tr`Vincula un correo para recuperar tu cuenta.`
              : tr`Pendiente de configuración.`,
          social.mail ? action('email', social.verified ? tr`Cambiar correo` : tr`Vincular correo`) : '',
        )
      : '';
  function selectRow(id, title, desc, choices, value) {
    return `<label class="cfg-card cfg-select-card">
      ${note(title, desc)}
      <select data-audience="${id}">
        ${Object.entries(choices)
          .map(([k, label]) => `<option value="${k}" ${value === k ? 'selected' : ''}>${label}</option>`)
          .join('')}
      </select>
    </label>`;
  }
  const presenceLegend = () => `<div class="cfg-dot-legend" aria-label="${tr`Indicadores de estado`}">
    <span><i class="cfg-dot cfg-dot-off"></i>${tr`Desconectado (sin punto)`}</span>
    <span><i class="cfg-dot cfg-dot-online"></i>${tr`En línea`}</span>
    <span><i class="cfg-dot cfg-dot-playing"></i>${tr`Jugando`}</span>
    <span><i class="cfg-dot cfg-dot-studio"></i>${tr`En Romevox Studio`}</span>
  </div>`;

  function corePrivacyControls(online, playingVis, studioVis) {
    return (
      presenceLegend() +
      selectRow(
        'presence',
        tr`¿Quién puede ver si estoy conectado?`,
        tr`Controla quién ve tu punto de estado activo en perfiles, amigos y chats.`,
        audience,
        online,
      ) +
      selectRow(
        'playingVisibility',
        tr`¿Quién puede unirse a mí en experiencias?`,
        tr`Permite ver en qué juego público estás (punto verde) y unirse desde tu perfil.`,
        audience,
        online === 'none' ? 'none' : playingVis,
      ) +
      selectRow(
        'studioVisibility',
        tr`¿Quién puede verme en Romevox Studio?`,
        tr`Muestra el punto morado cuando tienes Romevox Studio conectado a tu cuenta.`,
        audience,
        online === 'none' ? 'none' : studioVis,
      ) +
      selectRow(
        'chatAudience',
        tr`¿Quién puede chatear conmigo?`,
        tr`Mensajes privados en el portal (se conservan 30 días y pasan por un filtro de palabras).`,
        chatChoices,
        me.chat ? 'friends' : 'none',
      ) +
      selectRow(
        'invitesAudience',
        tr`¿Quién puede enviarme solicitudes de amistad?`,
        tr`Controla si otros jugadores pueden enviarte solicitudes nuevas.`,
        inviteChoices,
        me.invites !== false ? 'everyone' : 'none',
      )
    );
  }

  function profileSectionSwitches() {
    return (
      heading(tr`Mostrar en mi perfil público`) +
      switchRow(
        'showFriends',
        tr`Amigos y amigos en común`,
        tr`Solo se muestran las amistades que ambas personas hayan hecho públicas.`,
        me.showFriends !== false,
        'visibility',
      ) +
      switchRow(
        'showFollowers',
        tr`Seguidores`,
        tr`Muestra quiénes te siguen si también comparten su lista de seguidos.`,
        me.showFollowers !== false,
        'visibility',
      ) +
      switchRow(
        'showFollowing',
        tr`Siguiendo`,
        tr`Muestra a quiénes sigues si también comparten su lista de seguidores.`,
        me.showFollowing !== false,
        'visibility',
      ) +
      switchRow(
        'showGroups',
        tr`Comunidades abiertas`,
        tr`Muestra las comunidades públicas de las que formas parte.`,
        !!me.showGroups,
        'visibility',
      ) +
      switchRow(
        'showFavorites',
        tr`Experiencias favoritas`,
        tr`Muestra tus juegos públicos marcados como favoritos.`,
        !!me.showFavorites,
        'visibility',
      ) +
      switchRow(
        'showGames',
        tr`Experiencias que administro`,
        tr`Muestra los juegos públicos publicados por tu cuenta.`,
        !!me.showGames,
        'visibility',
      )
    );
  }

  function privacy() {
    const home = '#configuracion/privacidad';
    const rawOnline = me.presence || (me.showOnline ? 'friends' : 'none');
    const online = effectiveAudience('presence', rawOnline, 'friends');
    const playingVis = effectiveAudience('playingVisibility', me.playingVisibility, 'friends');
    const studioVis = effectiveAudience('studioVisibility', me.studioVisibility || localPriv.studioVisibility, 'friends');
    if (key === 'visibilidad')
      return (
        back(home, tr`Visibilidad y presencia`) +
        `<p>${tr`La actividad en experiencias o en Romevox Studio solo se muestra a quienes también pueden ver tu estado de conexión.`}</p>` +
        corePrivacyControls(online, playingVis, studioVis) +
        switchRow(
          'shareLastSeen',
          tr`Última conexión`,
          online === 'none'
            ? tr`Activa tu estado de conexión para compartir cuándo estuviste activo por última vez.`
            : tr`Quienes puedan ver tu estado verán hace cuánto estuviste conectado, sin la hora exacta.`,
          online !== 'none' && me.shareLastSeen,
          'visibility',
          online === 'none',
        ) +
        heading(tr`Servidores públicos`) +
        switchRow(
          'publicRoster',
          tr`Mostrar mi nombre y Personaje a otros jugadores`,
          tr`Permite aparecer en la lista de jugadores de un servidor público mientras juegas.`,
          !!me.publicRoster,
          'visibility',
        ) +
        badgeSwitch() +
        profileSectionSwitches() +
        sublink('#perfil', tr`Ver mi perfil público`)
      );
    if (!Object.hasOwn(subpages, key))
      return (
        heading(tr`Presencia, unión a experiencias y contacto`) +
        corePrivacyControls(online, playingVis, studioVis) +
        profileSectionSwitches() +
        heading(tr`Más opciones de privacidad`) +
        sublink(home + '/visibilidad', tr`Opciones avanzadas de visibilidad y servidores`) +
        Object.entries(subpages)
          .map(([slugKey, title]) => sublink(home + '/' + slugKey, title))
          .join('')
      );
    const details = {
      contenido: () =>
        `<p>${tr`Los juegos de Romevox aún no tienen clasificación por edad. Consulta la descripción y los controles de cada juego.`}</p>` +
        games.map((g) => sublink(gameLink(g), esc(g.title), esc(g.summary || g.genre || ''))).join(''),
      tiempo: () =>
        `<p>${tr`El navegador registra el tiempo con la pestaña visible. «Siempre» también tiene en cuenta el historial de tu cuenta en Romevox.`}</p>` +
        (proEnabled('time')
          ? '<div class="cfg-time" data-playtime></div>'
          : `<p>${tr`El registro de tiempo está desactivado.`}</p>`) +
        sublink(
          '#configuracion/herramientas',
          tr`Gestionar el registro de tiempo`,
          tr`Activa el contador o borra los tiempos de este navegador.`,
        ) +
        sublink('#biblioteca', tr`Juegos recientes`),
      comunicacion: () =>
        switchRow(
          'chat',
          tr`Chatea con amigos`,
          tr`Ambas personas deben permitir el chat. Los mensajes se conservan 30 días y pasan por un filtro de palabras.`,
          me.chat,
        ) +
        sublink('#mensajes', tr`Mensajes`) +
        sublink(home + '/bloqueados', tr`Usuarios bloqueados`) +
        sublink('#denuncias', tr`Mis denuncias`),
      actividad: () =>
        sublink(
          home + '/visibilidad',
          tr`Visibilidad`,
          tr`${audience[online]} · Estado de conexión, juego actual y perfil`,
        ) + card(tr`Servidores privados`, tr`Los juegos actuales no ofrecen servidores privados.`),
      amigos: () =>
        switchRow(
          'invites',
          tr`Solicitudes de amistad`,
          tr`Permite que otros jugadores te envíen solicitudes.`,
          me.invites,
        ) +
        sublink('#amigos', tr`Mis amistades`, tr`Consulta tus amigos, solicitudes y seguidores.`) +
        sublink('#amigos/received', tr`Solicitudes recibidas`) +
        sublink('#amigos/sent', tr`Solicitudes enviadas`),
      inventario: () =>
        switchRow(
          'trades',
          tr`Intercambios entre amigos`,
          tr`Ambas personas deben permitirlos. Desactívalos para cerrar todas las ofertas pendientes.`,
          me.exchanges,
        ) +
        sublink('#intercambio', tr`Mis intercambios`) +
        sublink(
          '#inventario',
          tr`Mi inventario`,
          tr`El perfil público solo muestra los artículos que llevas puestos.`,
        ),
      avisos: () =>
        sublink('#configuracion/notificaciones/dispositivo', tr`Avisos del navegador`) +
        sublink('#configuracion/notificaciones/social', tr`Avisos sociales`) +
        sublink('#configuracion/notificaciones/juegos', tr`Avisos de juegos`),
      bloqueados: () => `<div data-blocked aria-live="polite">${tr`Consultando usuarios bloqueados…`}</div>`,
      datos: () =>
        credential() +
        card(
          tr`Información de la cuenta`,
          tr`Consulta los datos que guarda el portal.`,
          action('privacy', tr`Tus datos`),
        ) +
        card(
          tr`Resumen del perfil`,
          tr`Descarga tu perfil, Personaje, inventario, ajustes de privacidad y juegos favoritos en un archivo JSON.`,
          `<button data-download-profile>${tr`Descargar`}</button>`,
        ) +
        card(
          tr`Historial local`,
          tr`Borra los juegos recientes y los récords de este navegador.`,
          `<button data-clear-history>${tr`Borrar`}</button>`,
        ) +
        card(
          tr`Eliminar mi cuenta`,
          tr`Se borrarán permanentemente tus datos en línea. Tendrás que confirmar antes de continuar.`,
          action('remove', tr`Eliminar`),
        ),
    };
    return back(home, subpages[key]) + details[key]();
  }
  function announcements() {
    const home = '#configuracion/notificaciones';
    const groups = {
      dispositivo: [
        tr`Notificaciones del dispositivo`,
        tr`Administrar la campana de este navegador`,
        () =>
          switchRow(
            'muted',
            tr`Silenciar avisos sociales`,
            tr`Tus mensajes, solicitudes y ofertas seguirán disponibles en sus secciones.`,
            prefs.muted,
          ) + sublink(home + '/juegos', tr`Avisos de juegos`),
      ],
      comunidades: [
        tr`Comunidades`,
        tr`Publicaciones y avisos de tus comunidades`,
        () =>
          sublink(
            '#comunidades/mias',
            tr`Mis comunidades`,
            tr`Entra en cada comunidad para consultar sus publicaciones.`,
          ) + sublink('#comunidades', tr`Buscar comunidades`),
      ],
      juegos: [
        tr`Juegos`,
        tr`Actualizaciones y eventos`,
        () => {
          const discord = social.provider === 'discord';
          const controls = games.map((g) => {
            if (discord)
              return sublink(
                gameLink(g),
                esc(g.title),
                social.prefs?.[g.id]?.alerts
                  ? tr`Avisos de Discord activos`
                  : tr`Administrar avisos en la ficha del juego`,
              );
            let active = false;
            try {
              active = !!localStorage.getItem('rome.alert.' + me.id + '.' + g.id);
            } catch {}
            return switchRow(
              g.id,
              esc(g.title),
              tr`Avisos de nuevas versiones en este navegador.`,
              active,
              'local-game',
            );
          });
          return controls.join('') + sublink('#biblioteca/avisos', tr`Ver avisos activos`);
        },
      ],
      noticias: [
        tr`Noticias de la plataforma`,
        tr`Eventos y publicaciones de Romevox`,
        () => sublink('#mensajes/news', tr`Noticias de Romevox`) + sublink('#prensa', tr`Sala de prensa`),
      ],
      social: [
        tr`Social`,
        tr`Amistades, mensajes e intercambios`,
        () =>
          (prefs.muted
            ? sublink(
                home + '/dispositivo',
                tr`Avisos silenciados`,
                tr`Pulsa para activar los avisos sociales en este navegador.`,
              )
            : '') +
          toggle('friends', tr`Solicitudes de amistad`, prefs.friends) +
          toggle('messages', tr`Mensajes nuevos`, prefs.messages) +
          toggle('offers', tr`Ofertas de intercambio y regalos`, prefs.trades),
      ],
    };
    if (Object.hasOwn(groups, key)) return back(home, groups[key][0]) + groups[key][2]();
    return (
      `<p>${tr`Elige qué notificaciones quieres recibir y dónde consultarlas.`}</p>` +
      Object.entries(groups)
        .map(([k, [title, desc]]) => sublink(home + '/' + k, title, desc))
        .join('') +
      `<details class="cfg-notice-help"><summary>${tr`Más información sobre las notificaciones`}</summary>` +
      `<p>${tr`La campana reúne los avisos de este navegador. Aunque la silencies, las solicitudes de amistad y los mensajes pendientes siguen apareciendo en sus secciones.`}</p>` +
      `<p>${tr`En cuentas de Discord puedes gestionar los avisos de cada juego en su ficha. Silenciar la campana no cambia los avisos de Discord.`}</p></details>`
    );
  }
  const pages = {
    cuenta: () =>
      '<div class="cfg-identity">' +
      card(tr`Nombre de visualización`, markedName(dispName(), me), edit) +
      card(tr`Nombre de usuario`, me.handle ? '@' + esc(me.handle) : tr`Sin definir`, edit) +
      card(tr`Usuario de acceso`, esc(social.name)) +
      card(tr`ID de usuario`, Number(me.userId) || '—') +
      credential() +
      '</div>' +
      heading(tr`Información de inicio de sesión`) +
      card(
        provider,
        social.provider === 'rome'
          ? tr`Gestiona tus métodos de recuperación.`
          : tr`El inicio de sesión depende de tu proveedor.`,
        action('account', tr`Mi cuenta`),
      ) +
      sublink('#configuracion/seguridad', tr`Seguridad y sesiones`) +
      heading(tr`Personal`) +
      card(tr`Biografía`, esc(me.bio || tr`Añade una biografía a tu perfil.`), edit) +
      card(tr`Fondo del perfil`, tr`Personaliza el paisaje o fondo de tu perfil.`, edit) +
      idiomaDeLaWeb(tr`Se guarda en tu cuenta. Los correos y avisos también llegan en este idioma.`) +
      sublink('#configuracion/privacidad', tr`Privacidad, estado en línea y quién puede unirse`) +
      sublink('#configuracion/navegador', tr`Preferencias del navegador`),
    seguridad: () =>
      heading(tr`Acceso a la cuenta`) +
      card(tr`Método de inicio de sesión`, provider, action('account', tr`Mi cuenta`)) +
      (social.provider === 'rome'
        ? card(
            tr`Verificación en dos pasos`,
            social.mfa ? tr`Activada con tu aplicación autenticadora. Guarda tus códigos de respaldo en privado.` :
              tr`Añade un código de tu aplicación autenticadora al iniciar sesión con tu contraseña.`,
            action('mfa',social.mfa?tr`Gestionar`:tr`Activar`),
          ) + card(
            tr`Recuperación de cuenta`,
            tr`Guarda en privado el código que recibiste al crear tu cuenta. Puedes utilizarlo desde Recuperar cuenta.`,
          ) + credential()
        : card(
            tr`Verificación en dos pasos`,
            tr`Gestiona la seguridad de acceso directamente desde tu cuenta de ${provider}.`,
          )) +
      heading(tr`Dónde has iniciado sesión`) +
      card(tr`Conectar otro dispositivo`, tr`Escribe el código o escanea el QR que aparece en la otra pantalla.`, action('pair', tr`Inicio rápido`)) +
      card(tr`Este dispositivo`, tr`Tu sesión actual.`, action('logout', tr`Cerrar sesión`)) +
      `<div data-sessions aria-live="polite">${tr`Consultando sesiones…`}</div>` +
      sublink('#denuncias', tr`Mis denuncias`) +
      sublink('https://discord.gg/SgjguUvTwE', tr`Ayuda de Rocket Meteor`),
    privacidad: privacy,
    notificaciones: announcements,
    pagos: () =>
      card(tr`Al crear tu cuenta`, tr`Empiezas con 20 Stars de bienvenida para personalizar tu Personaje.`) +
      sublink('#descubrir', tr`Jugando`, tr`El tiempo que juegas se suma entre juegos. Cada minuto completo te da 1 Star.`) +
      sublink('#crear', tr`Como creador`, tr`Cada minuto que un jugador pasa en uno de tus juegos te da 1 Star. También gana 1 Star por jugar.`) +
      sublink('#configuracion/estrellas', tr`Ver mi saldo y progreso`),
    estrellas: () =>
      starBalance() +
      sublink('#inventario', tr`Mi inventario`) +
      sublink('#intercambio/completado', tr`Intercambios completados`),
    herramientas: () =>
      sublink('#temas', tr`Temas del sitio`) +
      sublink('#avatar/sandbox', tr`Sandbox de Personajes`) +
      sublink('#biblioteca/siguiendo', tr`Creadores que sigo`),
    familia: () =>
      `<p>${tr`Los ajustes se aplican a esta cuenta. El acceso con una cuenta parental independiente aún no está disponible.`}</p>` +
      sublink('#configuracion/privacidad/tiempo', tr`Tiempo en pantalla`) +
      sublink('#configuracion/privacidad/comunicacion', tr`Comunicación`) +
      sublink('#configuracion/privacidad/amigos', tr`Amistades y solicitudes`) +
      sublink('#configuracion/privacidad/inventario', tr`Intercambios`),
    permisos: () =>
      heading(tr`Partidas en la nube`) +
      games.map((g) => sublink('#partida/' + g.id, esc(g.title))).join('') +
      heading(tr`Datos del Personaje`) +
      card(tr`Aspecto del personaje`, tr`Los juegos compatibles reciben tu aspecto al iniciar la partida.`) +
      sublink('#avatar', tr`Editar Personaje`) +
      action('privacy', tr`Más sobre tus datos`),
    navegador:
      () => `${me ? '' : idiomaDeLaWeb(tr`Se guarda en este navegador.`)}<label class="cfg-mode">${note(tr`Modo`, tr`Este cambio solo se aplica en este navegador.`)}<select data-pref="mode">
      <option value="oscuro">${tr`Oscuro`}</option><option value="contraste" ${config.mode === 'contraste' ? 'selected' : ''}>${tr`Alto contraste`}</option></select></label>
      ${heading(tr`Tema de la app`)}<p>${tr`Elige un color para las acciones principales de Romevox.`}</p>
      <div class="cfg-choices"><button data-theme="" aria-pressed="${!config.theme}"><i></i>${tr`Predeterminado`}</button></div>
      ${heading(tr`Temas de Romevox`)}<div data-theme-list>${themeOptions()}</div>
      ${sublink('#temas', tr`Portada del sitio`, tr`Personaliza la cabecera y el menú de Romevox.`)}
      ${toggle('fondo', note(tr`Fondo animado`, tr`Logos de Romevox y Rocket Meteor que se mueven detrás de la página.`), config.fondo !== false)}
      ${toggle('still', tr`Reducir movimiento de la interfaz`, config.still)}
      ${row(tr`API gráfica`, action('graphics', '<span data-api-label>' + modes[preference()] + '</span>'))}`,
  };
  const guest = !me && !['navegador', 'permisos', 'pagos', 'herramientas'].includes(tab);
  main.innerHTML = `<section class="cfg cfg-settings" data-tab="${tab}"><h1>${tr`Configuración`}</h1><div class="cfg-split">
   <nav aria-label="${tr`Configuración`}">${nav}</nav><section><h2>${sections[tab]}</h2>
   ${guest && tab === 'estrellas' ? `<p>${tr`Crea una cuenta para recibir 20 Stars de bienvenida o inicia sesión para ver tu saldo. <a href="#configuracion/pagos">Cómo ganar Stars</a>`}</p>` : ''}
   ${guest ? `<button class="btn primary" data-act="account">${tr`Iniciar sesión o crear cuenta`}</button>` : pages[tab]()}</section></div></section>`;
  const root = main.querySelector('.cfg');
  if (tab === 'estrellas') updateStars(root, me);
  const scroller = root.querySelector('nav');
  const current = scroller.querySelector('[aria-current]');
  if (scroller.scrollWidth > scroller.clientWidth)
    scroller.scrollLeft = Math.max(0, current.offsetLeft - 8);
  const times = root.querySelector('[data-playtime]');
  if (times) playtime(times, games, me, null, social.plays);
  async function blockedPeople() {
    const list = root.querySelector('[data-blocked]');
    if (!list || !me) return;
    try {
      const { blocked } = me.handle ? await api('contacts') : { blocked: [] };
      if (valid())
        list.innerHTML =
          blocked
            .map((p) =>
              card(
                markedName(p.handle, p),
                p.userId ? 'ID ' + Number(p.userId) : '',
                `<button data-unblock="${esc(p.id)}">${tr`Desbloquear`}</button>`,
              ),
            )
            .join('') || `<p>${tr`No tienes usuarios bloqueados.`}</p>`;
    } catch {
      if (valid()) list.innerHTML = sublink('#amigos/blocked', tr`Administrar usuarios bloqueados`);
    }
  }
  blockedPeople();
  function downloadProfile() {
    const {
      userId,
      handle,
      bio,
      avatar,
      owned,
      showFriends,
      showFollowers,
      showFollowing,
      publicRoster,
      showGames,
      showGroups,
      showFavorites,
      presence,
      playingVisibility,
      shareLastSeen,
      chat,
      invites,
      exchanges,
    } = me;
    const data = {
      userId,
      handle,
      bio,
      avatar,
      owned,
      privacy: {
        showFriends,
        showFollowers,
        showFollowing,
        publicRoster,
        showGames,
        showGroups,
        showFavorites,
        presence,
        playingVisibility,
        shareLastSeen,
        chat,
        invites,
        exchanges,
      },
      favorites: games
        .filter((g) => social.prefs?.[g.id]?.favorite)
        .map((g) => ({ game: g.id, title: g.title })),
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.download = 'rome-perfil.json';
    a.href = url;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  function deviceCard(d) {
    const last = d.seen ? new Date(d.seen * 1000).toLocaleString(region, { dateStyle: 'medium', timeStyle: 'short' }) : '';
    const detail = (last ? tr`Última actividad · ${last}` : tr`Iniciada antes de esta versión`) + (d.remember ? '' : tr` · temporal`);
    return card(esc(trApi(d.name)), detail, `<button class="btn" data-end-session="${esc(d.id)}" aria-label="${tr`Cerrar la sesión de ${esc(trApi(d.name))}`}">${tr`Cerrar`}</button>`);
  }
  async function sessions(op, extra) {
    const line = root.querySelector('[data-sessions]');
    try {
      const { others, devices = [] } = await api(op, extra);
      if (op === 'closeOthers') window.dispatchEvent(new Event('rome:closeOthers'));
      if (valid()) {
        const list = devices.filter((d) => !d.current);
        const total = devices.length ? list.length : Number(others);
        line.innerHTML = row(
          tr`Otras sesiones activas · ${total}`,
          total ? `<button data-end>${tr`Cerrar las demás sesiones`}</button>` : tr`Solo esta sesión`,
        ) + (list.length ? `<div class="device-list">${list.map(deviceCard).join('')}</div>` : '');
      }
    } catch {
      if (valid()) line.textContent = tr`No se pudo consultar el estado de tus sesiones.`;
    }
  }
  if (!guest && tab === 'seguridad') sessions('sessions');
  root.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b || !valid() || token !== get().token) return;
    if (b.dataset.unblock) {
      if (!confirm(tr`¿Desbloquear a este usuario? La amistad anterior no se restablecerá.`)) return;
      b.disabled = true;
      try {
        await api('relation', { id: b.dataset.unblock, action: 'unblock' });
        if (valid() && token === get().token) await blockedPeople();
      } catch {
        b.disabled = false;
        if (valid()) toast(tr`No se pudo desbloquear al usuario.`);
      }
      return;
    }
    if (b.hasAttribute('data-download-profile')) {
      try {
        downloadProfile();
      } catch {
        toast(tr`Tu navegador no permite esta descarga.`);
      }
      return;
    }
    if (b.hasAttribute('data-clear-history')) {
      if (
        !confirm(
          tr`¿Borrar los juegos recientes y los récords locales de este navegador para todos los usuarios? Se conservarán tus partidas en la nube.`,
        )
      )
        return;
      try {
        for (const key of Object.keys(localStorage))
          if (key === 'rg.recent' || key.startsWith('rg.best.')) localStorage.removeItem(key);
        toast(tr`Historial y récords locales borrados.`);
      } catch {
        toast(tr`No se pudo borrar el historial local.`);
      }
      return;
    }
    if (b.dataset.endSession) {
      b.disabled = true;
      sessions('endSession', { id: b.dataset.endSession });
      return;
    }
    if (b.hasAttribute('data-end')) {
      if (!confirm(tr`¿Cerrar todas las demás sesiones de Romevox, incluidas las de Romevox Studio?`)) return;
      b.disabled = true;
      sessions('closeOthers');
      return;
    }
    if (b.dataset.group) family = b.dataset.group;
    else if (b.hasAttribute('data-theme')) {
      config.theme = b.dataset.theme;
      browserTheme(config);
      if (!save('theme', config)) toast(tr`El cambio se aplicó solo a esta pestaña.`);
      root.querySelector('[data-theme=""]').setAttribute('aria-pressed', String(!config.theme));
    } else return;
    root.querySelector('[data-theme-list]').innerHTML = themeOptions();
  });
  root.addEventListener('change', async (e) => {
    const el = e.target,
      k = el.dataset.pref,
      on = el.checked;
    if (!valid() || token !== get().token) return;
    if (el.dataset.localGame && me && social.provider !== 'discord') {
      const game = games.find((g) => g.id === el.dataset.localGame);
      if (!game) return;
      const storageKey = 'rome.alert.' + me.id + '.' + game.id;
      try {
        if (on) localStorage.setItem(storageKey, String(game.version));
        else localStorage.removeItem(storageKey);
      } catch {
        el.checked = !on;
        return toast(tr`Almacenamiento no disponible.`);
      }
      refresh();
      return;
    }
    const audField = el.dataset.audience;
    if (audField) {
      if (!me) return login();
      if (!me.handle) {
        location.hash = 'editar';
        return;
      }
      const chosen = el.value;
      const inputs = Array.from(root.querySelectorAll('input:enabled, select:enabled'));
      for (const inp of inputs) inp.disabled = true;
      const scroll = window.scrollY;
      const hash = location.hash;
      try {
        if (audField === 'chatAudience') {
          await api('profilePrivacy', { field: 'chat', value: chosen !== 'none' });
        } else if (audField === 'invitesAudience') {
          await api('profilePrivacy', { field: 'invites', value: chosen !== 'none' });
        } else {
          save('privacy.' + me.id, { ...read('privacy.' + me.id), [audField]: chosen });
          try {
            await api('profilePrivacy', { field: audField, value: chosen });
          } catch (err) {
            if (err?.status === 400 && (audField === 'presence' || audField === 'playingVisibility')) {
              await api('profilePrivacy', {
                field: audField,
                value: chosen === 'none' ? 'none' : 'friends',
              });
            } else if (err?.status === 400 && audField === 'studioVisibility') {
              // Se conserva en preferencias locales hasta actualizar el servidor.
            } else throw err;
          }
        }
        if (token === get().token) await loadState();
        if (valid()) {
          await route();
          if (location.hash === hash) window.scrollTo(0, scroll);
        }
      } catch {
        if (valid()) toast(tr`No se pudo guardar el ajuste de privacidad.`);
      } finally {
        for (const inp of inputs) inp.disabled = false;
      }
      return;
    }
    const field = el.dataset.visibility;
    if (!k && !field) return;
    if (['mode', 'still', 'fondo'].includes(k)) {
      config[k] = k === 'mode' ? el.value : on;
      browserTheme(config);
      if (!save('theme', config)) toast(tr`Cambio aplicado solo en esta pestaña.`);
      return;
    }
    if (!me) return login();
    if (['friends', 'messages', 'offers', 'muted'].includes(k)) {
      const prop = k === 'offers' ? 'trades' : k;
      prefs[prop] = on;
      if (!save('notice.' + me.id, prefs)) {
        prefs[prop] = !on;
        el.checked = !on;
        return toast(tr`Almacenamiento no disponible.`);
      }
      refresh();
      return;
    }
    if (!field && !['invites', 'trades', 'chat'].includes(k)) return;
    if (!me.handle) {
      location.hash = 'editar';
      return;
    }
    if (
      k === 'trades' &&
      !on &&
      !confirm(
        tr`¿Desactivar los intercambios? Se cerrarán todas las ofertas pendientes que enviaste o recibiste.`,
      )
    ) {
      el.checked = true;
      return;
    }
    const keepFocus = document.activeElement === el;
    const inputs = Array.from(root.querySelectorAll('input:enabled'));
    for (const input of inputs) input.disabled = true;
    const scroll = window.scrollY;
    const hash = location.hash;
    try {
      if (k === 'trades') await api('tradePrivacy', { enabled: on });
      else await api('profilePrivacy', { field: field || k, value: el.type === 'radio' ? el.value : on });
      if (token === get().token) await loadState();
      if (valid()) {
        await route();
        if (location.hash === hash) {
          if (keepFocus) {
            const next = Array.from(main.querySelectorAll('.cfg-settings input')).find((input) =>
              field ? input.dataset.visibility === field && input.value === el.value : input.dataset.pref === k,
            );
            next?.focus({ preventScroll: true });
          }
          window.scrollTo(0, scroll);
        }
      }
    } catch {
      if (valid()) {
        if (el.type === 'radio') {
          for (const option of root.querySelectorAll('input[type="radio"]')) {
            if (option.name === field) option.checked = option.defaultChecked;
          }
        } else el.checked = !on;
        toast(tr`No se pudo guardar el cambio.`);
      }
    } finally {
      for (const input of inputs) input.disabled = false;
    }
  });
}

async function tradePage(ctx, api, me) {
  const { valid, main, slug, toast, route, loadState, get } = ctx;
  const tabs = { recibido: tr`Recibido`, enviado: tr`Enviado`, completado: tr`Completado`, cerrado: tr`Cerrado` };
  const ninguno = { recibido: tr`No hay intercambios recibidos.`, enviado: tr`No hay intercambios enviados.`, completado: tr`No hay intercambios completados.`, cerrado: tr`No hay intercambios cerrados.` };
  const tab = Object.hasOwn(tabs, slug) ? slug : 'recibido';
  main.innerHTML = `<section class="trades">
  ${proEnabled('trades')?`<a class="rp-trade-link" href="#intercambio/panel">${tr`Panel de intercambios`}</a>`:''}
  <div class="trade-help"><button data-hide-help aria-label="${tr`Ocultar consejo`}">${icon('close')}</button>${tr`Consulta tus Stars y tus ganancias en <a href="#configuracion/estrellas">Mi saldo</a>`}.</div>
  <div class="trade-columns"><section><h1>${tr`Intercambio <a aria-label="${tr`Preferencias de intercambio`}" href="#configuracion/privacidad/inventario">${icon('settings')}</a>`}</h1>
  <div class="cfg-pills">${Object.entries(tabs)
    .map(
      ([id, label]) => `<a href="#intercambio/${id}" ${id === tab ? 'aria-current="page"' : ''}>${label}</a>`,
    )
    .join('')}</div>
  <div data-offers></div></section><section data-trade-pane></section></div></section>`;
  const root = main.querySelector('.trades'),
    list = root.querySelector('[data-offers]'),
    pane = root.querySelector('[data-trade-pane]');
  root.querySelector('[data-hide-help]').onclick=()=>root.querySelector('.trade-help').remove();
  if (!me) {
    list.innerHTML = `<button class="btn" data-act="account">${tr`Iniciar sesión`}</button>`;
    return;
  }
  if (!me.handle) {
    list.innerHTML = `<a class="btn" href="#editar">${tr`Elegir nombre público`}</a>`;
    return;
  }
  const token = get().token;
  let data;
  try {
    data = await api('trades');
  } catch {
    if (valid()) list.textContent = tr`No se pudieron cargar los intercambios.`;
    return;
  }
  if (!valid()) return;
  const { trades, friends, enabled } = data;
  const records = trades.filter(
    (t) =>
      (t.status === 'open'
        ? t.sent
          ? 'enviado'
          : 'recibido'
        : t.status === 'done'
          ? 'completado'
          : 'cerrado') === tab,
  );
  const catalog = items.filter((i) => i.price > 0);
  const canGive = (i) =>
    me.owned.includes(i.sku) &&
    ![me.avatar, ...me.looks.map((l) => l.avatar)].some((a) => a && equippedItem(a, i));
  const giving = catalog.filter(canGive),
    asking = catalog.filter((i) => !me.owned.includes(i.sku));
  const piece = (id, label) => {
    const i = items.find((i) => i.sku === id);
    return i
      ? `<div>${label}<span>${character(equip(baseLook, i), false, i.slot)}</span><b>${esc(i.name)}</b><small>${starsText(i.price)}</small></div>`
      : '';
  };
  function pair(a, b) {
    return `<div class="trade-pair">${piece(a, tr`Entregas`)}${icon('share')}${piece(b, tr`Recibes`)}</div>${proEnabled('trades')?comparison(a,b):''}`;
  }
  list.innerHTML =
    records
      .map(
        (t) =>
          `<button data-offer="${t.id}">@${esc(t.handle)}<small>${new Date(t.stamp * 1000).toLocaleDateString(region)}</small></button>`,
      )
      .join('') ||
    `<div class="trade-empty">${icon('share')}<strong>${ninguno[tab]}</strong></div>`;
  list.insertAdjacentHTML(
    'beforeend',
    enabled
      ? `<button class="btn primary" data-new>${tr`Nueva oferta`}</button>`
      : `<a href="#configuracion/privacidad/inventario" class="btn">${tr`Activar intercambios`}</a>`,
  );
  const options = (pieces) => pieces.map((i) => `<option value="${i.sku}">${esc(i.name)}</option>`).join('');
  function start() {
    const problem = !friends.length
      ? tr`Ningún amigo tiene los intercambios activos.`
      : !giving.length
        ? tr`Necesitas una pieza adquirida con Stars que no esté en uso ni en conjuntos guardados.`
        : !asking.length
          ? tr`Ya tienes todas las piezas intercambiables.`
          : '';
    pane.innerHTML =
      `<h2>${tr`Nueva oferta`}</h2><p>${tr`Las ofertas duran siete días. Solo se intercambian artículos comprados con Stars. Cada persona debe tener la pieza que entrega y no tener la que recibe.`}</p>` +
      (problem
        ? `<p>${problem}</p><a href="#inventario">${tr`Ver inventario`}</a>`
        : `<form><label>${tr`Amigo`}<select name="id">${friends.map((f) => `<option value="${f.id}">${esc(f.handle)}</option>`).join('')}</select></label>
   <label>${tr`Entregas`}<select name="give">${options(giving)}</select></label><label>${tr`Pides`}<select name="want">${options(asking)}</select></label>
   <div data-pair></div><button class="btn primary">${tr`Enviar oferta`}</button></form>`);
    const form = pane.querySelector('form');
    if (!form) return;
    const render = () => {
      form.querySelector('[data-pair]').innerHTML = pair(form.elements.give.value, form.elements.want.value);
    };
    form.onchange = render;
    render();
    form.onsubmit = (e) => {
      e.preventDefault();
      send('tradeOffer', Object.fromEntries(new FormData(form)), 'enviado');
    };
  }
  function select(id) {
    const t = records.find((t) => t.id === id);
    if (!t) return;
    const a = t.sent ? t.give : t.want,
      b = t.sent ? t.want : t.give;
    pane.innerHTML = `<h2>@${esc(t.handle)}</h2>${pair(a, b)}`;
    if (t.status === 'open') {
      pane.insertAdjacentHTML(
        'beforeend',
        `<p>${tr`Vence el ${new Date((t.stamp + 604800) * 1000).toLocaleDateString(region)}`}</p>
    <button class="btn" data-reply="close">${t.sent ? tr`Cancelar oferta` : tr`Rechazar`}</button>
    ${t.sent ? '' : `<button class="btn primary" data-reply="accept">${tr`Aceptar`}</button>`}`,
      );
      pane.onclick = (e) => {
        const btn = e.target.closest('[data-reply]');
        if (!btn) return;
        if (btn.dataset.reply === 'accept') {
          btn.textContent = tr`Confirmar intercambio definitivo`;
          btn.dataset.reply = 'confirm';
          return;
        }
        const accept = btn.dataset.reply === 'confirm';
        send('tradeReply', { id, accept }, accept ? 'completado' : 'cerrado');
      };
    }
  }
  let busy = false;
  async function send(op, body, next) {
    if (busy || !valid()) return;
    busy = true;
    try {
      await api(op, body);
      if (token === get().token) await loadState();
      if (valid()) {
        if (tab === next) route();
        else location.hash = 'intercambio/' + next;
      }
    } catch (e) {
      if (valid()) toast(e.status===409?tr`La oferta no alcanza el mínimo de valor de una de las cuentas.`:tr`Oferta no disponible. Revisa las piezas, los conjuntos guardados y la amistad.`);
    } finally {
      busy = false;
    }
  }
  list.onclick = (e) => {
    if (e.target.closest('[data-new]')) start();
    else select(e.target.closest('[data-offer]')?.dataset.offer);
  };
  if (records.length) select(records[0].id);
}

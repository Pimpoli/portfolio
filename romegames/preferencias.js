import { tradePanel, comparison } from './panel-pro.js?v=1';
import { request } from './api.js?v=4';
import { escapeHtml as esc, markedName } from './accounts.js?v=3';
import { items, character, baseLook, equip, equippedItem } from './appearance.js?v=5';
import { icon } from './icons.js?v=7';
import { modes, preference } from './graphics.js?v=1';
import { playtime, proEnabled, proMark } from './pro.js?v=1';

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
  Dinámico: { violeta: ['Órbita', '#634df3'], fuego: ['Meteoro', '#c24436'] },
  Tranquilo: { azul: ['Océano', '#326dc5'], bosque: ['Bosque', '#067a64'] },
  Especial: { rosa: ['Aurora', '#af3577'], indigo: ['Medianoche', '#4b45b0'] },
};
const allThemes = Object.assign({}, ...Object.values(themes));
export function browserTheme(config = read('theme')) {
  const root = document.documentElement;
  const color = Object.hasOwn(allThemes, config.theme) ? allThemes[config.theme][1] : null;
  if (color) root.style.setProperty('--accent', color);
  else root.style.removeProperty('--accent');
  root.dataset.mode = config.mode === 'contraste' ? 'contraste' : 'oscuro';
  root.toggleAttribute('data-still', !!config.still);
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
  cuenta: 'Información de la cuenta',
  seguridad: 'Seguridad',
  privacidad: 'Restricciones de privacidad y contenido',
  notificaciones: 'Notificaciones',
  pagos: 'Métodos de pago',
  estrellas: 'Estrellas',
  suscripciones: 'Suscripciones',
  familia: 'Controles parentales',
  permisos: 'Permisos de la aplicación',
  navegador: 'Preferencias del navegador',
};
const subpages = {
  contenido: 'Madurez de contenido',
  tiempo: 'Tiempo en pantalla',
  comunicacion: 'Comunicación',
  actividad: 'Visibilidad y servidores privados',
  amigos: 'Amigos y contactos',
  inventario: 'Intercambio e inventario',
  anuncios: 'Preferencias de anuncios',
  bloqueados: 'Usuarios bloqueados',
  datos: 'Datos de la cuenta, desactivación y eliminación',
};
const heading = (txt) => `<h3>${txt}</h3>`;
const action = (id, title) => `<button data-act="${id}">${title}</button>`;
const row = (k, v) => `<div class="cfg-row"><span>${k}</span><span>${v}</span></div>`;
const toggle = (id, text, on) =>
  `<label class="cfg-row"><span>${text}</span><input type="checkbox" role="switch" data-pref="${id}" ${on ? 'checked' : ''}></label>`;

export async function portalAccount(ctx) {
  const { get, main, slug, page, key, login, valid, toast, route, loadState, refresh } = ctx;
  const { social, token, games } = get(),
    me = social.profile;
  const api = (op, extra = {}) => request('social', { op, ...extra }, token);
  if (page === 'regalos' || (page === 'intercambio' && slug === 'panel')) return tradePanel(ctx, api, me);
  if (page === 'intercambio') return tradePage(ctx, api, me);
  if (page === 'plus') return benefits(main, me, social, games);
  const tab = Object.hasOwn(sections, slug) ? slug : 'cuenta';
  const nav = Object.entries(sections)
    .map(
      ([id, text]) => `<a href="#configuracion/${id}" ${id === tab ? 'aria-current="page"' : ''}>${text}</a>`,
    )
    .join('');
  const prefs = noticePrefs(me),
    config = read('theme');
  let family = Object.keys(themes).find((k) => Object.hasOwn(themes[k], config.theme)) || 'Dinámico';
  const edit = '<a href="#editar" class="cfg-edit">Editar</a>';
  const provider = { rome: 'ROME', google: 'Google', discord: 'Discord' }[social.provider] || 'ROME';
  function themeOptions() {
    return `<div class="cfg-pills">${Object.keys(themes)
      .map((k) => `<button data-group="${k}" aria-pressed="${k === family}">${k}</button>`)
      .join('')}</div>
    <div class="cfg-choices">${Object.entries(themes[family])
      .map(
        ([id, [name, color]]) =>
          `<button data-theme="${id}" aria-pressed="${config.theme === id}"><i style="background:${color}"></i>${name}</button>`,
      )
      .join('')}</div>`;
  }
  const audience = { friends: 'Amigos', trusted: 'Amigos de confianza', none: 'Nadie' };
  const note = (title, desc) => `<div class="cfg-text">${title}${desc ? `<small>${desc}</small>` : ''}</div>`;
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
  const back = (href, title) =>
    `<a class="cfg-back" href="${href}" aria-label="${title}. Volver a la sección anterior">${icon('back')}${title}</a>`;
  const sublink = (href, title, desc = '') =>
    `<a class="cfg-menu" href="${href}">${note(title, desc)}${icon('next')}</a>`;
  const gameLink = (g) => '#juego/' + (g.gameId || g.id);
  const credential = () =>
    social.provider === 'rome'
      ? card(
          'Correo electrónico',
          social.verified
            ? 'Verificado'
            : social.mail
              ? 'Vincula un correo para recuperar tu cuenta.'
              : 'Pendiente de configuración.',
          social.mail ? action('email', social.verified ? 'Cambiar correo' : 'Vincular correo') : '',
        )
      : '';
  function scope(id, title, value, desc) {
    return `<section class="cfg-audience"><fieldset><legend>${title}</legend>${Object.entries(audience)
      .map(
        ([k, label]) =>
          `<label><input type="radio" data-visibility="${id}" name="${id}" value="${k}" ${value === k ? 'checked' : ''}>${label}</label>`,
      )
      .join('')}</fieldset>
      <small>${desc}</small></section>`;
  }
  function privacy() {
    const home = '#configuracion/privacidad';
    const online = me.presence || (me.showOnline ? 'friends' : 'none');
    if (key === 'visibilidad')
      return (
        back(home + '/actividad', 'Visibilidad') +
        '<p>El juego actual solo se muestra a quienes también pueden ver tu estado. La opción más privada tiene prioridad.</p>' +
        scope('presence', 'Estado de conexión', online, 'Quién puede ver si estás en línea.') +
        scope(
          'playingVisibility',
          'Mostrar juego actual',
          me.playingVisibility || 'friends',
          'Solo se comparten juegos públicos.',
        ) +
        switchRow(
          'shareLastSeen',
          'Última conexión',
          online === 'none'
            ? 'Elige quién puede ver tu conexión para activar este ajuste.'
            : 'Quienes puedan ver tu estado verán cuánto tiempo ha pasado, sin la hora exacta.',
          online !== 'none' && me.shareLastSeen,
          'visibility',
          online === 'none',
        ) +
        heading('Perfil público') +
        switchRow(
          'showFriends',
          'Amigos',
          'Solo se muestran las amistades que ambas personas hayan hecho públicas.',
          me.showFriends,
          'visibility',
        ) +
        switchRow(
          'showGroups',
          'Comunidades',
          'Muestra las comunidades abiertas de las que formas parte.',
          me.showGroups,
          'visibility',
        ) +
        switchRow(
          'showFavorites',
          'Favoritos',
          'Muestra tus juegos públicos favoritos.',
          me.showFavorites,
          'visibility',
        ) +
        switchRow(
          'showGames',
          'Juegos que administras',
          'Incluye los juegos públicos de tu cuenta.',
          me.showGames,
          'visibility',
        ) +
        sublink('#perfil', 'Ver mi perfil')
      );
    if (!Object.hasOwn(subpages, key))
      return Object.entries(subpages)
        .map(([slug, title]) => sublink(home + '/' + slug, title))
        .join('');
    const details = {
      contenido: () =>
        '<p>Los juegos de ROME aún no tienen clasificación por edad. Consulta la descripción y los controles de cada juego.</p>' +
        games.map((g) => sublink(gameLink(g), esc(g.title), esc(g.summary || g.genre || ''))).join(''),
      tiempo: () =>
        '<p>El tiempo de juego se guarda por cuenta en este navegador y solo cuenta mientras la pestaña está visible.</p>' +
        (proEnabled('time')
          ? '<div class="cfg-time" data-playtime></div>'
          : '<p>El registro de tiempo está desactivado.</p>') +
        sublink(
          '#pro',
          'Gestionar el registro de tiempo',
          'Activa el contador o borra los tiempos de este navegador.',
        ) +
        sublink('#biblioteca', 'Juegos recientes'),
      comunicacion: () =>
        switchRow(
          'chat',
          'Chatea con amigos',
          'Ambas personas deben permitir el chat. Los mensajes se conservan 30 días.',
          me.chat,
        ) +
        sublink('#mensajes', 'Mensajes') +
        sublink(home + '/bloqueados', 'Usuarios bloqueados') +
        sublink('#denuncias', 'Mis denuncias'),
      actividad: () =>
        sublink(
          home + '/visibilidad',
          'Visibilidad',
          audience[online] + ' · Estado de conexión, juego actual y perfil',
        ) + card('Servidores privados', 'Los juegos actuales no ofrecen servidores privados.'),
      amigos: () =>
        switchRow(
          'invites',
          'Solicitudes de amistad',
          'Permite que otros jugadores te envíen solicitudes.',
          me.invites,
        ) +
        sublink('#amigos', 'Mis amistades', 'Para añadir a alguien a tu lista de confianza, abre su perfil.') +
        sublink('#amigos/received', 'Solicitudes recibidas') +
        sublink('#amigos/sent', 'Solicitudes enviadas'),
      inventario: () =>
        switchRow(
          'trades',
          'Intercambios entre amigos',
          'Ambas personas deben permitirlos. Desactívalos para cerrar todas las ofertas pendientes.',
          me.exchanges,
        ) +
        sublink('#intercambio', 'Mis intercambios') +
        sublink(
          '#inventario',
          'Mi inventario',
          'El perfil público solo muestra los artículos que llevas puestos.',
        ),
      anuncios: () =>
        card('Anuncios', 'ROME no muestra publicidad personalizada.') +
        action('privacy', 'Ver qué información guardamos'),
      bloqueados: () => '<div data-blocked aria-live="polite">Consultando usuarios bloqueados…</div>',
      datos: () =>
        credential() +
        card(
          'Información de la cuenta',
          'Consulta los datos que guarda el portal.',
          action('privacy', 'Tus datos'),
        ) +
        card(
          'Resumen del perfil',
          'Descarga tu perfil, avatar, inventario, ajustes de privacidad y juegos favoritos en un archivo JSON.',
          '<button data-download-profile>Descargar</button>',
        ) +
        card(
          'Historial local',
          'Borra los juegos recientes y los récords de este navegador.',
          '<button data-clear-history>Borrar</button>',
        ) +
        card(
          'Eliminar mi cuenta',
          'Se borrarán permanentemente tus datos en línea. Tendrás que confirmar antes de continuar.',
          action('remove', 'Eliminar'),
        ),
    };
    return back(home, subpages[key]) + details[key]();
  }
  function announcements() {
    const home = '#configuracion/notificaciones';
    const groups = {
      dispositivo: [
        'Notificaciones del dispositivo',
        'Administrar la campana de este navegador',
        () =>
          switchRow(
            'muted',
            'Silenciar avisos sociales',
            'Tus mensajes, solicitudes y ofertas seguirán disponibles en sus secciones.',
            prefs.muted,
          ) + sublink(home + '/juegos', 'Avisos de juegos'),
      ],
      comunidades: [
        'Comunidades',
        'Publicaciones y avisos de tus comunidades',
        () =>
          sublink(
            '#comunidades/mias',
            'Mis comunidades',
            'Entra en cada comunidad para consultar sus anuncios y publicaciones.',
          ) + sublink('#comunidades', 'Buscar comunidades'),
      ],
      juegos: [
        'Juegos',
        'Actualizaciones y eventos',
        () => {
          const discord = social.provider === 'discord';
          const controls = games.map((g) => {
            if (discord)
              return sublink(
                gameLink(g),
                esc(g.title),
                social.prefs?.[g.id]?.alerts
                  ? 'Avisos de Discord activos'
                  : 'Administrar avisos en la ficha del juego',
              );
            let active = false;
            try {
              active = !!localStorage.getItem('rome.alert.' + me.id + '.' + g.id);
            } catch {}
            return switchRow(
              g.id,
              esc(g.title),
              'Avisos de nuevas versiones en este navegador.',
              active,
              'local-game',
            );
          });
          return controls.join('') + sublink('#biblioteca/avisos', 'Ver avisos activos');
        },
      ],
      noticias: [
        'Noticias de la plataforma',
        'Eventos y publicaciones de ROME',
        () => sublink('#mensajes/news', 'Noticias de ROME') + sublink('#prensa', 'Sala de prensa'),
      ],
      social: [
        'Social',
        'Amistades, mensajes e intercambios',
        () =>
          (prefs.muted
            ? sublink(
                home + '/dispositivo',
                'Avisos silenciados',
                'Pulsa para activar los avisos sociales en este navegador.',
              )
            : '') +
          toggle('friends', 'Solicitudes de amistad', prefs.friends) +
          toggle('messages', 'Mensajes nuevos', prefs.messages) +
          toggle('offers', 'Ofertas de intercambio y regalos', prefs.trades),
      ],
    };
    if (Object.hasOwn(groups, key)) return back(home, groups[key][0]) + groups[key][2]();
    return (
      '<p>Elige qué notificaciones quieres recibir y dónde consultarlas.</p>' +
      Object.entries(groups)
        .map(([k, [title, desc]]) => sublink(home + '/' + k, title, desc))
        .join('')
    );
  }
  const pages = {
    cuenta: () =>
      '<div class="cfg-identity">' +
      card('Nombre público', markedName(me.handle || 'Sin nombre', me), edit) +
      card('Usuario de acceso', esc(social.name)) +
      card('ID de usuario', Number(me.userId) || '—') +
      credential() +
      '</div>' +
      heading('Información de inicio de sesión') +
      card(
        provider,
        social.provider === 'rome'
          ? 'Gestiona tus métodos de recuperación.'
          : 'El inicio de sesión depende de tu proveedor.',
        action('account', 'Mi cuenta'),
      ) +
      sublink('#configuracion/seguridad', 'Seguridad y sesiones') +
      heading('Personal') +
      card('Sobre mí', esc(me.bio || 'Añade una descripción a tu perfil.'), edit) +
      card('Idioma', 'Español') +
      sublink('#configuracion/privacidad/visibilidad', 'Visibilidad del perfil') +
      sublink('#configuracion/navegador', 'Preferencias del navegador'),
    seguridad: () =>
      heading('Acceso a la cuenta') +
      card('Método de inicio de sesión', provider, action('account', 'Mi cuenta')) +
      (social.provider === 'rome'
        ? card(
            'Recuperación de cuenta',
            'Guarda en privado el código que recibiste al crear tu cuenta. Puedes utilizarlo desde Recuperar cuenta.',
          ) + credential()
        : card(
            'Verificación en dos pasos',
            'Gestiona la seguridad de acceso directamente desde tu cuenta de ' + provider + '.',
          )) +
      heading('Dónde has iniciado sesión') +
      card('Este dispositivo', 'Tu sesión actual.', action('logout', 'Cerrar sesión')) +
      '<div data-sessions aria-live="polite">Consultando sesiones…</div>' +
      sublink('#denuncias', 'Mis denuncias') +
      sublink('https://discord.gg/SgjguUvTwE', 'Ayuda de Rocket Meteor'),
    privacidad: privacy,
    notificaciones: announcements,
    pagos: () =>
      card('Métodos de pago', 'ROME no guarda métodos de pago. Puedes conseguir estrellas jugando.') +
      sublink('#configuracion/estrellas', 'Mi saldo'),
    estrellas: () =>
      card('Saldo disponible', `${icon('star')} ${Number(me.stars) || 0} estrellas`) +
      sublink('#mercado', 'Ir al mercado') +
      sublink('#inventario', 'Mi inventario') +
      sublink('#intercambio/completado', 'Intercambios completados'),
    suscripciones: () =>
      card('Suscripciones', 'ROME Games no tiene suscripciones de pago.') +
      sublink('#biblioteca/siguiendo', 'Creadores que sigo'),
    familia: () =>
      '<p>Los ajustes se aplican a esta cuenta. El acceso con una cuenta parental independiente aún no está disponible.</p>' +
      sublink('#configuracion/privacidad/tiempo', 'Tiempo en pantalla') +
      sublink('#configuracion/privacidad/comunicacion', 'Comunicación') +
      sublink('#configuracion/privacidad/amigos', 'Amistades y solicitudes') +
      sublink('#configuracion/privacidad/inventario', 'Intercambios'),
    permisos: () =>
      heading('Partidas en la nube') +
      games.map((g) => sublink('#partida/' + g.id, esc(g.title))).join('') +
      heading('Datos del avatar') +
      card('Aspecto del personaje', 'Los juegos compatibles reciben tu aspecto al iniciar la partida.') +
      sublink('#avatar', 'Editar avatar') +
      action('privacy', 'Más sobre tus datos'),
    navegador:
      () => `<label class="cfg-mode">${note('Modo', 'Este cambio solo se aplica en este navegador.')}<select data-pref="mode">
      <option value="oscuro">Oscuro</option><option value="contraste" ${config.mode === 'contraste' ? 'selected' : ''}>Alto contraste</option></select></label>
      ${heading('Tema de la app')}<p>Elige un color para las acciones principales de ROME.</p>
      <div class="cfg-choices"><button data-theme="" aria-pressed="${!config.theme}"><i></i>Predeterminado</button></div>
      ${heading('Temas de ROME')}<div data-theme-list>${themeOptions()}</div>
      ${sublink('#temas', proMark + ' Portada del sitio', 'Personaliza la cabecera y el menú de ROME Games.')}
      ${toggle('still', 'Reducir movimiento de la interfaz', config.still)}
      ${row('API gráfica', action('graphics', '<span data-api-label>' + modes[preference()] + '</span>'))}`,
  };
  const guest = !me && !['navegador', 'permisos', 'pagos', 'suscripciones'].includes(tab);
  main.innerHTML = `<section class="cfg cfg-settings" data-tab="${tab}"><h1>Configuración</h1><div class="cfg-split">
   <nav aria-label="Configuración">${nav}</nav><section><h2>${sections[tab]}</h2>
   ${guest ? '<button class="btn primary" data-act="account">Iniciar sesión o crear cuenta</button>' : pages[tab]()}</section></div></section>`;
  const root = main.querySelector('.cfg');
  const scroller = root.querySelector('nav');
  const current = scroller.querySelector('[aria-current]');
  if (scroller.scrollWidth > scroller.clientWidth)
    scroller.scrollLeft = Math.max(0, current.offsetLeft - 8);
  const times = root.querySelector('[data-playtime]');
  if (times) playtime(times, games, me);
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
                `<button data-unblock="${esc(p.id)}">Desbloquear</button>`,
              ),
            )
            .join('') || '<p>No tienes usuarios bloqueados.</p>';
    } catch {
      if (valid()) list.innerHTML = sublink('#amigos/blocked', 'Administrar usuarios bloqueados');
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
  async function sessions(op) {
    const line = root.querySelector('[data-sessions]');
    try {
      const { others } = await api(op);
      if (valid())
        line.innerHTML = row(
          'Otras sesiones activas · ' + Number(others),
          others ? '<button data-end>Cerrar las demás sesiones</button>' : 'Solo esta sesión',
        );
    } catch {
      if (valid()) line.textContent = 'No se pudo consultar el estado de tus sesiones.';
    }
  }
  if (!guest && tab === 'seguridad') sessions('sessions');
  root.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b || !valid() || token !== get().token) return;
    if (b.dataset.unblock) {
      if (!confirm('¿Desbloquear a este usuario? La amistad anterior no se restablecerá.')) return;
      b.disabled = true;
      try {
        await api('relation', { id: b.dataset.unblock, action: 'unblock' });
        if (valid() && token === get().token) await blockedPeople();
      } catch {
        b.disabled = false;
        if (valid()) toast('No se pudo desbloquear al usuario.');
      }
      return;
    }
    if (b.hasAttribute('data-download-profile')) {
      try {
        downloadProfile();
      } catch {
        toast('Tu navegador no permite esta descarga.');
      }
      return;
    }
    if (b.hasAttribute('data-clear-history')) {
      if (
        !confirm(
          '¿Borrar los juegos recientes y los récords locales de este navegador para todos los usuarios? Se conservarán tus partidas en la nube.',
        )
      )
        return;
      try {
        for (const key of Object.keys(localStorage))
          if (key === 'rg.recent' || key.startsWith('rg.best.')) localStorage.removeItem(key);
        toast('Historial y récords locales borrados.');
      } catch {
        toast('No se pudo borrar el historial local.');
      }
      return;
    }
    if (b.hasAttribute('data-end')) {
      if (!confirm('¿Cerrar todas las demás sesiones de ROME Games?')) return;
      b.disabled = true;
      sessions('closeOthers');
      return;
    }
    if (b.dataset.group) family = b.dataset.group;
    else if (b.hasAttribute('data-theme')) {
      config.theme = b.dataset.theme;
      browserTheme(config);
      if (!save('theme', config)) toast('El cambio se aplicó solo a esta pestaña.');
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
        return toast('Almacenamiento no disponible.');
      }
      refresh();
      return;
    }
    const field = el.dataset.visibility;
    if (!k && !field) return;
    if (k === 'mode' || k === 'still') {
      config[k] = k === 'mode' ? el.value : on;
      browserTheme(config);
      if (!save('theme', config)) toast('Cambio aplicado solo en esta pestaña.');
      return;
    }
    if (!me) return login();
    if (['friends', 'messages', 'offers', 'muted'].includes(k)) {
      const prop = k === 'offers' ? 'trades' : k;
      prefs[prop] = on;
      if (!save('notice.' + me.id, prefs)) {
        prefs[prop] = !on;
        el.checked = !on;
        return toast('Almacenamiento no disponible.');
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
        '¿Desactivar los intercambios? Se cerrarán todas las ofertas pendientes que enviaste o recibiste.',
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
        toast('No se pudo guardar el cambio.');
      }
    } finally {
      for (const input of inputs) input.disabled = false;
    }
  });
}

async function tradePage(ctx, api, me) {
  const { valid, main, slug, toast, route, loadState, get } = ctx;
  const tabs = { recibido: 'Recibido', enviado: 'Enviado', completado: 'Completado', cerrado: 'Cerrado' };
  const tab = Object.hasOwn(tabs, slug) ? slug : 'recibido';
  main.innerHTML = `<section class="trades">
  ${proEnabled('trades')?`<a class="rp-trade-link" href="#intercambio/panel">${proMark} Panel de intercambios</a>`:''}
  <div class="trade-help"><button data-hide-help aria-label="Ocultar consejo">${icon('close')}</button>Puedes consultar tus estrellas y tu inventario desde <a href="#configuracion/estrellas">Mi saldo</a>.</div>
  <div class="trade-columns"><section><h1>Intercambio <a aria-label="Preferencias de intercambio" href="#configuracion/privacidad/inventario">${icon('settings')}</a></h1>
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
    list.innerHTML = '<button class="btn" data-act="account">Iniciar sesión</button>';
    return;
  }
  if (!me.handle) {
    list.innerHTML = '<a class="btn" href="#editar">Elegir nombre público</a>';
    return;
  }
  const token = get().token;
  let data;
  try {
    data = await api('trades');
  } catch {
    if (valid()) list.textContent = 'No se pudieron cargar los intercambios.';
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
      ? `<div>${label}<span>${character(equip(baseLook, i), false, i.slot)}</span><b>${esc(i.name)}</b><small>${i.price} estrellas</small></div>`
      : '';
  };
  function pair(a, b) {
    return `<div class="trade-pair">${piece(a, 'Entregas')}${icon('share')}${piece(b, 'Recibes')}</div>${proEnabled('trades')?comparison(a,b):''}`;
  }
  list.innerHTML =
    records
      .map(
        (t) =>
          `<button data-offer="${t.id}">@${esc(t.handle)}<small>${new Date(t.stamp * 1000).toLocaleDateString('es')}</small></button>`,
      )
      .join('') ||
    `<div class="trade-empty">${icon('share')}<strong>No hay intercambios ${tabs[tab].toLowerCase()}s.</strong></div>`;
  list.insertAdjacentHTML(
    'beforeend',
    enabled
      ? '<button class="btn primary" data-new>Nueva oferta</button>'
      : '<a href="#configuracion/privacidad/inventario" class="btn">Activar intercambios</a>',
  );
  const options = (pieces) => pieces.map((i) => `<option value="${i.sku}">${esc(i.name)}</option>`).join('');
  function start() {
    const problem = !friends.length
      ? 'Ningún amigo tiene los intercambios activos.'
      : !giving.length
        ? 'Necesitas una pieza de pago que no esté en uso ni en conjuntos guardados.'
        : !asking.length
          ? 'Ya tienes todas las piezas intercambiables.'
          : '';
    pane.innerHTML =
      `<h2>Nueva oferta</h2><p>Las ofertas duran siete días. Solo se intercambian artículos comprados con estrellas. Cada persona debe tener la pieza que entrega y no tener la que recibe.</p>` +
      (problem
        ? `<p>${problem}</p><a href="#inventario">Ver inventario</a>`
        : `<form><label>Amigo<select name="id">${friends.map((f) => `<option value="${f.id}">${esc(f.handle)}</option>`).join('')}</select></label>
   <label>Entregas<select name="give">${options(giving)}</select></label><label>Pides<select name="want">${options(asking)}</select></label>
   <div data-pair></div><button class="btn primary">Enviar oferta</button></form>`);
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
        `<p>Vence el ${new Date((t.stamp + 604800) * 1000).toLocaleDateString('es')}</p>
    <button class="btn" data-reply="close">${t.sent ? 'Cancelar oferta' : 'Rechazar'}</button>
    ${t.sent ? '' : '<button class="btn primary" data-reply="accept">Aceptar</button>'}`,
      );
      pane.onclick = (e) => {
        const btn = e.target.closest('[data-reply]');
        if (!btn) return;
        if (btn.dataset.reply === 'accept') {
          btn.textContent = 'Confirmar intercambio definitivo';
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
      if (valid()) toast(e.status===409?'La oferta no alcanza el mínimo de valor de una de las cuentas.':'Oferta no disponible. Revisa las piezas, los conjuntos guardados y la amistad.');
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

function benefits(main, me, social, games) {
  const member = !!(me || social.name);
  const rewardGames = games.filter((g) => ['press-the-button', 'meteor-miner'].includes(g.id));
  const gameNames = rewardGames.map((g) => esc(g.title)).join(' y ');
  const ownProfile = me?.handle && (me.userId || me.id);
  const format = (n) => (Number.isFinite(n) ? n.toLocaleString('es-MX') : '—');
  const count = (list) => (Array.isArray(list) ? list.length : null);
  const rows = me
    ? [
        ['Estrellas disponibles', me.stars, '#configuracion/estrellas'],
        ['Artículos obtenidos', count(me.owned), '#inventario'],
        ['Conjuntos de tu cuenta', count(me.looks), '#avatar'],
        ['Juegos favoritos', games.filter((g) => social.prefs?.[g.id]?.favorite).length, '#biblioteca/favoritos'],
      ]
    : [
        ['Juegos con premio diario', rewardGames.length, '#descubrir'],
        ['Accesorios incluidos', items.filter((item) => item.included).length, '#inventario'],
        [
          'Artículos para obtener gratis',
          items.filter((item) => item.price === 0 && !item.included).length,
          '#mercado',
        ],
        ['Juegos disponibles', games.length, '#descubrir'],
      ];
  const features = [
    ['store', '#mercado', 'Ropa y accesorios', 'Canjea estrellas por artículos para tu avatar.'],
    ['build', '#avatar', 'Fondos y animaciones de avatar', 'Elige un fondo y prueba tus movimientos en 3D o en 2D.'],
    [
      'dice',
      '#avatar/sandbox',
      'Sandbox de avatares',
      'Combina prendas sin comprarlas y guarda tus pruebas en este navegador.',
    ],
    ['orbit', '#temas', 'Temas de la aplicación', 'Cambia los colores y el fondo de ROME.'],
    ['user', '#perfil', 'Marcos de perfil', 'Personaliza el marco de tu avatar y la portada de tu perfil.'],
    [
      'game',
      '#configuracion/permisos',
      'Partidas en la nube',
      'Elige en qué juegos quieres guardar tu progreso en la cuenta.',
    ],
    ['inventory', '#regalos', 'Regalos para amigos', 'Regala una pieza de tu inventario que se pueda transferir.'],
    ['share', '#intercambio', 'Intercambio de artículos', 'Revisa las ofertas o propón un intercambio a un amigo.'],
    ['external', '#crear', 'Juegos y premios de creador', 'Prepara tu juego en ROME Studio y solicita su revisión.'],
  ];
  const promo = !member
    ? `<h3>Únete a ROME</h3><p>Usa tu cuenta para conseguir estrellas, guardar conjuntos y jugar con amigos.</p>
       <button type="button" data-act="account">Iniciar sesión</button>`
    : ownProfile
      ? `<h3>Invita a un amigo</h3><p>Comparte tu perfil para que tus amigos te encuentren en ROME y puedan agregarte.</p>
         <button type="button" data-copy-profile>Copiar enlace</button>
         <input aria-label="Enlace de tu perfil" readonly hidden><small role="status"></small>`
      : `<h3>Elige tu nombre público</h3><p>Crea tu perfil para que tus amigos te encuentren y puedas guardar tus conjuntos.</p>
         <a href="#editar">Crear perfil</a>`;
  main.innerHTML = `<section class="rome-plus">
    <header>
      <h1><img src="./rome.svg" alt="">ROME Plus</h1>
      <p>Incluido sin coste para los miembros <span>${member ? 'Activo' : 'Gratis'}</span></p>
    </header>
    <a class="plus-reward" href="#descubrir">
      <div>${gameNames ? 'Premio diario en ' + gameNames : 'Premios diarios en juegos compatibles'}
        <strong>${icon('star')} 20 estrellas por juego</strong>
      </div>
      <i aria-hidden="true">${icon('check')}</i>
    </a>
    <h2>Saca más provecho de Plus</h2>
    <div class="plus-invite">${promo}</div>
    <h2>${me ? 'Tu actividad en ROME' : 'Explora ROME'}</h2>
    <div class="plus-stats">
      ${rows.map(([label, n, href]) => `<a href="${href}">${label}<strong>${label === 'Estrellas disponibles' ? icon('star') : ''}${format(n)}</strong></a>`).join('')}
    </div>
    <small class="plus-note">${me ? 'Los conjuntos del Sandbox se guardan aparte en este navegador.' : 'Con tu perfil verás aquí tus estrellas, tus artículos y tus juegos favoritos.'}</small>
    <h2>Beneficios de ROME Plus</h2>
    <nav aria-label="Beneficios de ROME Plus">
     ${features.map(([glyph, href, label, description]) => `<a href="${href}">${icon(glyph)}<span><b>${label}</b><small>${description}</small></span>${icon('next')}</a>`).join('')}
    </nav>
    ${member ? '<a class="plus-account" href="#configuracion/cuenta">Ver cuenta</a>' : '<button type="button" class="plus-account" data-act="account">Iniciar sesión o crear cuenta</button>'}
  </section>`;
  const copy = main.querySelector('[data-copy-profile]');
  if (copy)
    copy.onclick = async () => {
      const url = new URL(location.pathname, location.origin);
      url.hash = 'perfil/' + encodeURIComponent(ownProfile);
      const note = copy.parentElement.querySelector('[role=status]');
      try {
        await navigator.clipboard.writeText(url.href);
        note.textContent = 'Enlace copiado.';
      } catch {
        const input = copy.parentElement.querySelector('input');
        input.value = url.href;
        input.hidden = false;
        input.select();
        note.textContent = 'Copia este enlace para compartir tu perfil.';
      }
    };
}

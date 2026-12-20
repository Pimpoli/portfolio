import { request } from './api.js?v=4';
import { escapeHtml as esc, markedName } from './accounts.js?v=2';
import { items, character, baseLook, equip, equippedItem } from './appearance.js?v=5';
import { icon } from './icons.js?v=7';
import { modes, preference } from './graphics.js?v=1';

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
export function inboxSettings(me) {
  return { friends: true, messages: true, trades: true, ...read('notice.' + (me?.id || 'guest')) };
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
const go = (href, text) => `<a class="cfg-go" href="${href}">${text}<span>›</span></a>`;
const action = (id, title) => `<button data-act="${id}">${title}</button>`;
const row = (k, v) => `<div class="cfg-row"><span>${k}</span><span>${v}</span></div>`;
const toggle = (id, text, on) =>
  `<label class="cfg-row"><span>${text}</span><input type="checkbox" role="switch" data-pref="${id}" ${on ? 'checked' : ''}></label>`;

export async function portalAccount(ctx) {
  const { get, main, slug, page, key, login, valid, toast, route, loadState, refresh } = ctx;
  const { social, token, games } = get(),
    me = social.profile;
  const api = (op, extra = {}) => request('social', { op, ...extra }, token);
  if (page === 'intercambio') return tradePage(ctx, api, me);
  if (page === 'plus') return benefits(main, me, social, games);
  const tab = Object.hasOwn(sections, slug) ? slug : 'cuenta';
  const nav = Object.entries(sections)
    .map(
      ([id, text]) => `<a href="#configuracion/${id}" ${id === tab ? 'aria-current="page"' : ''}>${text}</a>`,
    )
    .join('');
  const prefs = inboxSettings(me),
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
  function privacy() {
    if (!Object.hasOwn(subpages, key))
      return Object.entries(subpages)
        .map(([slug, title]) => go('#configuracion/privacidad/' + slug, title))
        .join('');
    const details = {
      contenido: () =>
        '<p>Los juegos de ROME aún no tienen clasificación por edad. Revisa su descripción y sus controles antes de jugar.</p>' +
        go('#descubrir', 'Explorar juegos'),
      tiempo: () =>
        '<p>El historial de este navegador muestra los últimos juegos abiertos. ROME todavía no aplica límites de tiempo.</p>' +
        go('#biblioteca', 'Juegos recientes'),
      comunicacion: () =>
        toggle('chat', 'Permitir el chat con amigos', me.chat) +
        go('#mensajes', 'Mensajes') +
        go('#denuncias', 'Mis denuncias'),
      actividad: () =>
        toggle('online', 'Mostrar a mis amigos que estoy en línea', me.showOnline) +
        go('#editar', 'Visibilidad de mi perfil') +
        '<p>Los juegos actuales no ofrecen servidores privados.</p>',
      amigos: () =>
        toggle('invites', 'Aceptar solicitudes de amistad', me.invites) +
        go('#amigos', 'Mis amistades') +
        go('#amigos/received', 'Solicitudes recibidas'),
      inventario: () =>
        toggle('trades', 'Permitir intercambios entre amigos', me.exchanges) +
        go('#intercambio', 'Mis intercambios') +
        go('#inventario', 'Mi inventario'),
      anuncios: () =>
        '<p>ROME no muestra publicidad personalizada.</p>' +
        action('privacy', 'Consultar los datos que se guardan'),
      bloqueados: () => go('#amigos/blocked', 'Administrar usuarios bloqueados'),
      datos: () =>
        row('Historial y récords de este navegador', action('history', 'Borrar historial')) +
        row('Información de la cuenta', action('privacy', 'Tus datos')) +
        row('Eliminar mi cuenta', action('remove', 'Eliminar datos')),
    };
    return `<a href="#configuracion/privacidad">‹ Volver</a>${heading(subpages[key])}${details[key]()}`;
  }
  const pages = {
    cuenta: () =>
      row('Nombre público', `${markedName(me.handle || 'Sin nombre', me)} ${edit}`) +
      row('Usuario de acceso', esc(social.name)) +
      row('ID de usuario', Number(me.userId) || '—') +
      row('Inicio de sesión', provider) +
      (social.provider === 'rome'
        ? row(
            'Correo electrónico',
            social.mail
              ? action('email', social.verified ? 'Cambiar correo' : 'Vincular correo')
              : 'Pendiente de configuración',
          )
        : '') +
      heading('Información de inicio de sesión') +
      row('Cuenta y recuperación', action('account', 'Mi cuenta')) +
      heading('Personal') +
      row('Sobre mí', esc(me.bio || '') + ' ' + edit) +
      row('Idioma', 'Español') +
      go('#configuracion/privacidad', 'Privacidad del perfil') +
      go('#configuracion/navegador', 'Preferencias del navegador'),
    seguridad: () =>
      heading('Acceso a la cuenta') +
      row('Método de inicio de sesión', provider) +
      (social.provider === 'rome'
        ? '<p>Conserva en privado el código personal que recibiste al crear tu cuenta. Puedes usarlo desde Recuperar cuenta al iniciar sesión.</p>'
        : '<p>Configura la verificación en dos pasos con tu proveedor de inicio de sesión.</p>') +
      heading('Dónde has iniciado sesión') +
      row('Este dispositivo', action('logout', 'Cerrar sesión')) +
      '<div data-sessions aria-live="polite">Consultando sesiones…</div>' +
      go('#denuncias', 'Denuncias') +
      go('https://discord.gg/SgjguUvTwE', 'Ayuda de Rocket Meteor'),
    privacidad: privacy,
    notificaciones: () =>
      '<p>Elige qué avisos aparecerán en la campana de este navegador.</p>' +
      toggle('friends', 'Solicitudes de amistad', prefs.friends) +
      toggle('messages', 'Nuevos mensajes', prefs.messages) +
      toggle('offers', 'Ofertas de intercambio', prefs.trades) +
      heading('Actualizaciones de juegos') +
      games
        .map((g) => row(esc(g.title), `<a href="#juego/${g.gameId || g.id}">Administrar en el juego</a>`))
        .join('') +
      go('#biblioteca/avisos', 'Avisos de Discord'),
    pagos: () =>
      '<p>ROME no guarda métodos de pago. Puedes conseguir estrellas jugando.</p>' +
      go('#configuracion/estrellas', 'Mi saldo'),
    estrellas: () =>
      row('Saldo disponible', `${icon('star')} ${Number(me.stars) || 0} estrellas`) +
      go('#mercado', 'Ir al mercado') +
      go('#inventario', 'Ver mi inventario') +
      go('#intercambio/completado', 'Intercambios completados'),
    suscripciones: () =>
      '<p>ROME Games no tiene suscripciones de pago.</p>' + go('#biblioteca/siguiendo', 'Creadores que sigo'),
    familia: () =>
      '<p>Los ajustes se aplican a esta cuenta. El acceso con una cuenta parental independiente aún no está disponible.</p>' +
      go('#configuracion/privacidad/comunicacion', 'Comunicación') +
      go('#configuracion/privacidad/amigos', 'Solicitudes de amistad') +
      go('#configuracion/privacidad/inventario', 'Intercambios'),
    permisos: () =>
      heading('Partidas en la nube') +
      games.map((g) => go('#partida/' + g.id, esc(g.title))).join('') +
      heading('Datos del avatar') +
      '<p>Los juegos compatibles reciben el aspecto de tu personaje al iniciar la partida.</p>' +
      go('#avatar', 'Editar avatar') +
      action('privacy', 'Más sobre tus datos'),
    navegador:
      () => `<label class="cfg-row">Modo<select data-pref="mode"><option value="oscuro">Oscuro</option><option value="contraste" ${config.mode === 'contraste' ? 'selected' : ''}>Alto contraste</option></select></label>
   <p>Los cambios se aplican a este navegador.</p>${heading('Tema de la app')}
   <div class="cfg-choices"><button data-theme="" aria-pressed="${!config.theme}"><i></i>Predeterminado</button></div>
   ${heading('Temas de ROME')}<div data-theme-list>${themeOptions()}</div>
   ${toggle('still', 'Reducir movimiento de la interfaz', config.still)}
   ${row('API gráfica', action('graphics', '<span data-api-label>' + modes[preference()] + '</span>'))}`,
  };
  const guest = !me && !['navegador', 'permisos', 'pagos', 'suscripciones'].includes(tab);
  main.innerHTML = `<section class="cfg"><h1>Configuración</h1><div class="cfg-split">
   <nav aria-label="Configuración">${nav}</nav><section><h2>${sections[tab]}</h2>
   ${guest ? '<button class="btn primary" data-act="account">Iniciar sesión o crear cuenta</button>' : pages[tab]()}</section></div></section>`;
  const root = main.querySelector('.cfg');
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
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-end')) {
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
    if (!k) return;
    if (k === 'mode' || k === 'still') {
      config[k] = k === 'mode' ? el.value : on;
      browserTheme(config);
      if (!save('theme', config)) toast('Cambio aplicado solo en esta pestaña.');
      return;
    }
    if (!me) return login();
    if (['friends', 'messages', 'offers'].includes(k)) {
      prefs[k === 'offers' ? 'trades' : k] = on;
      if (!save('notice.' + me.id, prefs)) {
        el.checked = !on;
        return toast('Almacenamiento no disponible.');
      }
      refresh();
      return;
    }
    el.disabled = true;
    try {
      if (k === 'invites') {
        if (!me.handle) {
          location.hash = 'editar';
          return;
        }
        await api('edit', { handle: me.handle, bio: me.bio || '', invites: on });
      } else if (k === 'trades') await api('tradePrivacy', { enabled: on });
      else
        await api('preferences', {
          chat: k === 'chat' ? on : me.chat,
          online: k === 'online' ? on : me.showOnline,
        });
      if (token === get().token) await loadState();
      if (valid()) route();
    } catch {
      if (valid()) {
        el.disabled = false;
        el.checked = !on;
        toast('No se pudo guardar el cambio.');
      }
    }
  });
}

async function tradePage(ctx, api, me) {
  const { valid, main, slug, toast, route, loadState, get } = ctx;
  const tabs = { recibido: 'Recibido', enviado: 'Enviado', completado: 'Completado', cerrado: 'Cerrado' };
  const tab = Object.hasOwn(tabs, slug) ? slug : 'recibido';
  main.innerHTML = `<section class="trades">
  <div class="trade-help">Puedes consultar tus estrellas y tu inventario desde <a href="#configuracion/estrellas">Mi saldo</a>.</div>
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
    return `<div class="trade-pair">${piece(a, 'Entregas')}${icon('share')}${piece(b, 'Recibes')}</div>`;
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
    } catch {
      if (valid()) toast('Oferta no disponible. Revisa las piezas, los conjuntos guardados y la amistad.');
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
  const rows = [
    ['Estrellas disponibles', Number(me?.stars) || 0],
    ['Piezas en tu inventario', me?.owned?.length || 0],
    ['Conjuntos guardados', me?.looks?.length || 0],
    ['Juegos favoritos', games.filter((g) => social.prefs?.[g.id]?.favorite).length],
  ];
  main.innerHTML = `<section class="benefits">
    <h1>${icon('star')} ROME Plus</h1>
    <p>Beneficios de la cuenta <span>Sin costo</span></p>
    <div class="daily-bonus">Recompensa diaria por juego
      <strong>${icon('star')} 20 estrellas</strong>
      <p>Juega a Press the Button o Meteor Miner con tu cuenta. Cada uno entrega estrellas una vez por día UTC.</p>
    </div>
    ${
      me
        ? `<h2>Mi actividad</h2><div class="bonus-stats">${rows.map(([label, n]) => `<div>${label}<strong>${n}</strong></div>`).join('')}</div>`
        : '<button data-act="account" class="btn primary">Iniciar sesión o crear cuenta</button>'
    }
    <h2>Beneficios de ROME</h2>
    ${go('#descubrir', 'Jugar y desbloquear recompensas')}
    ${go('#mercado', 'Conseguir accesorios con estrellas')}
    ${go('#avatar', 'Guardar conjuntos para tu personaje')}
    ${go('#configuracion/permisos', 'Guardar tus partidas en la nube')}
    ${go('#configuracion/navegador', 'Personalizar el tema')}
    ${go('#intercambio', 'Intercambiar objetos con amigos')}
  </section>`;
}

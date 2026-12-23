import { tr } from './idioma.js?v=1';
import { request } from './api.js?v=13';
import { esc, icon, chip, fallo, Niveles, vacio } from './admin-comun.js?v=21';

const Partes = [
  { id: 'revision', texto: tr`Revisión`, dibujo: 'game', permiso: 'revisar', cuenta: 'review' },
  { id: 'bandeja', texto: tr`Bandeja`, dibujo: 'bell', permiso: 'moderar', cuenta: 'inbox' },
  { id: 'usuarios', texto: tr`Usuarios`, dibujo: 'group', permiso: 'moderar' },
  { id: 'juegos', texto: tr`Juegos`, dibujo: 'play', permiso: 'juegos' },
  { id: 'censura', texto: tr`Censura`, dibujo: 'message', permiso: 'palabras' },
  { id: 'equipo', texto: tr`Equipo`, dibujo: 'shield', permiso: 'equipo' },
  { id: 'registro', texto: tr`Registro@@admin`, dibujo: 'recent', permiso: 'registro' },
];

const Modulos = {
  revision: () => import('./admin-revision.js?v=21'),
  bandeja: () => import('./admin-bandeja.js?v=22'),
  usuarios: () => import('./admin-usuarios.js?v=21'),
  juegos: () => import('./admin-juegos.js?v=21'),
  censura: () => import('./admin-censura.js?v=21'),
  equipo: () => import('./admin-equipo.js?v=21'),
  registro: () => import('./admin-equipo.js?v=21'),
};

function estilos() {
  if (document.querySelector('link[data-admin]')) return;
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = './admin.css?v=2';
  css.dataset.admin = '';
  document.head.append(css);
}

export async function adminPage({ main, get, login, slug, key, valid, toast, llamar }) {
  estilos();
  // Jugar y aprobar desempaquetan el juego entero: en el servidor pueden tardar
  const Largas = ['play', 'decide', 'rollback'];
  const api = llamar || ((op, campos = {}) => request('admin', { op, ...campos }, get().token, Largas.includes(op) ? AbortSignal.timeout(180000) : undefined));
  main.innerHTML = `<div class="loading">${tr`Cargando…`}</div>`;
  let yo;
  try {
    yo = await api('me');
  } catch (e) {
    if (!valid()) return;
    if (e.status === 401) return login();
    // Quien no trabaja en ROME ve lo mismo que en una pagina que no existe
    main.innerHTML = `<section class="blank-state"><h1>${tr`Página no encontrada`}</h1><p>${tr`Revisa la dirección o vuelve al inicio.`}</p><a class="btn" href="#inicio">${tr`Volver al inicio`}</a></section>`;
    return;
  }
  if (!valid()) return;
  if (!yo.open) return entrada({ main, api, yo, valid, otra: () => adminPage({ main, get, login, slug, key, valid, toast, llamar }) });

  const partes = Partes.filter((p) => yo.can.includes(p.permiso));
  const parte = partes.find((p) => p.id === slug) || partes[0];
  main.innerHTML = `<section class="ad" data-parte="${parte.id}">
    <div class="ad-alto"><div class="ad-titulo"><span class="ad-escudo">${icon('shield')}</span><div><h1>${tr`Admin`}</h1>
      <p>@${esc(yo.handle)} ${chip(Niveles[yo.level], 'nivel' + yo.level)}</p></div></div>
      <button type="button" class="btn ad-salir" data-salir>${icon('lock')}<span>${tr`Cerrar el panel`}</span></button></div>
    <div class="ad-partes" role="navigation" aria-label="${tr`Partes del panel`}">${partes
      .map(
        (p) =>
          `<a href="#admin/${p.id}" ${p === parte ? 'aria-current="page"' : ''}>${icon(p.dibujo)}${p.texto}<b data-cuenta="${p.cuenta || ''}" hidden></b></a>`,
      )
      .join('')}</div>
    <div class="ad-cuerpo"><div class="loading">${tr`Cargando…`}</div></div></section>`;
  const raiz = main.querySelector('.ad'),
    cuerpo = raiz.querySelector('.ad-cuerpo'),
    barra = raiz.querySelector('.ad-partes');

  function contar(cuentas) {
    raiz.querySelectorAll('[data-cuenta]').forEach((el) => {
      const n = cuentas?.[el.dataset.cuenta] || 0;
      el.hidden = !n;
      el.textContent = n > 99 ? '99+' : n;
    });
  }
  contar(yo.counts);
  const activa = barra.querySelector('[aria-current]');
  barra.scrollLeft = activa.offsetLeft - barra.offsetLeft - 20;

  raiz.querySelector('[data-salir]').addEventListener('click', async () => {
    await api('close').catch(() => {});
    location.hash = '#inicio';
  });

  const ctx = {
    raiz,
    cuerpo,
    yo,
    api,
    get,
    toast,
    key,
    parte: parte.id,
    puede: (permiso) => yo.can.includes(permiso),
    valid: () => valid() && raiz.isConnected,
    // A la lista de esta parte, aunque ya estemos en ella
    volver() {
      const lista = '#admin/' + parte.id;
      if (location.hash !== lista) location.hash = lista;
      else adminPage({ main, get, login, slug, key: '', valid, toast, llamar });
    },
    async recontar() {
      contar((await api('me').catch(() => yo)).counts);
    },
    // Volver a pedir el codigo si el panel se cerro mientras tanto
    error(e) {
      if (e.code === 'closed') return adminPage({ main, get, login, slug, key, valid, toast, llamar });
      toast(e.texto || fallo(e));
    },
    async hacer(boton, fn) {
      if (boton?.disabled) return;
      if (boton) boton.disabled = true;
      try {
        await fn();
      } catch (e) {
        ctx.error(e);
      }
      if (boton?.isConnected) boton.disabled = false;
    },
  };
  try {
    const { mostrar } = await Modulos[parte.id]();
    if (ctx.valid()) await mostrar(ctx);
  } catch (e) {
    if (!ctx.valid()) return;
    if (e.code === 'closed') return ctx.error(e);
    cuerpo.innerHTML = vacio('warn', tr`No se pudo abrir esta parte`, esc(fallo(e)));
  }
}

function entrada({ main, api, yo, valid, otra }) {
  if (!yo.mfa) {
    main.innerHTML = `<section class="ad-puerta"><span class="ad-escudo">${icon('shield')}</span><h1>${tr`Modo Admin`}</h1>
      <p>${
        yo.local
          ? tr`Para entrar necesitas la verificación en dos pasos. Actívala en tu cuenta y vuelve aquí.`
          : tr`Para entrar necesitas una cuenta de Romevox con verificación en dos pasos. Las cuentas de Discord o Google no la tienen.`
      }</p>${yo.local ? `<a class="btn primary" href="#configuracion/seguridad">${tr`Activar en Seguridad`}</a>` : ''}</section>`;
    return;
  }
  main.innerHTML = `<section class="ad-puerta"><span class="ad-escudo">${icon('shield')}</span><h1>${tr`Modo Admin`}</h1>
    <p>${tr`Escribe el código de 6 números de tu aplicación de verificación.`}</p>
    <form><input name="otp" id="ad-otp" inputmode="numeric" autocomplete="one-time-code" maxlength="24" required aria-label="${tr`Código de verificación`}" placeholder="000 000">
    <button class="btn primary">${tr`Entrar`}</button><p class="ad-error" role="alert" hidden></p></form>
    <small>${tr`El panel se cierra solo tras una hora sin usarlo. Todo lo que hagas queda en el registro.`}</small></section>`;
  const form = main.querySelector('form'),
    error = main.querySelector('.ad-error');
  form.otp.focus();
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const boton = form.querySelector('button');
    boton.disabled = true;
    error.hidden = true;
    try {
      await api('open', { otp: form.otp.value });
      if (valid()) return otra();
    } catch (problema) {
      error.textContent = fallo(problema);
      error.hidden = false;
      form.otp.select();
    }
    boton.disabled = false;
  });
}

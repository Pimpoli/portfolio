import { tr } from './idioma.js?v=1';
import { request } from './api.js?v=14';
import { markedName } from './accounts.js?v=27';
import { character } from './appearance.js?v=24';
import { icon } from './icons.js?v=9';
import '../js/dispositivo.js';

const { Sistema, Nombre, Listo } = window.Dispositivo;

const account = (me) =>
  `<div class="id-card"><span class="portrait">${character(me.avatar, true)}</span><span><b>${markedName('@' + me.handle, me)}</b><small>${tr`Cuenta de Romevox`}</small></span></div>`;
// En iPhone y iPad no hay ROME Studio, y en lo demas depende de lo que ya este publicado
function descarga() {
  if (Listo[Sistema])
    return `<a class="btn primary" data-open-studio href="romestudio://open">${icon('external')} ${tr`Abrir Studio`}</a>
<a class="btn" href="../Romevox-Studio/#download">${icon('download')} ${tr`Descargar para ${Nombre}`}</a>`;
  if (Sistema === 'ios') return `<button class="btn" disabled>${icon('download')} ${tr`No disponible en ${Nombre}`}</button>`;
  return `<a class="btn" href="../Romevox-Studio/#download">${icon('download')} ${tr`Próximamente para ${Nombre}`}</a>`;
}
function motivo() {
  if (Listo[Sistema]) return '';
  if (Sistema === 'ios')
    return `<p>${tr`Romevox Studio no se puede usar en ${Nombre}: Apple decide qué apps se instalan y pone reglas muy estrictas a las que crean y ejecutan otros juegos. Aquí sí puedes jugar. Para crear, usa una computadora.`}</p>`;
  return `<p>${tr`Por ahora Romevox Studio solo está para Windows. La versión para ${Nombre} está en camino.`}</p>`;
}
export function launchPanel(me) {
  return `<section class="studio-cover">
<div><span class="studio-label"><img alt="" src="./rome.svg" width="34" height="30"> Romevox Studio</span>
<h2>${tr`Crea tu próximo juego`}</h2><p>${tr`Prueba tu Personaje, trabaja con tu comunidad y envía tu juego a revisión desde el editor.`}</p>
${motivo()}<div class="cluster">${descarga()}</div></div></section>
<div class="surface studio-connect"><div>${me?.handle ? account(me) : `<b>${tr`Conecta tu cuenta al editor`}</b>`}
<p data-studio-state>${tr`Inicia sesión desde el menú de cuentas de Studio.`}</p></div>
<div class="cluster"><a href="#studio" class="btn">${icon('link')} ${tr`Introducir código`}</a><button class="btn" hidden data-revoke>${tr`Desconectar Studio`}</button></div></div>
<details class="surface studio-help"${Listo[Sistema] ? '' : ' hidden'}><summary>${tr`¿No se abrió Romevox Studio?`}</summary>
<p>${tr`En Windows, abre un proyecto con una versión compatible. En la barra superior, pulsa tu nombre o «Iniciar sesión» y elige «Activar apertura desde la web». Acepta el aviso del navegador al pulsar «Abrir Studio».`}</p>
<p>${tr`Si tienes una versión anterior, abre el programa directamente desde tu equipo. La conexión a la cuenta requiere una versión que incluya el menú de inicio de sesión.`}</p></details>
<div class="studio-steps">
<section><b>01</b><h3>${tr`Elige una cuenta`}</h3><p>${tr`Abre el menú bajo el logo de Romevox Studio. Pulsa «Iniciar sesión» y confirma el código en tu navegador. También puedes trabajar en local.`}</p></section>
<section><b>02</b><h3>${tr`Prueba con tu Personaje`}</h3><p>${tr`Elige tu perfil o una comunidad autorizada. Al probar un proyecto compatible aparecerán tu nombre y tu Personaje personal.`}</p></section>
<section><b>03</b><h3>${tr`Envía tu juego`}</h3><p>${tr`Ve a Archivo → Exportar juego → Romevox. Revisa la cuenta, la portada y los permisos. El paquete se envía en privado para revisión.`}</p></section></div>
<div class="cluster"><a href="./sdk/rome-avatar.zip" download class="btn">${icon('download')} ${tr`SDK de Personajes y premios`}</a>
<a class="cfg-creator-stars" href="#configuracion/estrellas">${icon('star')} ${tr`Gana 1 Star por cada minuto que juega cada persona`}</a></div>`;
}

export async function setupLaunch(root, get) {
  if (!root.querySelector('.studio-cover')) return;
  root.querySelector('[data-open-studio]')?.addEventListener('click', () =>
    setTimeout(() => {
      if (root.isConnected && !document.hidden) root.querySelector('.studio-help').open = true;
    }, 1600),
  );
  await studioConnection(root, get);
}

async function studioConnection(root, get, justApproved = false) {
  const { token, social } = get();
  if (!token || !social.profile) return;
  const label = root.querySelector('[data-studio-state]');
  const revoke = root.querySelector('[data-revoke]');
  async function sync(op) {
    if (!label.isConnected || token !== get().token) return;
    revoke.disabled = true;
    try {
      const { connected } = await request('studio', { op }, token);
      if (!label.isConnected || token !== get().token) return;
      if (justApproved && !connected) root.querySelector('h1').textContent = tr`Studio desconectado`;
      label.textContent = connected
        ? tr`Studio vinculado a esta cuenta.`
        : op === 'revoke'
          ? tr`Acceso revocado.`
          : tr`No hay ninguna conexión activa.`;
      revoke.hidden = !connected;
    } catch {
      label.textContent = op === 'revoke'
        ? tr`No se pudo desconectar Studio. Vuelve a intentarlo.`
        : tr`No se pudo comprobar la conexión. Vuelve a intentarlo.`;
      revoke.hidden = false;
    } finally {
      revoke.disabled = false;
    }
  }
  revoke.onclick = () => sync('revoke');
  // El editor todavía puede estar esperando la primera confirmación del navegador.
  if (!justApproved) await sync('status');
}

export async function studioPage({ main, get, login, slug, valid }) {
  const { token, social } = get(),
    me = social.profile;
  const code = /^[A-HJ-NP-Z2-9]{8}$/.test(slug) ? slug : '';
  function render(content) {
    main.innerHTML = `<section class="social-page studio-pair"><a class="studio-back" href="#crear">${icon('back')} ${tr`Crear`}</a><div class="surface">
<div class="studio-orbit"><img src="./rome.svg" width="52" height="48" alt=""></div>
${content}</div></section>`;
  }
  if (!me) {
    render(
      `<h1>${tr`Conecta Romevox Studio`}</h1><p>${tr`Inicia sesión en Romevox para revisar la solicitud del editor.`}</p><button class="btn primary" data-start>${tr`Iniciar sesión`}</button><a href="#crear">${tr`Cancelar`}</a>`,
    );
    main.querySelector('[data-start]').onclick = () => login();
    return;
  }
  if (!me.handle || me.muted) {
    render(
      `<h1>${tr`Perfil de jugador`}</h1>${me.muted ? `<p>${tr`Tu cuenta no está habilitada para publicar.`}</p>` : `<p>${tr`Elige un nombre público y vuelve a abrir el acceso desde Studio.`}</p><a href="#editar" class="btn primary">${tr`Elegir nombre`}</a>`}`,
    );
    return;
  }
  if (!code) {
    render(`<h1>${tr`Vincular Romevox Studio`}</h1>${account(me)}
<div class="studio-connect"><p role="status" data-studio-state>${tr`Comprobando la conexión…`}</p><button class="btn" hidden data-revoke>${tr`Desconectar Studio`}</button></div>
<p>${tr`Pulsa «Iniciar sesión» en Studio e introduce el código de ocho caracteres que aparece en el editor.`}</p>
<form><input aria-label="${tr`Código de Studio`}" maxlength="8" required autocomplete="off" spellcheck="false" pattern="[A-HJ-NP-Za-hj-np-z2-9]{8}" placeholder="${tr`XXXXXXXX`}"><button class="btn primary">${tr`Continuar`}</button></form>`);
    const form = main.querySelector('.studio-pair form');
    studioConnection(main.querySelector('.studio-pair'), get);
    form.onsubmit = (e) => {
      e.preventDefault();
      location.hash = 'studio/' + form.querySelector('input').value.toUpperCase();
    };
    return;
  }
  // Un Studio o un servicio anteriores no lo indican y mantienen el acceso de 8 horas.
  render(`<h1>${tr`Comprobando el código…`}</h1>`);
  let info = {};
  try {
    info = await request('studio', { op: 'look', code }, token);
  } catch {}
  if (!valid() || get().token !== token) return;
  const remember = info.remember === true;
  render(`<h1>${tr`¿Conectar Romevox Studio?`}</h1>${account(me)}
<p>${tr`Comprueba el código en tu editor. Caduca en 3 minutos. Si alguien te lo envió, cancela.`}</p>
<output aria-label="${tr`Código`}">${code.slice(0, 4)} ${code.slice(4)}</output>
<p>${remember ? `${tr`<strong>Studio recordará esta cuenta</strong> en ese equipo hasta que cierres la sesión o pasen 60 días sin usarla.`} ` : `${tr`Durante un máximo de <strong>8 horas</strong>`}, `}${tr`Studio podrá usar tu perfil público y Personaje, consultar tus comunidades autorizadas y enviar juegos a revisión.`}</p>
<p>${tr`Podrá crear, descargar y actualizar <strong>proyectos privados</strong> en la nube y gestionar quién edita los tuyos.${remember ? tr` Puedes desconectarlo desde Configuración → Seguridad.` : tr` Esta conexión sustituye a la anterior.`}`}</p>
<label><input type="checkbox">${tr`El código coincide y autorizo este acceso`}</label>
<p role="alert"></p><div class="cluster"><button class="btn" data-deny>${tr`Cancelar`}</button><button class="btn primary" disabled data-accept>${tr`Conectar Studio`}</button></div>`);
  const check = main.querySelector('.studio-pair input'),
    accept = main.querySelector('[data-accept]'),
    deny = main.querySelector('[data-deny]');
  check.onchange = () => {
    accept.disabled = !check.checked;
  };
  async function send(approve) {
    if ((approve && !check.checked) || get().token !== token || !valid()) return;
    accept.disabled = deny.disabled = check.disabled = true;
    try {
      await request('studio', { op: approve ? 'approve' : 'deny', confirmed: true, code, remember }, token);
      if (!valid() || get().token !== token) return;
      history.replaceState(null, '', location.pathname + location.search + '#studio');
      render(
        approve
          ? `<h1>${tr`Acceso autorizado`}</h1>${account(me)}<p role="status" data-studio-state>${tr`Vuelve al editor. Tu cuenta aparecerá en el menú cuando Studio reciba la confirmación.`}</p><div class="cluster studio-connect"><button class="btn" data-revoke>${tr`Desconectar Studio`}</button><a class="btn primary" href="#crear">${tr`Volver a Crear`}</a></div>`
          : `<h1>${tr`Solicitud cancelada`}</h1><a class="btn" href="#crear">${tr`Volver a Crear`}</a>`,
      );
      if (approve) studioConnection(main.querySelector('.studio-pair'), get, true);
    } catch (e) {
      if (!valid() || get().token !== token) return;
      main.querySelector('.studio-pair [role=alert]').textContent =
        e.status === 403
          ? tr`El código ya no es válido. Solicita otro en Studio.`
          : e.status === 429
            ? tr`Espera un minuto antes de volver a intentarlo.`
            : tr`No se pudo conectar. Revisa tu sesión y vuelve a intentarlo.`;
      deny.disabled = check.disabled = false;
      accept.disabled = !check.checked || e.status === 403;
      if (e.status === 403) {
        check.disabled = true;
        deny.onclick = () => {
          location.hash = 'studio';
        };
        deny.textContent = tr`Introducir otro código`;
      }
    }
  }
  accept.onclick = () => send(true);
  deny.onclick = () => send(false);
}

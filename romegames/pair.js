import { tr } from './idioma.js?v=1';
import { request } from './api.js?v=13';
import { escapeHtml, markedName } from './accounts.js?v=25';
import { character } from './appearance.js?v=24';
import { icon } from './icons.js?v=9';
import { qrSvg } from './qr.js?v=2';
import { wantsRemember } from './sesion.js?v=1';

const title = tr`Inicio de sesión rápido`;
const codeFormat = /^[2-9A-HJ-NP-Z]{6}$/;
const spaced = (code) => code.slice(0, 3) + ' ' + code.slice(3);
const clean = (text) => text.replace(/[\s-]/g, '').toUpperCase();

// Dispositivo que espera. El ticket se queda en esta función y nunca llega al QR ni al HTML.
export async function pair({ get, dialog, modal, enter }) {
  if (get().token) {
    modal.close();
    location.hash = 'entrar';
    return;
  }
  dialog(title, `<div class="qlogin" aria-live="polite"><p>${tr`Generando tu código…`}</p></div>`);
  const box = modal.querySelector('.qlogin');
  const live = () => box.isConnected && modal.open && !get().token;
  const ended = (text) => {
    box.innerHTML = `<p role="alert">${text}</p><button class="btn primary" data-again>${tr`Generar otro código`}</button>`;
    box.querySelector('[data-again]').onclick = () => pair({ get, dialog, modal, enter });
  };
  let item;
  try {
    item = await request('quick', { op: 'new', remember: wantsRemember() });
  } catch (e) {
    if (live())
      ended(e.status === 429 ? tr`Has pedido varios códigos. Espera un minuto.` : tr`No se pudo crear el código. Revisa tu conexión.`);
    return;
  }
  const { code, ticket, number } = item;
  const cancel = () => request('quick', { op: 'cancel', ticket }).catch(() => {});
  if (!live()) return cancel();
  const link = new URL('#entrar/' + code, location.href).href;
  box.innerHTML = `<div class="qlogin-qr">${qrSvg(link, tr`Código QR para iniciar sesión`)}</div>
    <div class="qlogin-steps"><ol>
      <li>${tr`Escanea el QR con un móvil donde ya tengas tu sesión.`}</li>
      <li>${tr`¿Sin cámara? Allí abre <b>Configuración → Seguridad → Inicio rápido</b> y escribe:`}</li>
    </ol>
    <output class="qlogin-code" aria-label="${tr`Código`}">${spaced(code)}</output>
    <p>${tr`Allí te pedirán este número <strong class="qlogin-number">${number}</strong>`}</p></div>
    <p class="qlogin-state" role="status">${tr`Esperando a tu otro dispositivo…`}</p>
    <p class="qlogin-warning">${tr`No envíes a nadie este código, el QR ni el número. ROME nunca te los pedirá.`}</p>`;
  const state = box.querySelector('.qlogin-state');
  const deadline = Date.now() + item.expires * 1000;
  while (live()) {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    if (!live()) break;
    if (Date.now() > deadline) return ended(tr`El código ha caducado.`);
    if (document.hidden) continue;
    let reply;
    try {
      reply = await request('quick', { op: 'poll', ticket });
    } catch {
      state.textContent = tr`Sin conexión. Reintentando…`;
      continue;
    }
    if (reply.status === 'approved') {
      if (live()) return enter(reply.token, wantsRemember());
      return request('logout', {}, reply.token).catch(() => {});
    }
    if (!live()) break;
    if (reply.status === 'denied') return ended(tr`La solicitud se rechazó desde el otro dispositivo.`);
    if (reply.status === 'expired') return ended(tr`El código ha caducado.`);
    state.textContent =
      reply.status === 'seen' ? tr`Código leído. Elige el ${number} en tu otro dispositivo.` : tr`Esperando a tu otro dispositivo…`;
  }
  cancel();
}

// Dispositivo con la sesión abierta. Llegar aquí con un código todavía no autoriza nada.
export async function confirmPage({ main, get, login, slug, valid }) {
  const { token, social } = get();
  const code = codeFormat.test(clean(slug || '')) ? clean(slug) : '';
  const forget = () => history.replaceState(null, '', location.pathname + location.search + '#entrar');
  function render(content) {
    main.innerHTML = `<section class="social-page studio-pair qlogin-page"><div class="surface">${content}</div></section>`;
    return main.querySelector('.surface');
  }
  if (!token) {
    render(`<h1>${title}</h1><p>${code ? tr`Para aprobar la solicitud, inicia sesión primero en este dispositivo. Después volverás aquí.` : tr`Inicia sesión para conectar otro dispositivo.`}</p>
      <button class="btn primary" data-start>${tr`Iniciar sesión`}</button>`).querySelector('[data-start]').onclick = () => login();
    if (code) login();
    return;
  }
  if (social.offline && !social.name) {
    render(`<h1>${title}</h1><p role="alert">${tr`No hay conexión con ROME Games. Vuelve a intentarlo.`}</p><button class="btn primary">${tr`Reintentar`}</button>`)
      .querySelector('button').onclick = () => location.reload();
    return;
  }
  function askCode(error = '') {
    const box = render(`<h1>${title}</h1><p>${tr`Escribe el código que aparece en el dispositivo donde quieres entrar.`}</p>
      <form><input aria-label="${tr`Código de 6 caracteres`}" required maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="${tr`ABC 234`}">
      <button class="btn primary">${tr`Continuar`}</button></form><p role="alert">${error}</p>`);
    box.querySelector('form').onsubmit = (e) => {
      e.preventDefault();
      const value = clean(box.querySelector('input').value);
      if (codeFormat.test(value)) location.hash = 'entrar/' + value;
      else box.querySelector('[role=alert]').textContent = tr`Son 6 letras y números. Compruébalo en la otra pantalla.`;
    };
  }
  if (!code) return askCode();
  render(`<h1>${tr`Comprobando el código…`}</h1>`);
  const problem = (e) =>
    e.status === 429
      ? tr`Demasiados intentos. Espera unos minutos.`
      : e.status === 403 || e.status === 400
        ? tr`El código no es válido, ya se usó o ha caducado. Pide otro en la otra pantalla.`
        : tr`No se pudo comprobar. Revisa tu conexión y vuelve a intentarlo.`;
  const same = () => valid() && get().token === token;
  let info;
  try {
    info = await request('quick', { op: 'look', code }, token);
  } catch (e) {
    if (!same()) return;
    if (e.status) forget();
    return askCode(problem(e));
  }
  if (!same()) return;
  const me = social.profile;
  const name = me?.handle ? markedName('@' + me.handle, me) : escapeHtml(social.name);
  const box = render(`<h1>${tr`¿Iniciar sesión en otro dispositivo?`}</h1>
    <div class="id-card">${me?.avatar ? `<span class="portrait">${character(me.avatar, true)}</span>` : ''}<span><b>${name}</b><small>${tr`Se abrirá con esta cuenta`}</small></span></div>
    <p class="qlogin-device">${icon('external')}<span><b>${escapeHtml(info.device)}</b><small>${tr`Lo pidió hace ${info.seconds < 60 ? tr`menos de un minuto` : tr`${Math.floor(info.seconds / 60)} min`}${info.sameNetwork ? tr` · en tu misma red` : ''}`}</small></span></p>
    <p class="qlogin-warning">${tr`Sigue solo si tienes esa pantalla delante. Si alguien te envió el código o el QR, es una estafa. Quien entre tendrá acceso a tu cuenta.`}</p>
    ${info.sameNetwork === false ? `<label class="qlogin-far"><input type="checkbox" data-here>${tr`Está en otra red de internet. Confirmo que esa pantalla es mía y la estoy viendo.`}</label>` : ''}
    <fieldset><legend>${tr`¿Qué número aparece en la otra pantalla?`}</legend><div class="qlogin-choices">${info.choices
      .map((n) => `<label><input type="radio" name="number" value="${Number(n)}"><span>${Number(n)}</span></label>`)
      .join('')}</div></fieldset>
    <p role="alert"></p>
    <div class="cluster"><button class="btn" data-deny>${tr`No, rechazar`}</button><button class="btn primary" data-accept disabled>${tr`Sí, iniciar sesión`}</button></div>`);
  const accept = box.querySelector('[data-accept]');
  const deny = box.querySelector('[data-deny]');
  const here = box.querySelector('[data-here]');
  const picked = () => box.querySelector('[name=number]:checked');
  const update = () => (accept.disabled = !picked() || Boolean(here && !here.checked));
  box.addEventListener('change', update);
  const finish = (heading, text) => {
    forget();
    render(`<h1>${heading}</h1><p>${text}</p><div class="cluster"><a class="btn" href="#configuracion/seguridad">${tr`Ver mis dispositivos`}</a><a class="btn primary" href="#inicio">${tr`Listo`}</a></div>`);
  };
  async function send(op) {
    if (!same()) return;
    const number = Number(picked()?.value);
    accept.disabled = deny.disabled = true;
    try {
      await request('quick', op === 'approve' ? { op, code, number, confirmed: true } : { op, code }, token);
      if (!same()) return;
      if (op === 'approve') finish(tr`Listo`, tr`Tu otro dispositivo entrará en unos segundos.`);
      else finish(tr`Solicitud rechazada`, tr`Nadie ha entrado en tu cuenta.`);
    } catch (e) {
      if (!same()) return;
      if (e.status === 409) finish(tr`El número no coincide`, tr`Por seguridad se canceló la solicitud. Pide otro código si eras tú.`);
      else if (e.status === 403) finish(tr`Código caducado`, tr`Pide otro código en la otra pantalla.`);
      else {
        box.querySelector('[role=alert]').textContent = problem(e);
        deny.disabled = false;
        update();
      }
    }
  }
  accept.onclick = () => send('approve');
  deny.onclick = () => send('deny');
}

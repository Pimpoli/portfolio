import { request, application } from './api.js?v=13';
import { icon } from './icons.js?v=9';
import { baseLook, character } from './appearance.js?v=23';
import { authWall } from './auth-wall.js?v=1';
import { wantsRemember, chooseRemember } from './sesion.js?v=1';
export const escapeHtml = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

// Public verification is attached to profiles and clubs. Account email verification is separate.
export function markedName(name, record, community = false) {
  const text = escapeHtml(name);
  const verified = record?.verified === true;
  const staff = !community && record?.staff === true;
  if (!verified && !staff) return text;
  const title = community ? 'Comunidad verificada' : 'Cuenta verificada';
  const check = verified
    ? `<svg class="rome-check" width="20" height="20" viewBox="0 0 24 24" role="img" aria-label="${title}">
        <title>${title}</title>
        <path fill="#1684f7" d="M12 1 15 2.9 18.6 2.9 19.8 6.3 22.8 8.6 21.7 12 22.8 15.4 19.8 17.7 18.6 21.1 15 21.1 12 23 9 21.1 5.4 21.1 4.2 17.7 1.2 15.4 2.3 12 1.2 8.6 4.2 6.3 5.4 2.9 9 2.9Z"/>
        <path fill="#48b2ff" d="M1.2 8.6 4.2 6.3 5.4 2.9H9L12 1 15 2.9H18.6L5.2 10Z"/>
        <path fill="#1265db" d="M22.8 15.4 19.8 17.7 18.6 21.1H15L12 23 9 21.1H5.4L18.8 14Z"/>
        <path fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="m6.9 12.1 3.5 3.4 6.8-7"/>
      </svg>`
    : '';
  const logo = staff
    ? '<img class="rome-staff" width="20" height="20" src="../img/RocketMeteor.svg" alt="Equipo de Rocket Meteor" title="Desarrollador de ROME · Rocket Meteor">'
    : '';
  return `<span class="rome-name"><bdi>${text}</bdi>${check}${logo}</span>`;
}

export function nameError(code) {
  if (code === 'reserved') return 'Ese nombre está reservado. Elige otro nombre.';
  if (code === 'words') return 'Tiene una palabra que no se permite aquí. Cámbiala y vuelve a intentarlo.';
  if (code === 'chat') return 'Tu chat está suspendido. Mira el motivo y hasta cuándo en tu cuenta.';
  if (code === 'taken') return 'Alguien ya usa ese nombre. Prueba con otro.';
}

function accountError(e, op) {
  const name = nameError(e.code);
  if (name) return name;
  if (e.code === 'invite')
    return 'El código de invitación no es válido o ya caducó. Revisa el código o solicita uno nuevo.';
  if (e.status === 429) return 'Has hecho varios intentos. Espera un minuto y vuelve a intentarlo.';
  if (e.status === 409) return 'Ese usuario o correo ya está en uso.';
  if (e.status === 401 && op === 'login')
    return 'El usuario o la contraseña son incorrectos. Si olvidaste tu contraseña, puedes recuperar tu cuenta.';
  if (e.status === 401 && op === 'email') return 'Comprueba tu contraseña y que tu sesión siga abierta.';
  if (e.status === 401 && op === 'google')
    return 'No se pudo comprobar tu cuenta de Google. Vuelve a iniciar sesión.';
  if (e.status === 401) return 'El enlace o código no es válido o ha caducado. Solicita uno nuevo.';
  if (e.status === 400 && op === 'signup')
    return 'Usa de 3 a 24 caracteres para el usuario y al menos 12 para la contraseña.';
  if (e.status === 400) return 'Revisa los datos del formulario y vuelve a intentarlo.';
  if (e.status === 403) return 'Esta cuenta no tiene permiso para realizar la solicitud.';
  if (e.status >= 500) return 'El servicio de cuentas no está disponible. Inténtalo de nuevo más tarde.';
  return 'No pudimos conectar con el servicio de cuentas. Revisa tu conexión e inténtalo de nuevo.';
}

const invitation = `<label hidden class="invitation">Código de invitación
  <input type="password" name="invite" disabled autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="invite-hint" placeholder="Pega tu código de 43 caracteres">
  <small id="invite-hint">Este nombre está reservado. Para registrarlo, usa tu invitación privada de un solo uso.</small>
</label>`;

const email =
  '<label class="auth-field">Correo electrónico<input type="email" autocomplete="email" name="email" required maxlength="254"></label>';
const actionLink = (mode, label) =>
  `<button type="button" data-auth="${mode}" class="auth-link">${label}</button>`;
const credentials = (
  fresh,
  register = false,
) => `<label class="auth-field"><span>${fresh ? 'Contraseña nueva' : 'Contraseña'}</span>
 <span class="auth-input"><input autocomplete="${fresh ? 'new' : 'current'}-password" type="password" name="password" minlength="12" maxlength="128" required placeholder="${fresh ? 'Por lo menos 12 caracteres' : 'Contraseña'}">
 <button type="button" data-reveal aria-label="Mostrar contraseña" aria-pressed="false">
 <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 12q10-16 20 0-10 16-20 0Z"/><circle cx="12" cy="12" r="3.2"/><path class="auth-slash" d="M4 4l16 16"/></svg></button></span>
 ${register ? '<span class="auth-strength" hidden><i></i><i></i><i></i><small></small></span>' : ''}</label>`;
const otpField = `<label class="auth-field auth-otp">Código de verificación
<input name="otp" autocomplete="one-time-code" required autocapitalize="off" maxlength="32" spellcheck="false" placeholder="6 cifras o código de respaldo">
<small>Usa tu aplicación autenticadora o uno de tus códigos de respaldo de un solo uso.</small></label>`;
const rememberField = () => `<label class="auth-remember"><input type="checkbox" data-remember ${wantsRemember() ? 'checked' : ''}>
<span>Recordarme en este dispositivo<small>Quita la marca si el equipo es compartido o prestado.</small></span></label>`;
const modes = {
  login: 'Inicia sesión en ROME',
  signup: '¡Regístrate y diviértete!',
  reset: 'Recuperación de la cuenta',
  forgot: 'Recuperar por correo',
  email: 'Vincular correo',
  verify: 'Confirmar el correo',
};
const again = actionLink('login', 'Volver al inicio de sesión');
const brand = '<img src="./rome.svg" width="42" height="42" alt="">ROME <em>Games</em>';
function birthday() {
  const last = new Date().getFullYear();
  const options = (total, fmt) =>
    Array.from({ length: total }, (_, i) => `<option value="${i + 1}">${fmt(i)}</option>`).join('');
  return `<fieldset class="auth-date"><legend>Fecha de nacimiento <small>(opcional)</small></legend>
 <div><select aria-label="Día"><option value="">Día</option>${options(31, (i) => i + 1)}</select>
 <select aria-label="Mes"><option value="">Mes</option>${options(12, (i) => ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'][i])}</select>
 <select aria-label="Año"><option value="">Año</option>${options(121, (i) => last - i)}</select></div>
 <small data-age>Solo para darte consejos de privacidad. La fecha se queda en tu navegador.</small></fieldset>`;
}
function registrationTools(form) {
  const { login, password, invite } = form.elements;
  const selects = [...form.querySelectorAll('.auth-date select')];
  const info = form.querySelector('[data-age]');
  const initial = info.textContent;
  const strength = form.querySelector('.auth-strength');
  const advice = form.querySelector('.auth-user-tip');
  const check = (event) => {
    const showInvite = login.value.toLowerCase() === 'pimpolidev';
    invite.disabled = !showInvite;
    invite.closest('label').hidden = !showInvite;
    if (!showInvite) invite.value = '';
    const name = login.value;
    const badName = name && !login.validity.valid;
    advice.hidden = !badName;
    advice.textContent = badName
      ? 'Usa entre 3 y 24 caracteres. Empieza por una letra y usa letras sin acentos, números o «_».'
      : '';
    const size = password.value.length;
    const weak = size > 0 && (size < 12 || !password.value.trim());
    strength.hidden = !size;
    strength.dataset.level = weak ? 1 : size < 16 ? 2 : 3;
    strength.querySelector('small').textContent = weak
      ? 'Usa al menos 12 caracteres.'
      : size < 16
        ? 'Longitud suficiente.'
        : 'Buena longitud. Usa una clave única.';
    // Los selectores no tienen name. Ni la fecha ni una edad viajan a la API.
    const [day, month, yearIndex] = selects.map((el) => Number(el.value));
    const today = new Date();
    const year = today.getFullYear() + 1 - yearIndex;
    const date = new Date(year, month - 1, day);
    const any = day || month || yearIndex;
    const invalid = any && (!day || !month || !yearIndex || date > today || date.getMonth() !== month - 1);
    const young = new Date(year + 18, month - 1, day) > today;
    info.textContent = invalid
      ? 'Completa una fecha válida o deja los tres campos en blanco.'
      : any && young
        ? 'Pide ayuda a un adulto de confianza y evita compartir tu nombre real, colegio o ubicación.'
        : initial;
    info.classList.toggle('invalid', Boolean(invalid));
    selects[0].setCustomValidity(invalid ? info.textContent : '');
    if (event) form.querySelector('[role=alert]').hidden = true;
    form.querySelector('.auth-submit').disabled = Boolean(
      !name || badName || !size || weak || invalid || (showInvite && !invite.value.trim()),
    );
  };
  form.addEventListener('input', check);
  form.addEventListener('change', check);
  check();
  return check;
}
export function access({ modal, dialog, get, enter, toast }) {
  let busy = false,
    googleLoading;
  function show(mode = 'login', code = '') {
    if (!Object.hasOwn(modes, mode)) mode = 'login';
    const state = get().social;
    const register = mode === 'signup',
      signIn = mode === 'login',
      security = !register && !signIn;
    const fields = {
      login: '',
      signup: '',
      verify: '<p>Confirma que deseas usar este correo para recuperar tu cuenta.</p>',
      reset:
        (code
          ? ''
          : `<label class="auth-field">Código de recuperación<input name="code" required maxlength="80" autocomplete="off" spellcheck="false" placeholder="Escribe tu código personal"></label>`) +
        credentials(true),
      forgot: email,
      email: email + credentials(false) + (state.mfa ? otpField : ''),
    };
    const form = security
      ? fields[mode]
      : `${register ? birthday() : ''}
    <label class="auth-field"><span>Usuario</span><input required name="login" autocomplete="username" autocapitalize="off" spellcheck="false" minlength="3" maxlength="24" pattern="[A-Za-z][A-Za-z0-9_]{2,23}" title="Empieza por una letra y usa letras sin acentos, números o guion bajo." placeholder="${register ? 'No uses tu nombre real' : 'Usuario de ROME'}">
    ${register ? '<small class="auth-user-tip invalid" hidden></small>' : ''}</label>
    ${credentials(register, register)}
    ${
      register
        ? invitation +
          `<fieldset class="auth-rig"><legend>Personaje inicial <small>(opcional)</small></legend><div>${[15, 6].map((r) => `<label><input type="radio" name="rig" value="${r}" ${r === 15 ? 'checked' : ''}><span>${character({ ...baseLook, hat: 0, rig: r })}R${r}</span></label>`).join('')}</div></fieldset>
    <p class="auth-legal">Tu usuario de acceso es privado. Podrás elegir un nombre público después. ${actionLink('privacy', 'Consulta la privacidad de ROME.')}</p>`
        : ''
    }`;
    const title = modes[mode];
    const cta = {
      login: 'Iniciar sesión',
      signup: 'Regístrate',
      reset: 'Cambiar contraseña',
      forgot: 'Enviar enlace',
      email: 'Enviar enlace',
      verify: 'Confirmar correo',
    }[mode];
    const extras = signIn
      ? `<div class="auth-methods">
    ${actionLink('reset', '¿Olvidaste tu contraseña?')}
    <hr>
    <button type="button" class="auth-alt" data-auth="discord">Usar un código de Discord</button>
    <button type="button" class="auth-alt" data-act="pair">Inicio de sesión rápido</button>
    <button type="button" class="auth-alt" aria-expanded="false" data-auth="methods">Otras opciones de inicio de sesión ${icon('downchev')}</button>
    <div data-options hidden>
     ${state.oauth !== false ? '<button type="button" class="auth-alt auth-discord" data-act="authorize"><img src="../img/discord.svg" alt="">Continuar con Discord</button>' : ''}
     <div id="google-login"></div>
     <button type="button" class="auth-alt" data-act="close">Continuar como invitado</button>
    </div>
    <div data-discord hidden><p>Envía <b>rome</b> por privado a <a target="_blank" rel="noopener" href="https://discord.com/users/${application}">Rocket Meteor</a>. Tu código dura 5 minutos.</p>
    <form id="code"><input aria-label="Código de Discord" autocomplete="one-time-code" placeholder="Código de Discord" required maxlength="14"><button class="auth-alt">Entrar</button></form></div>
    <p>¿No tienes una cuenta? ${actionLink('signup', 'Regístrate')}</p>
   </div>`
      : register
        ? ''
        : `<div class="auth-links">${mode === 'reset' && state.mail ? actionLink('forgot', 'Recuperar por correo') : ''}${mode === 'email' ? '' : again}</div>`;
    const wordmark = `<button data-act="close" class="auth-brand" aria-label="Volver a ROME Games">${brand}</button>`;
    dialog(
      title,
      `<div class="auth-page auth-${mode}">${security ? '' : authWall()}
    <div class="auth-nav">${register ? '' : wordmark}${signIn ? '<a href="#descubrir">Destacados</a><a href="#mercado">Mercado</a><a href="#crear">Crear</a>' : ''}
    <div>${signIn ? actionLink('signup', 'Registro') : register ? actionLink('login', 'Iniciar sesión') : ''}
    <button data-act="close" class="auth-close" aria-label="Cerrar">${icon('close')}</button></div></div>
    <div class="auth-center">${register ? wordmark : ''}
    <div class="auth-card"><h1>${title}</h1>
    <form method="post" data-access="${mode}">${form}${security ? '' : rememberField()}
    <p role="alert" hidden></p><button type="submit" class="auth-submit">${cta}</button></form>
    ${extras}</div>
    ${register ? '<div class="auth-platforms"><b>Juega desde el navegador</b><div><span>PC</span><span>Móvil</span><span>Tableta</span></div></div>' : ''}
    </div></div>`,
    );
    const box = modal.querySelector('.auth-page');
    const error = box.querySelector('[role=alert]');
    const formElement = box.querySelector('[data-access]');
    const { invite } = formElement.elements;
    // Vale para cualquier forma de entrar desde esta página, también Discord y el código rápido.
    formElement.querySelector('[data-remember]')?.addEventListener('change', (e) => chooseRemember(e.target.checked));
    const check = register ? registrationTools(formElement) : null;
    const showError = (message) => {
      error.textContent = message;
      error.hidden = false;
    };
    box.scrollTop = 0;
    modal.scrollTop = 0;
    modal.addEventListener(
      'close',
      () => {
        if (!modal.open && box.isConnected) box.remove();
      },
      { once: true },
    );
    if (signIn && !matchMedia('(pointer: coarse)').matches)
      formElement.elements.login.focus({ preventScroll: true });
    box.addEventListener('click', (e) => {
      const reveal = e.target.closest('[data-reveal]');
      if (reveal) {
        const input = formElement.elements.password;
        const shown = input.type === 'password';
        input.type = shown ? 'text' : 'password';
        reveal.setAttribute('aria-pressed', shown);
        reveal.setAttribute('aria-label', shown ? 'Ocultar contraseña' : 'Mostrar contraseña');
      }
      const next = e.target.closest('[data-auth]');
      if (!next || busy) return;
      const where = next.dataset.auth;
      if (where === 'methods' || where === 'discord') {
        const block = box.querySelector(where === 'methods' ? '[data-options]' : '[data-discord]');
        block.hidden = !block.hidden;
        next.setAttribute('aria-expanded', !block.hidden);
        if (where === 'discord' && !block.hidden) block.querySelector('input').focus();
        return;
      }
      if (where === 'privacy') {
        const legal = next.closest('p');
        next.remove();
        legal.append(
          'La fecha solo se usa en este formulario. Guardamos tu cuenta y tu Personaje para que puedas jugar en distintos dispositivos. El chat se activa desde tu perfil.',
        );
        return;
      }
      show(where);
    });
    const submit = async (data) => {
      if (busy) return;
      busy = true;
      error.hidden = true;
      const b = box.querySelector('.auth-submit');
      b.disabled = true;
      try {
        const remember = wantsRemember();
        if (['login', 'signup', 'reset', 'google'].includes(data.op)) data.remember = remember;
        const response = await request('auth', data, data.op === 'email' ? get().token : null);
        if (response.needsOtp && ['login', 'reset'].includes(data.op)) {
          if (!formElement.elements.otp) b.insertAdjacentHTML('beforebegin', otpField);
          b.textContent = 'Verificar y continuar';
          formElement.elements.otp.focus();
          return;
        }
        if (response.token) {
          if (!modal.open || !box.isConnected) {
            await request('logout', {}, response.token).catch(() => {});
            return;
          }
          if (register && formElement.elements.rig?.value === '6') {
            await request('social', { op: 'avatar', avatar: { ...baseLook, rig: 6 } }, response.token).catch(
              () => toast('Puedes elegir R6 desde el editor de Personaje.'),
            );
          }
          await enter(response.token, remember);
          if (response.recovery)
            dialog(
              'Guarda este código',
              `<p>Este código permite recuperar tu cuenta de ROME una sola vez. Cópialo y guárdalo en un lugar privado. No lo compartas.</p><input class="recovery" aria-label="Código de recuperación" readonly value="${escapeHtml(response.recovery)}">
          <div class="cluster"><button class="btn" data-copy>Copiar</button><button class="btn primary" data-act="close">Ya lo guardé</button></div>`,
            );
          const recovery = modal.querySelector('.recovery');
          if (recovery) modal.addEventListener('close', () => recovery.remove(), { once: true });
          modal.querySelector('[data-copy]')?.addEventListener('click', async () => {
            try {
              await navigator.clipboard.writeText(response.recovery);
              toast('Código copiado');
            } catch {
              modal.querySelector('.recovery').select();
            }
          });
        } else {
          modal.close();
          toast(
            data.op === 'verify'
              ? 'Correo verificado.'
              : data.op === 'email'
                ? 'Revisa el correo para confirmar el enlace.'
                : 'Si tu correo está registrado, recibirás un enlace.',
          );
        }
      } catch (e) {
        if (data.otp && [401, 403].includes(e.status)) {
          showError('Comprueba los datos y usa un código nuevo de tu aplicación o de respaldo.');
          formElement.elements.otp.select();
        } else showError(accountError(e, data.op));
        if (e.code === 'invite') invite?.focus();
      } finally {
        busy = false;
        b.disabled = false;
        check?.();
      }
    };
    formElement.onsubmit = (e) => {
      e.preventDefault();
      if (busy) return;
      if (register) check();
      const data = Object.fromEntries(new FormData(e.target));
      delete data.invite;
      delete data.rig;
      if (data.otp) data.otp = data.otp.trim();
      if (register && !invite.disabled) {
        data.invite = invite.value.trim();
        if (!/^[A-Za-z0-9_-]{43}$/.test(data.invite)) {
          showError(
            'Este nombre requiere una invitación. Pega el código completo de 43 caracteres o elige otro nombre.',
          );
          invite.focus();
          return;
        }
        invite.value = '';
      }
      if (code) data.code = code;
      submit({ op: mode, ...data });
    };
    if (mode === 'login' && state.google) {
      googleLoading ??= new Promise((resolve, reject) => {
        const tag = document.createElement('script');
        tag.src = 'https://accounts.google.com/gsi/client';
        tag.onload = resolve;
        tag.onerror = reject;
        document.head.append(tag);
      });
      googleLoading
        .then(() => {
          if (!box.isConnected) return;
          const gis = window.google.accounts.id;
          gis.initialize({
            client_id: state.google,
            auto_select: false,
            callback: ({ credential }) => {
              if (box.isConnected && modal.open) submit({ op: 'google', credential });
            },
          });
          gis.renderButton(box.querySelector('#google-login'), {
            type: 'standard',
            theme: 'filled_black',
            size: 'large',
            locale: 'es',
          });
        })
        .catch(() => {
          googleLoading = null;
          toast('No se pudo iniciar Google.');
        });
    }
  }
  return show;
}

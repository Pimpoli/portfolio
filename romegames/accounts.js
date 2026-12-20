import { request, application } from './api.js?v=2';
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
    ? '<img class="rome-staff" width="20" height="20" src="../img/RocketMeteor.webp" alt="Equipo de Rocket Meteor" title="Desarrollador de ROME · Rocket Meteor">'
    : '';
  return `<span class="rome-name"><bdi>${text}</bdi>${check}${logo}</span>`;
}

export function nameError(code) {
  if (code === 'reserved') return 'Ese nombre está reservado. Elige otro nombre.';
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

const password = (fresh) =>
  `<label>${fresh ? 'Contraseña nueva' : 'Contraseña'}<input autocomplete="${fresh ? 'new' : 'current'}-password" type="password" name="password" minlength="12" maxlength="128" required placeholder="12 caracteres como mínimo"></label>`;
const email =
  '<label>Correo electrónico<input type="email" autocomplete="email" name="email" required maxlength="254"></label>';
const link = (mode, label) => `<button class="text-link" type="button" data-auth="${mode}">${label}</button>`;
const modes = {
  login: 'Iniciar sesión',
  signup: 'Crear cuenta',
  reset: 'Recuperar mi cuenta',
  forgot: 'Recibir enlace',
  email: 'Vincular correo',
  verify: 'Confirmar el correo',
};
export function access({ modal, dialog, get, enter, toast }) {
  let busy = false,
    googleLoading;
  function show(mode = 'login', code = '') {
    const state = get().social;
    const register = mode === 'signup';
    const security = ['verify', 'email', 'reset', 'forgot'].includes(mode);
    const fields = {
      login: '',
      signup: '',
      verify: '<p>Confirma que deseas usar este correo para recuperar tu cuenta.</p>',
      reset:
        (code
          ? ''
          : `<label>Código de recuperación<input name="code" required maxlength="80" autocomplete="off" spellcheck="false"></label>`) +
        password(true),
      forgot: email,
      email: email + password(false),
    };
    const form = security
      ? fields[mode]
      : `<label>Usuario de ROME<input required name="login" autocomplete="username" minlength="3" maxlength="24" pattern="[A-Za-z][A-Za-z0-9_]{2,23}" title="Empieza por una letra y usa letras sin acentos, números o guion bajo."></label>
    ${password(register)}${register ? invitation + '<small>Usa este usuario para iniciar sesión. Tus amigos te encontrarán por el nombre público de tu perfil.</small>' : ''}`;
    dialog(
      modes[mode],
      `<div class="auth-box">
      <form class="form-ui" method="post" data-access="${mode}">${form}<p role="alert" hidden></p><button class="btn primary wide">${modes[mode]}</button></form>
      ${
        mode === 'login'
          ? `<div class="cluster spread">${link('signup', 'Crear cuenta')} ${link('reset', 'Olvidé mi contraseña')}</div>
        <button type="button" class="btn wide" data-act="pair">Inicio de sesión rápido</button>
        <div class="separator">o continúa con</div><div id="google-login"></div>
        ${state.oauth !== false ? '<button class="btn wide discord" data-act="authorize"><img src="../img/discord.webp" alt="">Discord</button>' : ''}
        <details ${state.oauth === false ? 'open' : ''}><summary>Usar un código de Discord</summary>
        <p>Envía <b>rome</b> por privado a <a target="_blank" rel="noopener" href="https://discord.com/users/${application}">Rocket Meteor</a>. Tu código dura 5 minutos.</p>
        <form id="code"><input aria-label="Código de Discord" autocomplete="one-time-code" placeholder="Código de Discord" required maxlength="14"><button class="btn">Entrar</button></form></details>
        <p class="small">También puedes jugar como invitado. <button data-act="privacy">Privacidad</button></p>`
          : `<div class="cluster">${mode === 'reset' && state.mail ? link('forgot', 'Recuperar por correo') : ''}${mode !== 'email' ? link('login', 'Volver al inicio de sesión') : ''}</div>`
      }
      </div>`,
    );
    const box = modal.querySelector('.auth-box'),
      error = box.querySelector('[role=alert]'),
      formElement = box.querySelector('[data-access]');
    const showError = (message) => {
      error.textContent = message;
      error.hidden = false;
    };
    const { login, invite } = formElement.elements;
    const updateInvitation = () => {
      const showInvite = login.value.toLowerCase() === 'pimpolidev';
      invite.disabled = !showInvite;
      invite.closest('label').hidden = !showInvite;
      if (!showInvite) invite.value = '';
      error.hidden = true;
    };
    if (register) {
      login.addEventListener('input', updateInvitation);
      login.addEventListener('change', updateInvitation);
      invite.addEventListener('input', () => (error.hidden = true));
      modal.addEventListener('close', () => (invite.value = ''), { once: true });
      updateInvitation();
    }
    box.addEventListener('click', (e) => {
      const mode = e.target.closest('[data-auth]')?.dataset.auth;
      if (mode) {
        if (invite) invite.value = '';
        show(mode);
      }
    });
    const submit = async (data) => {
      if (busy) return;
      busy = true;
      error.hidden = true;
      const b = box.querySelector('.primary');
      b.disabled = true;
      try {
        const response = await request('auth', data, data.op === 'email' ? get().token : null);
        if (response.token) {
          await enter(response.token);
          if (response.recovery)
            dialog(
              'Guarda este código',
              `<p>Este código permite recuperar tu cuenta de ROME una sola vez. Cópialo y guárdalo en un lugar privado. No lo compartas.</p><input class="recovery" aria-label="Código de recuperación" readonly value="${escapeHtml(response.recovery)}">
          <div class="cluster"><button class="btn" data-copy>Copiar</button><button class="btn primary" data-act="close">Ya lo guardé</button></div>`,
            );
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
        showError(accountError(e, data.op));
        if (e.code === 'invite') invite?.focus();
      } finally {
        busy = false;
        b.disabled = false;
      }
    };
    formElement.onsubmit = (e) => {
      e.preventDefault();
      if (busy) return;
      if (register) updateInvitation();
      const data = Object.fromEntries(new FormData(e.target));
      delete data.invite;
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

import { request, application } from './api.js';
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
    ${password(register)}${register ? '<small>Tu usuario de acceso es privado. Después puedes elegir un nombre público para añadir amigos.</small>' : ''}`;
    dialog(
      modes[mode],
      `<div class="auth-box">
      <form class="form-ui" data-access="${mode}">${form}<p role="alert" hidden></p><button class="btn primary wide">${modes[mode]}</button></form>
      ${
        mode === 'login'
          ? `<div class="cluster spread">${link('signup', 'Crear cuenta')} ${link('reset', 'Olvidé mi contraseña')}</div>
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
      error = box.querySelector('[role=alert]');
    box.addEventListener('click', (e) => {
      const mode = e.target.closest('[data-auth]')?.dataset.auth;
      if (mode) show(mode);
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
              `<p>Este código permite recuperar tu cuenta de ROME una sola vez. Cópialo y guárdalo en un lugar privado. No lo compartas.</p><input class="recovery" aria-label="Código de recuperación" readonly value="${response.recovery}">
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
        error.textContent =
          e.status === 429
            ? 'Espera un minuto para volver a intentarlo.'
            : e.status === 409
              ? 'Ese usuario o correo ya está en uso.'
              : e.status === 400
                ? 'Revisa el nombre, la contraseña o el código.'
                : e.status === 401
                  ? 'Revisa tus datos. Si utilizaste un enlace, puede haber caducado.'
                  : 'No pudimos conectar con el servicio de cuentas.';
        error.hidden = false;
      } finally {
        busy = false;
        b.disabled = false;
      }
    };
    box.querySelector('[data-access]').onsubmit = (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(e.target));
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

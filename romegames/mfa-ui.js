import { tr } from './idioma.js?v=1';
import { request } from './api.js?v=14';

const validity = 5 * 60 * 1000;
const passwordField = `<label>${tr`Contraseña actual`}
  <input type="password" autocomplete="current-password" required>
</label>`;
const otpField = `<label><span data-otp-label>${tr`Código de la aplicación`}</span>
  <input data-otp type="text" inputmode="numeric" autocomplete="one-time-code"
    autocapitalize="none" spellcheck="false" required maxlength="7" placeholder="000 000">
</label>`;
const alertBox = '<p class="error" role="alert"></p>';

function steps(current) {
  const names = [tr`Contraseña`, tr`Aplicación`, tr`Respaldo`];
  return `<ol aria-label="${tr`Activación`}">${names.map((name, index) =>
    `<li ${current === index ? 'aria-current="step"' : ''}>${name}</li>`
  ).join('')}</ol>`;
}

function errorText(status, op) {
  if (status === 429) return tr`Demasiados intentos. Espera unos minutos y vuelve a intentarlo.`;
  if (status === 409) return tr`El estado de la cuenta ha cambiado. Cierra esta ventana y actualiza la página.`;
  if (status === 403) return tr`Comprueba la contraseña de tu cuenta Romevox.`;
  if (status === 401 && op === 'mfaConfirm')
    return tr`El código no es válido. Espera al siguiente código de la aplicación o vuelve a empezar si la clave caducó.`;
  if (status === 401 && op === 'mfaDisable')
    return tr`El código ya se usó o no es válido. Espera al siguiente código de la aplicación o revisa tu respaldo.`;
  if (status === 401) return tr`Vuelve a iniciar sesión para continuar.`;
  if (status === 400) return tr`Revisa el formato de los datos e inténtalo de nuevo.`;
  if (status === 503) return tr`El servicio no está disponible. Inténtalo más tarde.`;
  return tr`No se pudo confirmar el cambio. Comprueba tu conexión y actualiza la página.`;
}

export function manageMfa({ modal, dialog, get, toast, reload }) {
  const { social, token } = get();
  if (!token || social?.provider !== 'rome') return;
  const disabling = social.mfa === true;
  dialog(disabling ? tr`Desactivar la verificación` : tr`Verificación en dos pasos`,
    '<section class="mfa-setup"></section>');
  const panel = modal.querySelector('.mfa-setup');
  const close = modal.querySelector('[data-act="close"]');
  const find = (selector) => panel.querySelector(selector);
  const active = () => modal.open && modal.contains(panel) && get().token === token;
  let timer, expires, pending, changed, disposed = false;

  function wipe() {
    clearInterval(timer);
    panel.querySelectorAll('input').forEach((field) => { field.value = ''; });
    panel.querySelectorAll('code').forEach((code) => { code.textContent = ''; });
    find('img')?.removeAttribute('src');
    panel.replaceChildren();
  }

  async function update() {
    if (get().token !== token || modal.open) return;
    try {
      await reload();
      if (!modal.open && get().token === token) toast(changed);
    } catch {
      if (!modal.open) toast(tr`El cambio se guardó. Actualiza la página para verlo.`);
    }
  }

  // El portal comparte un único dialog y puede sustituir su contenido sin cerrarlo.
  function dispose() {
    if (disposed) return;
    disposed = true;
    observer.disconnect();
    window.removeEventListener('pagehide', onPageHide);
    modal.removeEventListener('close', onClose);
    modal.removeEventListener('cancel', onCancel);
    panel.onsubmit = panel.onclick = null;
    wipe();
    panel.remove();
    if (changed) void update();
  }
  function onClose() { if (!active()) dispose(); }
  function onPageHide() {
    const owned = modal.contains(panel);
    changed = null;
    dispose();
    if (owned && modal.open) modal.close();
  }
  function onCancel(event) { if (active() && pending && pending !== 'mfaBegin') event.preventDefault(); }
  const observer = new MutationObserver(onClose);
  observer.observe(modal, { childList: true, attributes: true, attributeFilter: ['open'] });
  modal.addEventListener('close', onClose);
  modal.addEventListener('cancel', onCancel);
  window.addEventListener('pagehide', onPageHide);

  function show(html) {
    wipe();
    panel.innerHTML = html;
    modal.scrollTop = 0;
    // Evitar que el teclado móvil tape el QR justo cuando aparece.
    const first = find('img') || find('input, button');
    first?.focus({ preventScroll: true });
  }

  function start(message = '') {
    show(`${disabling ? '' : steps(0)}
      <p>${disabling
        ? tr`Volverás a iniciar sesión solo con tu contraseña. Los códigos de respaldo dejarán de funcionar.`
        : tr`Para entrar en Romevox necesitarás tu contraseña y un código de tu aplicación de autenticación.`}</p>
      <form data-op="${disabling ? 'mfaDisable' : 'mfaBegin'}">
        ${passwordField}
        ${disabling ? otpField + `<button class="mfa-switch" type="button" data-switch>${tr`Usar un código de respaldo`}</button>` : ''}
        ${alertBox}
        <button class="btn ${disabling ? 'danger' : 'primary'}" type="submit">
          ${disabling ? tr`Desactivar verificación` : tr`Continuar`}
        </button>
      </form>`);
    find('.error').textContent = message;
  }

  function tick() {
    if (!active()) return dispose();
    const remaining = Math.ceil((expires - Date.now()) / 1000);
    if (remaining <= 0) {
      if (!pending) start(tr`La clave caducó. Confirma tu contraseña para obtener otra.`);
      return;
    }
    find('time').textContent = Math.floor(remaining / 60) + ':' + String(remaining % 60).padStart(2, '0');
  }

  function scan({ qr, secret }, since) {
    if (typeof qr !== 'string' || qr.length > 300000 || !/^data:image\/png;base64,[a-zA-Z0-9+/]+=*$/.test(qr)
      || typeof secret !== 'string' || !/^[A-Z2-7]{32}$/.test(secret)) throw new Error();
    show(`${steps(1)}
      <p>${tr`Escanea este QR con tu aplicación de autenticación. No compartas la imagen ni la clave.`}</p>
      <img alt="${tr`Código QR para tu aplicación de autenticación`}" tabindex="-1" draggable="false" width="194" height="194">
      <details>
        <summary>${tr`Introducir la clave manualmente`}</summary>
        <code dir="ltr"></code>
        <small>${tr`Elige códigos basados en tiempo. Guarda la clave en privado.`}</small>
      </details>
      <form data-op="mfaConfirm">
        ${otpField}
        <small>${tr`Tiempo para confirmar <time></time>`}</small>
        ${alertBox}
        <button class="btn primary" type="submit">${tr`Activar verificación`}</button>
      </form>`);
    find('img').src = qr;
    find('code').textContent = secret;
    expires = since + validity;
    timer = setInterval(tick, 1000);
    tick();
  }

  function recovery({ backup }) {
    changed = tr`Verificación en dos pasos activada.`;
    if (!Array.isArray(backup) || backup.length !== 8 ||
        !backup.every((code) => typeof code === 'string' && /^(?:[A-Z0-9]{5}-){3}[A-Z0-9]{5}$/.test(code))) {
      show(`<p>${tr`La verificación está activa, pero no se pudieron mostrar los códigos. Conserva tu aplicación de autenticación.`}</p>
        <button class="btn primary" data-done>${tr`Entendido`}</button>`);
      return;
    }
    show(`${steps(2)}
      <h3>${tr`Verificación activada`}</h3>
      <p>${tr`Guarda estos ocho códigos en un lugar seguro. Cada uno te permite entrar una vez si pierdes tu aplicación. Al cerrar esta ventana dejarán de mostrarse.`}</p>
      <div class="mfa-codes" dir="ltr" aria-label="${tr`Códigos de respaldo`}"></div>
      <button class="btn" type="button" data-copy>${tr`Copiar los 8 códigos`}</button>
      <small role="status"></small>
      <button class="btn primary" type="button" data-done>${tr`Ya los guardé`}</button>`);
    const list = find('.mfa-codes');
    for (const value of backup) {
      const code = document.createElement('code');
      code.textContent = value;
      list.append(code, '\n');
    }
  }

  panel.onclick = async (event) => {
    const button = event.target.closest('button');
    if (!button || pending || !active()) return;
    if (button.hasAttribute('data-done')) modal.close();
    if (button.hasAttribute('data-switch')) {
      const field = find('[data-otp]');
      const backup = field.inputMode === 'numeric';
      field.value = '';
      field.inputMode = backup ? 'text' : 'numeric';
      field.maxLength = backup ? 32 : 7;
      field.placeholder = backup ? 'XXXXX-XXXXX-XXXXX-XXXXX' : '000 000';
      find('[data-otp-label]').textContent = backup ? tr`Código de respaldo` : tr`Código de la aplicación`;
      button.textContent = backup ? tr`Usar la aplicación` : tr`Usar un código de respaldo`;
      find('.error').textContent = '';
      field.focus();
    }
    if (button.hasAttribute('data-copy')) {
      const list = find('.mfa-codes');
      try {
        await navigator.clipboard.writeText(list.textContent.trim());
        if (active()) find('[role="status"]').textContent = tr`Códigos copiados. Guárdalos en privado.`;
      } catch {
        if (!active()) return;
        window.getSelection()?.selectAllChildren(list);
        find('[role="status"]').textContent = tr`Seleccioné los códigos para que puedas copiarlos manualmente.`;
      }
    }
  };

  panel.onsubmit = async (event) => {
    event.preventDefault();
    if (pending || !active()) return;
    const form = event.target;
    const op = form.dataset.op;
    const password = find('input[type="password"]');
    const otp = find('[data-otp]');
    const error = find('.error');
    error.textContent = '';
    const data = { op };
    if (otp) {
      data.otp = otp.value.trim().replace(/\s/g, '');
      if (otp.inputMode === 'numeric' && !/^\d{6}$/.test(data.otp)) {
        error.textContent = tr`Escribe los seis dígitos de tu aplicación.`;
        otp.focus();
        return;
      }
      otp.value = '';
    }
    if (password) {
      data.password = password.value;
      password.value = '';
    }
    const since = Date.now();
    if (op === 'mfaConfirm' && since >= expires) return tick();
    pending = op;
    form.setAttribute('aria-busy', 'true');
    for (const field of form.elements) field.disabled = true;
    if (op !== 'mfaBegin' && close) close.disabled = true;
    try {
      const response = await request('auth', data, token);
      if (!active()) return;
      if (op === 'mfaBegin') scan(response, since);
      else if (op === 'mfaConfirm') recovery(response);
      else {
        changed = tr`Verificación en dos pasos desactivada.`;
        modal.close();
      }
    } catch (cause) {
      if (active()) error.textContent = errorText(cause.status, op);
    } finally {
      delete data.password;
      delete data.otp;
      pending = null;
      if (op !== 'mfaBegin' && close) close.disabled = false;
      if (active() && panel.contains(form)) {
        form.removeAttribute('aria-busy');
        for (const field of form.elements) field.disabled = false;
        (password || otp).focus();
      }
    }
  };

  start();
}

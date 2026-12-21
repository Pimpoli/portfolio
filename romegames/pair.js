import { request } from './api.js?v=7';
import { escapeHtml } from './accounts.js?v=5';

const title = 'Inicio de sesión rápido';
const field = (label, digits = false) =>
  `<label>${label}<input required autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="${digits ? 6 : 11}" inputmode="${digits ? 'numeric' : 'text'}" pattern="${digits ? '[0-9]{6}' : '[A-Za-z2-9]{5} ?[A-Za-z2-9]{5}'}"></label>`;
export async function pair({ get, dialog, modal, enter }) {
  const { token, social } = get();
  const warning =
    '<p>Usa solo tus propios dispositivos. No compartas códigos por chat, correo ni con personal de ROME.</p>';
  const layout = (body) => dialog(title, `<div class="rp-pair">${body}${warning}<p role="alert"></p></div>`);
  const live = (box) => box.isConnected && modal.open && token === get().token;
  async function submit(box, fields, onSuccess) {
    const send = box.querySelector('button');
    const error = box.querySelector('[role=alert]');
    if (!live(box) || send?.disabled) return;
    if (send) send.disabled = true;
    try {
      const response = await request('auth', fields, token);
      if (live(box)) await onSuccess(response);
    } catch (e) {
      if (!live(box)) return;
      error.textContent =
        e.status === 429
          ? 'Demasiados intentos. Inténtalo en un minuto.'
          : e.status === 409
            ? 'Autoriza primero desde el dispositivo conectado.'
            : 'Código incorrecto o caducado. Vuelve a iniciar el proceso.';
    } finally {
      if (send) send.disabled = false;
    }
  }
  if (token) {
    layout(
      `<p>Conecta otro dispositivo a tu cuenta ${escapeHtml(social.profile?.handle ? '@' + social.profile.handle : social.name)}.</p><form class="form-ui">${field('Código de tu otro dispositivo')}<label><input type="checkbox" required> Es mi dispositivo y quiero darle acceso completo a mi cuenta.</label><button class="btn primary">Autorizar dispositivo</button></form>`,
    );
    const box = modal.querySelector('.rp-pair');
    box.querySelector('form').onsubmit = (e) => {
      e.preventDefault();
      const key = box.querySelector('input').value.replace(/ /g, '').toUpperCase();
      submit(box, { op: 'pairApprove', key, confirmed: true }, ({ pin }) => {
        layout(
          `<p>Escribe este PIN en tu otro dispositivo en los próximos 90 segundos.</p><strong>${escapeHtml(pin)}</strong><button class="btn" data-act="close">Cerrar</button>`,
        );
      });
    };
  } else {
    layout('<p>Generando tu código…</p>');
    await submit(modal.querySelector('.rp-pair'), { op: 'pairNew' }, ({ key, ticket }) => {
      layout(`<p>En tu dispositivo conectado, abre Ajustes → Inicio de sesión rápido. Escribe el siguiente código en menos de 3 minutos.</p><strong>${escapeHtml(key.slice(0, 5))} ${escapeHtml(key.slice(5))}</strong>
     <form class="form-ui">${field('PIN del dispositivo conectado', true)}<button class="btn primary">Iniciar sesión</button></form>`);
      const box = modal.querySelector('.rp-pair');
      box.querySelector('form').onsubmit = (e) => {
        e.preventDefault();
        submit(box, { op: 'pairEnter', ticket, key, pin: box.querySelector('input').value }, (result) =>
          enter(result.token),
        );
      };
    });
  }
}

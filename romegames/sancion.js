import { request } from './api.js?v=13';
import { escapeHtml as esc } from './accounts.js?v=17';

// Lo que ve quien recibe una sancion: que paso, por que, hasta cuando y como apelar
const Textos = {
  aviso: ['Tienes una advertencia', 'No pierdes nada, pero otra falta puede acabar en una suspensión.'],
  chat: ['Tu chat está suspendido', 'Puedes seguir jugando, pero no escribir mensajes, publicaciones ni comentarios.'],
  suspension: ['Tu cuenta está suspendida', 'Mientras dure no puedes publicar, chatear ni usar tu perfil. Tus partidas y tus cosas se conservan.'],
  ban: ['Tu cuenta está baneada', 'Ya no puedes publicar, chatear ni usar tu perfil en ROME Games.'],
};

const dia = (t) => new Date(t * 1000).toLocaleString('es-MX', { dateStyle: 'long', timeStyle: 'short' });

function queda(t) {
  const m = Math.max(1, Math.ceil((t * 1000 - Date.now()) / 60000));
  if (m <= 60) return m === 60 ? 'Queda 1 hora' : `Quedan ${m} min`;
  if (m < 2880) return `Quedan ${Math.ceil(m / 60)} horas`;
  return `Quedan ${Math.ceil(m / 1440)} días`;
}

function estilos() {
  if (document.querySelector('link[data-sancion]')) return;
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = './sancion.css?v=1';
  css.dataset.sancion = '';
  document.head.append(css);
}

const Apelacion = {
  pendiente: 'Tu apelación está en espera. Aquí verás la respuesta.',
  aceptada: 'Tu apelación se aceptó.',
  rechazada: 'Tu apelación se revisó y la sanción se mantiene.',
};

export function tarjeta(s, { salir = false } = {}) {
  const [titulo, texto] = Textos[s.kind];
  return `<section class="sancion ${s.kind}"><h1>${titulo}</h1><p>${texto}</p>
    <dl><div><dt>Motivo</dt><dd>${esc(s.reason)}${s.auto ? '<small>La puso nuestra IA de seguridad.</small>' : ''}</dd></div><div><dt>Desde</dt><dd>${dia(s.stamp)}</dd></div>
    ${s.kind === 'aviso' ? '' : `<div><dt>Hasta</dt><dd>${s.until ? `${dia(s.until)} <small>${queda(s.until)}. Se quita sola.</small>` : 'Para siempre'}</dd></div>`}</dl>
    ${
      s.appeal
        ? `<div class="sancion-nota"><p>${Apelacion[s.appeal.status]}</p>${s.appeal.reply ? `<p>${esc(s.appeal.reply)}</p>` : ''}</div>`
        : `<details><summary>Creo que es un error</summary><form data-apelar="${s.id}"><label>Cuéntanos qué pasó
        <textarea name="body" rows="4" minlength="10" maxlength="1000" required></textarea></label><small>Solo puedes apelar una vez. ${s.auto ? 'Una IA más potente puede quitarte la sanción si ve claro el error. Si no, decide una persona del equipo.' : 'Lo leerá una persona, no una máquina.'}</small><p role="alert" hidden></p>
        <button class="btn primary">Enviar apelación</button></form></details>`
    }
    <div class="sancion-pie">${s.kind === 'aviso' || s.kind === 'chat' ? `<button type="button" class="btn" data-visto="${s.id}">Entendido</button>` : ''}
    ${salir ? '<button type="button" class="btn" data-act="logout">Cerrar sesión</button>' : ''}</div></section>`;
}

function manejar(caja, { token, alCambiar, alVer }) {
  caja.addEventListener('submit', async (e) => {
    const form = e.target.closest('[data-apelar]');
    if (!form) return;
    e.preventDefault();
    const boton = form.querySelector('button'),
      error = form.querySelector('[role=alert]');
    boton.disabled = true;
    try {
      await request('sancion', { op: 'appeal', id: form.dataset.apelar, body: form.body.value }, token);
      alCambiar();
    } catch (x) {
      error.hidden = false;
      error.textContent = x.status === 409 ? 'Ya habías apelado esta sanción.' : 'No se pudo enviar. Vuelve a intentarlo.';
      boton.disabled = false;
    }
  });
  caja.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-visto]');
    if (!b) return;
    await request('sancion', { op: 'seen', id: b.dataset.visto }, token).catch(() => {});
    alVer?.();
  });
}

// Pagina entera para una cuenta suspendida o baneada
export function pantalla(main, sancion, opciones) {
  estilos();
  main.innerHTML = tarjeta(sancion, { salir: true });
  manejar(main.querySelector('.sancion'), opciones);
}

// Ventana para una advertencia o una suspension del chat
export function avisar(sancion, opciones) {
  estilos();
  document.querySelector('dialog.sancion-caja')?.remove();
  const caja = ventana(tarjeta(sancion));
  manejar(caja, { ...opciones, alVer: () => caja.close(), alCambiar: () => { caja.close(); opciones.alCambiar?.(); } });
}

function ventana(html) {
  const caja = document.createElement('dialog');
  caja.className = 'sancion-caja';
  caja.innerHTML = html;
  document.body.append(caja);
  caja.addEventListener('close', () => caja.remove());
  caja.showModal();
  return caja;
}

// Para quien puede estar en peligro. No es un castigo y no dice que escribio la otra persona
export function cuidar(nota, { token, alVer }) {
  estilos();
  const quien = nota.handle ? '@' + esc(nota.handle) : 'esta persona';
  const caja = ventana(
    nota.kind === 'ayuda'
      ? `<section class="sancion ayuda"><h1>¿Estás bien?</h1>
        <p>Nuestro programa de seguridad vio un mensaje tuyo y pensó que quizá lo estás pasando mal. No te hemos castigado ni has hecho nada malo.</p>
        <ul><li>Habla hoy con alguien de confianza: tus papás, un familiar o un profesor.</li>
        <li>Si estás en peligro ahora, llama al número de emergencias de tu país.</li>
        <li>También puedes hablar gratis con personas que saben ayudar.</li></ul>
        <div class="sancion-pie"><a class="btn primary" href="https://findahelpline.com/" target="_blank" rel="noopener noreferrer">Encontrar ayuda en mi país</a><button type="button" class="btn" data-cuidado>Cerrar</button></div></section>`
      : `<section class="sancion cuidado"><h1>Ten cuidado con ${quien}</h1>
        <p>Nuestro programa de seguridad vio algo preocupante en tu conversación con esta persona. Puede que no tenga buenas intenciones.</p>
        <ul><li>No le des tu teléfono, tu dirección, tu escuela, fotos ni contraseñas.</li>
        <li>No sigas hablando en otra aplicación ni quedes en persona.</li>
        <li>Si te pidió algo raro o guardar un secreto, cuéntaselo a un adulto de confianza. No has hecho nada malo.</li></ul>
        <div class="sancion-pie"><button type="button" class="btn primary" data-cuidado>Entendido</button><a class="btn" href="#perfil/${nota.about}" data-cuidado>Bloquear o denunciar</a></div></section>`,
  );
  caja.addEventListener('click', (e) => {
    if (e.target.closest('[data-cuidado]')) caja.close();
  });
  // Tambien cuenta como vista si la cierra con Escape
  caja.addEventListener('close', async () => {
    await request('sancion', { op: 'careSeen', id: nota.id }, token).catch(() => {});
    alVer?.();
  });
}

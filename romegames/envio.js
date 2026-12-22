import { tr } from './idioma.js?v=1';
import { request } from './api.js?v=13';
import { escapeHtml as esc } from './accounts.js?v=21';
import { icon } from './icons.js?v=9';

const Fallos = {
  403: tr`Tu cuenta no puede probar envíos ahora.`,
  404: tr`Este envío no existe o no es tuyo.`,
  409: tr`Este envío ya no está esperando revisión.`,
  429: tr`Demasiados intentos. Espera un minuto.`,
  503: tr`Ahora mismo no se pueden abrir más pruebas. Vuelve a intentarlo mañana.`,
};

// El autor juega su envio antes de que nadie lo apruebe. Va aislado, como cualquier juego
export async function envioPage({ main, get, login, slug, valid }) {
  const { token } = get();
  if (!document.querySelector('link[data-envio]')) {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = './envio.css?v=1';
    css.dataset.envio = '';
    document.head.append(css);
  }
  const aviso = (titulo, texto, boton = `<a class="btn primary" href="#crear">${tr`Ver mis envíos`}</a>`) => {
    main.innerHTML = `<section class="envio"><h1>${titulo}</h1><p>${texto}</p><div class="cluster">${boton}</div></section>`;
  };
  if (!token) {
    aviso(tr`Prueba tu juego`, tr`Inicia sesión con la cuenta que envió el juego.`, `<button type="button" class="btn primary" data-entrar>${tr`Iniciar sesión`}</button>`);
    main.querySelector('[data-entrar]').onclick = () => login();
    return;
  }
  if (!/^[0-9a-f]{20}$/.test(slug || '')) return aviso(tr`Prueba tu juego`, Fallos[404]);
  main.innerHTML = `<section class="envio"><h1>${tr`Prueba tu juego`}</h1><p role="status">${tr`Preparando tu juego…`}</p></section>`;
  let r;
  try {
    // La primera vez hay que descomprimirlo y puede tardar
    r = await request('envio', { op: 'play', id: slug }, token, AbortSignal.timeout(60000));
  } catch (e) {
    if (!valid()) return;
    if (e.status === 401) return login();
    return aviso(tr`No se pudo abrir`, Fallos[e.status] || tr`No se pudo contactar con ROME Games. Vuelve a intentarlo.`);
  }
  if (!valid()) return;
  const url = new URL(r.url);
  document.title = tr`${r.title} · Prueba privada`;
  main.innerHTML = `<section class="envio"><div class="envio-top"><div><h1>${esc(r.title)}</h1><p>${tr`Prueba privada: solo la ves tú. Sigue en revisión.`}</p></div>
    <div class="cluster"><button type="button" class="btn" data-grande>${icon('expand')}${tr`Pantalla completa`}</button><a class="btn" href="#crear">${tr`Salir`}</a></div></div>
    <div class="envio-pantalla"><iframe title="${tr`Prueba de ${esc(r.title)}`}" allow="fullscreen; autoplay; gamepad" referrerpolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-pointer-lock"></iframe></div>
    <p class="envio-estado" role="status">${tr`Cargando el juego…`}</p><div class="envio-errores" hidden></div></section>`;
  const frame = main.querySelector('iframe'),
    estado = main.querySelector('.envio-estado'),
    lista = main.querySelector('.envio-errores');
  const Errores = [];
  const pantalla = main.querySelector('.envio-pantalla'),
    grande = main.querySelector('[data-grande]');
  // El iPhone no deja poner esto en grande
  grande.hidden = !pantalla.requestFullscreen;
  grande.onclick = () => pantalla.requestFullscreen().catch(() => {});
  function recibir(e) {
    if (!frame.isConnected) return removeEventListener('message', recibir);
    const d = e.data;
    if (e.source !== frame.contentWindow || e.origin !== url.origin || d?.rome !== 1) return;
    if (d.type === 'hello') frame.contentWindow.postMessage({ rome: 1, type: 'init', review: true }, url.origin);
    if (d.type === 'ready') estado.textContent = tr`Aquí no se guardan partidas ni se compran cosas.`;
    if (d.type === 'failed') estado.textContent = tr`El juego no pudo arrancar.`;
    if ((d.type === 'error' || d.type === 'failed') && Errores.length < 20) {
      Errores.push(String(d.message || d.reason || tr`Error sin detalle`).slice(0, 300));
      lista.hidden = false;
      lista.innerHTML = `<b>${tr`Errores que dio el juego`}</b><ol>${Errores.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>`;
    }
  }
  addEventListener('message', recibir);
  frame.src = r.url;
}

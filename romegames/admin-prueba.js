import { tr } from './idioma.js?v=1';
import { esc, icon } from './admin-comun.js?v=18';

const seguro = (n, tope) => (Number.isFinite(n) && n >= 0 && n <= tope ? n : null);

function dispositivo() {
  const a = navigator.userAgent;
  const sistema = [['iPhone', 'iPhone'], ['iPad', 'iPad'], ['Android', 'Android'], ['Windows', 'Windows'], ['Mac OS X', 'Mac'], ['CrOS', 'Chromebook'], ['Linux', 'Linux']].find(([k]) => a.includes(k))?.[1] || tr`Otro`;
  const navegador = [['Edg', 'Edge'], ['OPR/', 'Opera'], ['FxiOS', 'Firefox'], ['Firefox/', 'Firefox'], ['CriOS', 'Chrome'], ['Chrome/', 'Chrome'], ['Safari/', 'Safari']].find(([k]) => a.includes(k))?.[1] || tr`navegador`;
  return tr`${navegador} en ${sistema} · ${innerWidth}×${innerHeight}`;
}

// El juego va en su propio origen, igual que cualquier juego ajeno. Lo que cuenta
// de su rendimiento llega por mensajes y se trata solo como numeros
export function probar(marco, { juego, permiso, guardar, error, salir }) {
  const url = new URL(permiso.url);
  marco.innerHTML = `<div class="ad-jugar"><div class="ad-medidas">${[
    ['fps', 'FPS'],
    ['low', tr`Más bajos`],
    ['stutters', tr`Tirones`],
    ['load', tr`Carga`],
    ['memory', tr`Memoria`],
    ['api', tr`API gráfica`],
    ['errors', tr`Errores`],
  ]
    .map(([k, t]) => `<div><small>${t}</small><b data-m="${k}">—</b></div>`)
    .join('')}</div>
    <div class="ad-pantalla"><iframe title="${tr`Prueba de ${esc(juego.title)}`}" allow="fullscreen; autoplay; gamepad" referrerpolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-pointer-lock"></iframe></div>
    <ol class="ad-errores" hidden></ol>
    <div class="ad-jugar-pie"><small>${tr`Los datos los envía el propio juego. Juega al menos 20 segundos.`}</small>
      <button type="button" class="btn" data-p="grande">${icon('expand')}${tr`Pantalla completa`}</button>
      <button type="button" class="btn" data-p="cerrar">${tr`Cerrar`}</button>
      <button type="button" class="btn primary" data-p="guardar" disabled>${tr`Guardar prueba`}</button></div></div>`;
  const frame = marco.querySelector('iframe'),
    lista = marco.querySelector('.ad-errores'),
    enviar = marco.querySelector('[data-p=guardar]');
  const Muestras = [],
    Errores = [];
  let inicio = performance.now(),
    carga = null,
    memoria = null,
    motor = null,
    tirones = 0;

  const poner = (k, v, tono = '') => {
    const el = marco.querySelector(`[data-m=${k}]`);
    if (!el) return;
    el.textContent = v;
    el.className = tono;
  };

  function resumen() {
    // Los primeros segundos son la carga: no cuentan
    const buenas = Muestras.slice(3).sort((a, b) => a - b);
    if (!buenas.length) return {};
    return {
      fps: Math.round(buenas.reduce((s, n) => s + n, 0) / buenas.length),
      low: buenas[Math.floor(buenas.length * 0.05)],
    };
  }

  function recibir(e) {
    if (e.source !== frame.contentWindow || e.origin !== url.origin) return;
    const d = e.data;
    if (!d || d.rome !== 1 || typeof d.type !== 'string') return;
    if (d.type === 'hello') frame.contentWindow.postMessage({ rome: 1, type: 'init', review: true }, url.origin);
    if (d.type === 'engine') {
      motor = d.name === 'WebGPU' ? 'webgpu' : 'webgl2';
      poner('api', motor === 'webgpu' ? 'WebGPU' : 'WebGL 2');
    }
    if (d.type === 'ready' && carga === null) {
      carga = Math.round(performance.now() - inicio);
      // Los tirones de la carga no cuentan
      frame.contentWindow.postMessage({ rome: 1, type: 'contar' }, url.origin);
      poner('load', (carga / 1000).toFixed(1) + ' s', carga < 15000 ? 'bien' : 'medio');
    }
    if (d.type === 'fps' && seguro(d.value, 500) !== null) {
      Muestras.push(Math.round(d.value));
      const r = resumen(),
        tono = (n) => (n >= 50 ? 'bien' : n >= 30 ? 'medio' : 'mal');
      poner('fps', Math.round(d.value), tono(d.value));
      if (r.low !== undefined) poner('low', r.low, tono(r.low));
      enviar.disabled = Muestras.length < 8;
    }
    if (d.type === 'medida' && carga !== null && seguro(d.stutters, 1e6) !== null) {
      tirones = d.stutters;
      poner('stutters', tirones, tirones ? 'medio' : 'bien');
    }
    if (d.type === 'medida' && seguro(d.memory, 16384)) {
      memoria = Math.round(d.memory);
      poner('memory', memoria + ' MB');
    }
    if (d.type === 'error' || d.type === 'failed') {
      if (Errores.length < 50) Errores.push(String(d.message || d.reason || tr`Error sin detalle`).slice(0, 300));
      poner('errors', Errores.length, 'mal');
      lista.hidden = false;
      lista.innerHTML = Errores.slice(-5).map((t) => `<li>${esc(t)}</li>`).join('');
      // Si ni arranca, también se puede guardar
      if (d.type === 'failed') enviar.disabled = false;
    }
  }
  addEventListener('message', recibir);
  poner('errors', 0);
  frame.src = permiso.url;
  marco.scrollIntoView({ behavior: 'smooth', block: 'start' });

  function parar() {
    removeEventListener('message', recibir);
    frame.src = 'about:blank';
    marco.innerHTML = '';
  }
  marco.onclick = async (e) => {
    const b = e.target.closest('[data-p]');
    if (!b) return;
    if (b.dataset.p === 'grande') marco.querySelector('.ad-pantalla').requestFullscreen?.().catch(() => {});
    if (b.dataset.p === 'cerrar') {
      parar();
      salir();
    }
    if (b.dataset.p === 'guardar') {
      b.disabled = true;
      try {
        await guardar({ device: dispositivo(), api: motor, ...resumen(), stutters: tirones, load: carga, memory: memoria, errors: Errores.length, log: Errores.slice(0, 5) });
        parar();
      } catch (x) {
        b.disabled = false;
        error(x);
      }
    }
  };
  marco.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  return parar;
}

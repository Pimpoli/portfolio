import { icon } from './icons.js?v=4';
import { request } from './api.js';

const Maximo = 80; // Lineas de consola que se guardan
const Discord = 'https://discord.gg/SgjguUvTwE';

// Lo que sale en la consola del juego y a cuantos FPS va, para el informe que copia el jugador
// Y una sola vez por partida se manda FPS y pantalla, sin cuenta ni nada que diga quien es
export function vigilar(frame, g) {
  const Lineas = [],
    Fps = [];
  let cuadros = 0,
    inicio = 0,
    raf = 0,
    Juego = null,
    Enviado = false;

  function apuntar(tipo, args) {
    const texto = args
      .map((a) => {
        if (a instanceof Error) return a.stack || a.message;
        if (typeof a === 'object' && a) {
          try {
            return JSON.stringify(a);
          } catch {
            return String(a);
          }
        }
        return String(a);
      })
      .join(' ');
    Lineas.push(new Date().toTimeString().slice(0, 8) + ' ' + tipo + ' ' + texto.slice(0, 600));
    if (Lineas.length > Maximo) Lineas.shift();
  }

  function resumen() {
    // Los primeros segundos son la carga: no cuentan
    const lista = Fps.slice(5);
    if (!lista.length) return null;
    const orden = [...lista].sort((a, b) => a - b);
    return {
      media: Math.round(lista.reduce((s, x) => s + x, 0) / lista.length),
      bajo: orden[Math.floor(orden.length * 0.05)],
    };
  }

  function enviar() {
    Enviado = true;
    // Si el navegador pide no rastrear, no se manda nada
    if (navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;
    const r = resumen();
    if (!r) return;
    request('metrics', {
      game: g.id,
      version: g.version || 0,
      fps: r.media,
      low: r.bajo,
      screen: screen.width + 'x' + screen.height,
      dpr: Math.round(devicePixelRatio * 100) / 100,
      mobile: matchMedia('(pointer: coarse)').matches,
    }).catch(() => {});
  }

  function enganchar() {
    let w;
    try {
      w = frame.contentWindow;
      if (!w || w.location.href === 'about:blank') return;
    } catch {
      return;
    }
    Juego = w;
    for (const tipo of ['error', 'warn']) {
      const original = w.console[tipo].bind(w.console);
      w.console[tipo] = (...args) => {
        apuntar(tipo === 'error' ? 'ERROR' : 'AVISO', args);
        original(...args);
      };
    }
    w.addEventListener('error', (e) => apuntar('FALLO', [e.message + ' (' + e.filename + ':' + e.lineno + ')']));
    w.addEventListener('unhandledrejection', (e) => apuntar('FALLO', [e.reason]));

    // Godot dibuja en cada requestAnimationFrame del iframe: contarlos da sus FPS
    inicio = performance.now();
    cuadros = 0;
    const paso = (t) => {
      cuadros++;
      if (t - inicio >= 1000) {
        // Mientras sale la carga de Godot no se cuenta, que baja la media sin ser del juego
        const carga = w.document.getElementById('status');
        const cargando = carga && carga.isConnected && w.getComputedStyle(carga).visibility !== 'hidden' && w.getComputedStyle(carga).display !== 'none';
        if (document.visibilityState === 'visible' && !cargando) {
          Fps.push(Math.round((cuadros * 1000) / (t - inicio)));
          if (Fps.length > 300) Fps.shift();
        }
        cuadros = 0;
        inicio = t;
        if (!Enviado && Fps.length >= 65) enviar();
      }
      raf = w.requestAnimationFrame(paso);
    };
    raf = w.requestAnimationFrame(paso);
  }
  frame.addEventListener('load', enganchar);

  function texto() {
    const r = resumen();
    let gpu = 'Desconocida';
    try {
      const gl = document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl');
      const info = gl && gl.getExtension('WEBGL_debug_renderer_info');
      if (info) gpu = gl.getParameter(info.UNMASKED_RENDERER_WEBGL);
    } catch {}
    return [
      'Informe de ROME Games',
      'Juego: ' + g.title + ' (' + g.id + ', versión ' + (g.version || 0) + ')',
      'Fecha: ' + new Date().toISOString(),
      'Navegador: ' + navigator.userAgent,
      'Pantalla: ' + screen.width + 'x' + screen.height + ' a ' + devicePixelRatio + 'x, ventana ' + innerWidth + 'x' + innerHeight,
      'Táctil: ' + (matchMedia('(pointer: coarse)').matches ? 'sí' : 'no'),
      'Gráfica: ' + gpu,
      'FPS: ' + (r ? 'media ' + r.media + ', los más bajos ' + r.bajo + ' (' + Fps.length + ' s)' : 'sin medir todavía'),
      '',
      'Consola (últimas ' + Lineas.length + ' líneas de error y aviso):',
      ...(Lineas.length ? Lineas : ['(nada)']),
    ].join('\n');
  }

  // La ventana para copiar el informe y mandarlo por Discord
  function abrir() {
    let caja = document.querySelector('dialog.informe');
    if (!caja) {
      caja = document.createElement('dialog');
      caja.className = 'informe';
      caja.setAttribute('aria-labelledby', 'informe-titulo');
      document.body.append(caja);
    }
    caja.innerHTML = `<div class="informe-top"><h2 id="informe-titulo">Informe del juego</h2>
      <button class="square" data-informe="cerrar" aria-label="Cerrar" title="Cerrar">${icon('close')}</button></div>
      <p>Si algo falla, copia esto y pégalo en el <a href="${Discord}" target="_blank" rel="noopener">Discord de Rocket Meteor</a>. Solo lleva datos del juego y de tu aparato, nada de tu cuenta.</p>
      <textarea readonly spellcheck="false" aria-label="Texto del informe"></textarea>
      <div class="informe-botones"><span class="informe-ok" role="status"></span>
      <button class="btn primary" data-informe="copiar">${icon('link')}Copiar</button></div>`;
    const area = caja.querySelector('textarea');
    area.value = texto();
    caja.querySelector('[data-informe=cerrar]').onclick = () => caja.close();
    caja.querySelector('[data-informe=copiar]').onclick = async () => {
      try {
        await navigator.clipboard.writeText(area.value);
      } catch {
        area.select();
        document.execCommand('copy');
      }
      caja.querySelector('.informe-ok').textContent = 'Copiado';
    };
    if (!caja.open) caja.showModal();
  }

  return {
    abrir,
    parar() {
      frame.removeEventListener('load', enganchar);
      try {
        if (Juego) Juego.cancelAnimationFrame(raf);
      } catch {}
      document.querySelector('dialog.informe')?.close();
    },
  };
}

import { icon } from './icons.js?v=9';
import { request } from './api.js?v=13';

const Maximo = 80; // Lineas de consola que se guardan
const Discord = 'https://discord.gg/SgjguUvTwE';

// Eventos aprobados del juego y a cuantos FPS va, para el informe que copia el jugador
// Y una sola vez por partida se manda FPS y pantalla, sin cuenta ni nada que diga quien es
export function vigilar(frame, g) {
  const Lineas = [],
    Fps = [];
  let Enviado = false;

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

  function texto() {
    const r = resumen();
    let gpu = 'Desconocida';
    try {
      const gl =
        document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl');
      const info = gl && gl.getExtension('WEBGL_debug_renderer_info');
      if (info) gpu = gl.getParameter(info.UNMASKED_RENDERER_WEBGL);
    } catch {}
    return [
      'Informe de ROME Games',
      'Juego: ' + g.title + ' (' + g.id + ', versión ' + (g.version || 0) + ')',
      'Fecha: ' + new Date().toISOString(),
      'Navegador: ' + navigator.userAgent,
      'Pantalla: ' +
        screen.width +
        'x' +
        screen.height +
        ' a ' +
        devicePixelRatio +
        'x, ventana ' +
        innerWidth +
        'x' +
        innerHeight,
      'Táctil: ' + (matchMedia('(pointer: coarse)').matches ? 'sí' : 'no'),
      'Gráfica: ' + gpu,
      'FPS: ' +
        (r ? 'media ' + r.media + ', los más bajos ' + r.bajo + ' (' + Fps.length + ' s)' : 'sin medir todavía'),
      '',
      'Actividad (últimos ' + Lineas.length + ' eventos):',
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
    report(kind) {
      const labels = {
        imagen: 'Primer fotograma',
        avatar: 'Personaje aplicado',
        aviso: 'Aviso del motor',
        fallo: 'Error de inicio',
        'WebGL 2': 'WebGL 2',
        WebGPU: 'WebGPU',
      };
      if (Object.hasOwn(labels, kind)) apuntar('ROME', [labels[kind]]);
    },
    fps(value) {
      if (!Number.isInteger(value) || value < 0 || value > 500) return;
      Fps.push(value);
      if (Fps.length > 300) Fps.shift();
      if (!Enviado && Fps.length >= 22) enviar();
    },
    parar() {
      document.querySelector('dialog.informe')?.close();
    },
  };
}

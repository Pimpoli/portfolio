// Preferencia local del navegador. Las rutas directas solo cambian una partida.
import { tr } from './idioma.js?v=1';
const key = 'rg.graphics';
export const modes = Object.freeze({ auto: tr`Automático`, webgpu: 'WebGPU', webgl2: 'WebGL 2' });
export const validMode = (id) => typeof id === 'string' && Object.hasOwn(modes, id);
// En iOS el adaptador puede abrirse y Godot confirmar el dibujo sin que el
// navegador presente el canvas. iPadOS también puede identificarse como Mac.
export const appleTouch = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
  (/Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
let current = 'auto';
try {
  const previous = localStorage.getItem(key);
  if (validMode(previous)) current = previous;
} catch {}
// Conservar la preferencia original para cuando termine la compatibilidad temporal.
// WebGPU en estos dispositivos se prueba solo en una partida desde Opciones.
export const preference = () => appleTouch && current === 'webgpu' ? 'auto' : current;
export function chooseMode(id) {
  if (!validMode(id) || (appleTouch && id === 'webgpu')) return false;
  current = id;
  try {
    localStorage.setItem(key, id);
    return true;
  } catch {
    return false;
  }
}
export function playMode(game, route) {
  if (!game.gpuBytes) return 'webgl2';
  return validMode(route) ? route : preference();
}

// No abrir dos partidas para comparar. Usar las muestras que ya envía cada
// partida, aisladas por versión del juego, navegador, pantalla y dispositivo.
export function graphicsHistory(game) {
  const key = 'rg.render.v1.' + game.id;
  const screen = [innerWidth, innerHeight].sort((a,b) => a-b);
  const signature = [game.version, navigator.userAgent, devicePixelRatio,
    ...screen.map(n => Math.round(n/100))].join('|');
  let history = {};
  try {
    const last = JSON.parse(localStorage.getItem(key));
    if (last?.signature === signature) history = last;
  } catch {}
  const save = () => {
    try { localStorage.setItem(key, JSON.stringify({...history, signature})); } catch {}
  };
  let api, warmup, samples, visible;
  const available = name => !(history[name]?.retryAfter > Date.now());
  function first() {
    if (!game.gpuBytes || !window.isSecureContext || !navigator.gpu) return 'webgl2';
    if (!available('webgpu')) return 'webgl2';
    if (!available('webgl2')) return 'webgpu';
    const gl = history.webgl2?.fps, gpu = history.webgpu?.fps;
    if (appleTouch && !history.webgpu?.confirmed) return 'webgl2';
    if (gl && gpu) return gpu > gl ? 'webgpu' : 'webgl2';
    // Solo probar la otra API si la primera va lenta. En iOS nunca probar
    // WebGPU automáticamente sin que el jugador haya confirmado la imagen.
    if (!appleTouch && gpu && gpu < 48 && !gl) return 'webgl2';
    return 'webgpu';
  }
  function begin(name) {
    api = name;
    warmup = performance.now() + 10000;
    samples = [];
    visible = !(appleTouch && api === 'webgpu') || !!history.webgpu?.confirmed;
    return visible;
  }
  function confirm() {
    visible = true;
    history[api] = {...history[api], confirmed:true, retryAfter:0};
    save();
  }
  function sample(fps) {
    if (!visible || !api || document.hidden || performance.now() < warmup ||
        !Number.isFinite(fps) || fps <= 0 || fps > 500) return;
    samples.push(fps);
    if (samples.length < 9) return;
    const median = samples.sort((a,b) => a-b)[4];
    samples.length = 0;
    const previous = history[api]?.fps;
    history[api] = {confirmed:true, fps:previous ? (previous+median)/2 : median};
    save();
  }
  function failed(name) {
    visible = false;
    history[name] = {retryAfter:Date.now()+24*3600000};
    save();
  }
  return {first,begin,confirm,sample,failed};
}

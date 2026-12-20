// Preferencia local del navegador. Las rutas directas solo cambian una partida.
const key = 'rg.graphics';
export const modes = Object.freeze({ auto: 'Automático', webgpu: 'WebGPU', webgl2: 'WebGL 2' });
export const validMode = (id) => typeof id === 'string' && Object.hasOwn(modes, id);
let current = 'auto';
try {
  const previous = localStorage.getItem(key);
  if (validMode(previous)) current = previous;
} catch {}
export const preference = () => current;
export function chooseMode(id) {
  if (!validMode(id)) return false;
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
  return validMode(route) ? route : current;
}

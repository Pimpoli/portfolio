import { Api, Juegos } from '../direcciones.js?v=1';

// Este archivo corre en las dos direcciones: en la vieja recoge las cosas y en la nueva las coloca
const Nueva = 'https://romevox.com/';
const Clave = /^(rg|rome)\.(?!mudanza$|mudado$)/;
const valor = decodeURIComponent(location.hash.slice(1));
history.replaceState(null, '', location.pathname);

const leer = (texto) => {
  try {
    return JSON.parse(texto);
  } catch {}
};

// Las partidas estan en la direccion de cada juego, asi que se le piden a el
function juego(id, pedido) {
  const origen = 'https://rome-' + id + Juegos;
  const marco = document.createElement('iframe');
  marco.hidden = true;
  return new Promise((listo, mal) => {
    const plazo = setTimeout(() => mal(Error('plazo')), 7000);
    let hablo = false;
    // Si carga y no saluda es que la direccion del juego no contesta
    marco.onload = () => setTimeout(() => hablo || mal(Error('mudo')), 800);
    addEventListener('message', function oir(e) {
      if (e.source !== marco.contentWindow || e.origin !== origen || e.data?.rome !== 1) return;
      hablo = true;
      if (e.data.type === 'hola') return marco.contentWindow.postMessage({ rome: 1, ...pedido }, origen);
      if (e.data.type !== 'partidas') return;
      removeEventListener('message', oir);
      clearTimeout(plazo);
      if (e.data.mal) mal(Error('partidas'));
      else listo(e.data.datos);
    });
    marco.src = origen + '/run/' + id + '/partidas.html';
    document.body.append(marco);
  }).finally(() => marco.remove());
}

async function pedir(ruta, body) {
  const r = await fetch(Api + 'media/mudanza/' + ruta, {
    method: 'POST',
    body,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    redirect: 'error',
    signal: AbortSignal.timeout(20000),
  });
  if (!r.ok) throw Error('API');
  return r;
}

async function recoger(reto) {
  if (!/^[a-f0-9]{64}$/.test(reto)) throw Error('reto');
  const datos = { local: {}, sesion: sessionStorage.getItem('rg.session') || '', juegos: {}, faltan: [] };
  for (const k of Object.keys(localStorage)) if (Clave.test(k)) datos.local[k] = localStorage.getItem(k);
  datos.propias = await Partidas.sacar().catch(() => null);
  const jugados = (leer(datos.local['rg.recent']) || []).filter((id) => /^[a-z0-9-]{1,64}$/.test(id));
  const catalogo = await fetch('../catalog.json').then((r) => r.json()).catch(() => []);
  const ids = [...new Set([...jugados, ...catalogo.map((g) => g.id)])].slice(0, 16);
  await Promise.all(
    ids.map(async (id) => {
      try {
        const d = await juego(id, { type: 'sacar' });
        if (Object.keys(d.bases).length) datos.juegos[id] = d;
      } catch {
        if (jugados.includes(id)) datos.faltan.push(id);
      }
    }),
  );
  let paquete = new Blob([JSON.stringify(datos)]);
  if (window.CompressionStream) paquete = await new Response(paquete.stream().pipeThrough(new CompressionStream('gzip'))).blob();
  const { codigo } = await (await pedir(reto, paquete)).json();
  return codigo;
}

async function colocar(codigo) {
  const nota = leer(sessionStorage.getItem('rg.mudanza'));
  sessionStorage.removeItem('rg.mudanza');
  if (!nota || Date.now() - nota.hora > 300000) return '';
  try {
    if (!/^[\w-]{32}$/.test(codigo)) throw Error('codigo');
    let paquete = await (await pedir('recoger', JSON.stringify({ codigo, clave: nota.clave }))).blob();
    const [a, b] = new Uint8Array(await paquete.slice(0, 2).arrayBuffer());
    if (a === 31 && b === 139) paquete = await new Response(paquete.stream().pipeThrough(new DecompressionStream('gzip'))).blob();
    const datos = JSON.parse(await paquete.text());
    // Lo que ya haya en la direccion nueva no se toca
    for (const [k, v] of Object.entries(datos.local))
      if (Clave.test(k) && typeof v === 'string' && localStorage.getItem(k) === null) localStorage.setItem(k, v);
    if (datos.sesion && !sessionStorage.getItem('rg.session') && !localStorage.getItem('rg.session')) sessionStorage.setItem('rg.session', datos.sesion);
    let bien = !datos.faltan.length && !!datos.propias;
    if (datos.propias) await Partidas.meter(datos.propias).catch(() => (bien = false));
    await Promise.all(Object.entries(datos.juegos).map(([id, d]) => juego(id, { type: 'meter', datos: d }).catch(() => (bien = false))));
    // Sin apuntarlo, el boton de Entrar deja repetirlo
    if (bien) localStorage.setItem('rg.mudado', 'si');
    sessionStorage.setItem(
      'rg.message',
      bien ? 'Ya estás en romevox.com, con tu cuenta y tus partidas' : 'Tu cuenta ya está aquí, pero faltó alguna partida. Puedes repetirlo desde Entrar.',
    );
  } catch {
    sessionStorage.setItem('rg.message', 'No se pudo traer tu cuenta de pimpolidev.com. Puedes repetirlo desde Entrar.');
  }
  return nota.ruta;
}

if (location.origin + '/' === Nueva) location.replace(Nueva + (await colocar(valor)));
else location.replace(Nueva + 'mudanza/#' + (await recoger(valor).catch(() => 'no')));

// Decide en que direccion se queda cada uno, antes de cargar el portal
(() => {
  const Vieja = 'https://pimpolidev.com/romegames/';
  const Nueva = 'https://romevox.com/';
  const Mudado = false; // Con false todos se quedan en pimpolidev.com
  const leer = (k) => {
    try {
      return localStorage.getItem(k);
    } catch {}
  };
  const irse = (url) => {
    window.mudando = true; // arranque.js no abre el portal
    document.documentElement.style.visibility = 'hidden';
    location.replace(url);
  };

  const aqui = new URL(location.href);
  const quitar = (k) => {
    if (!aqui.searchParams.has(k)) return false;
    aqui.searchParams.delete(k);
    history.replaceState(null, '', aqui.pathname + aqui.search + aqui.hash);
    return true;
  };

  if (Vieja.startsWith(location.origin)) {
    // Si romevox.com hace de puente manda aqui con esa marca. Devolverlo seria no acabar nunca
    if (quitar('puente') || !Mudado) return;
    // Solo da el rodeo quien tiene algo que llevarse
    let trae = false;
    try {
      trae = !!sessionStorage.getItem('rg.session') || Object.keys(localStorage).some((k) => /^(rg|rome)\./.test(k));
    } catch {}
    const url = new URL(Nueva);
    url.search = location.search;
    if (trae) url.searchParams.set('trae', '1');
    return irse(url.href + location.hash);
  }
  if (!Nueva.startsWith(location.origin)) return;

  // La clave no sale de esta pestaña: por la direccion solo viaja su huella
  async function traer() {
    const clave = Array.from(crypto.getRandomValues(new Uint8Array(32)), (x) => x.toString(16).padStart(2, '0')).join('');
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(clave));
    const reto = Array.from(new Uint8Array(bytes), (x) => x.toString(16).padStart(2, '0')).join('');
    sessionStorage.setItem('rg.mudanza', JSON.stringify({ clave, ruta: location.hash, hora: Date.now() }));
    irse(Vieja + 'mudanza/#' + reto);
  }
  if (Mudado && leer('rg.mudado') !== 'si') window.traerCuenta = traer;

  if (!quitar('trae') || !window.traerCuenta) return;
  window.mudando = true;
  document.documentElement.style.visibility = 'hidden';
  traer().catch(() => {
    // Sin sitio donde apuntar la clave se entra como si fuera la primera vez
    document.documentElement.style.visibility = '';
    window.mudando = false;
    window.abrirPortal?.();
  });
})();

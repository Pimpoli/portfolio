import { tr } from './idioma.js?v=1';
import { icon } from './icons.js?v=9';
import { servidor } from './chat-comun.js?v=10';
import { olvidarUltimos } from './chat-juegos.js?v=10';

const Fallos = {
  401: tr`Tu sesión caducó. Vuelve a entrar.`,
  403: tr`Espera a que el juego termine de cargar.`,
  429: tr`Ya sacaste muchas capturas. Prueba más tarde.`,
  507: tr`Ahora mismo no caben más capturas. Prueba más tarde.`,
};

// El juego vive en otra direccion y desde aqui no se puede leer su imagen: se la pedimos y el la entrega
function pedir(frame, origen) {
  return new Promise((listo, mal) => {
    const id = crypto.randomUUID();
    const fin = setTimeout(() => cerrar(mal), 5000);
    function cerrar(f, x) {
      clearTimeout(fin);
      removeEventListener('message', llega);
      f(x);
    }
    function llega(e) {
      if (e.source !== frame.contentWindow || e.origin !== origen || e.data?.rome !== 1 || e.data.type !== 'captura' || e.data.id !== id) return;
      if (e.data.foto instanceof Blob && e.data.foto.size) cerrar(listo, e.data.foto);
      else cerrar(mal);
    }
    addEventListener('message', llega);
    frame.contentWindow.postMessage({ rome: 1, type: 'captura', id }, origen);
  });
}

export function camara(stage, frame, g, token) {
  let ocupada = false,
    reloj,
    url;
  const aviso = document.createElement('div');
  aviso.className = 'foto-aviso';
  aviso.setAttribute('role', 'status');
  aviso.hidden = true;
  stage.append(aviso);

  function decir(titulo, texto, foto) {
    clearTimeout(reloj);
    if (url) URL.revokeObjectURL(url);
    url = foto ? URL.createObjectURL(foto) : '';
    aviso.innerHTML = `${foto ? `<img src="${url}" alt="">` : icon('camera')}<span><b>${titulo}</b><small>${texto}</small></span>`;
    aviso.hidden = false;
    reloj = setTimeout(() => (aviso.hidden = true), foto ? 5000 : 4000);
  }

  async function sacar() {
    if (ocupada) return;
    ocupada = true;
    try {
      const { origin, pathname } = new URL(frame.src);
      const ticket = pathname.split('/')[3] || '';
      const foto = await pedir(frame, origin).catch(() => null);
      if (!foto) return decir(tr`No salió la captura`, tr`Espera a que el juego termine de cargar y prueba otra vez.`);
      stage.classList.remove('flash');
      void stage.offsetWidth;
      stage.classList.add('flash');
      const r = await fetch(servidor + 'media/captura/' + g.id, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'X-Rome-Ticket': ticket, 'Content-Type': foto.type },
        body: foto,
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      });
      if (!r.ok) return decir(tr`No se guardó la captura`, Fallos[r.status] || tr`Prueba otra vez en un momento.`);
      olvidarUltimos();
      decir(tr`Captura guardada`, tr`Añádela al compartir este juego en un chat. Dura 7 días.`, foto);
    } catch {
      decir(tr`No se guardó la captura`, tr`Revisa tu conexión y prueba otra vez.`);
    } finally {
      ocupada = false;
    }
  }
  return {
    sacar,
    parar() {
      clearTimeout(reloj);
      if (url) URL.revokeObjectURL(url);
    },
  };
}

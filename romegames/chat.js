import { tr } from './idioma.js?v=1';
import { escapeHtml as esc, markedName } from './accounts.js?v=27';
import { face } from './friends.js?v=34';
import { icon } from './icons.js?v=9';
import { ajustarReloj, esPersona, estado, fechaCorta, fechaDia, hora, nombre, sello } from './chat-comun.js?v=14';
import { adjunto, hojaJuegos, olvidarUltimos, ponerCapturas, tarjetaJuego, verCaptura } from './chat-juegos.js?v=14';
import { liso, mensaje } from './texto.js?v=12';
import { abrirCaja, regalar, responderRegalo, tarjetaRegalo } from './regalos.js?v=14';

const perfil = (p) => `#perfil/${p.userId || p.id}`;
const plano = (s) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/^@/, '');
// Lo que se quedo a medio escribir con cada persona
const borradores = new Map();
const Errores = {
  chat: tr`Tu chat está suspendido.`,
  400: tr`Escribe sin enlaces ni datos de contacto.`,
  429: tr`Vas muy rápido. Espera un minuto.`,
  403: tr`No se pudo enviar. Revisa la amistad y la privacidad.`,
};

function resumen(p, games) {
  const m = p.last;
  if (!p.chat) return tr`Chat desactivado`;
  if (!m) return tr`Dile hola`;
  const juego = games.find((g) => g.id === m.game)?.title || tr`un juego`;
  if (m.gift) return m.mine ? tr`Mandaste un regalo` : tr`Te mandó un regalo`;
  const texto = liso(m.body) || (m.shot ? tr`Captura de ${juego}` : tr`Compartió ${juego}`);
  return (m.mine ? tr`Tú: ` : '') + texto;
}

export function listaChats(el, { centro, get, actual = () => '', activa }) {
  let filtro = '',
    antes = '';
  el.classList.add('ch-lista');
  el.innerHTML = `<label class="ch-buscar">${icon('search')}<input type="search" placeholder="${tr`Buscar amigos`}" aria-label="${tr`Buscar amigos`}" autocomplete="off"></label><div class="ch-gente"></div>`;
  const gente = el.querySelector('.ch-gente');
  const fila = (p) => `<a href="#mensajes/${p.id}" data-direct="${p.id}" ${p.id === actual() ? 'aria-current="page"' : ''} ${p.unread ? 'class="sin-leer"' : ''}>${face(p)}
    <span class="ch-fila-datos"><span><b>${markedName(nombre(p), p)}</b>${p.last ? `<time>${fechaCorta(p.last.stamp)}</time>` : ''}</span>
    <span><small>${esc(resumen(p, get().games))}</small>${p.unread ? `<i class="count-dot" aria-label="${tr`${p.unread} sin leer`}">${p.unread > 99 ? '99+' : p.unread}</i>` : ''}</span></span></a>`;
  function pintar() {
    const lista = centro.lista;
    let html = `<p class="ch-vacio">${tr`Cargando…`}</p>`;
    if (lista) {
      const van = lista.filter((p) => plano(p.handle + ' ' + nombre(p)).includes(filtro));
      html =
        van.map(fila).join('') ||
        (filtro ? `<p class="ch-vacio">${tr`Nadie con ese nombre.`}</p>` : `<p class="ch-vacio">${tr`Aquí salen tus amigos.`}<a href="#personas">${tr`Buscar jugadores`}</a></p>`);
    }
    if (sello(html) === antes) return;
    antes = sello(html);
    gente.innerHTML = html;
  }
  el.querySelector('input').oninput = (e) => {
    filtro = plano(e.target.value.trim());
    pintar();
  };
  pintar();
  centro.sumar({
    el,
    activa,
    alCambiar: pintar,
    sinRed: (mal) => {
      if (mal && !centro.lista) gente.innerHTML = antes = `<p class="ch-vacio">${tr`Sin conexión. Reintentando…`}</p>`;
    },
  });
  return { pintar, buscar: () => el.querySelector('input').focus() };
}

export function charla(el, { id, centro, get, api, toast, refresh, activa, volver = false, botones = '' }) {
  const me = get().social.profile;
  const guardado = borradores.get(id) || { body: '', juego: null, foto: null };
  let filas = [],
    mas = false,
    leyendo = false,
    cargada = false,
    cortada = false,
    espera = [],
    hechos = new Map();
  el.classList.add('ch-charla');
  el.innerHTML = `<div class="ch-arriba">${volver ? `<a class="ch-boton ch-volver" href="#mensajes/chats" aria-label="${tr`Volver a los chats`}">${icon('back')}</a>` : ''}<span class="ch-quien"></span><span class="ch-botones">${botones}</span></div>
    <div class="ch-registro" role="log" aria-label="${tr`Conversación`}" tabindex="0"><p class="ch-vacio">${tr`Cargando…`}</p></div>
    <button type="button" class="ch-nuevos" hidden>${tr`Mensajes nuevos`}</button>
    <div class="ch-hoja" hidden></div>
    <form class="ch-escribir" hidden><div class="ch-adjunto" hidden></div>
      <div class="ch-teclas"><button type="button" class="ch-boton" data-abrir="juegos" aria-label="${tr`Compartir un juego`}" title="${tr`Compartir un juego`}">${icon('game')}</button>
      <button type="button" class="ch-boton" data-abrir="regalo" aria-label="${tr`Mandar un regalo`}" title="${tr`Mandar un regalo`}">${icon('gift')}</button>
      <div class="ch-caja"><textarea name="body" rows="1" maxlength="400" data-resaltar placeholder="${tr`Enviar un mensaje`}" aria-label="${tr`Mensaje`}" enterkeyhint="send"></textarea><button class="ch-enviar" aria-label="${tr`Enviar`}" disabled>${icon('send')}</button></div></div>
      <small class="ch-politica">${tr`Duran 30 días. No des tus datos.`} <button type="button" data-act="privacy">${tr`Quién puede leerlos`}</button></small></form>`;
  const $ = (s) => el.querySelector(s);
  const registro = $('.ch-registro'),
    form = $('.ch-escribir'),
    texto = $('textarea'),
    hoja = $('.ch-hoja'),
    nuevos = $('.ch-nuevos');
  const persona = () => centro.persona(id);
  const vista = { el, id, rev: null, activa, leer, alCambiar: cabecera, sinRed };
  const abajo = () => registro.scrollHeight - registro.scrollTop - registro.clientHeight < 70;
  const alFinal = () => {
    registro.scrollTop = registro.scrollHeight;
    nuevos.hidden = true;
  };
  const juegosPublicos = () => get().games.filter((g) => get().social.plays?.[g.id]?.mode === 'public');

  let cabezaAntes = '';
  function cabecera() {
    const p = persona();
    const html = p
      ? `<a href="${perfil(p)}">${face(p)}<span><b>${markedName(nombre(p), p)}</b><small>${esc(estado(p, get().games))}</small></span></a>`
      : '';
    if (sello(html) !== cabezaAntes) {
      cabezaAntes = sello(html);
      $('.ch-quien').innerHTML = html;
    }
    if (centro.lista && !p) return cerrar(tr`Esta conversación ya no está disponible.`);
    if (!p) return;
    if (!p.chat) return cerrar(tr`Los dos tienen que ser amigos y tener el chat activado.`);
    if (form.hidden) {
      form.hidden = false;
      medirTexto();
    }
    if (cortada) {
      cortada = false;
      void leer();
    }
  }
  function cerrar(por) {
    form.hidden = hoja.hidden = true;
    cortada = true;
    filas = [];
    hechos.clear();
    registro.innerHTML = `<p class="ch-vacio">${por}</p>`;
  }
  function sinRed(mal) {
    if (mal && !cargada) registro.innerHTML = `<p class="ch-vacio">${tr`Sin conexión. Reintentando…`}</p>`;
  }
  // Franja fija si la seguridad vio algo raro en la otra persona
  function franja(si) {
    const vieja = $('.ch-cuidado');
    if (!si) return vieja?.remove();
    if (!vieja && persona())
      registro.insertAdjacentHTML(
        'beforebegin',
        `<p class="ch-cuidado" role="note">${tr`<b>Ten cuidado.</b> No le des tu teléfono, fotos ni dirección, y no sigas la charla en otra aplicación. <a href="${perfil(persona())}">Bloquear o denunciar</a>`}</p>`,
      );
  }

  function cuerpo(m) {
    const g = m.game && get().games.find((x) => x.id === m.game);
    return (
      (m.gift ? tarjetaRegalo(m.gift, persona(), m.mine) : '') +
      (m.game ? tarjetaJuego(g, m.shot) : '') +
      (m.body ? `<div class="ch-globo">${mensaje(m.body)}</div>` : '')
    );
  }
  function trozos() {
    const todas = [...filas, ...espera];
    const out = [];
    if (mas) out.push(['mas', `<button type="button" class="ch-anteriores" data-anteriores>${tr`Ver mensajes anteriores`}</button>`]);
    else if (cargada) {
      const p = persona();
      if (p)
        out.push([
          'inicio',
          `<div class="ch-inicio">${face({ avatar: p.avatar })}<b>${markedName(nombre(p), p)}</b><small>${todas.length ? tr`Aquí empieza su conversación` : tr`Todavía no se han escrito. Manda un mensaje o un juego.`}</small></div>`,
        ]);
    }
    todas.forEach((m, i) => {
      const a = todas[i - 1],
        b = todas[i + 1];
      const nuevoDia = !a || fechaDia(a.stamp) !== fechaDia(m.stamp);
      const sigue = (x, y) => x && y && x.mine === y.mine && y.stamp - x.stamp < 300 && fechaDia(x.stamp) === fechaDia(y.stamp);
      if (nuevoDia) out.push(['dia' + m.id, `<div class="ch-dia"><span>${fechaDia(m.stamp)}</span></div>`]);
      const primero = !sigue(a, m),
        ultimo = !sigue(m, b);
      const pendiente = m.gift && m.mine && ['sent', 'opened'].includes(m.gift.state);
      const accion = m.espera
        ? ''
        : m.mine
          ? pendiente ? '' : `<button type="button" data-borrar="${m.id}">${tr`Borrar`}</button>`
          : `<a href="#reportar/message/${m.id}">${tr`Denunciar`}</a>`;
      out.push([
        m.id,
        `<div class="ch-linea${m.mine ? ' mia' : ''}${primero ? ' primero' : ''}${ultimo ? ' ultimo' : ''}${m.espera ? ' enviando' : ''}">
        ${m.mine ? '' : `<span class="ch-cara">${ultimo && persona() ? face({ avatar: persona().avatar }) : ''}</span>`}
        <div class="ch-cosa">${cuerpo(m)}</div><span class="ch-pie"><time>${m.espera ? tr`Enviando…` : hora(m.stamp)}</time>${accion}</span></div>`,
      ]);
    });
    return out;
  }
  // Solo se cambia lo que es distinto, asi no parpadean las fotos ni se cortan las animaciones
  function pintar() {
    const siguen = new Map();
    if (!hechos.size) registro.replaceChildren();
    let sitio = registro.firstElementChild;
    for (const [clave, html] of trozos()) {
      const marca = sello(html);
      let hecho = hechos.get(clave);
      if (hecho?.marca !== marca) {
        const molde = document.createElement('template');
        molde.innerHTML = html;
        const nuevo = molde.content.firstElementChild;
        if (hecho) {
          if (sitio === hecho.nodo) sitio = nuevo;
          hecho.nodo.replaceWith(nuevo);
        }
        hecho = { marca, nodo: nuevo };
        ponerCapturas(nuevo, get().token);
      }
      if (hecho.nodo === sitio) sitio = sitio.nextElementSibling;
      else registro.insertBefore(hecho.nodo, sitio);
      siguen.set(clave, hecho);
    }
    for (const [clave, { nodo }] of hechos) if (!siguen.has(clave)) nodo.remove();
    hechos = siguen;
  }

  async function leer(antes = false) {
    if (leyendo || cortada || document.hidden || !activa()) return;
    leyendo = true;
    try {
      const r = await api('thread', { id, before: antes ? filas[0]?.seq || 0 : 0 });
      if (!el.isConnected || cortada) return;
      ajustarReloj(r.now);
      const pegado = !cargada || abajo(),
        alto = registro.scrollHeight,
        ultima = filas.at(-1)?.id;
      if (antes || !cargada || filas.length <= 50) mas = r.more;
      if (antes) filas = [...r.lines, ...filas];
      else filas = r.more && filas.length ? [...filas.filter((m) => m.seq < r.lines[0].seq), ...r.lines] : r.lines;
      if (!antes) vista.rev = r.rev;
      cargada = true;
      franja(r.care);
      pintar();
      if (antes) registro.scrollTop += registro.scrollHeight - alto;
      else if (pegado) alFinal();
      else if (ultima !== filas.at(-1)?.id && !filas.at(-1)?.mine) nuevos.hidden = false;
      const p = persona();
      if (p?.unread) {
        p.unread = 0;
        centro.avisar();
      }
      centro.sinLeer(r.unread);
    } catch (e) {
      if (e.status === 403) cerrar(tr`Esta conversación ya no está disponible.`);
      else sinRed(true);
    } finally {
      leyendo = false;
    }
  }

  function medirTexto() {
    texto.style.height = '';
    if (texto.scrollHeight) texto.style.height = Math.min(110, texto.scrollHeight) + 'px';
    $('.ch-enviar').disabled = !texto.value.trim() && !guardado.juego;
    guardado.body = texto.value;
    borradores.set(id, guardado);
  }
  function ponerAdjunto(juego, foto) {
    const cambio = juego !== guardado.juego;
    Object.assign(guardado, { juego, foto });
    if (cambio) adjunto($('.ch-adjunto'), { api, me, juego, foto, token: get().token, cambiar: ponerAdjunto });
    medirTexto();
    if (pegadoAntes) alFinal();
  }
  let pegadoAntes = true;
  registro.onscroll = () => {
    pegadoAntes = abajo();
    if (pegadoAntes) nuevos.hidden = true;
  };
  function plegarHoja(cerrada = true) {
    hoja.hidden = cerrada;
    $('[data-abrir=juegos]').setAttribute('aria-expanded', String(!cerrada));
    if (cerrada) hoja.replaceChildren();
  }
  texto.oninput = medirTexto;
  texto.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      form.requestSubmit();
    }
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const body = texto.value.trim(),
      { juego, foto } = guardado;
    if ((!body && !juego) || espera.length > 3 || !persona()?.chat) return;
    const nueva = {
      id: 'espera' + Math.random(),
      mine: true,
      espera: true,
      body,
      game: juego?.id || '',
      stamp: Date.now() / 1000,
    };
    espera.push(nueva);
    plegarHoja();
    texto.value = '';
    ponerAdjunto(null, null);
    pintar();
    alFinal();
    let mal;
    try {
      await api('send', { id, body, game: nueva.game, ...(foto && { shot: foto }) });
      if (foto) olvidarUltimos();
    } catch (error) {
      mal = error;
    }
    if (!el.isConnected) return;
    if (!mal) await leer();
    espera = espera.filter((m) => m !== nueva);
    if (mal) {
      // Que no se pierda lo que escribio
      if (!texto.value) {
        texto.value = body;
        ponerAdjunto(juego, foto);
      }
      if (mal.code === 'chat') document.dispatchEvent(new Event('rome-sin-chat'));
      toast(Errores[mal.code] || Errores[mal.status] || tr`No se pudo enviar. Revisa tu conexión.`);
    }
    pintar();
    if (pegadoAntes) alFinal();
    void centro.vuelta();
  };

  async function regalo(op, clave) {
    const m = filas.find((x) => x.gift?.id === clave);
    if (!m) return;
    const nodo = () => hechos.get(m.id)?.nodo.querySelector('.rg-caja');
    nodo()?.setAttribute('aria-busy', 'true');
    try {
      const r = await responderRegalo(op, clave, { api, me: get().social.profile, refresh, toast });
      m.gift = r.gift;
    } catch (e) {
      if (e.gift) m.gift = e.gift;
      toast(e.message);
    }
    nodo()?.removeAttribute('aria-busy');
    if (!el.isConnected) return;
    pintar();
    if (op === 'giftOpen' && m.gift.state === 'opened') abrirCaja(nodo());
    nodo()?.scrollIntoView({ block: 'nearest' });
    void leer();
  }

  el.addEventListener('click', async (e) => {
    const en = (s) => e.target.closest(s);
    if (en('[data-anteriores]')) return leer(true);
    if (en('.ch-nuevos')) return alFinal();
    const foto = en('[data-ver-captura]');
    if (foto) return verCaptura(foto.dataset.verCaptura, foto.dataset.titulo, get().token);
    const op = en('[data-regalo]');
    if (op) return regalo(op.dataset.regalo, op.dataset.id);
    const abre = en('[data-abrir]')?.dataset.abrir;
    if (abre === 'juegos') {
      if (!hoja.hidden) return plegarHoja();
      plegarHoja(false);
      return hojaJuegos(hoja, {
        api,
        me,
        games: get().games,
        publicos: juegosPublicos,
        cerrar: plegarHoja,
        elegir: (g) => {
          plegarHoja();
          ponerAdjunto(g, null);
          texto.focus({ preventScroll: true });
        },
      });
    }
    if (abre === 'regalo') {
      plegarHoja();
      return regalar(persona(), {
        api,
        get,
        refresh,
        alMandar: async () => {
          await leer();
          alFinal();
          void centro.vuelta();
        },
      });
    }
    const linea = en('[data-borrar]')?.dataset.borrar;
    if (linea) {
      if (!confirm(tr`¿Borrar el mensaje para los dos?`)) return;
      try {
        await api('eraseLine', { id, line: linea });
        filas = filas.filter((m) => m.id !== linea);
        pintar();
        void centro.vuelta();
      } catch {
        toast(tr`No se pudo borrar. Inténtalo otra vez.`);
      }
      return;
    }
    // En el movil no hay raton: al tocar el mensaje salen la hora y Denunciar
    const tocada = en('.ch-globo')?.closest('.ch-linea');
    const abierta = $('.ch-linea.tocada');
    abierta?.classList.remove('tocada');
    if (tocada && tocada !== abierta) tocada.classList.add('tocada');
  });
  el.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || hoja.hidden) return;
    e.stopPropagation();
    plegarHoja();
    texto.focus();
  });

  if (guardado.body || guardado.juego) {
    texto.value = guardado.body;
    const { juego, foto } = guardado;
    guardado.juego = null;
    ponerAdjunto(juego, foto);
  }
  cabecera();
  centro.sumar(vista);
  void leer();
  return { leer, enfocar: () => matchMedia('(hover: hover)').matches && texto.focus({ preventScroll: true }) };
}

export function paginaChats(raiz, { slug, centro, get, api, toast, refresh, handle }) {
  const me = get().social.profile;
  const id = esPersona(slug) ? slug : '';
  const activa = () => raiz.isConnected && !document.body.classList.contains('playing');
  if (!me.chat) {
    raiz.innerHTML = `<div class="ch-pagina ch-apagado">${icon('message')}<h2>${tr`Tú decides quién te escribe`}</h2>
      <p>${tr`Con el chat activado puedes hablar solo con amigos que también lo activen. Lo puedes apagar cuando quieras en Configuración.`}</p>
      <button type="button" class="btn primary">${tr`Activar chat con amigos`}</button></div>`;
    raiz.querySelector('button').onclick = () =>
      handle(async () => {
        await api('profilePrivacy', { field: 'chat', value: true });
        if (!raiz.isConnected) return;
        me.chat = true;
        refresh();
        paginaChats(raiz, { slug, centro, get, api, toast, refresh, handle });
        toast(tr`Chat activado para amigos`);
      });
    return;
  }
  raiz.innerHTML = `<div class="ch-pagina${id ? ' con-charla' : ''}"><section class="ch-columna"><div class="ch-arriba"><h2>${tr`Chat`}</h2><span class="ch-botones"><a class="ch-boton" href="#configuracion/privacidad/comunicacion" aria-label="${tr`Privacidad del chat`}" title="${tr`Privacidad`}">${icon('settings')}</a></span></div><div></div></section>
    <section class="ch-centro">${id ? '' : `<div class="ch-apagado">${icon('message')}<h2>${tr`Elige un chat`}</h2><p>${tr`Escribe, comparte un juego o manda un regalo.`}</p></div>`}</section></div>`;
  listaChats(raiz.querySelector('.ch-columna > :last-child'), { centro, get, actual: () => id, activa });
  if (!id) return;
  const lugar = raiz.querySelector('.ch-centro');
  charla(lugar, { id, centro, get, api, toast, refresh, activa, volver: true }).enfocar();
  // Con el teclado del movil abierto, que la caja de escribir no quede tapada
  const pantalla = visualViewport;
  if (!pantalla) return;
  const ajustar = () => {
    if (!raiz.isConnected) {
      pantalla.removeEventListener('resize', ajustar);
      pantalla.removeEventListener('scroll', ajustar);
      return;
    }
    raiz.style.setProperty('--alto', pantalla.height + 'px');
    raiz.style.setProperty('--desde', pantalla.offsetTop + 'px');
  };
  pantalla.addEventListener('resize', ajustar);
  pantalla.addEventListener('scroll', ajustar);
  ajustar();
}

import { tr } from './idioma.js?v=1';
import { icon } from './icons.js?v=9';
import { charla, listaChats } from './chat.js?v=12';
import { esPersona } from './chat-comun.js?v=12';

const Ancho = 310; // Lo que ocupa cada conversacion con su hueco
const AnchoLista = 280;

// Los chats de abajo a la derecha: la lista y, a su izquierda, las conversaciones abiertas
export function muelle({ get, api, toast, refresh, centro }) {
  const grande = matchMedia('(min-width: 900px)');
  let barra, lista, dueño;
  const abiertas = new Map();
  const visible = () =>
    grande.matches && !document.body.classList.contains('playing') && !document.querySelector('.page-mensajes [data-thread]');
  const caben = () => Math.max(1, Math.min(4, Math.floor((innerWidth - AnchoLista - 20) / Ancho)));
  const guardar = () => {
    try {
      sessionStorage.setItem('rg.chats', JSON.stringify([dueño, ...[...abiertas].map(([id, v]) => [id, v.mini])]));
    } catch {}
  };

  function plegarLista(plegada, buscar = false) {
    barra.querySelector('.ch-muelle-lista').classList.toggle('plegada', plegada);
    barra.querySelector('[data-lista]').setAttribute('aria-expanded', String(!plegada));
    if (!plegada && !lista) {
      const el = barra.querySelector('.ch-muelle-dentro');
      lista = listaChats(el, {
        centro,
        get,
        activa: () => visible() && el.isConnected && !el.closest('.plegada'),
      });
    } else if (!plegada) void centro.vuelta();
    if (buscar) lista.buscar();
  }
  function plegar(id, mini) {
    const v = abiertas.get(id);
    v.mini = mini;
    v.el.classList.toggle('plegada', mini);
    const b = v.el.querySelector('[data-mini]');
    b.setAttribute('aria-expanded', String(!mini));
    b.setAttribute('aria-label', mini ? tr`Abrir el chat` : tr`Minimizar el chat`);
    if (!mini) {
      void v.charla.leer();
      v.charla.enfocar();
    }
    guardar();
  }
  function cerrar(id) {
    abiertas.get(id)?.el.remove();
    abiertas.delete(id);
    guardar();
  }
  function acomodar() {
    if (!barra) return;
    // Si ya no caben se quita la mas vieja, primero las minimizadas
    while (abiertas.size > caben()) cerrar([...abiertas].find(([, v]) => v.mini)?.[0] || abiertas.keys().next().value);
  }
  function abrir(id, enfocar = true, mini = false) {
    const ya = abiertas.get(id);
    if (ya) {
      if (ya.mini) plegar(id, false);
      else ya.charla.enfocar();
      return;
    }
    const el = document.createElement('section');
    el.className = 'ch-muelle-charla' + (mini ? ' plegada' : '');
    abiertas.set(id, { el, mini });
    acomodar();
    barra.prepend(el);
    abiertas.get(id).charla = charla(el, {
      id,
      centro,
      get,
      api,
      toast,
      refresh,
      activa: () => visible() && el.isConnected && !abiertas.get(id)?.mini,
      botones: `<button type="button" class="ch-boton" data-mini aria-expanded="${!mini}" aria-label="${tr`${mini ? tr`Abrir` : tr`Minimizar`} el chat`}">${icon('minus')}</button>
        <a class="ch-boton" href="#mensajes/${id}" aria-label="${tr`Ampliar`}" title="${tr`Ampliar`}">${icon('expand')}</a>
        <button type="button" class="ch-boton" data-quitar-charla aria-label="${tr`Cerrar el chat`}">${icon('close')}</button>`,
    });
    // Al minimizar queda la barra de arriba: tocarla la vuelve a abrir
    el.addEventListener(
      'click',
      (e) => {
        if (e.target.closest('[data-quitar-charla]')) {
          cerrar(id);
          barra?.querySelector('[data-lista]').focus();
        } else if (e.target.closest('[data-mini]')) plegar(id, !abiertas.get(id).mini);
        else if (abiertas.get(id)?.mini && e.target.closest('.ch-arriba') && !e.target.closest('.ch-botones')) {
          e.preventDefault();
          e.stopPropagation();
          plegar(id, false);
        }
      },
      true,
    );
    if (enfocar) abiertas.get(id).charla.enfocar();
    guardar();
  }

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-direct]');
    if (e.defaultPrevented || !a || !barra || !visible() || !get().social.profile?.chat) return;
    if (e.metaKey || e.altKey || e.ctrlKey || e.shiftKey || e.button || !esPersona(a.dataset.direct)) return;
    e.preventDefault();
    abrir(a.dataset.direct);
  });
  addEventListener('resize', acomodar);

  function quitar() {
    barra?.remove();
    abiertas.clear();
    barra = lista = dueño = null;
  }
  return function sync() {
    const { token, social } = get(),
      me = token && social.profile;
    if (!me?.handle || me.muted || (barra && dueño !== me.id)) quitar();
    if (!me?.handle || me.muted) return;
    if (!me.chat && lista) quitar();
    if (barra) return;
    dueño = me.id;
    barra = document.createElement('aside');
    barra.className = 'ch-muelle';
    barra.setAttribute('aria-label', tr`Chat con amigos`);
    barra.innerHTML = `<section class="ch-muelle-lista plegada"><div class="ch-arriba"><button type="button" data-lista aria-expanded="false">${icon('message')}<b>${tr`Chat`}</b><span class="count-dot" data-unread hidden></span></button>
      <span class="ch-botones"><button type="button" class="ch-boton" data-nuevo aria-label="${tr`Nuevo mensaje`}" title="${tr`Nuevo mensaje`}">${icon('compose')}</button></span></div><div class="ch-muelle-dentro"></div></section>`;
    document.body.append(barra);
    const tocar = (buscar) => {
      if (!get().social.profile?.chat) return void (location.hash = '#mensajes/chats');
      plegarLista(!buscar && !barra.querySelector('.ch-muelle-lista').classList.contains('plegada'), buscar);
    };
    barra.querySelector('[data-lista]').onclick = () => tocar(false);
    barra.querySelector('[data-nuevo]').onclick = () => tocar(true);
    barra.onkeydown = (e) => {
      if (e.key !== 'Escape') return;
      const id = [...abiertas].find(([, v]) => v.el.contains(e.target))?.[0];
      if (id) cerrar(id);
      else plegarLista(true);
      barra.querySelector('[data-lista]').focus();
    };
    // Al recargar siguen abiertas las mismas
    if (!me.chat) return;
    try {
      const [de, ...antes] = JSON.parse(sessionStorage.getItem('rg.chats') || '[]');
      if (de === me.id) for (const [id, mini] of antes) if (esPersona(id) && grande.matches) abrir(id, false, mini);
    } catch {}
  };
}

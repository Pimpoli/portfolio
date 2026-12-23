import { region, tr } from './idioma.js?v=1';
import { escapeHtml as esc, markedName } from './accounts.js?v=27';
import { baseLook, character, equip, items } from './appearance.js?v=24';
import { face } from './friends.js?v=34';
import { icon } from './icons.js?v=9';
import { resaltar } from './texto.js?v=12';
import { ajustarReloj, cuenta, fechaCorta, nombre, ventana } from './chat-comun.js?v=14';

export const stars = (n) => `${n.toLocaleString(region)} ${n === 1 ? 'Star' : 'Stars'}`;
const pieza = (sku) => items.find((i) => i.sku === sku);
const dibujo = (i) => `<span class="rg-pieza">${character(equip(baseLook, i), false, i.slot)}</span>`;
const Faltas = {
  insufficient_stars: tr`No te alcanzan las Stars.`,
  price_changed: tr`El precio acaba de cambiar. Revisa el nuevo antes de mandarlo.`,
  already_owned: tr`Esa persona ya tiene este artículo. Elige otro.`,
  gift_expired: tr`El regalo caducó y se devolvió.`,
  gift_closed: tr`Este regalo ya se cerró.`,
  gift_owned: tr`Ya tienes este artículo. Si lo rechazas, las Stars vuelven a quien te lo mandó.`,
  gift_new_friend: tr`Todavía son amigos desde hace muy poco.`,
  gift_daily: tr`Ya llegaste al tope de regalos de hoy.`,
  gift_daily_stars: tr`Con este pasas el tope de Stars que puedes regalar hoy.`,
  gift_pending: tr`Tienes muchos regalos sin responder. Espera a que los abran.`,
  gift_receiver: tr`Esa persona ya no puede recibir más regalos hoy.`,
  balance_limit: tr`Ya no te caben más Stars.`,
  chat: tr`Tu chat está suspendido.`,
  400: tr`Revisa la nota: sin enlaces ni datos de contacto.`,
  403: tr`Ya no puedes mandarle regalos a esta persona.`,
  429: tr`Vas muy rápido. Espera un minuto.`,
};
const falta = (e) => Faltas[e.code] || Faltas[e.status] || tr`No hubo conexión. Inténtalo otra vez: no se cobra dos veces.`;

// La caja del regalo. La tapa va aparte para que salte al abrirla
const caja = `<svg class="rg-dibujo" viewBox="0 0 120 112" aria-hidden="true"><ellipse cx="60" cy="105" rx="43" ry="5" fill="#0005"/>
  <g class="rg-cuerpo"><path fill="#6d55f5" d="M20 48h80v46q0 8-8 8H28q-8 0-8-8Z"/><path fill="#5742d8" d="M60 48h40v46q0 8-8 8H60Z"/><path fill="#ffd56a" d="M51 48h18v54H51Z"/><path fill="#f2b93f" d="M60 48h9v54h-9Z"/></g>
  <g class="rg-tapa"><path fill="#8b78ff" d="M19 31h82q6 0 6 6v8q0 6-6 6H19q-6 0-6-6v-8q0-6 6-6Z"/><path fill="#7360f0" d="M60 31h41q6 0 6 6v8q0 6-6 6H60Z"/><path fill="#ffd56a" d="M51 31h18v20H51Z"/><path fill="#f2b93f" d="M60 31h9v20h-9Z"/>
  <path fill="none" stroke="#ffd56a" stroke-width="7" stroke-linejoin="round" d="M60 30C42 32 31 26 34 16c3-9 19-6 26 14Z"/><path fill="none" stroke="#f2b93f" stroke-width="7" stroke-linejoin="round" d="M60 30c18 2 29-4 26-14-3-9-19-6-26 14Z"/></g></svg>`;

function premio(g) {
  if (g.kind === 'stars') return `<div class="rg-premio es-stars">${icon('star')}<b>${stars(g.stars)}</b></div>`;
  const i = pieza(g.sku);
  return `<div class="rg-premio">${i ? dibujo(i) : icon('gift')}<b>${esc(i?.name || tr`Artículo`)}</b></div>`;
}

export function tarjetaRegalo(g, p, mia) {
  const quien = p ? markedName(nombre(p), p) : tr`Alguien`;
  const nota = g.note ? `<p class="rg-nota">${resaltar(g.note)}</p>` : '';
  const boton = (op, texto, clase = '') => `<button type="button" class="btn ${clase}" data-regalo="${op}" data-id="${g.id}">${texto}</button>`;
  const cierre = (dibujo, texto, clase = '') => `<p class="rg-estado ${clase}">${icon(dibujo)}<span>${texto}</span></p>`;
  let dentro;
  if (mia) {
    const estados = {
      sent: () => cierre('clock', tr`Sin abrir · quedan ${cuenta(g.expires)}`),
      opened: () => cierre('gift', tr`Lo abrió · quedan ${cuenta(g.expires)}`),
      claimed: () => cierre('check', tr`Reclamado`, 'bien'),
      rejected: () => cierre('restart', tr`Lo rechazó. Te volvieron ${stars(g.stars)}`),
      expired: () => cierre('restart', tr`Caducó. Te volvieron ${stars(g.stars)}`),
      returned: () => cierre('restart', tr`No se entregó. Te volvieron ${stars(g.stars)}`),
    };
    dentro = `<small class="rg-titulo">${tr`Le mandaste un regalo`}</small>${premio(g)}${nota}${estados[g.state]()}`;
  } else if (g.state === 'sent')
    dentro = `${caja}<b class="rg-titulo">${tr`${quien} te mandó un regalo`}</b>${boton('giftOpen', tr`Abrir regalo`, 'primary')}<small>${tr`Caduca en ${cuenta(g.expires)}`}</small>`;
  else if (g.state === 'opened')
    dentro = `<small class="rg-titulo">${tr`Regalo de ${quien}`}</small>${premio(g)}${nota}${g.owned ? `<p class="rg-ya">${tr`Ya tienes este artículo.`}</p>` : ''}
      <div class="rg-botones">${g.owned ? '' : boton('giftClaim', tr`Reclamar`, 'primary')}${boton('giftReject', tr`Rechazar`)}</div><small>${tr`Quedan ${cuenta(g.expires)}`}</small>`;
  else {
    const estados = {
      claimed: () => premio(g) + nota + cierre('check', g.kind === 'stars' ? tr`Ya están en tu saldo` : tr`Ya está en tu inventario`, 'bien'),
      rejected: () => cierre('restart', tr`Lo rechazaste. Las Stars volvieron a ${quien}`),
      expired: () => cierre('clock', tr`Caducó. Las Stars volvieron a ${quien}`),
      returned: () => cierre('restart', tr`No se entregó. Las Stars volvieron a ${quien}`),
    };
    dentro = `<small class="rg-titulo">${tr`Regalo de ${quien}`}</small>${estados[g.state]()}`;
  }
  return `<article class="rg-caja es-${g.state}${mia ? ' mia' : ''}">${dentro}</article>`;
}

// Al abrirlo: la caja tiembla, salta la tapa y sale lo que trae
export function abrirCaja(nodo) {
  if (!nodo) return;
  const capa = document.createElement('div');
  capa.className = 'rg-abriendo';
  capa.innerHTML = '<i></i>' + caja + Array.from({ length: 10 }, (_, i) => `<b style="--giro:${i * 36}deg"></b>`).join('');
  nodo.append(capa);
  nodo.classList.add('abriendo');
  setTimeout(() => {
    capa.remove();
    nodo.classList.remove('abriendo');
  }, 1700);
}

export async function responderRegalo(op, id, { api, me, refresh, toast }) {
  try {
    const r = await api(op, { gift: id });
    ajustarReloj(r.now);
    if (me && Number.isSafeInteger(r.stars)) me.stars = r.stars;
    if (me && op === 'giftClaim' && r.gift.sku && !me.owned?.includes(r.gift.sku)) me.owned?.unshift(r.gift.sku);
    if (me && Number.isSafeInteger(r.gifts)) me.gifts = r.gifts;
    refresh();
    if (op === 'giftClaim') toast(r.gift.kind === 'stars' ? tr`Recibiste ${stars(r.gift.stars)}` : tr`Ya está en tu inventario`);
    if (op === 'giftReject') toast(tr`Regalo rechazado. Las Stars se devolvieron.`);
    return r;
  } catch (e) {
    throw Error(falta(e));
  }
}

// Con un dia de espera la fecha sola no dice nada, hace falta la hora
const cuando = (t) => {
  const d = new Date(t * 1000);
  const dia = d.toDateString() === new Date().toDateString() ? tr`hoy` : tr`mañana`;
  // «p.m.» ya trae el punto de la frase
  const hora = d.toLocaleTimeString(region, { hour: 'numeric', minute: '2-digit' }).replace(/\.$/, '');
  return tr`${dia} a la${/^1:/.test(hora) ? '' : 's'} ${hora}`;
};
const Motivos = {
  gift_new_friend: (r) => tr`Podrás mandarle regalos ${cuando(r.since)}. Hay que ser amigos desde hace un día; las cuentas verificadas no esperan.`,
  gift_daily: (r) => tr`Ya mandaste ${r.limits.gifts} regalos hoy. Vuelve mañana.`,
  gift_daily_stars: (r) => tr`Ya regalaste ${stars(r.limits.stars)} hoy. Vuelve mañana.`,
  gift_pending: (r) => tr`Tienes ${r.limits.pending} regalos sin responder. Espera a que los abran.`,
  gift_receiver: () => tr`Esa persona ya recibió muchos regalos hoy. Prueba mañana.`,
  insufficient_stars: (r) => tr`Las primeras ${stars(r.limits.keep)} se quedan siempre en tu cuenta. Juega para ganar más.`,
};

export async function regalar(p, { api, get, refresh, alMandar }) {
  if (!p) return;
  const dlg = ventana(tr`Mandar un regalo`, 'rg-mandar', `<div class="rg-dentro"><p class="ch-vacio">${tr`Cargando…`}</p></div>`);
  const lugar = dlg.querySelector('.rg-dentro');
  let r;
  try {
    r = await api('giftOptions', { id: p.id });
  } catch (e) {
    lugar.innerHTML = `<p class="ch-vacio">${falta(e)}</p>`;
    return;
  }
  if (!dlg.open) return;
  const para = `<div class="rg-para">${face({ avatar: p.avatar })}<span><small>${tr`Para`}</small><b>${markedName(nombre(p), p)}</b></span><span class="rg-saldo">${icon('star')}<b>${r.stars.toLocaleString(region)}</b></span></div>`;
  if (r.why) {
    lugar.innerHTML = `${para}<p class="rg-no">${icon('clock')}${Motivos[r.why](r)}</p>`;
    return;
  }
  const chips = [5, 10, 25, 50, 100].filter((n) => n <= r.max);
  let modo = 'stars',
    monto = chips.at(chips.length > 2 ? 1 : 0) || 1,
    sku = '',
    clave = crypto.randomUUID(),
    ocupado = false;
  lugar.innerHTML = `${para}<div class="rg-modos" role="tablist"><button type="button" role="tab" data-modo="stars">${icon('star')}Stars</button><button type="button" role="tab" data-modo="item">${icon('store')}${tr`Artículo`}</button></div>
    <div class="rg-panel" data-panel="stars"><div class="rg-chips">${chips.map((n) => `<button type="button" data-monto="${n}">${n}</button>`).join('')}</div>
      <label class="rg-monto">${icon('star')}<input type="number" inputmode="numeric" min="1" max="${r.max}" step="1" aria-label="${tr`Cuántas Stars`}"><span>${tr`de ${r.max.toLocaleString(region)} que puedes regalar`}</span></label></div>
    <div class="rg-panel" data-panel="item"><div class="rg-tienda">${r.items
      .map((x) => {
        const i = pieza(x.sku);
        const motivo = x.owned ? tr`Ya lo tiene` : x.price > r.max ? tr`No te alcanza` : '';
        return i ? `<button type="button" data-sku="${x.sku}" ${motivo ? 'disabled' : ''}>${dibujo(i)}<span>${esc(i.name)}</span><small>${motivo || icon('star') + x.price}</small></button>` : '';
      })
      .join('')}</div></div>
    <label class="rg-escribir"><span>${tr`Nota`}</span><input name="nota" maxlength="80" autocomplete="off" placeholder="${tr`Opcional`}"></label>
    <p class="rg-falta" role="alert" hidden></p>
    <div class="rg-cuenta"><span><small>${tr`Cuesta`}</small><b data-cuesta></b></span><span><small>${tr`Te quedan`}</small><b data-quedan></b></span><button type="button" class="btn primary" data-mandar>${tr`Mandar regalo`}</button></div>
    <small class="rg-aviso">${tr`Tiene 48 horas para reclamarlo. Si no lo hace, las Stars vuelven a ti.`}</small>`;
  const $ = (s) => lugar.querySelector(s);
  const campo = $('.rg-monto input');
  const costo = () => (modo === 'stars' ? monto : r.items.find((x) => x.sku === sku)?.price || 0);
  function pintar(cambio = true) {
    // Si cambia algo es otro regalo, y lleva otra clave
    if (cambio) clave = crypto.randomUUID();
    for (const b of lugar.querySelectorAll('[data-modo]')) b.setAttribute('aria-selected', String(b.dataset.modo === modo));
    for (const x of lugar.querySelectorAll('[data-panel]')) x.hidden = x.dataset.panel !== modo;
    for (const b of lugar.querySelectorAll('[data-monto]')) b.setAttribute('aria-pressed', String(Number(b.dataset.monto) === monto));
    for (const b of lugar.querySelectorAll('[data-sku]')) b.setAttribute('aria-pressed', String(b.dataset.sku === sku));
    const n = costo(),
      vale = Number.isSafeInteger(n) && n >= 1 && n <= r.max;
    $('[data-cuesta]').textContent = vale ? stars(n) : '—';
    $('[data-quedan]').textContent = vale ? stars(r.stars - n) : stars(r.stars);
    $('[data-mandar]').disabled = !vale || ocupado;
  }
  campo.value = monto;
  campo.oninput = () => {
    monto = Number(campo.value);
    pintar();
  };
  $('[name=nota]').oninput = () => pintar();
  const decir = (t) => {
    $('.rg-falta').hidden = !t;
    $('.rg-falta').textContent = t || '';
  };
  lugar.onclick = async (e) => {
    const b = e.target.closest('button');
    if (!b || ocupado) return;
    decir('');
    if (b.dataset.modo) modo = b.dataset.modo;
    if (b.dataset.monto) campo.value = monto = Number(b.dataset.monto);
    if (b.dataset.sku) sku = b.dataset.sku;
    if (!('mandar' in b.dataset)) return pintar();
    ocupado = true;
    b.textContent = tr`Mandando…`;
    pintar(false);
    try {
      const x = await api('giftSend', {
        id: p.id,
        kind: modo,
        ...(modo === 'item' && { sku }),
        price: costo(),
        note: $('[name=nota]').value.trim(),
        requestId: clave,
      });
      const me = get().social.profile;
      if (me) me.stars = x.stars;
      refresh();
      dlg.close();
      return void alMandar?.();
    } catch (error) {
      decir(falta(error));
      if (['price_changed', 'already_owned', 'insufficient_stars'].includes(error.code)) {
        const nuevo = await api('giftOptions', { id: p.id }).catch(() => null);
        if (nuevo && !nuevo.why) {
          Object.assign(r, nuevo);
          for (const y of r.items) {
            const boton = lugar.querySelector(`[data-sku="${y.sku}"]`);
            if (!boton) continue;
            boton.disabled = y.owned || y.price > r.max;
            boton.querySelector('small').innerHTML = y.owned ? tr`Ya lo tiene` : icon('star') + y.price;
            if (y.owned && sku === y.sku) sku = '';
          }
        }
      }
    }
    ocupado = false;
    b.textContent = tr`Mandar regalo`;
    pintar(false);
  };
  pintar();
}

// La pagina #regalos: lo que falta por abrir y lo que mandaste
export async function paginaRegalos(raiz, { api, get, refresh, toast, valid }) {
  const me = get().social.profile;
  async function pintar() {
    let r;
    try {
      r = await api('gifts');
    } catch {
      if (valid()) raiz.innerHTML = `<p class="ch-vacio">${tr`No se pudieron cargar. Vuelve a intentarlo.`}</p>`;
      return;
    }
    if (!valid() || !raiz.isConnected) return;
    ajustarReloj(r.now);
    me.gifts = r.waiting;
    refresh();
    const fila = (g) =>
      `<li><a class="rg-de" href="#mensajes/${g.person.id}" data-direct="${g.person.id}">${face({ avatar: g.person.avatar })}<b>${markedName(nombre(g.person), g.person)}</b><time>${fechaCorta(g.stamp)}</time></a>${tarjetaRegalo(g, g.person, g.mine)}</li>`;
    const viejos = r.old.map(
      (g) => `<li><span class="rg-de">${face({ avatar: g.person.avatar })}<b>${markedName(nombre(g.person), g.person)}</b><time>${fechaCorta(g.stamp)}</time></span>
        <article class="rg-caja">${premio({ kind: 'item', sku: g.sku })}<div class="rg-botones">${g.mine ? '' : `<button type="button" class="btn primary" data-viejo="proAcceptGift" data-id="${g.id}">${tr`Aceptar`}</button>`}<button type="button" class="btn" data-viejo="proCancelGift" data-id="${g.id}">${g.mine ? tr`Cancelar` : tr`Rechazar`}</button></div></article></li>`,
    );
    const recibidos = r.list.filter((g) => !g.mine),
      mandados = r.list.filter((g) => g.mine);
    raiz.innerHTML =
      (viejos.length ? `<h2>${tr`De antes`}</h2><ul class="rg-lista">${viejos.join('')}</ul>` : '') +
      `<h2>${tr`Recibidos`}</h2>${recibidos.length ? `<ul class="rg-lista">${recibidos.map(fila).join('')}</ul>` : `<p class="ch-vacio">${tr`Cuando un amigo te mande un regalo, sale aquí y en su chat.`}</p>`}
      <h2>${tr`Mandados`}</h2>${mandados.length ? `<ul class="rg-lista">${mandados.map(fila).join('')}</ul>` : `<p class="ch-vacio">${tr`Abre el chat de un amigo y toca el regalo para mandarle uno.`}</p>`}`;
  }
  raiz.onclick = async (e) => {
    const b = e.target.closest('[data-regalo],[data-viejo]');
    if (!b) return;
    b.disabled = true;
    const op = b.dataset.regalo;
    try {
      if (op) await responderRegalo(op, b.dataset.id, { api, me, refresh, toast });
      else {
        await api(b.dataset.viejo, { id: b.dataset.id });
        toast(b.dataset.viejo === 'proAcceptGift' ? tr`Ya está en tu inventario` : tr`Regalo cancelado`);
      }
    } catch (error) {
      toast(op ? error.message : tr`No se pudo. Vuelve a intentarlo.`);
    }
    await pintar();
    if (op === 'giftOpen') abrirCaja(raiz.querySelector(`[data-regalo="giftReject"][data-id="${b.dataset.id}"]`)?.closest('.rg-caja'));
  };
  await pintar();
}

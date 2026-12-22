import { escapeHtml as esc } from './accounts.js?v=11';
import { character, baseLook, equip, equippedItem, items } from './appearance.js?v=11';

export const starsText = (amount) =>
  Number.isSafeInteger(amount)
    ? `${amount.toLocaleString('es-MX')} ${Math.abs(amount) === 1 ? 'Star' : 'Stars'}`
    : '—';

const catalog = items.filter((i) => i.price > 0);
const item = (id) => catalog.find((i) => i.sku === id);
const name = (id) => esc(item(id)?.name || 'Pieza retirada');
const option = (k, label, selected = false) =>
  `<option value="${esc(String(k))}" ${selected ? 'selected' : ''}>${esc(label)}</option>`;
const options = (list) => list.map((i) => option(i.sku, i.name + ' · ' + starsText(i.price))).join('');
const piece = (id) => {
  const i = item(id);
  return i
    ? `<a class="rp-piece" href="#mercado/${encodeURIComponent(i.sku)}"><span>${character(equip(baseLook, i), false, i.slot)}</span>${name(id)} · ${starsText(i.price)}</a>`
    : name(id);
};
export function comparison(give, want) {
  const a = item(give),
    b = item(want);
  if (!a || !b) return '';
  const diff = b.price - a.price;
  return `<output class="rp-diff" data-outcome="${Math.sign(diff)}">Diferencia de catálogo · ${diff > 0 ? '+' : ''}${starsText(diff)} (${Math.round((100 * b.price) / a.price)} % del valor que entregas)</output>`;
}
const minimum = (key, value) =>
  `<label class="cfg-row">${key === 'inbound' ? 'Al recibir' : 'Al enviar'}<select name="${key}">${option('', 'Sin mínimo')}${[50, 75, 100, 125, 150].map((n) => option(n, n + ' %', value === n)).join('')}</select></label>`;

export async function tradePanel(ctx, api, me) {
  const { main, valid, toast, dialog, route, loadState, get } = ctx;
  const giftPage = ctx.page === 'regalos',
    token = get().token;
  main.innerHTML = `<section class="cfg rp-panel"><h1>${giftPage ? 'Tarjetas regalo' : 'Panel de intercambios'}</h1>
 <div class="cfg-pills"><a href="#intercambio">Intercambio</a><a href="#intercambio/panel" ${giftPage ? '' : 'aria-current="page"'}>Panel</a><a href="#regalos" ${giftPage ? 'aria-current="page"' : ''}>Regalos</a><a href="#configuracion/privacidad/inventario">Permisos</a></div><div data-pro-content role="region">Cargando…</div></section>`;
  const root = main.querySelector('[data-pro-content]');
  if (!me) {
    root.innerHTML = '<button class="btn primary" data-act="account">Iniciar sesión</button>';
    return;
  }
  if (!me.handle) {
    root.innerHTML = '<a href="#editar">Elegir nombre público</a>';
    return;
  }
  const active = () => valid() && token === get().token && root.isConnected;
  let panel, data;
  try {
    [panel, data] = await Promise.all([api('proPanel'), api('trades')]);
  } catch {
    if (active()) root.textContent = 'No se pudo cargar el panel. Vuelve a intentarlo.';
    return;
  }
  if (!active()) return;
  const { list, gifts, history, guard } = panel,
    { enabled, friends, trades } = data;
  const giving = catalog.filter(
    (i) =>
      me.owned.includes(i.sku) &&
      ![me.avatar, ...(me.looks || []).map((l) => l.avatar)].some((a) => a && equippedItem(a, i)),
  );
  const missing = catalog.filter((i) => !me.owned.includes(i.sku));
  const select = (q) => root.querySelector(q);
  const field = (n, html) => `<label class="cfg-row">${n}<select name="${html[0]}">${html[1]}</select></label>`;
  const problem = !enabled
    ? '<p><a href="#configuracion/privacidad/inventario">Permite los intercambios entre amigos</a> para participar.</p>'
    : !giving.length
      ? '<p>Necesitas una pieza adquirida con Stars que no lleves puesta ni uses en un conjunto. <a href="#inventario">Ver inventario</a></p>'
      : '';
  const date = (t) => new Date(t * 1000).toLocaleDateString('es');
  let busy = false;
  async function send(op, fields) {
    if (!active() || busy) return;
    busy = true;
    try {
      await api(op, fields);
      if (!active()) return;
      await loadState();
      if (active()) {
        toast(
          {
            proProtect: 'Protección guardada',
            proPost: 'Anuncio publicado',
            proGift: 'Regalo enviado',
            proAcceptGift: 'Regalo añadido al inventario',
            tradeOffer: 'Oferta enviada',
          }[op] || 'Cambios guardados',
        );
        route();
      }
    } catch (err) {
      if (active())
        toast(
          err.status === 429
            ? 'Espera un momento.'
            : err.status === 403
              ? 'Operación no disponible. Revisa las piezas, los permisos y el mínimo de valor de ambas cuentas.'
              : 'No se pudo completar. Actualiza el panel y vuelve a intentarlo.',
        );
    } finally {
      busy = false;
    }
  }
  function confirm(title, body, op, fields) {
    if (busy || !active()) return;
    dialog(
      title,
      `<p>${body}</p><div class="cluster"><button class="btn" data-act="close">Volver</button><button class="btn primary" data-check-trade>Confirmar</button></div>`,
    );
    const ok = document.querySelector('[data-check-trade]');
    ok.onclick = () => {
      ok.closest('dialog').close();
      send(op, fields);
    };
  }
  if (giftPage) {
    const free = giving.filter((i) => !gifts.some((g) => g.sent && g.sku === i.sku));
    root.innerHTML = `<h2>Regalar un artículo</h2><p>Envía a un amigo una pieza de tu inventario. Si la acepta, la pieza pasa a su cuenta. Ambos debéis permitir intercambios. La tarjeta caduca en siete días.</p>
   ${problem || (!friends.length ? '<p>No hay amigos con intercambios activos.</p>' : !free.length ? '<p>Ya enviaste todas tus piezas disponibles.</p>' : `<form data-gift>${field('Amigo', ['id', friends.map((f) => option(f.id, '@' + f.handle)).join('')])}${field('Artículo', ['sku', options(free)])}<div class="rp-listing"><div data-preview></div><button class="btn primary">Enviar regalo</button></div></form>`)}
   ${[false, true]
     .map(
       (sent) =>
         `<h2>${sent ? 'Enviados' : 'Recibidos'}</h2>${
           gifts
             .filter((t) => t.sent === sent)
             .map(
               (
                 t,
               ) => `<div class="rp-listing">${piece(t.sku)}<span>${sent ? 'Para' : 'De'} @${esc(t.handle)} · ${date(t.stamp)}</span>
    ${!sent ? `<button data-accept="${t.id}">Aceptar</button>` : ''}<button data-cancel="${t.id}">${sent ? 'Cancelar' : 'Rechazar'}</button></div>`,
             )
             .join('') || '<p>Sin regalos pendientes.</p>'
         }`,
     )
     .join('')}`;
    const form = select('[data-gift]');
    if (form) {
      form.onchange = () => (select('[data-preview]').innerHTML = piece(form.elements.sku.value));
      form.onchange();
      form.onsubmit = (e) => {
        e.preventDefault();
        const d = Object.fromEntries(new FormData(form)),
          f = friends.find((x) => x.id === d.id);
        confirm(
          'Enviar regalo',
          `Al aceptar, @${esc(f.handle)} recibirá ${name(d.sku)}. Dejará de estar en tu inventario. La entrega es definitiva.`,
          'proGift',
          d,
        );
      };
    }
    root.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const { accept, cancel } = b.dataset,
        t = gifts.find((g) => g.id === (accept || cancel));
      if (!t) return;
      confirm(
        accept ? 'Aceptar regalo' : t.sent ? 'Cancelar regalo' : 'Rechazar regalo',
        `${name(t.sku)} · ${t.sent ? 'para' : 'de'} @${esc(t.handle)}${accept ? '. La pieza pasará a tu inventario.' : ''}`,
        accept ? 'proAcceptGift' : 'proCancelGift',
        { id: t.id },
      );
    };
    return;
  }
  function activity(sku) {
    const days = panel.series?.[sku] || Array(30).fill(0);
    const peak = Math.max(1, ...days);
    return `<div class="rp-activity">${piece(sku)}<div role="img" aria-label="${history[sku] || 0} intercambios en 30 días">${days.map((n, i) => `<i style="height:${Math.max(4, (100 * n) / peak)}%" title="${i === 29 ? 'Hoy' : 'Hace ' + (29 - i) + ' días'} · ${n}"></i>`).join('')}</div><small>${history[sku] || 0} en los últimos 30 días</small></div>`;
  }
  const offers = trades.filter((t) => t.status === 'open');
  const mine = list.find((l) => l.pid === me.id || l.handle === me.handle);
  root.innerHTML = `<h2>Calculadora de valor</h2>
 <p>Compara los precios del catálogo en Stars. Los mínimos de protección se aplican a las ofertas nuevas.</p>
 <form data-calc>${field('Entrego', ['give', options(catalog)])}${field('Recibo', ['want', options(catalog)])}
 <div data-estimate></div><details><summary>Tu actividad por pieza</summary><p>Ofertas completadas, por día de envío. Hoy aparece a la derecha.</p><div data-charts></div></details></form>
 <details open><summary>Protección de intercambios</summary>
 <form data-guards>${minimum('inbound', guard.inbound)}${minimum('outbound', guard.outbound)}
 <p>Se rechaza la oferta si lo que recibes vale menos que ese porcentaje de lo que entregas. Siempre tendrás que aceptar cada oferta.</p>
 <button>Guardar protección</button></form></details>
 <details open><summary>Anuncios entre amigos</summary><p>Publica durante siete días qué tienes y qué buscas. Tu nuevo anuncio sustituye al anterior.</p>
 ${problem || (!missing.length ? '<p>Ya tienes todas las piezas intercambiables.</p>' : `<form data-post>${field('Ofrezco', ['give', options(giving)])}${field('Busco', ['want', options(missing)])}<button>Publicar anuncio</button></form>`)}
 ${list.length ? `<div class="cluster"><input data-find-board aria-label="Buscar en anuncios" placeholder="Nombre o artículo"><label><input type="checkbox" data-match-board> Solo ofertas compatibles</label></div><p hidden data-empty-board>Sin resultados.</p>` : ''}
 ${
   list
     .map(
       (
         x,
         i,
       ) => `<div class="rp-listing" data-board="${i}"><b>@${esc(x.handle)}</b>${piece(x.give)} por ${piece(x.want)} ${comparison(x === mine ? x.give : x.want, x === mine ? x.want : x.give)}
 <button data-post-id="${i}" ${x === mine || (giving.some((g) => g.sku === x.want) && missing.some((g) => g.sku === x.give)) ? '' : 'disabled'}>${x === mine ? 'Retirar' : 'Hacer oferta'}</button></div>`,
     )
     .join('') || '<p>No hay anuncios activos.</p>'
 }</details>
 <details open><summary>Ofertas pendientes (${offers.length})</summary>${
   offers.length
     ? `<form data-bulk>${field('Filtrar por pieza', ['sku', option('', 'Todas') + options(catalog)])}
 ${offers.map((t) => `<label class="rp-listing" data-offer-id="${t.id}"><input type="checkbox" name="ids" value="${t.id}"><b>${t.sent ? 'Para' : 'De'} @${esc(t.handle)}</b> ${name(t.sent ? t.give : t.want)} → ${name(t.sent ? t.want : t.give)} ${comparison(t.sent ? t.give : t.want, t.sent ? t.want : t.give)}</label>`).join('')}
 <button>Cancelar o rechazar la selección</button></form>`
     : '<p>No tienes ofertas pendientes.</p>'
 }</details>
 <details><summary>Artículos intercambiados en los últimos 30 días</summary>${
   Object.entries(history)
     .sort((a, b) => b[1] - a[1])
     .map(([sku, n]) => `<div class="rp-listing">${piece(sku)} × ${n}</div>`)
     .join('') || '<p>No has completado intercambios en este periodo.</p>'
 }</details>`;
  const calc = select('[data-calc]'),
    bulk = select('[data-bulk]');
  calc.onchange = () => {
    select('[data-estimate]').innerHTML = comparison(calc.elements.give.value, calc.elements.want.value);
    select('[data-charts]').innerHTML = activity(calc.elements.give.value) + activity(calc.elements.want.value);
  };
  calc.elements.want.selectedIndex = Math.min(1, catalog.length - 1);
  calc.onchange();
  if (list.length) {
    const search = select('[data-find-board]'),
      matching = select('[data-match-board]');
    const normalize = (x) =>
      x
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
    search.oninput = matching.onchange = () => {
      let any = false;
      for (const row of root.querySelectorAll('[data-board]')) {
        const x = list[row.dataset.board];
        row.hidden =
          (matching.checked && (x === mine || row.querySelector('button').disabled)) ||
          !normalize([x.handle, item(x.give)?.name, item(x.want)?.name].join(' ')).includes(
            normalize(search.value.trim().replace(/^@/, '')),
          );
        if (!row.hidden) any = true;
      }
      select('[data-empty-board]').hidden = any;
    };
  }
  if (bulk)
    bulk.onchange = () => {
      const filter = bulk.elements.sku.value;
      for (const el of bulk.querySelectorAll('[data-offer-id]')) {
        const t = offers.find((x) => x.id === el.dataset.offerId);
        el.hidden = !!filter && t.give !== filter && t.want !== filter;
        if (el.hidden) el.querySelector('input').checked = false;
      }
    };
  root.onsubmit = (e) => {
    e.preventDefault();
    const f = e.target,
      entries = new FormData(f),
      d = Object.fromEntries(entries);
    if (f === bulk) {
      const ids = entries.getAll('ids');
      if (!ids.length) return toast('Selecciona al menos una oferta.');
      confirm(
        'Cerrar ofertas',
        `Vas a cancelar o rechazar ${ids.length} ofertas. Esta acción es definitiva.`,
        'proBulk',
        { ids },
      );
    } else if (f.hasAttribute('data-guards'))
      send('proProtect', { inbound: Number(d.inbound) || null, outbound: Number(d.outbound) || null });
    else if (f.hasAttribute('data-post')) send('proPost', d);
  };
  root.onclick = (e) => {
    const b = e.target.closest('[data-post-id]');
    if (!b) return;
    const x = list[Number(b.dataset.postId)];
    if (x === mine) return send('proDelPost', {});
    confirm(
      'Enviar oferta',
      `Entregas ${name(x.want)} a @${esc(x.handle)} y pides ${name(x.give)}. El intercambio se completa cuando tu amigo acepte.`,
      'tradeOffer',
      { id: x.pid, give: x.want, want: x.give },
    );
  };
}

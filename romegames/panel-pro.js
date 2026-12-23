import { region, tr } from './idioma.js?v=1';
import { escapeHtml as esc } from './accounts.js?v=25';
import { character, baseLook, equip, equippedItem, items } from './appearance.js?v=24';

export const starsText = (amount) =>
  Number.isSafeInteger(amount)
    ? `${amount.toLocaleString(region)} ${Math.abs(amount) === 1 ? 'Star' : 'Stars'}`
    : '—';

const catalog = items.filter((i) => i.price > 0);
const item = (id) => catalog.find((i) => i.sku === id);
const name = (id) => esc(item(id)?.name || tr`Pieza retirada`);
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
  return `<output class="rp-diff" data-outcome="${Math.sign(diff)}">${tr`Diferencia de catálogo · ${diff > 0 ? '+' : ''}${starsText(diff)} (${Math.round((100 * b.price) / a.price)} % del valor que entregas)`}</output>`;
}
const minimum = (key, value) =>
  `<label class="cfg-row">${key === 'inbound' ? tr`Al recibir` : tr`Al enviar`}<select name="${key}">${option('', tr`Sin mínimo`)}${[50, 75, 100, 125, 150].map((n) => option(n, n + ' %', value === n)).join('')}</select></label>`;

export async function tradePanel(ctx, api, me) {
  const { main, valid, toast, dialog, route, loadState, get } = ctx;
  const token = get().token;
  main.innerHTML = `<section class="cfg rp-panel"><h1>${tr`Panel de intercambios`}</h1>
 <div class="cfg-pills"><a href="#intercambio">${tr`Intercambio`}</a><a href="#intercambio/panel" aria-current="page">${tr`Panel`}</a><a href="#regalos">${tr`Regalos`}</a><a href="#configuracion/privacidad/inventario">${tr`Permisos`}</a></div><div data-pro-content role="region">${tr`Cargando…`}</div></section>`;
  const root = main.querySelector('[data-pro-content]');
  if (!me) {
    root.innerHTML = `<button class="btn primary" data-act="account">${tr`Iniciar sesión`}</button>`;
    return;
  }
  if (!me.handle) {
    root.innerHTML = `<a href="#editar">${tr`Elegir nombre público`}</a>`;
    return;
  }
  const active = () => valid() && token === get().token && root.isConnected;
  let panel, data;
  try {
    [panel, data] = await Promise.all([api('proPanel'), api('trades')]);
  } catch {
    if (active()) root.textContent = tr`No se pudo cargar el panel. Vuelve a intentarlo.`;
    return;
  }
  if (!active()) return;
  const { list, history, guard } = panel,
    { enabled, trades } = data;
  const giving = catalog.filter(
    (i) =>
      me.owned.includes(i.sku) &&
      ![me.avatar, ...(me.looks || []).map((l) => l.avatar)].some((a) => a && equippedItem(a, i)),
  );
  const missing = catalog.filter((i) => !me.owned.includes(i.sku));
  const select = (q) => root.querySelector(q);
  const field = (n, html) => `<label class="cfg-row">${n}<select name="${html[0]}">${html[1]}</select></label>`;
  const problem = !enabled
    ? `<p>${tr`<a href="#configuracion/privacidad/inventario">Permite los intercambios entre amigos</a> para participar.`}</p>`
    : !giving.length
      ? `<p>${tr`Necesitas una pieza adquirida con Stars que no lleves puesta ni uses en un conjunto. <a href="#inventario">Ver inventario</a>`}</p>`
      : '';
  const date = (t) => new Date(t * 1000).toLocaleDateString(region);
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
            proProtect: tr`Protección guardada`,
            proPost: tr`Anuncio publicado`,
            tradeOffer: tr`Oferta enviada`,
          }[op] || tr`Cambios guardados`,
        );
        route();
      }
    } catch (err) {
      if (active())
        toast(
          err.status === 429
            ? tr`Espera un momento.`
            : err.status === 403
              ? tr`Operación no disponible. Revisa las piezas, los permisos y el mínimo de valor de ambas cuentas.`
              : tr`No se pudo completar. Actualiza el panel y vuelve a intentarlo.`,
        );
    } finally {
      busy = false;
    }
  }
  function confirm(title, body, op, fields) {
    if (busy || !active()) return;
    dialog(
      title,
      `<p>${body}</p><div class="cluster"><button class="btn" data-act="close">${tr`Volver`}</button><button class="btn primary" data-check-trade>${tr`Confirmar`}</button></div>`,
    );
    const ok = document.querySelector('[data-check-trade]');
    ok.onclick = () => {
      ok.closest('dialog').close();
      send(op, fields);
    };
  }
  function activity(sku) {
    const days = panel.series?.[sku] || Array(30).fill(0);
    const peak = Math.max(1, ...days);
    return `<div class="rp-activity">${piece(sku)}<div role="img" aria-label="${tr`${history[sku] || 0} intercambios en 30 días`}">${days.map((n, i) => `<i style="height:${Math.max(4, (100 * n) / peak)}%" title="${i === 29 ? tr`Hoy` : tr`Hace ${29 - i} días`} · ${n}"></i>`).join('')}</div><small>${tr`${history[sku] || 0} en los últimos 30 días`}</small></div>`;
  }
  const offers = trades.filter((t) => t.status === 'open');
  const mine = list.find((l) => l.pid === me.id || l.handle === me.handle);
  root.innerHTML = `<h2>${tr`Calculadora de valor`}</h2>
 <p>${tr`Compara los precios del catálogo en Stars. Los mínimos de protección se aplican a las ofertas nuevas.`}</p>
 <form data-calc>${field(tr`Entrego`, ['give', options(catalog)])}${field(tr`Recibo`, ['want', options(catalog)])}
 <div data-estimate></div><details><summary>${tr`Tu actividad por pieza`}</summary><p>${tr`Ofertas completadas, por día de envío. Hoy aparece a la derecha.`}</p><div data-charts></div></details></form>
 <details open><summary>${tr`Protección de intercambios`}</summary>
 <form data-guards>${minimum('inbound', guard.inbound)}${minimum('outbound', guard.outbound)}
 <p>${tr`Se rechaza la oferta si lo que recibes vale menos que ese porcentaje de lo que entregas. Siempre tendrás que aceptar cada oferta.`}</p>
 <button>${tr`Guardar protección`}</button></form></details>
 <details open><summary>${tr`Anuncios entre amigos`}</summary><p>${tr`Publica durante siete días qué tienes y qué buscas. Tu nuevo anuncio sustituye al anterior.`}</p>
 ${problem || (!missing.length ? `<p>${tr`Ya tienes todas las piezas intercambiables.`}</p>` : `<form data-post>${field(tr`Ofrezco`, ['give', options(giving)])}${field(tr`Busco`, ['want', options(missing)])}<button>${tr`Publicar anuncio`}</button></form>`)}
 ${list.length ? `<div class="cluster"><input data-find-board aria-label="${tr`Buscar en anuncios`}" placeholder="${tr`Nombre o artículo`}"><label><input type="checkbox" data-match-board> ${tr`Solo ofertas compatibles`}</label></div><p hidden data-empty-board>${tr`Sin resultados.`}</p>` : ''}
 ${
   list
     .map(
       (
         x,
         i,
       ) => `<div class="rp-listing" data-board="${i}"><b>@${esc(x.handle)}</b>${tr`${piece(x.give)} por ${piece(x.want)} ${comparison(x === mine ? x.give : x.want, x === mine ? x.want : x.give)}`}
 <button data-post-id="${i}" ${x === mine || (giving.some((g) => g.sku === x.want) && missing.some((g) => g.sku === x.give)) ? '' : 'disabled'}>${x === mine ? tr`Retirar` : tr`Hacer oferta`}</button></div>`,
     )
     .join('') || `<p>${tr`No hay anuncios activos.`}</p>`
 }</details>
 <details open><summary>${tr`Ofertas pendientes (${offers.length})`}</summary>${
   offers.length
     ? `<form data-bulk>${field(tr`Filtrar por pieza`, ['sku', option('', tr`Todas`) + options(catalog)])}
 ${offers.map((t) => `<label class="rp-listing" data-offer-id="${t.id}"><input type="checkbox" name="ids" value="${t.id}"><b>${t.sent ? tr`Para` : tr`De`} @${esc(t.handle)}</b> ${name(t.sent ? t.give : t.want)} → ${name(t.sent ? t.want : t.give)} ${comparison(t.sent ? t.give : t.want, t.sent ? t.want : t.give)}</label>`).join('')}
 <button>${tr`Cancelar o rechazar la selección`}</button></form>`
     : `<p>${tr`No tienes ofertas pendientes.`}</p>`
 }</details>
 <details><summary>${tr`Artículos intercambiados en los últimos 30 días`}</summary>${
   Object.entries(history)
     .sort((a, b) => b[1] - a[1])
     .map(([sku, n]) => `<div class="rp-listing">${piece(sku)} × ${n}</div>`)
     .join('') || `<p>${tr`No has completado intercambios en este periodo.`}</p>`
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
      if (!ids.length) return toast(tr`Selecciona al menos una oferta.`);
      confirm(
        tr`Cerrar ofertas`,
        tr`Vas a cancelar o rechazar ${ids.length} ofertas. Esta acción es definitiva.`,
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
      tr`Enviar oferta`,
      tr`Entregas ${name(x.want)} a @${esc(x.handle)} y pides ${name(x.give)}. El intercambio se completa cuando tu amigo acepte.`,
      'tradeOffer',
      { id: x.pid, give: x.want, want: x.give },
    );
  };
}

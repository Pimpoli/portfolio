import { tr } from './idioma.js?v=1';
// Carrito del Mercado. Guarda las piezas y los colores que se les eligio, y saca la cuenta
import { normalize, equippedItem, creatorSku } from './appearance.js?v=23';
import { wear, tonos } from './personalizar.js?v=18';
import { icon } from './icons.js?v=9';

const Clave = 'rg.carrito';
const Maximo = 30;

export function carrito({ bySku, owned, price, stars, star, grupo, crop, esc, toast }) {
  let lista = [], // Como se ven en el carrito
    encima = [], // En que orden se ponen, la ultima tapa a las demas
    tintes = {},
    compradas = null;
  try {
    const c = JSON.parse(localStorage.getItem(Clave));
    lista = c.lista.filter((sku) => typeof sku === 'string' && bySku(sku) && !owned(bySku(sku))).slice(0, Maximo);
    encima = [...lista];
    tintes = c.tintes || {};
  } catch {}

  function guardar() {
    try {
      localStorage.setItem(Clave, JSON.stringify({ lista, tintes }));
    } catch {}
  }
  const tiene = (i) => lista.includes(i.sku);
  const seCompra = (i) => !owned(i) && !i.game && !creatorSku(i.sku) && Number.isSafeInteger(i.price);
  const porComprar = () => lista.map(bySku).filter(seCompra);
  const total = () => porComprar().reduce((suma, i) => suma + i.price, 0);

  function poner(i, de) {
    compradas = null;
    if (tiene(i)) {
      lista = lista.filter((sku) => sku !== i.sku);
      encima = encima.filter((sku) => sku !== i.sku);
      for (const k of Object.keys(tintes)) if (k.split(':')[0] === i.sku) delete tintes[k];
    } else {
      if (lista.length >= Maximo) return toast(tr`El carrito está lleno. Compra o quita algo antes de añadir más.`);
      lista.push(i.sku);
      encima.push(i.sku);
      for (const [k, color] of Object.entries(de?.tints || {})) if (k.split(':')[0] === i.sku) tintes[k] = color;
    }
    guardar();
  }
  function probar(sku) {
    encima = [...encima.filter((x) => x !== sku), sku];
  }
  function tenir(de) {
    tintes = Object.fromEntries(Object.entries(de.tints || {}).filter(([k]) => lista.includes(k.split(':')[0])));
    guardar();
  }
  // Lo que no cabe se queda en el carrito sin ponerse
  function look(base) {
    let v = { ...base };
    for (const sku of encima) v = wear(v, bySku(sku), false, () => {}) || v;
    return normalize({ ...v, tints: { ...v.tints, ...tintes } });
  }
  function comprado(skus) {
    compradas = skus;
    lista = lista.filter((sku) => !skus.includes(sku));
    encima = encima.filter((sku) => !skus.includes(sku));
    tintes = Object.fromEntries(Object.entries(tintes).filter(([k]) => lista.includes(k.split(':')[0])));
    guardar();
  }

  const foto = (i, v) => `<span class="ca-foto" aria-hidden="true">${crop(i, { ...v, tints: { ...v.tints, ...tintes } }, true)}</span>`;
  function fila(i, v) {
    const puesta = equippedItem(v, i);
    const colores = puesta ? tonos(v, i) : [];
    return `<li class="ca-pieza">
      <button type="button" class="ca-ver" data-fit="mirar-${i.sku}" aria-pressed="${puesta}" title="${puesta ? tr`La llevas puesta` : tr`Probar`}" aria-label="${puesta ? tr`La llevas puesta` : tr`Probar`}: ${esc(i.name)}">${foto(i, v)}</button>
      <div class="ca-datos"><strong>${esc(i.name)}</strong><small>${grupo(i)}${puesta ? '' : tr` · Sin poner`}</small>
        ${
          colores.length
            ? `<div class="ca-tonos" role="group" aria-label="${tr`Colores de ${esc(i.name)}`}">${colores
                .map(
                  (c) =>
                    `<button type="button" data-tono="${c.id}" data-nombre="${esc(c.nombre)}" data-color="${c.color}" ${c.puesto ? 'data-puesto' : ''} style="--tone:${c.color}" title="${esc(c.nombre)}" aria-label="${tr`Cambiar color: ${esc(c.nombre)}, ${esc(i.name)}`}"></button>`,
                )
                .join('')}</div>`
            : ''
        }</div>
      <span class="ca-precio">${price(i)}</span>
      <button type="button" class="ca-quitar" data-fit="bag-${i.sku}" title="${tr`Quitar`}" aria-label="${tr`Quitar ${esc(i.name)} del carrito`}">${icon('close')}</button>
    </li>`;
  }
  function cuenta(me) {
    const suma = total(),
      n = porComprar().length,
      quedan = me ? me.stars - suma : 0;
    const boton = !n
      ? ''
      : !me
        ? `<button type="button" class="wd-cta" data-fit="entrar">${tr`Inicia sesión para comprar`}</button>`
        : quedan < 0
          ? `<button type="button" class="wd-cta" data-fit="masStars">${tr`Conseguir Stars`}</button>`
          : `<button type="button" class="wd-cta" data-fit="pagar">${n === 1 ? tr`Comprar` : tr`Comprar todo`} · ${star} ${suma}</button>`;
    return `<div class="ca-cuenta">
      <dl>
        <div class="ca-total"><dt>${n === 1 ? tr`Total · ${n} pieza` : tr`Total · ${n} piezas`}</dt><dd>${star} ${stars(suma)}</dd></div>
        ${me ? `<div><dt>${tr`Tienes`}</dt><dd>${stars(me.stars)}</dd></div>` : ''}
        ${me && n ? `<div class="${quedan < 0 ? 'ca-falta' : ''}"><dt>${quedan < 0 ? tr`Te faltan` : tr`Te quedan`}</dt><dd>${stars(Math.abs(quedan))}</dd></div>` : ''}
      </dl>
      ${boton}
      <button type="button" class="ca-otro" data-fit="send">${tr`Probar en el Sandbox`}</button>
    </div>`;
  }
  function html(v, me) {
    if (compradas)
      return `<div class="ca-hecho"><span>${icon('check')}</span><h3>${compradas.length === 1 ? tr`¡Ya es tuya!` : tr`¡Ya son tuyas!`}</h3>
        <div class="ca-fotos">${compradas.slice(0, 6).map((sku) => foto(bySku(sku), v)).join('')}</div>
        <p>${compradas.length === 1 ? tr`La pieza está en tu inventario.` : tr`Las ${compradas.length} piezas están en tu inventario.`}</p>
        <button type="button" class="wd-cta" data-fit="vestir">${tr`Ponérmelo ahora`}</button>
        <button type="button" class="ca-otro" data-fit="end">${tr`Seguir viendo`}</button></div>`;
    if (!lista.length)
      return `<div class="ca-hecho"><h3>${tr`Tu carrito está vacío`}</h3><p>${tr`Pulsa Añadir en las piezas que te gusten y aquí las verás puestas, con su precio.`}</p>
        <button type="button" class="wd-cta" data-fit="end">${tr`Ver el Mercado`}</button></div>`;
    return `<ul class="ca-lista">${lista.map((sku) => fila(bySku(sku), v)).join('')}</ul>${cuenta(me)}`;
  }
  return {
    tiene,
    poner,
    probar,
    tenir,
    look,
    comprado,
    html,
    seCompra,
    pedido: () => ({ skus: porComprar().map((i) => i.sku), expectedTotal: total() }),
    olvidar: () => (compradas = null),
    get cuantas() {
      return lista.length;
    },
  };
}

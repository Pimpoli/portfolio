import { tr } from './idioma.js?v=1';
import {
  normalize,
  equip,
  attachmentSlots,
  attachmentCount,
  wearLimits,
  maxAccessories,
  equippedItem,
  canTint,
  bodyParts,
  skins,
  colors,
  hairColors,
  creatorSku,
  resolve,
  fabrics,
} from './appearance.js?v=24';
import { zonas, zoneKey, zoneColors, conGorro, sinTinte } from './zonas.js?v=14';
import { sceneLabels, landscape } from './escenas.js?v=4';

const sceneKeys = Object.keys(sceneLabels);
export function paintStage(el, index) {
  const key = sceneKeys[index - 9];
  el.dataset.scene = index;
  el.classList.toggle('wd-landscape', !!key);
  if (key) el.style.setProperty('--stage-image', `url("${landscape(key)}")`);
  else el.style.removeProperty('--stage-image');
}

// Al quitar el accesorio principal, la primera capa pasa a ocupar su lugar.
export function wear(v, i, remove = false, warn = () => {}) {
  const { slot, sku } = i;
  const layers = v.extraWear || [];
  const same = layers.filter((k) => k.startsWith(slot));
  if (remove) {
    if (layers.includes(sku)) return normalize({ ...v, extraWear: layers.filter((k) => k !== sku) });
    if (same.length)
      return normalize({
        ...v,
        [slot]: Number(same[0].slice(slot.length)),
        extraWear: layers.filter((k) => k !== same[0]),
      });
    return equip(v, { slot, index: slot === 'mark' ? 3 : 0 });
  }
  if (equippedItem(v, i)) return v;
  const lone = slot === 'hair' && (conGorro[i.index] || conGorro[v.hair]);
  if (wearLimits[slot] && v[slot] && i.index > 0 && !creatorSku(sku) && !lone) {
    if (same.length + 1 >= wearLimits[slot]) {
      warn(
        slot === 'cap'
          ? tr`Ya llevas tres accesorios de cabeza. Quita uno para añadir otro.`
          : tr`Ya llevas dos peinados. Quita uno para añadir otro.`,
      );
      return null;
    }
    if (attachmentCount(v) < maxAccessories) return normalize({ ...v, extraWear: [...layers, sku] });
  } else {
    const next = equip(v, i);
    const adds =
      attachmentSlots.includes(slot) &&
      !(v[slot] || v.custom?.[slot]) &&
      !(slot === 'cap' && v.hat) &&
      !(slot === 'hat' && (v.cap || v.custom?.cap)) &&
      !(slot === 'hair' && v.hat === 2) &&
      !(slot === 'hat' && i.index === 2 && v.hair);
    if (!adds || attachmentCount(v) < maxAccessories) return next;
  }
  warn(tr`Ya llevas diez accesorios. Quita uno para añadir otro.`);
  return null;
}
const pelos = (v) => ['hair' + v.hair, ...(v.extraWear || []).filter((k) => k.startsWith('hair'))].filter((k) => k !== 'hair0');
export function dye(v, id, color) {
  if (color && !/^#[a-f0-9]{6}$/i.test(color)) return v;
  if (id === 'pelo' && !color) return normalize({ ...v, tints: sinTinte(v.tints) });
  const body = id === 'all' || Object.hasOwn(bodyParts, id);
  const key = body ? 'bodyColors' : 'tints';
  const values = { ...v[key] };
  for (const part of id === 'all' ? Object.keys(bodyParts) : id === 'pelo' ? pelos(v) : [id]) {
    if (color) values[part] = color;
    else delete values[part];
  }
  return normalize({ ...v, [key]: values });
}
// Los colores que se pueden cambiar de una pieza, uno por parte
export function tonos(v, i) {
  if (!canTint(i) || !equippedItem(v, i)) return [];
  if (zonas[i.sku]) {
    const now = zoneColors(resolve(v), i.sku, hairColors[v.hairColor]);
    return zonas[i.sku].map(([nombre], n) => {
      const id = zoneKey(i.sku, n + 1);
      return { id, nombre: tr(nombre + '@@' + i.sku), color: now[nombre], puesto: !!v.tints?.[id] };
    });
  }
  const f = fabrics(resolve(v));
  const puesto = v.tints?.[i.sku];
  const color = puesto || { hair: hairColors[v.hairColor], jacket: f.shirt, pants: f.trousers }[i.slot] || resolve(v).accent;
  return [{ id: i.sku, nombre: tr`Color`, color, puesto: !!puesto }];
}
// Abre la rueda. Lo lee dressing.js por los data-
export const tono = (c, label) =>
  `<button type="button" class="wd-tono" data-tono="${c.id}" data-nombre="${c.nombre}" data-color="${c.color}" ${c.puesto ? 'data-puesto' : ''} style="--tone:${c.color}" aria-label="${tr`Cambiar color: ${label}`}"><i></i>${c.nombre}</button>`;

const partes = { all: tr`Todo el cuerpo`, ...bodyParts };
export function colorCuerpo(v, part) {
  return v.bodyColors?.[part === 'all' ? 'head' : part] || skins[v.skin];
}
export function skinPanel(v, part) {
  const color = (k) => v.bodyColors?.[k] || skins[v.skin];
  const mixed = part === 'all' && new Set(Object.keys(bodyParts).map(color)).size > 1;
  const pick = (k, caption) =>
    `<button type="button" data-fit="part-${k}" data-limb="${k}" aria-label="${partes[k]}" title="${partes[k]}" aria-pressed="${part === k}" style="--tone:${color(k)}">${caption ? partes[k] : ''}</button>`;
  const puesto = part === 'all' ? v.bodyColors : v.bodyColors?.[part];
  return `<section class="wd-body-colors">
 <div class="wd-anatomy"><div class="wd-bodymap">${Object.keys(bodyParts)
   .map((k) => pick(k, false))
   .join('')}</div>${pick('all', true)}</div>
 <div class="wd-paints">
 <div class="wd-row"><h2>${partes[part]}</h2><button type="button" data-fit="natural-${part}" ${puesto ? '' : 'disabled'}>${tr`Restablecer`}</button></div>
 <div class="wd-zones">${Object.keys(bodyParts)
   .map((k) => pick(k, true))
   .join('')}</div>
 <div data-rueda-fija="cuerpo"></div>
 <p>${mixed ? tr`Cada parte tiene su propio color. Al elegir uno aquí se aplicará a todas. ` : tr`Selecciona una parte en la figura o en la lista. `}${tr`La ropa puede cubrir el color del cuerpo.`}</p>
 </div></section>`;
}
export function tintEditor(v, i) {
  const lista = tonos(v, i);
  if (!lista.length) return '';
  return `<div class="wd-tonos">${lista.map((c) => tono(c, `${c.nombre.toLowerCase()}, ${i.name}`)).join('')}${
    lista.some((c) => c.puesto)
      ? `<button type="button" class="wd-original" data-fit="soltar-${i.sku}" title="${tr`Volver a los colores originales`}" aria-label="${tr`Volver a los colores originales de ${i.name}`}">↺</button>`
      : ''
  }</div>`;
}
export function dyesPanel(v, list, draw) {
  const worn = list.filter(canTint);
  return `<section class="wd-tints"><h2>${tr`Color de las prendas`}</h2>
 <p>${worn.length ? tr`Toca un color para cambiarlo. Algunas piezas tienen varias partes, cada una con el suyo.` : tr`Equipa ropa, pelo o un accesorio de Romevox para cambiar su color.`}</p>
 ${worn.map((i) => `<div class="wd-fabric"><span class="wd-art" aria-hidden="true">${draw(i, v)}</span><div><strong>${i.name}</strong>${tintEditor(v, i)}</div></div>`).join('')}
 </section>`;
}

// Una sola escena compartida. La prueba nunca modifica el avatar guardado.
export function quickTry(root, preview, bySku, getLook, getStage) {
  const ctrl = new AbortController();
  const host = document.createElement('div');
  host.className = 'wd-look';
  host.inert = true;
  host.setAttribute('aria-hidden', 'true');
  let view, timer, cleanup, button, hold, skip;
  const tile = (e) =>
    e.target.closest?.('.wd-piece:is([data-fit^="try-"],[data-fit^="scene-"],[data-fit^="pose-"])');
  function hide() {
    clearTimeout(timer);
    button = null;
    hold = null;
    if (!host.isConnected) return;
    host.hidden = true;
    if (host.parentNode !== root) root.append(host);
    clearTimeout(cleanup);
    cleanup = setTimeout(dispose, 3500);
  }
  function dispose() {
    clearTimeout(timer);
    clearTimeout(cleanup);
    view?.dispose();
    view = null;
    host.remove();
  }
  function schedule(b, delay) {
    if (!b || b === button || root.querySelector('dialog[open]')) return;
    hide();
    button = b;
    timer = setTimeout(() => {
      if (!b.isConnected || b !== button || document.hidden) return;
      const [action, id] = b.dataset.fit.split('-');
      const item = action === 'try' ? bySku(id) : null;
      const base = getLook();
      const next = item
        ? wear(base, item) || equip(base, item)
        : action === 'pose'
          ? { ...base, motion: +id }
          : base;
      if (hold) skip = { target: b, until: Infinity };
      clearTimeout(cleanup);
      host.hidden = false;
      b.querySelector('.wd-art').append(host);
      if (!view) view = preview(host, next);
      else view.set(next);
      paintStage(host.querySelector('.turntable'), action === 'scene' ? +id : getStage());
      view.reveal(item || {});
    }, delay);
  }
  const listen = (el, name, fn, capture = false) =>
    el.addEventListener(name, fn, { capture, signal: ctrl.signal });
  listen(root, 'pointerover', (e) => {
    if (e.pointerType === 'mouse' && !e.buttons) schedule(tile(e), 145);
  });
  listen(root, 'pointerout', (e) => {
    if (e.pointerType === 'mouse' && button && !button.contains(e.relatedTarget)) hide();
  });
  listen(root, 'focusin', (e) => {
    if (e.target.matches(':focus-visible')) schedule(tile(e), 180);
  });
  listen(root, 'focusout', (e) => {
    if (button === e.target) hide();
  });
  listen(root, 'pointerdown', (e) => {
    hide();
    skip = null;
    if (e.pointerType === 'mouse' || !e.isPrimary || !tile(e)) return;
    schedule(tile(e), 360);
    hold = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  listen(root, 'pointermove', (e) => {
    if (hold?.id === e.pointerId && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 12) hide();
  });
  function finish(e) {
    if (skip) skip.until = performance.now() + 700;
    if (hold?.id === e.pointerId) hide();
  }
  listen(window, 'pointerup', finish, true);
  listen(window, 'pointercancel', finish, true);
  listen(root, 'contextmenu', (e) => {
    if (tile(e) && hold) e.preventDefault();
  });
  listen(
    root,
    'click',
    (e) => {
      if (skip?.target === tile(e) && performance.now() < skip.until) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
      skip = null;
      hide();
    },
    true,
  );
  listen(window, 'blur', hide);
  listen(window, 'scroll', hide, true);
  listen(document, 'visibilitychange', hide);
  return {
    hide,
    dispose() {
      ctrl.abort();
      dispose();
    },
  };
}

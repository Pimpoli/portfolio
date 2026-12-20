export const colors = [
  '#8158ff',
  '#36d5cf',
  '#ff8c55',
  '#f94d88',
  '#ffd264',
  '#5185ff',
  '#a4dc59',
  '#efedf7',
  '#26243d',
  '#774135',
  '#cab3ff',
  '#c12340',
];
const skins = ['#ffe3c5', '#efb783', '#c88358', '#8d523b', '#5b352b', '#77cfc9'];
const original = { suit: 0, accent: 1, skin: 1, legs: 8, hat: 1, face: 0, mark: 0 };
const parts = {
  suit: 'Chaqueta',
  legs: 'Pantalón',
  accent: 'Detalles',
  skin: 'Piel',
  hat: 'Accesorio',
  face: 'Expresión',
  mark: 'Emblema',
};
const options = {
  hat: ['Ninguno', 'Corona', 'Cabello', 'Báculo'],
  face: ['Sonrisa', 'Guiño', 'Alegre', 'Gafas'],
  mark: ['Rayo', 'Estrella', 'Órbita', 'Liso'],
};
const palette = (k) => (k === 'skin' ? skins : colors);
const names = [
  'Violeta',
  'Turquesa',
  'Mandarina',
  'Rosa',
  'Sol',
  'Azul',
  'Lima',
  'Perla',
  'Noche',
  'Cacao',
  'Lavanda',
  'Carmesí',
];
const normalized = (data) =>
  Object.fromEntries(
    Object.keys(original).map((k) => [
      k,
      Number.isInteger(data?.[k]) && (options[k] || palette(k))[data[k]] ? data[k] : original[k],
    ]),
  );
export function currentAvatar(profile) {
  if (profile) return profile.avatar ? normalized(profile.avatar) : null;
  try {
    const data = JSON.parse(localStorage.getItem('rg.look'));
    return data && normalized(data);
  } catch {
    return null;
  }
}
function resolve(avatar) {
  const v = normalized(avatar);
  for (const k of ['skin', 'suit', 'legs', 'accent']) v[k] = palette(k)[v[k]];
  return v;
}
export function gameAvatar(profile) {
  const v = currentAvatar(profile);
  return v ? resolve(v) : null;
}
let next = 0;
export function character(avatar, crop = false) {
  const { suit, legs, accent, skin, hat, face, mark } = resolve(avatar);
  const grad = 'look' + ++next;
  const both = (fn) => [-1, 1].map((i) => `<g transform="translate(110 0) scale(${i} 1)">${fn(i)}</g>`).join('');
  const shaded = `<rect x="69" y="44" width="82" height="76" rx="27" />`;
  return `<svg class="character" role="img" aria-label="Avatar de ROME" xmlns="http://www.w3.org/2000/svg" viewBox="${crop ? '48 12 124 124' : '0 0 220 280'}">
  <defs><linearGradient id="${grad}" x2=".35" y2="1"><stop stop-color="#fff" stop-opacity=".29"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#170932" stop-opacity=".22"/></linearGradient></defs>
  <ellipse cx="110" cy="257" rx="77" ry="12" fill="#140934" opacity=".37"/>
  ${both(
    () => `<g transform="rotate(-4 22 203)"><rect x="3" y="178" width="33" height="67" fill="${legs}" rx="9"/><path d="M5 197h28v11H5z" fill="#100935" opacity=".16"/>
    <rect x="2" y="228" width="44" height="26" rx="10" fill="${accent}"/><rect x="1" y="245" width="46" height="10" rx="5" fill="#ebeaff"/><path d="M10 234h14" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>
    <g transform="rotate(-17 46 140)"><rect x="30" y="124" width="31" height="62" rx="14" fill="${suit}"/><rect x="30" y="124" width="31" height="62" rx="14" fill="url(#${grad})"/>
    <rect x="31" y="169" width="28" height="31" rx="13" fill="${skin}"/><rect x="29" y="166" width="34" height="12" rx="5" fill="${accent}"/></g>`,
  )}
  <rect x="68" y="113" width="84" height="81" rx="23" fill="${suit}"/><rect x="68" y="113" width="84" height="81" rx="23" fill="url(#${grad})"/>
  <path d="M72 177q38 6 76 0v11q-38 8-76 0Z" fill="${accent}"/>
  <path d="M86 120Q110 143 134 120" fill="none" stroke="${accent}" stroke-width="12" stroke-linecap="round"/>
  <g fill="${accent}">${['<path d="m109 141-10 17h9l-4 15 19-22h-10l5-10z"/>', '<path d="m110 140 5 10 12 1-9 8 2 12-10-6-11 6 3-12-9-8 12-1z"/>', '<circle cx="110" cy="156" r="10"/><ellipse cx="110" cy="156" rx="19" ry="5" transform="rotate(-32 110 156)" fill="none" stroke="' + accent + '" stroke-width="3"/>', ''][mark]}</g>
  <g fill="${skin}"><rect x="60" y="76" width="100" height="22" rx="11"/>${shaded}</g>
  <g fill="url(#${grad})">${shaded}</g>
  <g fill="#201732" stroke="#201732" stroke-linecap="round" stroke-width="4">
  ${face === 3 ? '<path d="M72 75q38-6 76 0l-4 12q-14 12-28 0l-6-8-6 8q-15 12-28 0z"/><path d="m80 78 5 6m35-6 5 6" stroke="#75659c"/>' : both((i) => (face === 2 || (face === 1 && i === 1) ? '<path d="M13 84q6-8 12 0" fill="none"/>' : '<rect x="15" y="76" width="4" height="11" rx="2"/>'))}
  ${face === 2 ? '<path d="M99 96h22q-10 20-22 0z"/>' : '<path d="M102 98q8 7 16-1" fill="none"/>'}</g>
  <g fill="${accent}">${['', '<path d="m75 54-7-28 24 14 18-25 18 25 24-14-7 28Q110 61 75 54Z"/><path d="m110 32 6 9-6 9-6-9z" fill="' + suit + '"/>', '<path d="M69 84q-16-32 6-45l-9-6q17-9 31-4l14-14 8 13q49-3 32 53l-14-23-20 10 1-13-36 13 3-10z"/>', '<path d="m167 250 10-151 7 1-10 150z"/><path d="m183 58 17 26-20 23-17-26Z"/><path d="m183 71 7 13-10 11-7-13Z" fill="' + suit + '"/>'][hat]}</g></svg>`;
}

export function editor(root, profile, save) {
  let data = normalized(currentAvatar(profile));
  const draw = () => {
    const focus = document.activeElement?.dataset?.look;
    root.innerHTML = `<div class="atelier">
    <div class="podium">${character(data)}<div class="cluster"><button class="btn" data-look="random">Al azar</button>
    <button class="btn" data-look="reset">Restablecer</button></div></div>
    <section class="surface swatches">${Object.entries(parts)
      .map(
        ([key, label]) =>
          `<fieldset><legend>${label}</legend><div class="cluster">${(options[key] || palette(key))
            .map((v, i) => {
              const name = options[key] ? v : key === 'skin' ? 'Tono ' + (i + 1) : names[i];
              return `<button class="${options[key] ? 'option' : 'swatch'}" aria-pressed="${data[key] === i}" title="${name}" aria-label="${label} · ${name}" data-look="${key}-${i}" ${options[key] ? '' : 'style="--tint:' + v + '"'}>${options[key] ? v : ''}</button>`;
            })
            .join('')}</div></fieldset>`,
      )
      .join('')}
    <button class="btn primary wide" data-look="save">Guardar avatar</button>
    <p>${profile ? 'Se guarda en tu cuenta.' : 'Como invitado, se guarda en este navegador.'} Press the Button usa tus colores y accesorios. La expresión y el emblema se ven en tu perfil.</p></section></div>`;
    if (focus) root.querySelector('[data-look="' + focus + '"]')?.focus({ preventScroll: true });
  };
  root.onclick = (e) => {
    const action = e.target.closest('[data-look]')?.dataset.look;
    if (!action) return;
    if (action === 'save') return save({ ...data });
    if (action === 'reset') data = { ...original };
    else if (action === 'random')
      for (const k of Object.keys(data)) data[k] = Math.floor(Math.random() * (options[k] || palette(k)).length);
    else {
      const [k, i] = action.split('-');
      data[k] = Number(i);
    }
    draw();
  };
  draw();
}

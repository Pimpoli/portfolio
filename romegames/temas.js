import { tr } from './idioma.js?v=1';
import { currentAvatar } from './appearance.js?v=23';
import { landscape, sceneLabels, sceneColors } from './escenas.js?v=4';
import { icon } from './icons.js?v=9';
import { disco } from './rueda.js?v=2';

const palette = {
  rome: [252, 54, 22],
  marea: [193, 68, 20],
  noche: [228, 33, 15],
  ambar: [16, 51, 23],
  bosque: [152, 48, 17],
  galaxia: [302, 54, 20],
  neon: [263, 61, 21],
  dunas: [18, 66, 23],
  coral: [193, 84, 19],
  cerezos: [326, 44, 25],
  polar: [184, 69, 18],
  pradera: [122, 43, 18],
  volcan: [355, 67, 20],
  puerto: [222, 56, 19],
};
const themes = Object.fromEntries(
  Object.entries(sceneLabels).map(([id, name]) => [id, [name, ...palette[id]]]),
);
export const styles = {
  paisaje: tr`Paisaje`,
  rayos: tr`Rayos`,
  estrellas: tr`Estrellas`,
  liso: tr`Liso`,
  ondas: tr`Olas`,
  cubos: tr`Cubos`,
  malla: tr`Malla`,
  discos: tr`Discos`,
};
const ids = Object.keys(themes);
const key = 'rome.pro.skin';
export const defaults = (scene) => ({ scene, colors: themes[scene].slice(1), pattern: 'paisaje' });
export function normalizeTheme(value) {
  const [h, s, l] = Array.isArray(value?.colors) ? value.colors : [];
  const colors =
    [h, s, l].every(Number.isInteger) && h >= 0 && h <= 359 && s >= 0 && s <= 90 && l >= 10 && l <= 30
      ? [h, s, l]
      : themes.rome.slice(1);
  const scene = ids.includes(value?.scene)
    ? value.scene
    : ids.find((k) => themes[k].slice(1).join() === colors.join()) || 'rome';
  const pattern =
    typeof value?.pattern === 'string' && Object.hasOwn(styles, value.pattern) ? value.pattern : 'rayos';
  return { scene, colors, pattern };
}
export function savedTheme() {
  try {
    return normalizeTheme(JSON.parse(localStorage.getItem(key)));
  } catch {
    return normalizeTheme();
  }
}
export function applySkin(value, root = document.documentElement) {
  const {
    colors: [h, s, l],
    scene,
    pattern,
  } = normalizeTheme(value);
  const [, h0, s0, l0] = themes[scene];
  root.style.setProperty('--skin-highlight', 'hsl(' + h + ' ' + s + '% 80%)');
  root.style.setProperty('--pro-header', `hsl(${h} ${s}% ${l}%)`);
  root.style.setProperty('--pro-sidebar', `hsl(${h} ${s * 0.8}% ${l * 0.76}%)`);
  root.style.setProperty('--pro-glint', `hsl(${h} ${s}% ${l + 19}% / .38)`);
  root.style.setProperty(
    '--scene-filter',
    `hue-rotate(${h - h0}deg) saturate(${s / s0}) brightness(${l / l0})`,
  );
  if (pattern === 'paisaje') root.style.setProperty('--scene-art', `url("${landscape(scene)}")`);
  else root.style.removeProperty('--scene-art');
  root.dataset.proSkin = pattern;
}
export function themePage({ main, hash, toast, dialog, me, api }) {
  const parts =
    /^(\d{1,3})-(\d\d?)-(\d\d)-(rayos|liso|estrellas|paisaje|ondas|cubos|malla|discos)(?:-([a-z]{1,8}))?$/.exec(
      hash || '',
    );
  let saved = savedTheme();
  // Abrir la colección en Órbita sin cambiar la cabecera hasta guardar.
  try {
    if (!localStorage.getItem(key)) saved = defaults('rome');
  } catch {}
  const profileLink = me?.handle ? '#perfil/' + encodeURIComponent(me.userId || me.id) : '#perfil';
  let draft = parts
    ? normalizeTheme({ colors: parts.slice(1, 4).map(Number), pattern: parts[4], scene: parts[5] })
    : saved;
  const button = (action, label, symbol, show = false) =>
    `<button type="button" data-theme-action="${action}" title="${label}" aria-label="${label}">${icon(symbol)}${show ? label : ''}</button>`;
  main.innerHTML = `<section class="theme-studio">
 <div class="ts-heading"><div><h1>${tr`Temas`}</h1><p>${parts ? tr`Estás viendo un tema compartido. Guárdalo para usarlo en este navegador.` : tr`Elige un paisaje para tu perfil o personaliza el menú de ROME Games.`}</p></div>
 <div class="ts-actions">${button('share', tr`Compartir`, 'share', true)}${button('save', tr`Guardar tema`, 'check', true)}</div></div>
 <div class="ts-editor">
 <div class="ts-scene">
 <div class="ts-cover" aria-hidden="true"></div>
 <div class="ts-top">${button('fit', tr`Probar con mi Personaje`, 'user', true)}${button('expand', tr`Ampliar diseño`, 'expand')}</div>
 <div class="ts-bottom"><div><h2 aria-live="polite"></h2><div class="ts-swatches" aria-hidden="true">${[0, 1, 2, 3, 4].map(() => '<i></i>').join('')}</div></div>
 <div class="ts-actions">${button('prev', tr`Tema anterior`, 'prev')}${button('next', tr`Tema siguiente`, 'next')}</div></div>
 </div>
 <div class="ts-panel">
 <div class="ts-heading"><h2>${tr`Personalizar`}</h2>${button('reset', tr`Restablecer`, 'resetView', true)}</div>
 <div class="ts-rueda"></div>
 <div class="ts-control"><label for="ts-luz">${tr`Luminosidad`}</label><output for="ts-luz"></output>
 <input type="range" min="10" max="30" id="ts-luz"></div>
 <h3>${tr`Fondo`}</h3>
 <div class="ts-patterns">${Object.entries(styles)
   .map(([pattern, label]) => `<button type="button" data-pattern="${pattern}"><span></span>${label}</button>`)
   .join('')}</div>
 </div></div>
 <div class="ts-profile"><span class="ts-profile-icon">${icon('user')}</span>
 <div><h2>${tr`Tema público del perfil`}</h2>
 <p data-profile-status>${me?.handle ? tr`El diseño se verá detrás de tu Personaje y en los detalles de tu perfil.` : tr`Crea un perfil para mostrar un tema a quienes te visiten.`}</p></div>
 <div class="ts-actions">${me?.handle ? button('profile', tr`Usar en mi perfil`, 'check', true) : ''}<a href="${profileLink}">${tr`Ver perfil ›`}</a></div></div>
 <div class="ts-heading ts-collection"><h2>${tr`Paisajes en pixel art`}</h2>${button('mix', tr`Sorpréndeme`, 'dice', true)}</div>
 <div class="ts-cards">${ids.map((k) => `<button type="button" data-theme="${k}"><span><img alt="" width="480" height="270" loading="lazy" decoding="async" src="${landscape(k)}"><i>${icon('check')}</i></span>${themes[k][0]}</button>`).join('')}</div>
 </section>`;
  const root = main.querySelector('.theme-studio');
  const luz = root.querySelector('#ts-luz');
  const circulo = disco({
    etiqueta: tr`Color del tema`,
    alMover(h, s) {
      draft.colors[0] = Math.round(h) % 360;
      draft.colors[1] = Math.round(s * 90);
      paint();
    },
  });
  root.querySelector('.ts-rueda').append(circulo.el);
  const cover = root.querySelector('.ts-cover');
  function paint() {
    // El tema compartido y los bocetos solo afectan a la vista previa.
    applySkin(draft, root);
    const { scene, colors, pattern } = draft;
    const [h, s, l] = colors;
    if (cover.dataset.id !== scene) {
      cover.dataset.id = scene;
      const src = landscape(scene);
      root.style.setProperty('--ts-art', `url("${src}")`);
    }
    const name = themes[scene][0];
    root.querySelector('h2').textContent = pattern === 'paisaje' ? name : name + ' · ' + styles[pattern];
    root.style.setProperty('--ts-h', h);
    root.style.setProperty('--ts-s', s + '%');
    circulo.poner(h, s / 90);
    circulo.el.style.setProperty('--color', `hsl(${h} ${s}% 50%)`);
    luz.value = l;
    luz.setAttribute('aria-valuetext', l + '%');
    luz.previousElementSibling.value = l + '%';
    const pigments = sceneColors(scene);
    root.querySelectorAll('.ts-swatches i').forEach((el, i) => {
      el.style.background = pattern === 'paisaje' ? pigments[i]
        : `hsl(${h + i * 4} ${Math.min(96, s + i * 6)}% ${l + 14 * i}%)`;
    });
    root
      .querySelectorAll('[data-theme]')
      .forEach((el) => el.setAttribute('aria-pressed', el.dataset.theme === scene));
    root
      .querySelectorAll('[data-pattern]')
      .forEach((el) => el.setAttribute('aria-pressed', el.dataset.pattern === pattern));
  }
  function select(id) {
    draft = defaults(id);
    paint();
  }
  root.addEventListener('input', (e) => {
    if (e.target !== luz) return;
    draft.colors[2] = luz.valueAsNumber;
    paint();
  });
  root.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.theme) {
      select(b.dataset.theme);
      // En pantallas cortas la colección queda por debajo de la vista previa.
      const scene = root.querySelector('.ts-scene');
      if (scene.getBoundingClientRect().top < 0) {
        scene.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
      }
      return;
    }
    if (b.dataset.pattern) {
      draft.pattern = b.dataset.pattern;
      paint();
      return;
    }
    const action = b.dataset.themeAction;
    if (['next', 'prev', 'mix'].includes(action)) {
      const step =
        action === 'mix' ? 1 + Math.floor(Math.random() * (ids.length - 1)) : action === 'next' ? 1 : -1;
      select(ids[(ids.indexOf(draft.scene) + step + ids.length) % ids.length]);
    } else if (action === 'reset') {
      draft = normalizeTheme();
      paint();
    } else if (action === 'save') {
      try {
        localStorage.setItem(key, JSON.stringify(draft));
      } catch {
        toast(tr`Activa el almacenamiento para guardar el tema.`);
        return;
      }
      applySkin(draft);
      if (parts) history.replaceState(history.state, '', '#temas');
      root.querySelector('.ts-heading p').textContent = tr`Tema guardado en este navegador.`;
      toast(tr`Tema guardado`);
    } else if (action === 'profile' && me?.handle) {
      const skin = normalizeTheme(draft);
      b.disabled = true;
      try {
        await api('profileTheme', { skin });
        if (!root.isConnected) return;
        root.querySelector('[data-profile-status]').textContent =
          tr`${themes[skin.scene][0]} · ${styles[skin.pattern]} guardado en tu perfil.`;
        toast(tr`Tema del perfil guardado`);
      } catch (err) {
        if (root.isConnected)
          toast(
            err?.status === 401
              ? tr`Vuelve a iniciar sesión.`
              : tr`No se pudo guardar el tema en tu perfil. Inténtalo de nuevo.`,
          );
      } finally {
        b.disabled = false;
      }
    } else if (action === 'share') {
      const url = new URL(
        '#temas/' + [...draft.colors, draft.pattern, draft.scene].join('-'),
        location.origin + location.pathname,
      ).href;
      try {
        await navigator.clipboard.writeText(url);
        toast(tr`Enlace del tema copiado`);
      } catch {
        if (!root.isConnected) return;
        dialog(tr`Compartir tema`, `<input id="ts-url" aria-label="${tr`Enlace del tema`}" readonly>`);
        const input = document.getElementById('ts-url');
        input.value = url;
        input.select();
      }
    } else if (action === 'fit') {
      const { preview } = await import('./dressing.js?v=30');
      if (!root.isConnected || document.querySelector('dialog[open]')) return;
      dialog(tr`${themes[draft.scene][0]} · Vista de perfil`,
        '<div class="ts-fitting page-perfil"><div class="profile-view"></div></div>');
      const holder = document.querySelector('.ts-fitting .profile-view');
      if (!holder) return;
      applySkin(draft, holder);
      const viewer = preview(holder, currentAvatar(me));
      holder.closest('dialog').addEventListener('close', () => {
        viewer.dispose();
        holder.replaceChildren();
      }, { once: true });
    } else if (action === 'expand') {
      dialog(
        themes[draft.scene][0],
        '<div class="ts-zoom"><div class="ts-cover" aria-hidden="true"></div></div>',
      );
      const zoom = document.querySelector('.ts-zoom');
      if (zoom) applySkin(draft, zoom);
    }
  });
  paint();
}

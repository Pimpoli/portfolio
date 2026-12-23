import { tr } from './idioma.js?v=1';
import { escapeHtml as esc } from './accounts.js?v=26';
import { launch } from './launch.js?v=41';
import { appleTouch } from './graphics.js?v=3';
import { icon } from './icons.js?v=9';
import { vigilar } from './informe.js?v=11';
import { camara } from './captura.js?v=12';

const Modos = {
  auto: tr`Giro automático`,
  landscape: tr`Horizontal`,
  portrait: tr`Vertical`,
};

// Juegos hechos con ROME: la exportacion web va en un iframe de un origen exclusivo de cada juego
// En el movil la partida llena la pantalla y se gira como diga el juego (como ScreenOrientation en Roblox)
export async function mount(main, g, options) {
  const movil = matchMedia('(pointer: coarse)').matches,
    vertical = matchMedia('(orientation: portrait)'),
    libre = !g.orientation || g.orientation === 'any';
  let Modo = libre ? 'auto' : g.orientation;
  try {
    if (libre) Modo = localStorage.getItem('rg.orient.' + g.id) || 'auto';
  } catch {}

  const foto = `<button data-player="photo" title="${tr`Sacar captura`}" aria-label="${tr`Sacar captura`}" class="square">${icon('camera')}</button>`;
  main.innerHTML = `<div class="hud"><a href="#juego/${g.gameId || g.id}" class="square" aria-label="${tr`Salir del juego`}">${icon('back')}</a><h1>${esc(g.title)}</h1><small data-active-api hidden></small>
  <div class="actions">${options.token ? foto : ''}<button data-player="report" title="${tr`Informe de errores`}" aria-label="${tr`Informe de errores`}" class="square">${icon('info')}</button>
  <button data-player="expand" title="${tr`Pantalla completa`}" aria-label="${tr`Pantalla completa`}" class="square">${icon('expand')}</button></div></div>
  <div class="stage rome${movil ? ' phone' : ''}"><iframe title="${esc(g.title)}" allow="fullscreen; autoplay; gamepad" referrerpolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-pointer-lock"></iframe>
  ${appleTouch && g.gpuBytes ? `<div data-picture hidden role="group" aria-label="${tr`Comprobar imagen de WebGPU`}">
    <span>${tr`¿Ves el juego?`}</span><button data-visible>${tr`Sí`}</button><button data-recover>${tr`Pantalla negra · Usar WebGL 2`}</button></div>` : ''}
  <div class="actions"><button data-player="more" class="square handle" aria-label="${tr`Opciones del reproductor`}" aria-expanded="false" title="${tr`Opciones`}">${icon('menu')}</button>
  ${g.gpuBytes ? `<button data-player="compat" class="square" title="${tr`Reiniciar con WebGL 2`}" aria-label="${tr`Reiniciar con WebGL 2`}" hidden>GL</button>` : ''}
  <a href="#juego/${g.gameId || g.id}" class="square" aria-label="${tr`Salir del juego`}">${icon('back')}</a>
  ${movil && libre ? `<button data-player="orient" class="square" aria-label="${Modos[Modo]}" title="${Modos[Modo]}">${icon('rotate')}</button>` : ''}
  ${options.token ? foto : ''}<button data-player="report" title="${tr`Informe de errores`}" aria-label="${tr`Informe de errores`}" class="square">${icon('info')}</button>
  <button data-player="expand" title="${tr`Pantalla completa`}" aria-label="${tr`Pantalla completa`}" class="square">${icon('expand')}</button></div></div>
  <p class="hint">${g.controls}</p>
  ${!movil && g.orientation === 'landscape' ? `<div class="narrow-game"><p>${tr`Para ver mejor los controles, gira la pantalla o amplía el juego.`}</p><button class="btn primary" data-player="expand">${icon('expand')}${tr`Ampliar juego`}</button></div>` : ''}`;
  const stage = main.querySelector('.stage'),
    // El navegador anula los giros CSS en el propio elemento a pantalla completa.
    // En móvil, ampliar el contenedor deja que la partida siga girando con los toques.
    pantalla = movil ? main : stage,
    frame = main.querySelector('iframe'),
    girar = main.querySelector('[data-player=orient]'),
    barra = stage.querySelector('.actions'),
    mas = stage.querySelector('[data-player=more]'),
    life = new AbortController(),
    informe = vigilar(frame, g);
  let Cerrar;
  const fotos = camara(stage, frame, g, options.token);
  main.querySelectorAll('[data-player=photo]').forEach((boton) =>
    boton.addEventListener(
      'click',
      () => {
        plegar(false);
        fotos.sacar();
        frame.focus();
      },
      { signal: life.signal },
    ),
  );
  main.querySelectorAll('[data-player=report]').forEach((boton) =>
    boton.addEventListener(
      'click',
      () => {
        plegar(false);
        informe.abrir();
      },
      { signal: life.signal },
    ),
  );

  // Los estilos del reproductor van aparte para no tocar los de la pagina
  if (!document.querySelector('link[data-player]')) {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = './player.css?v=12';
    css.dataset.player = '';
    document.head.append(css);
  }

  // Los botones van plegados en una esquina para no tapar el juego y se pliegan solos
  function plegar(abrir) {
    clearTimeout(Cerrar);
    barra.classList.toggle('open', abrir);
    mas.setAttribute('aria-expanded', abrir);
    if (abrir) Cerrar = setTimeout(() => plegar(false), 4000);
  }
  mas.addEventListener('click', () => plegar(!barra.classList.contains('open')), { signal: life.signal });
  barra.addEventListener('click', (e) => e.target.closest('[data-player=orient]') && plegar(true), {
    signal: life.signal,
  });

  // Revisar si hay que girar la partida con CSS porque el navegador no deja bloquear el giro (iPhone)
  function update() {
    const contraria = Modo !== 'auto' && (Modo === 'landscape') === vertical.matches;
    stage.classList.toggle('sideways', movil && contraria);
    if (girar) {
      girar.title = Modos[Modo];
      girar.setAttribute('aria-label', Modos[Modo]);
      girar.classList.toggle('on', Modo !== 'auto');
    }
  }
  async function bloquear() {
    // Girar ya con CSS por si el navegador tarda o no deja la pantalla completa
    update();
    try {
      if (Modo === 'auto') screen.orientation.unlock();
      else {
        if (!document.fullscreenElement) await pantalla.requestFullscreen();
        await screen.orientation.lock(Modo);
      }
    } catch {}
    update();
  }

  main.querySelectorAll('[data-player=expand]').forEach((boton) =>
    boton.addEventListener(
      'click',
      async () => {
        if (document.fullscreenElement) await document.exitFullscreen();
        else if (movil) await bloquear();
        else
          try {
            await pantalla.requestFullscreen();
          } catch {
            stage.classList.toggle('full');
          }
        frame.focus();
      },
      { signal: life.signal },
    ),
  );
  girar?.addEventListener(
    'click',
    () => {
      const lista = Object.keys(Modos);
      Modo = lista[(lista.indexOf(Modo) + 1) % lista.length];
      try {
        localStorage.setItem('rg.orient.' + g.id, Modo);
      } catch {}
      bloquear();
      frame.focus();
    },
    { signal: life.signal },
  );
  document.addEventListener('fullscreenchange', update, { signal: life.signal });
  vertical.addEventListener('change', update, { signal: life.signal });
  frame.addEventListener('load', () => frame.focus(), { signal: life.signal });
  const settled = launch(frame, g, informe, options, life.signal);
  update();
  // El toque en Jugar todavia cuenta como gesto: se intenta llenar la pantalla y girar ya
  if (movil && Modo !== 'auto') bloquear();

  return () => {
    life.abort();
    clearTimeout(Cerrar);
    informe.parar();
    fotos.parar();
    try {
      screen.orientation.unlock();
    } catch {}
    if (document.fullscreenElement === pantalla) document.exitFullscreen().catch(() => {});
    // Suelta la memoria del juego al salir
    frame.src = 'about:blank';
    return settled();
  };
}

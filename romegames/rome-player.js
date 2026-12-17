import { icon } from './icons.js?v=4';

const Modos = {
  auto: 'Giro automático',
  landscape: 'Horizontal',
  portrait: 'Vertical',
};

// Juegos hechos con ROME: la exportacion web va en un iframe del propio sitio
// En el movil la partida llena la pantalla y se gira como diga el juego (como ScreenOrientation en Roblox)
export async function mount(main, g) {
  const movil = matchMedia('(pointer: coarse)').matches,
    vertical = matchMedia('(orientation: portrait)'),
    libre = !g.orientation || g.orientation === 'any';
  let Modo = libre ? 'auto' : g.orientation,
    Bloqueado = false;
  try {
    if (libre) Modo = localStorage.getItem('rg.orient.' + g.id) || 'auto';
  } catch {}

  main.innerHTML = `<div class="hud"><a href="#juego/${g.id}" class="square" aria-label="Salir del juego">${icon('back')}</a><h1>${g.title}</h1>
  <div class="actions"><button data-player="expand" title="Pantalla completa" aria-label="Pantalla completa" class="square">${icon('expand')}</button></div></div>
  <div class="stage rome${movil ? ' phone' : ''}"><iframe src="${g.web}" title="${g.title}" allow="fullscreen; autoplay; gamepad" referrerpolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-pointer-lock"></iframe>
  <div class="actions"><a href="#juego/${g.id}" class="square" aria-label="Salir del juego">${icon('back')}</a>
  ${movil && libre ? `<button data-player="orient" class="square" aria-label="${Modos[Modo]}" title="${Modos[Modo]}">${icon('rotate')}</button>` : ''}
  <button data-player="expand" title="Pantalla completa" aria-label="Pantalla completa" class="square">${icon('expand')}</button></div></div>
  <p class="hint">${g.controls}</p>`;
  const stage = main.querySelector('.stage'),
    frame = main.querySelector('iframe'),
    girar = main.querySelector('[data-player=orient]'),
    life = new AbortController();

  // Revisar si hay que girar la partida con CSS porque el navegador no deja bloquear el giro (iPhone)
  function update() {
    const contraria = Modo !== 'auto' && (Modo === 'landscape') === vertical.matches;
    stage.classList.toggle('sideways', movil && contraria && !Bloqueado);
    if (girar) {
      girar.title = Modos[Modo];
      girar.setAttribute('aria-label', Modos[Modo]);
      girar.classList.toggle('on', Modo !== 'auto');
    }
  }
  async function bloquear() {
    // Girar ya con CSS por si el navegador tarda o no deja la pantalla completa
    Bloqueado = false;
    update();
    try {
      if (Modo === 'auto') screen.orientation.unlock();
      else {
        if (!document.fullscreenElement) await stage.requestFullscreen();
        await screen.orientation.lock(Modo);
        Bloqueado = true;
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
            await stage.requestFullscreen();
          } catch {
            stage.classList.toggle('full');
          }
        frame.focus();
      },
      { signal: life.signal }
    )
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
    { signal: life.signal }
  );
  document.addEventListener(
    'fullscreenchange',
    () => {
      // Al salir de pantalla completa el navegador suelta el giro
      if (!document.fullscreenElement) Bloqueado = false;
      update();
    },
    { signal: life.signal }
  );
  vertical.addEventListener('change', update, { signal: life.signal });
  frame.addEventListener('load', () => frame.focus(), { signal: life.signal });
  update();
  // El toque en Jugar todavia cuenta como gesto: se intenta llenar la pantalla y girar ya
  if (movil && Modo !== 'auto') bloquear();

  return () => {
    life.abort();
    try {
      screen.orientation.unlock();
    } catch {}
    if (document.fullscreenElement === stage) document.exitFullscreen().catch(() => {});
    // Suelta la memoria del juego al salir
    frame.src = 'about:blank';
  };
}

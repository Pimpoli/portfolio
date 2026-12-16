import { icon } from './icons.js';

// Juegos hechos con ROME: la exportacion web va en un iframe del propio sitio
export async function mount(main, g) {
  main.innerHTML = `<div class="hud"><a href="#juego/${g.id}" class="square" aria-label="Salir del juego">${icon('back')}</a><h1>${g.title}</h1>
  <div class="actions"><button data-player="expand" title="Pantalla completa" aria-label="Pantalla completa" class="square">${icon('expand')}</button></div></div>
  <div class="stage rome"><iframe src="${g.web}" title="${g.title}" allow="fullscreen; autoplay; gamepad" allowfullscreen referrerpolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-fullscreen"></iframe></div>
  <p class="hint">${g.controls}</p>`;
  const stage = main.querySelector('.stage'),
    frame = main.querySelector('iframe'),
    life = new AbortController();
  main.querySelector('[data-player=expand]').addEventListener(
    'click',
    async () => {
      if (document.fullscreenElement) await document.exitFullscreen();
      else
        try {
          await stage.requestFullscreen();
        } catch {
          stage.classList.toggle('full');
        }
      frame.focus();
    },
    { signal: life.signal }
  );
  frame.addEventListener('load', () => frame.focus(), { signal: life.signal });
  return () => {
    life.abort();
    if (document.fullscreenElement === stage) document.exitFullscreen().catch(() => {});
    // Suelta la memoria del juego al salir
    frame.src = 'about:blank';
  };
}

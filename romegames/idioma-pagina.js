// El mismo idioma que tenia puesto en la pagina
(() => {
  const leer = (k) => {
    try {
      return localStorage.getItem(k);
    } catch {}
  };
  const lista = [leer('rg.idioma'), leer('rg.idioma.cuenta'), /^es\b/i.test(navigator.language) ? 'es' : 'en'];
  if (lista.find((x) => x === 'es' || x === 'en') === 'es') return;
  document.documentElement.lang = 'en';
  addEventListener('DOMContentLoaded', () => {
    document.title = 'Romevox has a new address';
    document.querySelector('main').textContent = 'Taking your account and your saves to romevox.com…';
  });
})();

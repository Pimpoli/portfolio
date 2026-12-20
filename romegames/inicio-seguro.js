// Funciona incluso cuando no llega a ejecutarse alguno de los módulos del portal.
(() => {
  const panel = document.getElementById('arranque');
  if (!panel) return;
  const help = panel.querySelector('p');
  function showRetry() {
    if (!panel.isConnected) return;
    help.hidden = false;
    panel.querySelector('button').onclick = () => location.reload();
  }
  const timer = setTimeout(showRetry, 12000);
  const observer = new MutationObserver(() => {
    if (!panel.isConnected) {
      clearTimeout(timer);
      observer.disconnect();
    }
  });
  observer.observe(panel.parentNode, { childList: true });
  document.querySelector('script[type="module"]')?.addEventListener('error', showRetry, { once: true });
})();

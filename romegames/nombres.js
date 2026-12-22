// Achicar los nombres largos hasta que quepan en su espacio
const names = '.id-card b, .wd-piece small, .rome-name > bdi, .cg-title h1, [data-author-name]';
const Min = 0.55, MinPx = 9; // Mas chico que esto ya no se lee, ahi salen los puntos

function fit(roots) {
  const list = new Set();
  for (const root of roots) {
    if (!root?.isConnected) continue;
    const near = root.closest(names);
    if (near) list.add(near);
    root.querySelectorAll(names).forEach((el) => list.add(el));
  }
  // Si lleva insignias, el que se achica es el texto de adentro
  const els = [...list].filter((el) => !el.querySelector('.rome-name'));
  els.forEach((el) => el.style.removeProperty('font-size'));
  const sizes = els.map((el) => {
    const space = el.clientWidth;
    if (!space || el.scrollWidth <= space + 1) return 0;
    const size = parseFloat(getComputedStyle(el).fontSize);
    return Math.min(size, Math.max(MinPx, size * Min, ((size * space) / el.scrollWidth) * 0.97));
  });
  els.forEach((el, i) => {
    if (sizes[i]) el.style.fontSize = sizes[i].toFixed(2) + 'px';
  });
}

export function fitNames() {
  let pending = new Set();
  const later = (el) => {
    if (!pending.size)
      requestAnimationFrame(() => {
        const roots = pending;
        pending = new Set();
        fit(roots);
      });
    pending.add(el);
  };
  new MutationObserver((changes) => {
    for (const c of changes) later(c.target.nodeType === 1 ? c.target : c.target.parentElement);
  }).observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['open', 'hidden'],
  });
  addEventListener('resize', () => later(document.body));
  document.fonts?.ready.then(() => later(document.body));
  later(document.body);
}

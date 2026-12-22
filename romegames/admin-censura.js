import { esc, icon, chip, boton } from './admin-comun.js?v=17';

const Modos = { exacta: 'Palabra exacta', empieza: 'Empieza por', contiene: 'En cualquier parte', permitida: 'Permitida siempre' };
let filtro = '';

export async function mostrar(ctx) {
  const { cuerpo, api, toast } = ctx;
  let { list } = await api('words');
  if (!ctx.valid()) return;
  cuerpo.innerHTML = `<div class="ad-censura"><div class="ad-bloque ad-probar"><h2>Prueba una frase</h2>
    <label class="ad-campo"><span class="oculto">Frase</span><textarea id="ad-frase" rows="2" maxlength="400">HOla cara de Pene que tal</textarea></label>
    <p class="ad-resultado" aria-live="polite"></p>
    <small>En el chat y las descripciones se tapa solo la palabra. En los nombres y títulos se rechaza el texto entero.</small></div>
    <div class="ad-bloque"><h2>Lista de palabras</h2>
    <form class="ad-palabra"><input name="word" maxlength="60" minlength="2" required placeholder="Palabra o frase" aria-label="Palabra o frase" autocomplete="off">
      <select name="mode" aria-label="Cómo se busca">${Object.entries(Modos).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select>
      <button class="btn primary">Añadir</button></form>
    <label class="ad-filtro">${icon('search')}<input type="search" id="ad-filtro" placeholder="Buscar en la lista" aria-label="Buscar en la lista" value="${esc(filtro)}"></label>
    <div class="ad-palabras"></div></div></div>`;
  const frase = cuerpo.querySelector('#ad-frase'),
    salida = cuerpo.querySelector('.ad-resultado'),
    caja = cuerpo.querySelector('.ad-palabras'),
    form = cuerpo.querySelector('.ad-palabra');
  let espera;

  async function probar() {
    try {
      const r = await api('tryWords', { text: frase.value });
      salida.innerHTML = `${esc(r.text) || '&nbsp;'} ${r.hits.length ? chip(r.hits.join(', '), 'medio') : chip('Limpia', 'bien')}`;
    } catch (e) {
      ctx.error(e);
    }
  }
  function pintar() {
    const q = filtro.toLowerCase();
    const vistas = list.filter((w) => w.word.includes(q));
    caja.innerHTML = Object.entries(Modos)
      .map(([modo, texto]) => {
        const grupo = vistas.filter((w) => w.mode === modo);
        return grupo.length
          ? `<h3>${texto} <small>${grupo.length}</small></h3><div class="ad-fichas">${grupo
              .slice(0, 120)
              .map((w) => `<span class="${w.mine ? 'propia' : ''}">${esc(w.word)}<button type="button" data-quitar="${esc(w.word)}" data-modo="${w.mode}" aria-label="Quitar ${esc(w.word)}">${icon('close')}</button></span>`)
              .join('')}</div>`
          : '';
      })
      .join('') || '<p class="ad-nota">Ninguna palabra coincide.</p>';
  }
  frase.addEventListener('input', () => {
    clearTimeout(espera);
    espera = setTimeout(probar, 250);
  });
  cuerpo.querySelector('#ad-filtro').addEventListener('input', (e) => {
    filtro = e.target.value.trim();
    pintar();
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    ctx.hacer(form.querySelector('button'), async () => {
      ({ list } = await api('setWord', { word: form.word.value, mode: form.mode.value }));
      form.word.value = '';
      toast('Palabra añadida');
      pintar();
      probar();
    });
  });
  caja.addEventListener('click', (e) => {
    const b = e.target.closest('[data-quitar]');
    if (b)
      ctx.hacer(b, async () => {
        ({ list } = await api('dropWord', { word: b.dataset.quitar, mode: b.dataset.modo }));
        toast('Palabra quitada');
        pintar();
        probar();
      });
  });
  pintar();
  await probar();
}

export { boton };

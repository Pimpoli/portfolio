import { esc, icon, chip, boton, ventana, motivo, fecha } from './admin-comun.js?v=18';

const Modos = { public: ['Público', 'bien'], invite: ['Por invitación', ''], private: ['Privado', ''], suspended: ['Oculto', 'mal'] };

export async function mostrar(ctx) {
  const { cuerpo, api, raiz, toast } = ctx;
  const { list } = await api('games');
  if (!ctx.valid()) return;
  cuerpo.innerHTML = `<div class="ad-juegos">${list
    .map((g) => {
      const [modo, tono] = Modos[g.mode] || [g.mode, ''];
      const oculto = g.mode === 'suspended';
      return `<div class="ad-bloque ad-ficha-juego"><img src="${esc(g.cover)}" alt="" loading="lazy"><div class="ad-entre"><h3>${esc(g.title)}</h3>${chip(modo, tono)}</div>
      <small>${esc(g.author)} · versión ${g.version} · ${g.live} jugando ahora</small>
      ${g.reports ? `<small class="mal">${icon('flag')}${g.reports} ${g.reports === 1 ? 'denuncia pendiente' : 'denuncias pendientes'}</small>` : ''}
      <div class="ad-botones">${boton('ocultar', oculto ? 'Volver a mostrar' : 'Ocultar', { id: g.id, valor: oculto ? '' : '1', estilo: oculto ? 'primary' : '', off: g.blocked })}
      ${boton('version', 'Versión anterior', { id: g.id, dibujo: 'recent', off: g.blocked || (g.versions.length < 2 ? 'Solo tiene una versión' : '') })}</div></div>`;
    })
    .join('')}</div>`;
  cuerpo.onclick = (e) => {
    const b = e.target.closest('[data-ad]');
    if (!b) return;
    const g = list.find((x) => x.id === b.dataset.id);
    if (b.dataset.ad === 'ocultar') {
      const on = b.dataset.valor === '1';
      ventana(raiz, {
        titulo: on ? `Ocultar ${esc(g.title)}` : `Mostrar ${esc(g.title)}`,
        cuerpo: `<p>${on ? 'Nadie podrá abrirlo y se cortan las partidas en curso. No se borra nada.' : 'Volverá a la página principal.'}</p>${motivo()}`,
        aceptar: on ? 'Ocultar' : 'Mostrar',
        estilo: on ? 'peligro' : 'primary',
        async alEnviar(datos) {
          await api('hideGame', { game: g.id, on, reason: datos.get('reason') });
          toast(on ? 'Juego oculto' : 'Juego visible');
          await mostrar(ctx);
        },
      });
    }
    if (b.dataset.ad === 'version')
      ventana(raiz, {
        titulo: `Volver a otra versión de ${esc(g.title)}`,
        cuerpo: `<div class="ad-versiones">${g.versions
          .filter((v) => v.version !== g.version)
          .map((v, i) => `<label><input type="radio" name="version" value="${v.version}" ${i ? '' : 'checked'}><span><b>Versión ${v.version}</b><small>${fecha(v.stamp)}${v.notes ? ' · ' + esc(v.notes) : ''}</small></span></label>`)
          .join('')}</div>${motivo()}`,
        aceptar: 'Usar esta versión',
        async alEnviar(datos) {
          await api('rollback', { game: g.id, version: Number(datos.get('version')), reason: datos.get('reason') });
          toast('Versión cambiada');
          await mostrar(ctx);
        },
      });
  };
}

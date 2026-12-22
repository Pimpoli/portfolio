import { tr, trApi } from './idioma.js?v=1';
import { esc, icon, chip, boton, ventana, motivo, fecha } from './admin-comun.js?v=18';

const Modos = { public: [tr`Público`, 'bien'], invite: [tr`Por invitación`, ''], private: [tr`Privado`, ''], suspended: [tr`Oculto`, 'mal'] };

export async function mostrar(ctx) {
  const { cuerpo, api, raiz, toast } = ctx;
  const { list } = await api('games');
  if (!ctx.valid()) return;
  cuerpo.innerHTML = `<div class="ad-juegos">${list
    .map((g) => {
      const [modo, tono] = Modos[g.mode] || [g.mode, ''];
      const oculto = g.mode === 'suspended';
      return `<div class="ad-bloque ad-ficha-juego"><img src="${esc(g.cover)}" alt="" loading="lazy"><div class="ad-entre"><h3>${esc(g.title)}</h3>${chip(modo, tono)}</div>
      <small>${tr`${esc(g.author)} · versión ${g.version} · ${g.live} jugando ahora`}</small>
      ${g.reports ? `<small class="mal">${icon('flag')}${g.reports} ${g.reports === 1 ? tr`denuncia pendiente` : tr`denuncias pendientes`}</small>` : ''}
      <div class="ad-botones">${boton('ocultar', oculto ? tr`Volver a mostrar` : tr`Ocultar`, { id: g.id, valor: oculto ? '' : '1', estilo: oculto ? 'primary' : '', off: g.blocked })}
      ${boton('version', tr`Versión anterior`, { id: g.id, dibujo: 'recent', off: g.blocked || (g.versions.length < 2 ? tr`Solo tiene una versión` : '') })}</div></div>`;
    })
    .join('')}</div>`;
  cuerpo.onclick = (e) => {
    const b = e.target.closest('[data-ad]');
    if (!b) return;
    const g = list.find((x) => x.id === b.dataset.id);
    if (b.dataset.ad === 'ocultar') {
      const on = b.dataset.valor === '1';
      ventana(raiz, {
        titulo: on ? tr`Ocultar ${esc(g.title)}` : tr`Mostrar ${esc(g.title)}`,
        cuerpo: `<p>${on ? tr`Nadie podrá abrirlo y se cortan las partidas en curso. No se borra nada.` : tr`Volverá a la página principal.`}</p>${motivo()}`,
        aceptar: on ? tr`Ocultar` : tr`Mostrar`,
        estilo: on ? 'peligro' : 'primary',
        async alEnviar(datos) {
          await api('hideGame', { game: g.id, on, reason: datos.get('reason') });
          toast(on ? tr`Juego oculto` : tr`Juego visible`);
          await mostrar(ctx);
        },
      });
    }
    if (b.dataset.ad === 'version')
      ventana(raiz, {
        titulo: tr`Volver a otra versión de ${esc(g.title)}`,
        cuerpo: `<div class="ad-versiones">${g.versions
          .filter((v) => v.version !== g.version)
          .map((v, i) => `<label><input type="radio" name="version" value="${v.version}" ${i ? '' : 'checked'}><span><b>${tr`Versión ${v.version}`}</b><small>${fecha(v.stamp)}${v.notes ? ' · ' + esc(trApi(v.notes)) : ''}</small></span></label>`)
          .join('')}</div>${motivo()}`,
        aceptar: tr`Usar esta versión`,
        async alEnviar(datos) {
          await api('rollback', { game: g.id, version: Number(datos.get('version')), reason: datos.get('reason') });
          toast(tr`Versión cambiada`);
          await mostrar(ctx);
        },
      });
  };
}

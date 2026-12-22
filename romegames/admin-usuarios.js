import { tr, trApi } from './idioma.js?v=1';
import { esc, icon, chip, boton, nombre, cara, vacio, hace, fecha, ventana, motivo, Sanciones, Categorias, Gravedad, Niveles, quien } from './admin-comun.js?v=18';
import { sancionar, quitar } from './admin-sancionar.js?v=18';

let donde = 'personas',
  ultima = '';

export async function mostrar(ctx) {
  const { cuerpo, api, key } = ctx;
  cuerpo.innerHTML = `<div class="ad-doble ${key ? 'abierto' : ''}"><div class="ad-lista">
    <form class="ad-buscar"><span class="ad-donde" role="group" aria-label="${tr`Qué buscar`}"><button type="button" data-donde="personas">${tr`Personas`}</button><button type="button" data-donde="comunidades">${tr`Comunidades`}</button></span>
    <label>${icon('search')}<input type="search" name="q" maxlength="40" autocomplete="off" value="${esc(ultima)}"></label></form>
    <div data-lista></div></div><div class="ad-ficha"></div></div>`;
  const form = cuerpo.querySelector('form'),
    lista = cuerpo.querySelector('[data-lista]'),
    ficha = cuerpo.querySelector('.ad-ficha');
  let turno = 0,
    espera;

  async function buscar() {
    const este = ++turno;
    ultima = form.q.value.trim();
    cuerpo.querySelectorAll('[data-donde]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.donde === donde));
    form.q.placeholder = donde === 'personas' ? tr`Nombre o número de usuario` : tr`Nombre o número de comunidad`;
    form.q.setAttribute('aria-label', form.q.placeholder);
    try {
      const r = await api(donde === 'personas' ? 'people' : 'clubs', { query: ultima });
      if (este !== turno || !ctx.valid()) return;
      lista.innerHTML =
        (ultima ? '' : `<h2>${donde === 'personas' ? tr`Con sanción activa` : tr`Comunidades recientes`}</h2>`) +
        (r.list.map((x) => (donde === 'personas' ? fila(x, key) : comunidad(ctx, x))).join('') ||
          `<p class="ad-nota">${ultima ? tr`No se encontró nada con ese nombre.` : tr`No hay ninguna. Busca a alguien por su nombre.`}</p>`);
    } catch (e) {
      ctx.error(e);
    }
  }
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    buscar();
  });
  form.q.addEventListener('input', () => {
    clearTimeout(espera);
    espera = setTimeout(buscar, 300);
  });
  cuerpo.querySelectorAll('[data-donde]').forEach((b) =>
    b.addEventListener('click', () => {
      donde = b.dataset.donde;
      buscar();
    }),
  );
  lista.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ad=marcaClub]');
    if (b) marca(ctx, 'club', b.dataset.id, b.dataset.valor === '1', b.dataset.nombre, buscar);
  });
  await buscar();
  if (key) {
    ficha.innerHTML = `<div class="loading">${tr`Cargando…`}</div>`;
    await detalle(ctx, ficha, key, buscar);
  } else ficha.innerHTML = vacio('user', tr`Elige a alguien`, tr`Verás su perfil, sus juegos, las denuncias y su historial.`);
}

const estado = (s) => (s ? chip(Sanciones[s.kind], s.kind === 'ban' || s.kind === 'suspension' ? 'mal' : 'medio') : '');

const fila = (p, key) => `<a class="ad-fila" href="#admin/usuarios/${p.id}" ${p.id === key ? 'aria-current="true"' : ''}>${cara(p)}
  <span class="ad-fila-texto"><strong>${nombre(p)}</strong><small>${tr`N.º ${p.userId}${p.level ? ' · ' + Niveles[p.level] : ''}`}</small></span><span class="ad-fila-lado">${estado(p.sanction)}</span></a>`;

const comunidad = (ctx, c) => `<div class="ad-fila"><span class="ad-mini">${icon('group')}</span><span class="ad-fila-texto"><strong>${esc(c.name)}</strong><small>${tr`N.º ${c.clubId} · ${c.members} miembros`}</small></span>
  <span class="ad-fila-lado">${ctx.puede('insignias') ? boton('marcaClub', c.verified ? tr`Quitar verificación` : tr`Verificar`, { id: c.id, valor: c.verified ? '' : '1' }).replace('data-ad', `data-nombre="${esc(c.name)}" data-ad`) : c.verified ? chip(tr`Verificada`, 'bien') : ''}</span></div>`;

async function detalle(ctx, ficha, id, buscar) {
  const { api } = ctx;
  const p = await api('person', { id });
  if (!ctx.valid()) return;
  const no = trApi(p.blocked) || '';
  const vigentes = p.sanctions.filter((s) => s.active);
  ficha.innerHTML = `<a class="ad-volver" href="#admin/usuarios">${icon('back')}${tr`Volver a la búsqueda`}</a>
  <div class="ad-cabeza">${cara(p)}<div class="ad-quien-es"><h2>${nombre(p)}</h2><p>${tr`N.º ${p.userId}${p.displayName ? ' · ' + esc(p.displayName) : ''}${p.level ? ' ' + chip(Niveles[p.level], 'nivel' + p.level) : ''}`}</p>
    ${p.bio ? `<p class="ad-texto">${esc(p.bio)}</p>` : ''}</div><a class="btn" href="#perfil/${p.userId}">${tr`Ver perfil`}</a></div>
  ${vigentes.map((s) => `<div class="ad-turno otro">${icon(s.kind === 'chat' ? 'message' : 'ban')}<span><b>${Sanciones[s.kind]}</b> ${s.until ? tr`hasta el ${fecha(s.until)}` : tr`para siempre`}<small>${esc(trApi(s.reason))}</small></span>${boton('quitar', tr`Quitar`, { id: s.id, off: trApi(s.locked) || no })}</div>`).join('')}
  ${no ? `<p class="ad-nota">${esc(no)}</p>` : ''}
  <div class="ad-medidas-fila">${boton('sancionar', tr`Advertir`, { valor: 'aviso', dibujo: 'warn', off: no })}${boton('sancionar', tr`Suspender chat`, { valor: 'chat', dibujo: 'message', off: no })}
    ${boton('sancionar', tr`Suspender cuenta`, { valor: 'suspension', dibujo: 'lock', off: no })}${ctx.puede('banear') ? boton('sancionar', tr`Banear`, { valor: 'ban', dibujo: 'ban', estilo: 'peligro', off: no }) : ''}</div>
  ${
    ctx.puede('insignias')
      ? `<div class="ad-bloque ad-entre"><div><h3>${tr`Verificación azul`}</h3><small>${tr`Publica juegos sin revisión y puede tener 100 amigos.`}</small></div>${boton('marca', p.verified ? tr`Quitar` : tr`Dar verificación`, { valor: p.verified ? '' : '1', off: no })}</div>`
      : ''
  }
  <div class="ad-bloque"><h3>${tr`Juegos`}</h3>${p.games.map((g) => `<div class="ad-linea"><span class="ad-mini">${g.icon ? `<img src="${esc(g.icon)}" alt="">` : icon('game')}</span><span>${esc(g.title)}<small>${esc(trApi(g.note))}</small></span></div>`).join('') || `<p class="ad-nota">${tr`No ha enviado juegos.`}</p>`}</div>
  <div class="ad-bloque"><h3>${tr`Avisos de la IA`}</h3>${p.alerts.map((a) => `<div class="ad-linea">${chip(Gravedad[a.severity], 'grave' + a.severity)}<span>${esc(Categorias[a.category] || a.category)}<small>${esc(trApi(a.why))} · ${hace(a.stamp)}${a.status === 'fallo' ? tr` · Falló` : a.status === 'acerto' ? tr` · Acertó` : ''}</small></span></div>`).join('') || `<p class="ad-nota">${tr`Ninguno.`}</p>`}</div>
  <div class="ad-bloque"><h3>${tr`Denuncias recibidas`}</h3>${p.reports.map((r) => `<div class="ad-linea">${chip(trApi(r.status))}<span>${esc(r.reason)}<small>${hace(r.stamp)}</small></span></div>`).join('') || `<p class="ad-nota">${tr`Ninguna.`}</p>`}</div>
  <div class="ad-bloque"><h3>${tr`Historial de sanciones`}</h3>${
    p.sanctions
      .map(
        (s) => `<div class="ad-linea">${chip(Sanciones[s.kind], s.active ? 'mal' : '')}<span>${esc(trApi(s.reason))}<small>${quien(s.by)} · ${fecha(s.stamp)}${s.kind === 'aviso' ? '' : s.lifted ? tr` · quitada por ${quien(s.liftedBy)}: ${esc(trApi(s.liftReason))}` : s.until ? (s.active ? tr` · hasta el ` : tr` · terminó el `) + fecha(s.until) : ''}${s.appeal ? tr` · apelación ${esc(trApi(s.appeal))}` : ''}</small></span></div>`,
      )
      .join('') || `<p class="ad-nota">${tr`Sin sanciones.`}</p>`
  }</div>`;
  const otraVez = () => Promise.all([detalle(ctx, ficha, id, buscar), buscar?.()]);
  ficha.onclick = (e) => {
    const b = e.target.closest('[data-ad]');
    if (!b) return;
    if (b.dataset.ad === 'sancionar') sancionar(ctx, p, { tipo: b.dataset.valor, alTerminar: otraVez });
    if (b.dataset.ad === 'quitar') quitar(ctx, b.dataset.id, otraVez);
    if (b.dataset.ad === 'marca') marca(ctx, 'person', id, b.dataset.valor === '1', '@' + p.handle, otraVez);
  };
}

function marca(ctx, kind, id, on, quien, alTerminar) {
  ventana(ctx.raiz, {
    titulo: on ? tr`Dar la verificación` : tr`Quitar la verificación`,
    cuerpo: `<p>${on ? tr`${esc(quien)} tendrá la insignia azul.` : tr`${esc(quien)} perderá la insignia azul.`}</p>${motivo(tr`Motivo`, tr`Solo lo ve el equipo, en el registro.`)}`,
    aceptar: on ? tr`Verificar` : tr`Quitar`,
    estilo: on ? 'primary' : 'peligro',
    async alEnviar(datos) {
      await ctx.api('mark', { kind, id, on, reason: datos.get('reason') });
      ctx.toast(on ? tr`Verificación dada` : tr`Verificación quitada`);
      await alTerminar();
    },
  });
}

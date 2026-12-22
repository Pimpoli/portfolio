import { esc, icon, chip, boton, nombre, cara, vacio, dato, hace, fecha, ventana, motivo, frases, ponerFrases } from './admin-comun.js?v=15';
import { probar } from './admin-prueba.js?v=15';

const Estados = {
  pendiente: ['Espera revisión', 'alto'],
  aceptada: ['Publicado', 'bien'],
  cambios: ['Cambios pedidos', 'medio'],
  rechazada: ['Rechazado', 'mal'],
  sustituida: ['Sustituido por otro envío', ''],
};

const Textos = {
  cambios: ['El juego no llega a abrir.', 'Va por debajo de 30 FPS.', 'La portada no enseña el juego.', 'Falta explicar los controles.', 'Falta la licencia de los recursos.'],
  rechazada: ['Copia el trabajo de otra persona.', 'Contiene contenido no apto para menores.', 'Pide datos personales a los jugadores.', 'No es un juego terminado.'],
};

const peso = (n) => (n / 1048576).toFixed(1) + ' MB';

export async function mostrar(ctx) {
  const { cuerpo, api, key } = ctx;
  const { list } = await api('queue');
  if (!ctx.valid()) return;
  if (!list.length && !key) {
    cuerpo.innerHTML = vacio('check', 'No hay juegos por revisar', 'Cuando alguien envíe un juego o una actualización, aparecerá aquí.');
    return;
  }
  cuerpo.innerHTML = `<div class="ad-doble ${key ? 'abierto' : ''}"><div class="ad-lista"><h2>Por revisar <small>${list.length}</small></h2>
    ${list.map((s) => fila(s, key, ctx.yo)).join('') || '<p class="ad-nota">No queda nada en la cola.</p>'}</div>
    <div class="ad-ficha"></div></div>`;
  const ficha = cuerpo.querySelector('.ad-ficha');
  const id = key || (matchMedia('(min-width: 1000px)').matches ? list[0].id : '');
  if (!id) return;
  ficha.innerHTML = '<div class="loading">Cargando…</div>';
  await detalle(ctx, ficha, id);
}

const fila = (s, key, yo) => `<a class="ad-fila" href="#admin/revision/${s.id}" ${s.id === key ? 'aria-current="true"' : ''}>
  <span class="ad-mini">${s.icon ? `<img src="${esc(s.icon)}" alt="">` : icon('game')}</span>
  <span class="ad-fila-texto"><strong>${esc(s.title)}</strong><small>@${esc(s.author.handle)} · ${hace(s.stamp)}</small></span>
  <span class="ad-fila-lado">${chip(s.kind === 'actualizacion' ? 'Actualización' : 'Nuevo', s.kind === 'actualizacion' ? '' : 'nuevo')}
  ${s.claim ? `<small class="ad-quien">${icon('eye')}${s.claim.id === yo.id ? 'Tú' : '@' + esc(s.claim.handle)}</small>` : ''}</span></a>`;

async function detalle(ctx, ficha, id) {
  const { api, yo, toast } = ctx;
  const s = await api('submission', { id });
  if (!ctx.valid()) return;
  const mio = s.claim?.id === yo.id,
    otro = s.claim && !mio,
    propio = s.own,
    abierto = s.status === 'pendiente';
  const [estado, tono] = Estados[s.status] || [s.status, ''];
  ficha.innerHTML = `<a class="ad-volver" href="#admin/revision">${icon('back')}Volver a la cola</a>
  <div class="ad-juego"><div class="ad-portadas">${
    s.covers.length
      ? s.covers.map((c, i) => `<img src="${esc(c)}" alt="Portada ${i + 1} de ${esc(s.title)}" ${i ? 'loading="lazy"' : ''}>`).join('')
      : `<div class="ad-sin">${icon('game')}<span>Sin portada</span></div>`
  }${s.video ? `<video src="${esc(s.video)}" controls preload="metadata"></video>` : ''}</div>
    <div class="ad-juego-datos"><span class="ad-mini grande">${s.icon ? `<img src="${esc(s.icon)}" alt="Icono">` : icon('game')}</span>
      <div><h2>${esc(s.title)}</h2><p>${chip(estado, tono)} ${chip(s.kind === 'actualizacion' ? 'Actualización' : 'Juego nuevo')}</p>
      <a class="ad-autor" ${ctx.puede('moderar') ? `href="#admin/usuarios/${s.author.id}"` : ''}>${cara(s.author)}<span>${nombre(s.author)}<small>${fecha(s.stamp)}${s.group ? ' · ' + esc(s.group) : ''}</small></span></a></div></div></div>
  ${
    abierto
      ? `<div class="ad-turno ${mio ? 'mio' : otro ? 'otro' : ''}">${icon('eye')}<span>${
          propio
            ? 'Este juego es tuyo. Tiene que revisarlo otra persona.'
            : mio
              ? 'Lo estás revisando tú. Nadie más puede decidir mientras tanto.'
              : otro
                ? `Lo está revisando @${esc(s.claim.handle)} desde ${hace(s.claim.stamp)}.`
                : 'Nadie lo está revisando.'
        }</span>${propio ? '' : mio ? boton('soltar', 'Dejarlo', { id }) : otro ? '' : boton('tomar', 'Revisarlo yo', { id, estilo: 'primary' })}</div>`
      : ''
  }
  ${s.notes ? `<div class="ad-bloque"><h3>Qué cambió</h3><p class="ad-texto">${esc(s.notes)}</p></div>` : ''}
  <div class="ad-bloque"><h3>Descripción</h3><p class="ad-texto">${esc(s.description)}</p>
    <dl class="ad-datos">${dato('Licencia', esc(s.license))}${dato('Tamaño', peso(s.bytes))}${dato('Huella del paquete', `<code title="${esc(s.sha)}">${esc(s.sha.slice(0, 16))}…</code>`)}</dl></div>
  <div class="ad-bloque"><h3>Comprobaciones automáticas</h3><ul class="ad-pruebas">${s.checks
    .map((c) => `<li class="${c.ok === true ? 'bien' : c.ok === false ? 'mal' : 'medio'}">${icon(c.ok === true ? 'check' : c.ok === false ? 'close' : 'warn')}<span>${esc(c.text)}</span></li>`)
    .join('')}</ul></div>
  <div class="ad-bloque" data-prueba><div class="ad-entre"><h3>Pruebas de esta versión</h3>${abierto && !propio ? boton('jugar', 'Jugar en privado', { id, dibujo: 'play', estilo: mio ? 'primary' : '', off: otro ? 'Lo está revisando otra persona' : '' }) : ''}</div>
    <div data-marco></div><div class="ad-corridas">${corridas(s.tests)}</div></div>
  ${s.history.length ? `<div class="ad-bloque"><h3>Decisiones anteriores</h3>${s.history.map((h) => `<div class="ad-linea">${chip((Estados[h.action] || [h.action])[0], (Estados[h.action] || [])[1])}<span>${esc(h.reason || 'Sin comentario')}<small>@${esc(h.by)} · ${fecha(h.stamp)}</small></span></div>`).join('')}</div>` : ''}
  ${
    abierto && mio && !propio
      ? `<div class="ad-decidir"><span>${s.played ? 'Se aprobará el paquete ' + esc(s.sha.slice(0, 8)) + '.' : 'Juega la versión para poder aprobarla.'}</span>
    ${boton('decidir', 'Rechazar', { id, valor: 'rechazada', estilo: 'peligro' })}
    ${boton('decidir', 'Pedir cambios', { id, valor: 'cambios' })}
    ${boton('decidir', 'Aprobar', { id, valor: 'aceptada', estilo: 'primary', dibujo: 'check', off: s.played ? '' : 'Juega esta versión antes de aprobarla' })}</div>`
      : ''
  }`;

  const otraVez = async () => {
    await detalle(ctx, ficha, id);
    ctx.recontar();
  };
  let cerrar;
  ficha.onclick = (e) => {
    const b = e.target.closest('[data-ad]');
    if (!b) return;
    const accion = b.dataset.ad;
    if (accion === 'tomar') ctx.hacer(b, async () => { await api('claim', { id }); await otraVez(); });
    if (accion === 'soltar') ctx.hacer(b, async () => { await api('release', { id }); await otraVez(); });
    if (accion === 'jugar')
      ctx.hacer(b, async () => {
        cerrar?.();
        if (!mio) await api('claim', { id });
        const permiso = await api('play', { id, sha: s.sha });
        cerrar = probar(ficha.querySelector('[data-marco]'), {
          juego: s,
          permiso,
          async guardar(datos) {
            await api('perf', { id, sha: s.sha, ...datos });
            toast('Prueba guardada');
            await otraVez();
          },
          error: ctx.error,
          salir: otraVez,
        });
      });
    if (accion === 'decidir') decidir(ctx, s, b.dataset.valor);
  };
}

function corridas(lista) {
  if (!lista.length) return '<p class="ad-nota">Todavía no la ha jugado nadie del equipo.</p>';
  return `<div class="ad-tabla"><table><thead><tr><th>Dispositivo</th><th>API</th><th>FPS</th><th>Bajos</th><th>Tirones</th><th>Carga</th><th>Memoria</th><th>Errores</th></tr></thead><tbody>${lista
    .map(
      (t) => `<tr><td>${esc(t.device)}<small>@${esc(t.by)} · ${hace(t.stamp)}</small></td><td>${t.api === 'webgpu' ? 'WebGPU' : t.api === 'webgl2' ? 'WebGL 2' : '—'}</td>
    <td class="${t.fps >= 50 ? 'bien' : t.fps >= 30 ? 'medio' : 'mal'}">${t.fps ?? '—'}</td><td>${t.low ?? '—'}</td><td>${t.stutters ?? '—'}</td>
    <td>${t.load ? (t.load / 1000).toFixed(1) + ' s' : '—'}</td><td>${t.memory ? t.memory + ' MB' : '—'}</td><td class="${t.errors ? 'mal' : ''}">${t.errors ?? 0}</td></tr>`,
    )
    .join('')}</tbody></table></div>`;
}

function decidir(ctx, s, accion) {
  const { raiz, api, toast } = ctx;
  if (accion === 'aceptada')
    return ventana(raiz, {
      titulo: `Aprobar ${esc(s.title)}`,
      cuerpo: `<p>Saldrá en la página principal al momento. Se publica exactamente el paquete <code>${esc(s.sha.slice(0, 16))}</code>, el que acabas de revisar.</p>`,
      aceptar: 'Aprobar y publicar',
      async alEnviar() {
        await api('decide', { id: s.id, sha: s.sha, action: accion, reason: '' });
        toast(`${s.title} ya está publicado`);
        ctx.volver();
      },
    });
  ventana(raiz, {
    titulo: accion === 'cambios' ? 'Pedir cambios' : `Rechazar ${esc(s.title)}`,
    cuerpo: `<p>${accion === 'cambios' ? 'El autor verá este texto y podrá enviar otra versión.' : 'El autor verá este texto. El juego no se publicará.'}</p>${frases(Textos[accion])}${motivo('Motivo para el autor')}`,
    aceptar: accion === 'cambios' ? 'Enviar' : 'Rechazar',
    estilo: accion === 'cambios' ? 'primary' : 'peligro',
    alAbrir: ponerFrases,
    async alEnviar(datos) {
      await api('decide', { id: s.id, sha: s.sha, action: accion, reason: datos.get('reason') });
      toast(accion === 'cambios' ? 'Se avisó al autor' : 'Juego rechazado');
      ctx.volver();
    },
  });
}

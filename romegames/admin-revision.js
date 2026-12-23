import { tr, trApi } from './idioma.js?v=1';
import { esc, icon, chip, boton, nombre, cara, vacio, dato, hace, fecha, ventana, motivo, frases, ponerFrases } from './admin-comun.js?v=20';
import { probar } from './admin-prueba.js?v=20';

const Estados = {
  pendiente: [tr`Espera revisión`, 'alto'],
  aceptada: [tr`Publicado@@juego`, 'bien'],
  cambios: [tr`Cambios pedidos`, 'medio'],
  rechazada: [tr`Rechazado`, 'mal'],
  sustituida: [tr`Sustituido por otro envío`, ''],
};

const Textos = {
  cambios: [tr`El juego no llega a abrir.`, tr`Va por debajo de 30 FPS.`, tr`La portada no enseña el juego.`, tr`Falta explicar los controles.`, tr`Falta la licencia de los recursos.`],
  rechazada: [tr`Copia el trabajo de otra persona.`, tr`Contiene contenido no apto para menores.`, tr`Pide datos personales a los jugadores.`, tr`No es un juego terminado.`],
};

const peso = (n) => (n / 1048576).toFixed(1) + ' MB';

export async function mostrar(ctx) {
  const { cuerpo, api, key } = ctx;
  const { list } = await api('queue');
  if (!ctx.valid()) return;
  if (!list.length && !key) {
    cuerpo.innerHTML = vacio('check', tr`No hay juegos por revisar`, tr`Cuando alguien envíe un juego o una actualización, aparecerá aquí.`);
    return;
  }
  cuerpo.innerHTML = `<div class="ad-doble ${key ? 'abierto' : ''}"><div class="ad-lista"><h2>${tr`Por revisar`} <small>${list.length}</small></h2>
    ${list.map((s) => fila(s, key, ctx.yo)).join('') || `<p class="ad-nota">${tr`No queda nada en la cola.`}</p>`}</div>
    <div class="ad-ficha"></div></div>`;
  const ficha = cuerpo.querySelector('.ad-ficha');
  const id = key || (matchMedia('(min-width: 1000px)').matches ? list[0].id : '');
  if (!id) return;
  ficha.innerHTML = `<div class="loading">${tr`Cargando…`}</div>`;
  await detalle(ctx, ficha, id);
}

const fila = (s, key, yo) => `<a class="ad-fila" href="#admin/revision/${s.id}" ${s.id === key ? 'aria-current="true"' : ''}>
  <span class="ad-mini">${s.icon ? `<img src="${esc(s.icon)}" alt="">` : icon('game')}</span>
  <span class="ad-fila-texto"><strong>${esc(s.title)}</strong><small>@${esc(s.author.handle)} · ${hace(s.stamp)}</small></span>
  <span class="ad-fila-lado">${chip(s.kind === 'actualizacion' ? tr`Actualización` : tr`Nuevo`, s.kind === 'actualizacion' ? '' : 'nuevo')}
  ${s.claim ? `<small class="ad-quien">${icon('eye')}${s.claim.id === yo.id ? tr`Tú` : '@' + esc(s.claim.handle)}</small>` : ''}</span></a>`;

async function detalle(ctx, ficha, id) {
  const { api, yo, toast } = ctx;
  const s = await api('submission', { id });
  if (!ctx.valid()) return;
  const mio = s.claim?.id === yo.id,
    otro = s.claim && !mio,
    propio = s.own,
    abierto = s.status === 'pendiente';
  const [estado, tono] = Estados[s.status] || [s.status, ''];
  ficha.innerHTML = `<a class="ad-volver" href="#admin/revision">${icon('back')}${tr`Volver a la cola`}</a>
  <div class="ad-juego"><div class="ad-portadas">${
    s.covers.length
      ? s.covers.map((c, i) => `<img src="${esc(c)}" alt="${tr`Portada ${i + 1} de ${esc(s.title)}`}" ${i ? 'loading="lazy"' : ''}>`).join('')
      : `<div class="ad-sin">${icon('game')}<span>${tr`Sin portada`}</span></div>`
  }${s.video ? `<video src="${esc(s.video)}" controls preload="metadata"></video>` : ''}</div>
    <div class="ad-juego-datos"><span class="ad-mini grande">${s.icon ? `<img src="${esc(s.icon)}" alt="${tr`Icono`}">` : icon('game')}</span>
      <div><h2>${esc(s.title)}</h2><p>${chip(estado, tono)} ${chip(s.kind === 'actualizacion' ? tr`Actualización` : tr`Juego nuevo`)}</p>
      <a class="ad-autor" ${ctx.puede('moderar') ? `href="#admin/usuarios/${s.author.id}"` : ''}>${cara(s.author)}<span>${nombre(s.author)}<small>${fecha(s.stamp)}${s.group ? ' · ' + esc(s.group) : ''}</small></span></a></div></div></div>
  ${
    abierto
      ? `<div class="ad-turno ${mio ? 'mio' : otro ? 'otro' : ''}">${icon('eye')}<span>${
          propio
            ? tr`Este juego es tuyo. Tiene que revisarlo otra persona.`
            : mio
              ? tr`Lo estás revisando tú. Nadie más puede decidir mientras tanto.`
              : otro
                ? tr`Lo está revisando @${esc(s.claim.handle)} desde ${hace(s.claim.stamp)}.`
                : tr`Nadie lo está revisando.`
        }</span>${propio ? '' : mio ? boton('soltar', tr`Dejarlo`, { id }) : otro ? '' : boton('tomar', tr`Revisarlo yo`, { id, estilo: 'primary' })}</div>`
      : ''
  }
  ${s.notes ? `<div class="ad-bloque"><h3>${tr`Qué cambió`}</h3><p class="ad-texto">${esc(s.notes.split(/ (?=La descripción\.|La licencia: antes |El juego: era la versión )/).map(trApi).join(' '))}</p></div>` : ''}
  <div class="ad-bloque"><h3>${tr`Descripción`}</h3><p class="ad-texto">${esc(s.description)}</p>
    <dl class="ad-datos">${dato(tr`Licencia`, esc(trApi(s.license)))}${dato(tr`Tamaño`, peso(s.bytes))}${dato(tr`Huella del paquete`, `<code title="${esc(s.sha)}">${esc(s.sha.slice(0, 16))}…</code>`)}</dl></div>
  <div class="ad-bloque"><h3>${tr`Comprobaciones automáticas`}</h3><ul class="ad-pruebas">${s.checks
    .map((c) => `<li class="${c.ok === true ? 'bien' : c.ok === false ? 'mal' : 'medio'}">${icon(c.ok === true ? 'check' : c.ok === false ? 'close' : 'warn')}<span>${esc(trApi(c.text))}</span></li>`)
    .join('')}</ul></div>
  <div class="ad-bloque" data-prueba><div class="ad-entre"><h3>${tr`Pruebas de esta versión`}</h3>${abierto && !propio ? boton('jugar', tr`Jugar en privado`, { id, dibujo: 'play', estilo: mio ? 'primary' : '', off: otro ? tr`Lo está revisando otra persona` : '' }) : ''}</div>
    <div data-marco></div><div class="ad-corridas">${corridas(s.tests)}</div></div>
  ${s.history.length ? `<div class="ad-bloque"><h3>${tr`Decisiones anteriores`}</h3>${s.history.map((h) => `<div class="ad-linea">${chip((Estados[h.action] || [h.action])[0], (Estados[h.action] || [])[1])}<span>${esc(h.reason || tr`Sin comentario`)}<small>@${esc(h.by)} · ${fecha(h.stamp)}</small></span></div>`).join('')}</div>` : ''}
  ${
    abierto && mio && !propio
      ? `<div class="ad-decidir"><span>${s.played ? tr`Se aprobará el paquete ${esc(s.sha.slice(0, 8))}.` : tr`Juega la versión para poder aprobarla.`}</span>
    ${boton('decidir', tr`Rechazar@@juego`, { id, valor: 'rechazada', estilo: 'peligro' })}
    ${boton('decidir', tr`Pedir cambios`, { id, valor: 'cambios' })}
    ${boton('decidir', tr`Aprobar`, { id, valor: 'aceptada', estilo: 'primary', dibujo: 'check', off: s.played ? '' : tr`Juega esta versión antes de aprobarla` })}</div>`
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
            toast(tr`Prueba guardada`);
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
  if (!lista.length) return `<p class="ad-nota">${tr`Todavía no la ha jugado nadie del equipo.`}</p>`;
  return `<div class="ad-tabla"><table><thead><tr><th>${tr`Dispositivo`}</th><th>${tr`API`}</th><th>FPS</th><th>${tr`Bajos@@fps`}</th><th>${tr`Tirones`}</th><th>${tr`Carga`}</th><th>${tr`Memoria`}</th><th>${tr`Errores`}</th></tr></thead><tbody>${lista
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
      titulo: tr`Aprobar ${esc(s.title)}`,
      cuerpo: `<p>${tr`Saldrá en la página principal al momento. Se publica exactamente el paquete <code>${esc(s.sha.slice(0, 16))}</code>, el que acabas de revisar.`}</p>`,
      aceptar: tr`Aprobar y publicar`,
      async alEnviar() {
        await api('decide', { id: s.id, sha: s.sha, action: accion, reason: '' });
        toast(tr`${s.title} ya está publicado`);
        ctx.volver();
      },
    });
  ventana(raiz, {
    titulo: accion === 'cambios' ? tr`Pedir cambios` : tr`Rechazar ${esc(s.title)}`,
    cuerpo: `<p>${accion === 'cambios' ? tr`El autor verá este texto y podrá enviar otra versión.` : tr`El autor verá este texto. El juego no se publicará.`}</p>${frases(Textos[accion])}${motivo(tr`Motivo para el autor`)}`,
    aceptar: accion === 'cambios' ? tr`Enviar` : tr`Rechazar@@juego`,
    estilo: accion === 'cambios' ? 'primary' : 'peligro',
    alAbrir: ponerFrases,
    async alEnviar(datos) {
      await api('decide', { id: s.id, sha: s.sha, action: accion, reason: datos.get('reason') });
      toast(accion === 'cambios' ? tr`Se avisó al autor` : tr`Juego rechazado`);
      ctx.volver();
    },
  });
}

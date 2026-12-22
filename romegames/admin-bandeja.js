import { tr, trApi } from './idioma.js?v=1';
import { esc, icon, chip, boton, nombre, cara, vacio, hace, fecha, ventana, motivo, Categorias, Gravedad, Lugares, Sanciones, plazo, quien } from './admin-comun.js?v=19';
import { sancionar } from './admin-sancionar.js?v=19';

const Tipos = { ia: tr`Avisos de la IA`, denuncia: tr`Denuncias`, apelacion: tr`Apelaciones` };
const Objeto = { message: tr`Mensaje privado`, post: tr`Publicación`, person: tr`Persona`, club: tr`Comunidad`, game: tr`Juego` };
let filtro = '';

export async function mostrar(ctx) {
  const { cuerpo, api, key } = ctx;
  const { list, ia } = await api('inbox');
  if (!ctx.valid()) return;
  const cuantos = (t) => list.filter((x) => x.type === t).length;

  function pintar() {
    const visibles = list.filter((x) => !filtro || x.type === filtro);
    cuerpo.innerHTML = `<div class="ad-doble ${key ? 'abierto' : ''}"><div class="ad-lista">
      <div class="ad-filtros" role="group" aria-label="${tr`Filtrar`}">${[['', tr`Todo`, list.length], ...Object.entries(Tipos).map(([k, t]) => [k, t, cuantos(k)])]
        .map(([k, t, n]) => `<button type="button" data-filtro="${k}" aria-pressed="${filtro === k}">${t} <b>${n}</b></button>`)
        .join('')}</div>
      ${visibles.map((x) => fila(x, key)).join('') || `<p class="ad-nota">${tr`No hay nada pendiente aquí.`}</p>`}
      <p class="ad-ia">${icon('spark')}<span>${estadoIA(ia)}</span></p></div><div class="ad-ficha"></div></div>`;
    cuerpo.querySelectorAll('[data-filtro]').forEach((b) =>
      b.addEventListener('click', () => {
        filtro = b.dataset.filtro;
        pintar();
        abrir();
      }),
    );
  }
  async function abrir() {
    const ficha = cuerpo.querySelector('.ad-ficha');
    const visibles = list.filter((x) => !filtro || x.type === filtro);
    const id = key || (matchMedia('(min-width: 1000px)').matches ? visibles[0]?.id : '');
    if (!id) {
      if (!visibles.length) ficha.innerHTML = vacio('check', tr`Bandeja al día`, tr`Aquí llegan las denuncias, las apelaciones y los avisos de la IA.`);
      return;
    }
    ficha.innerHTML = `<div class="loading">${tr`Cargando…`}</div>`;
    await detalle(ctx, ficha, id);
  }
  pintar();
  await abrir();
}

function estadoIA(ia) {
  if (!ia?.on) return tr`La IA está apagada. El chat y la censura funcionan igual.`;
  const total = ia.right + ia.wrong;
  return `${ia.simulated ? tr`IA simulada` : tr`IA encendida`}. ${total ? tr`Acertó ${Math.round((100 * ia.right) / total)} % de ${total} avisos revisados.` : tr`Todavía sin avisos revisados.`} ${ia.acts?.on ? tr`Puede quitar el chat y, en lo muy grave, la cuenta hasta 24 horas.` : tr`Solo avisa: decide siempre una persona.`}`;
}

function fila(x, key) {
  const lado =
    x.type === 'ia'
      ? `${chip(Gravedad[x.severity], 'grave' + x.severity)}<small>${x.count > 1 ? tr`${x.count} avisos` : ''}</small>`
      : x.type === 'apelacion'
        ? chip(tr`Apelación`, 'nuevo')
        : chip(Objeto[x.kind] || tr`Denuncia`, '');
  const texto = x.type === 'ia' ? x.categories.map((c) => Categorias[c] || c).join(', ') : x.type === 'apelacion' ? Sanciones[x.kind] : x.reason;
  return `<a class="ad-fila" href="#admin/bandeja/${x.id}" ${x.id === key ? 'aria-current="true"' : ''}>${cara(x.person)}
    <span class="ad-fila-texto"><strong>${x.person?.handle ? '@' + esc(x.person.handle) : esc(trApi(x.name) || tr`Contenido`)}</strong><small>${esc(texto)} · ${hace(x.stamp)}</small></span>
    <span class="ad-fila-lado">${lado}</span></a>`;
}

const Hizo = {
  aviso: tr`Le puso una advertencia`,
  chat: tr`Le quitó el chat`,
  cuenta: tr`Le quitó el chat y suspendió la cuenta 24 horas`,
  ayuda: tr`Le ofreció ayuda, sin castigo`,
};

// Que decidio la IA potente con este aviso
function medida(a) {
  if (!a.review) return '';
  if (a.review === 'espera') return `<p class="ad-nota">${icon('clock')}${tr`La IA lo está revisando.`}</p>`;
  const titulo = Hizo[a.action] || (a.review === 'fallo' ? tr`No pudo revisarlo: decide tú` : tr`Lo revisó y no hizo nada`);
  return `<div class="ad-turno otro">${icon('shield')}<span><b>${titulo}</b>${a.action && a.action !== 'ayuda' && !a.active ? tr` · ya se quitó` : ''}<small>${esc(a.verdict)}</small></span></div>`;
}

const persona = (ctx, p) =>
  p ? `<a class="ad-autor" href="#admin/usuarios/${p.id}">${cara(p)}<span>${nombre(p)}<small>${tr`Ver su historial`}</small></span></a>` : '';

async function detalle(ctx, ficha, id) {
  const { api, toast } = ctx;
  const x = await api('case', { id });
  if (!ctx.valid()) return;
  const volver = `<a class="ad-volver" href="#admin/bandeja">${icon('back')}${tr`Volver a la bandeja`}</a>`;
  if (x.type === 'ia')
    ficha.innerHTML = `${volver}<div class="ad-cabeza">${persona(ctx, x.person)}${x.person ? boton('sancionar', tr`Tomar medidas`, { dibujo: 'shield' }) : ''}</div>
      ${x.alerts
        .map(
          (a) => `<div class="ad-bloque ad-aviso" data-aviso="${a.id}"><div class="ad-entre"><h3>${esc(Categorias[a.category] || a.category)}</h3><span>${chip(Gravedad[a.severity], 'grave' + a.severity)} ${chip(Lugares[a.place] || a.place)}</span></div>
        <p>${esc(trApi(a.why))}</p>${medida(a)}<div data-fragmento>${boton('ver', tr`Ver el fragmento`, { id: a.id, dibujo: 'eye' })}</div>
        <div class="ad-entre"><small>${fecha(a.stamp)}</small><span class="ad-juicio">${boton('juzgar', tr`Falló`, { id: a.id, valor: 'fallo', dibujo: 'close' })}${boton('juzgar', tr`Acertó`, { id: a.id, valor: 'acerto', dibujo: 'check' })}</span></div></div>`,
        )
        .join('')}
      <p class="ad-nota">${tr`Ver un fragmento de un chat privado queda en el registro con tu nombre. Si marcas «Falló», se quita lo que la IA puso por ese aviso.`}</p>`;
  if (x.type === 'denuncia')
    ficha.innerHTML = `${volver}<div class="ad-cabeza">${persona(ctx, x.person) || `<h2>${esc(trApi(x.name))}</h2>`}${x.person ? boton('sancionar', tr`Tomar medidas`, { dibujo: 'shield' }) : ''}</div>
      <div class="ad-bloque"><div class="ad-entre"><h3>${tr`${Objeto[x.kind]} denunciado`}</h3><small>${fecha(x.stamp)}</small></div><p class="ad-texto">${esc(x.reason)}</p>
      ${x.link ? `<a class="btn" href="${esc(x.link)}">${icon('external')}${tr`Abrir ${Objeto[x.kind].toLowerCase()}`}</a>` : ''}
      <div data-fragmento>${x.fragment ? boton('ver', tr`Ver lo denunciado`, { id: x.id, dibujo: 'eye' }) : ''}</div>
      <small>${tr`La denuncia es de ${x.reporter?.handle ? '@' + esc(x.reporter.handle) : tr`una cuenta sin nombre`}.`}</small></div>
      <div class="ad-decidir"><span></span>${boton('cerrar', tr`Descartar`, { valor: 'descartado' })}
      ${x.canErase ? boton('cerrar', tr`Borrar el contenido`, { valor: 'retirado', estilo: 'peligro' }) : ''}${boton('cerrar', tr`Marcar atendida`, { valor: 'revisado', estilo: 'primary' })}</div>`;
  if (x.type === 'apelacion')
    ficha.innerHTML = `${volver}<div class="ad-cabeza">${persona(ctx, x.person)}</div>
      <div class="ad-bloque"><h3>${tr`Sanción`}</h3><p>${chip(Sanciones[x.sanction.kind], 'mal')} ${x.sanction.until ? tr`hasta el ${fecha(x.sanction.until)}` : x.sanction.kind === 'aviso' ? '' : tr`para siempre`}</p>
      <p class="ad-texto">${esc(trApi(x.sanction.reason))}</p><small>${tr`La puso ${quien(x.sanction.by)} · ${fecha(x.sanction.stamp)}`}</small></div>
      <div class="ad-bloque"><h3>${tr`Lo que dice`}</h3><p class="ad-texto">${esc(x.body)}</p></div>
      ${x.ai ? `<div class="ad-turno otro">${icon('shield')}<span><b>${tr`La IA ${{ quitar: tr`la quitaría`, mantener: tr`la mantendría`, duda: tr`no lo tiene claro` }[x.ai]}`}</b><small>${esc(x.aiWhy)}</small></span></div>` : ''}
      <div class="ad-decidir"><span>${x.blocked ? esc(x.blocked) : tr`Solo se puede apelar una vez.`}</span>${boton('apelar', tr`Mantener la sanción`, { valor: 'rechazada', off: x.blocked })}${boton('apelar', tr`Quitar la sanción`, { valor: 'aceptada', estilo: 'primary', off: x.blocked })}</div>`;

  const lista = async () => {
    ctx.recontar();
    if (ctx.key) location.hash = '#admin/bandeja';
    else await mostrar(ctx);
  };
  ficha.onclick = (e) => {
    const b = e.target.closest('[data-ad]');
    if (!b) return;
    const accion = b.dataset.ad;
    if (accion === 'ver')
      ctx.hacer(b, async () => {
        const f = await api('fragment', { id: b.dataset.id });
        b.closest('[data-fragmento]').innerHTML = conversacion(f);
      });
    if (accion === 'juzgar')
      ctx.hacer(b, async () => {
        await api('judge', { id: b.dataset.id, verdict: b.dataset.valor });
        toast(b.dataset.valor === 'acerto' ? tr`Anotado: acertó` : tr`Anotado: falló. Lo que puso ya no cuenta`);
        b.closest('[data-aviso]').remove();
        if (!ficha.querySelector('[data-aviso]')) await lista();
        else if (b.dataset.valor === 'fallo') await detalle(ctx, ficha, id);
      });
    if (accion === 'sancionar') sancionar(ctx, x.person, { origen: x.id, alTerminar: () => {} });
    if (accion === 'cerrar') {
      if (b.dataset.valor !== 'retirado')
        return ctx.hacer(b, async () => {
          await api('closeReport', { id: x.id, status: b.dataset.valor, reason: '' });
          toast(tr`Denuncia cerrada`);
          await lista();
        });
      ventana(ctx.raiz, {
        titulo: tr`Borrar el contenido`,
        cuerpo: `<p>${tr`Se borra para todos y no se puede recuperar.`}</p>${motivo()}`,
        aceptar: tr`Borrar`,
        estilo: 'peligro',
        async alEnviar(datos) {
          await api('closeReport', { id: x.id, status: 'retirado', reason: datos.get('reason') });
          toast(tr`Contenido borrado`);
          await lista();
        },
      });
    }
    if (accion === 'apelar')
      ventana(ctx.raiz, {
        titulo: b.dataset.valor === 'aceptada' ? tr`Quitar la sanción` : tr`Mantener la sanción`,
        cuerpo: `<p>${tr`La persona verá tu respuesta.`}</p>${motivo(tr`Respuesta`)}`,
        aceptar: tr`Enviar respuesta`,
        async alEnviar(datos) {
          await api('appeal', { id: x.id, decision: b.dataset.valor, reason: datos.get('reason') });
          toast(tr`Apelación respondida`);
          await lista();
        },
      });
  };
}

function conversacion(f) {
  return `<div class="ad-charla">${f.lines
    .map((l) => `<p class="${l.mark ? 'marcado' : ''}"><small>${l.who === 'A' ? tr`Esta persona` : l.who === 'B' ? tr`La otra persona` : esc(l.who)}</small>${esc(trApi(l.body))}</p>`)
    .join('')}</div>${/^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(f.shot || '') ? `<img class="ad-captura" src="${f.shot}" alt="${tr`Captura denunciada`}">` : ''}${f.partial ? `<small>${tr`Los mensajes de alrededor ya se borraron.`}</small>` : ''}`;
}

export { plazo };

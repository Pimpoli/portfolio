import { idioma, region, tr, trApi } from './idioma.js?v=1';
import { esc, icon, chip, boton, nombre, cara, fecha, ventana, motivo, Niveles, Permisos, quien as firma } from './admin-comun.js?v=22';

export const mostrar = (ctx) => (ctx.parte === 'registro' ? registro(ctx) : equipo(ctx));

async function equipo(ctx) {
  const { cuerpo, api, raiz, toast } = ctx;
  const t = await api('team');
  if (!ctx.valid()) return;
  const otraVez = async () => {
    await equipo(ctx);
  };
  cuerpo.innerHTML = `<div class="ad-equipo"><div class="ad-bloque"><div class="ad-entre"><h2>${tr`Trabajan en Romevox`}</h2>${boton('anadir', tr`Añadir a alguien`, { estilo: 'primary', dibujo: 'follow' })}</div>
    ${t.list
      .map(
        (p) => `<div class="ad-linea ad-trabajador">${cara(p)}<span>${nombre(p)}<small>${p.mfa ? tr`Verificación en dos pasos activa` : tr`Sin verificación en dos pasos: no puede entrar al panel`}${p.seen ? tr` · entró el ${fecha(p.seen)}` : ''}</small></span>
      ${p.level === 4 ? chip(tr`Dueño`, 'nivel4') : boton('nivel', p.level ? Niveles[p.level] : tr`Sin nivel`, { id: p.id, dibujo: 'settings' })}</div>`,
      )
      .join('')}</div>
    <div class="ad-bloque"><h2>${tr`Qué puede hacer cada nivel`}</h2><div class="ad-tabla"><table class="ad-niveles"><thead><tr><th>${tr`Permiso`}</th>${Niveles.slice(1).map((n) => `<th>${n}</th>`).join('')}</tr></thead><tbody>
    ${Object.entries(Permisos)
      .map(([k, texto]) => `<tr><td>${texto}</td>${[1, 2, 3, 4].map((n) => `<td>${t.levels[n].includes(k) ? `<span class="bien" aria-label="${tr`Sí`}">${icon('check')}</span>` : `<span aria-label="${tr`No`}">—</span>`}</td>`).join('')}</tr>`)
      .join('')}</tbody></table></div><small>${tr`Nadie puede sancionar ni cambiar a alguien de su nivel o superior, ni subirse a sí mismo.`}</small></div>
    <div class="ad-bloque"><div class="ad-entre"><h2>${tr`IA de seguridad`}</h2>${chip(t.ia.on ? (t.ia.simulated ? tr`Simulada` : tr`Encendida`) : tr`Apagada`, t.ia.on ? 'bien' : '')}</div>
      <p>${tr`Lee mensajes, nombres y textos en cualquier idioma y deja avisos en la bandeja.`}</p>
      <dl class="ad-datos"><div><dt>${tr`Lee todo`}</dt><dd>${esc(trApi(t.ia.name))}</dd></div><div><dt>${tr`Gasto de este mes`}</dt><dd>${tr`${t.ia.spent.toFixed(2)} de ${t.ia.limit.toFixed(2)} USD`}</dd></div><div><dt>${tr`Textos leídos este mes`}</dt><dd>${t.ia.read.toLocaleString(region)}</dd></div><div><dt>${tr`En espera`}</dt><dd>${t.ia.waiting}</dd></div></dl>
      ${t.ia.error ? `<p class="ad-nota">${icon('warn')}${esc(trApi(t.ia.error))}</p>` : ''}
      ${boton('ia', t.ia.on ? tr`Apagar la IA` : tr`Encender la IA`, { valor: t.ia.on ? '' : '1', off: t.ia.ready ? '' : tr`Falta elegir el motor en el servidor` })}</div>
    <div class="ad-bloque"><div class="ad-entre"><h2>${tr`Qué puede hacer sola`}</h2>${chip(t.ia.acts.on ? tr`Actúa` : tr`Solo avisa`, t.ia.acts.on ? 'bien' : '')}</div>
      <p>${tr`Una IA más potente confirma lo importante. Puede advertir, quitar el chat, avisar a la otra persona y, en lo muy grave, suspender la cuenta 24 horas como máximo. Nunca banea, borra ni toca a los trabajadores.`}</p>
      <dl class="ad-datos"><div><dt>${tr`Decide`}</dt><dd>${esc(trApi(t.ia.acts.name))}</dd></div><div><dt>${tr`Su gasto de este mes`}</dt><dd>${t.ia.acts.spent.toFixed(2)} ${tr`USD`}</dd></div><div><dt>${tr`Casos revisados este mes`}</dt><dd>${t.ia.acts.cases}</dd></div>
      <div><dt>${tr`Últimos 30 días`}</dt><dd>${tr`${t.ia.acts.warned} advertencias, ${t.ia.acts.chat} sin chat, ${t.ia.acts.account} cuentas, ${t.ia.acts.undone} deshechas`}</dd></div></dl>
      ${t.ia.acts.error ? `<p class="ad-nota">${icon('warn')}${esc(trApi(t.ia.acts.error))}</p>` : ''}
      ${boton('actua', t.ia.acts.on ? tr`Que solo avise` : tr`Dejar que actúe`, { valor: t.ia.acts.on ? '' : '1', off: !t.ia.acts.ready ? tr`Falta la IA potente en el servidor` : t.ia.on ? '' : tr`Primero enciende la IA` })}</div></div>`;
  cuerpo.onclick = (e) => {
    const b = e.target.closest('[data-ad]');
    if (!b) return;
    if (b.dataset.ad === 'ia')
      ctx.hacer(b, async () => {
        await api('setIA', { on: b.dataset.valor === '1' });
        await otraVez();
      });
    if (b.dataset.ad === 'actua')
      ctx.hacer(b, async () => {
        await api('setGuardia', { on: b.dataset.valor === '1' });
        await otraVez();
      });
    if (b.dataset.ad === 'nivel') {
      const p = t.list.find((x) => x.id === b.dataset.id);
      ponerNivel(p.id, '@' + p.handle, p.level);
    }
    if (b.dataset.ad === 'anadir')
      ventana(raiz, {
        titulo: tr`Añadir a alguien`,
        cuerpo: `<label class="ad-campo"><span>${tr`Nombre de usuario exacto`}</span><input name="handle" maxlength="25" required autocomplete="off" placeholder="${tr`@nombre`}"></label><p>${tr`Después elegirás su nivel.`}</p>`,
        aceptar: tr`Buscar`,
        async alEnviar(datos) {
          const quien = String(datos.get('handle')).trim().replace(/^@/, '').toLowerCase();
          const r = await api('people', { query: quien });
          const p = r.list.find((x) => x.handle?.toLowerCase() === quien);
          if (!p) throw Object.assign(new Error(), { texto: tr`No hay nadie con ese nombre.` });
          setTimeout(() => ponerNivel(p.id, '@' + p.handle, p.level || 0));
        },
      });
  };
  function ponerNivel(id, quien, actual) {
    ventana(raiz, {
      titulo: tr`Nivel de ${esc(quien)}`,
      cuerpo: `<div class="ad-tipos">${[
        [1, tr`Revisor`, tr`Revisa juegos.`],
        [2, tr`Moderador`, tr`Además atiende denuncias y suspende hasta 7 días.`],
        [3, tr`Admin`, tr`Además banea, oculta juegos y da la verificación.`],
        [0, tr`No trabaja en Romevox`, tr`Pierde el acceso y la marca del equipo.`],
      ]
        .map(([n, x, d]) => `<label><input type="radio" name="level" value="${n}" ${n === (actual || 1) ? 'checked' : ''}><span><b>${x}</b><small>${d}</small></span></label>`)
        .join('')}</div>${motivo(tr`Motivo`, tr`Queda en el registro.`)}`,
      aceptar: tr`Guardar`,
      async alEnviar(datos) {
        await api('setLevel', { id, level: Number(datos.get('level')), reason: datos.get('reason') });
        toast(tr`Nivel guardado`);
        await otraVez();
      },
    });
  }
}

const Acciones = {
  entrar: tr`Entró al panel`,
  nivel: tr`Cambió un nivel`,
  tomar: tr`Empezó una revisión`,
  soltar: tr`Dejó una revisión`,
  jugar: tr`Jugó una versión enviada`,
  aceptada: tr`Aprobó un juego`,
  cambios: tr`Pidió cambios`,
  rechazada: tr`Rechazó un juego`,
  aviso: tr`Advirtió`,
  chat: tr`Suspendió el chat`,
  suspension: tr`Suspendió la cuenta`,
  ban: tr`Baneó`,
  quitar: tr`Quitó una sanción`,
  apelacion: tr`Respondió una apelación`,
  fragmento: tr`Vio un fragmento privado`,
  denuncia: tr`Cerró una denuncia`,
  borrar: tr`Borró contenido`,
  juicio: tr`Calificó un aviso de la IA`,
  ocultar: tr`Ocultó un juego`,
  mostrar: tr`Volvió a mostrar un juego`,
  version: tr`Volvió a una versión anterior`,
  verificar: tr`Dio la verificación`,
  desverificar: tr`Quitó la verificación`,
  palabra: tr`Cambió la censura`,
  ia: tr`Cambió la IA`,
};

async function registro(ctx) {
  const { cuerpo, api } = ctx;
  cuerpo.innerHTML = `<div class="ad-bloque"><div class="ad-entre"><h2>${tr`Registro@@admin`}</h2><select id="ad-accion" aria-label="${tr`Filtrar por acción`}"><option value="">${tr`Todas las acciones`}</option>${Object.entries(Acciones).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></div>
    <p class="ad-nota">${tr`Aquí queda todo lo que hace cada trabajador. Nadie puede cambiarlo ni borrarlo desde el panel.`}</p><div class="ad-registro"></div>${boton('mas', tr`Ver anteriores`)}</div>`;
  const caja = cuerpo.querySelector('.ad-registro'),
    mas = cuerpo.querySelector('[data-ad=mas]'),
    accion = cuerpo.querySelector('#ad-accion');
  let antes = 0;
  async function traer(limpio) {
    if (limpio) antes = 0;
    const r = await api('log', { before: antes, action: accion.value });
    if (!ctx.valid()) return;
    if (limpio) caja.innerHTML = '';
    caja.insertAdjacentHTML(
      'beforeend',
      r.list
        .map((x) => `<div class="ad-linea"><time>${fecha(x.stamp)}</time><span><b>${firma(x.handle)}</b> ${chip(Niveles[x.level] || tr`Automático`, 'nivel' + x.level)}<br>${esc(Acciones[x.action] || x.action)}${x.name ? ` · <b>${esc(trApi(x.name))}</b>` : ''}${x.detail ? `<small>${esc(trApi(x.detail))}</small>` : ''}</span></div>`)
        .join('') || (limpio ? `<p class="ad-nota">${tr`Nada por aquí.`}</p>` : ''),
    );
    antes = r.list.at(-1)?.id || 0;
    mas.hidden = !r.more;
  }
  accion.addEventListener('change', () => traer(true).catch(ctx.error));
  mas.addEventListener('click', () => ctx.hacer(mas, () => traer()));
  await traer(true);
}

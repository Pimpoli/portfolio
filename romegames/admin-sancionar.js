import { esc, icon, ventana, motivo, frases, ponerFrases, plazo, fallo } from './admin-comun.js?v=11';

const Tipos = [
  ['aviso', 'Advertir', 'Ve el motivo la próxima vez que entre. No pierde nada.', 'warn'],
  ['chat', 'Suspender el chat', 'No puede escribir mensajes, publicaciones ni comentarios.', 'message'],
  ['suspension', 'Suspender la cuenta', 'Se cierran sus sesiones. Solo puede ver la sanción y apelar.', 'lock'],
  ['ban', 'Banear', 'Como la suspensión, pero para siempre.', 'ban'],
];
const Plazos = [1, 24, 72, 168, 720];
const Motivos = ['Insultos a otras personas.', 'Compartir o pedir datos personales.', 'Contenido sexual.', 'Amenazas.', 'Spam o estafas.', 'Hacerse pasar por otra persona.'];

export function sancionar(ctx, persona, { tipo = 'aviso', origen = '', alTerminar }) {
  const largo = ctx.puede('banear');
  const tope = largo ? 8760 : 168;
  const caja = ventana(ctx.raiz, {
    titulo: `Medidas para @${esc(persona.handle || '')}`,
    cuerpo: `<div class="ad-tipos" role="radiogroup" aria-label="Medida">${Tipos.map(
      ([k, t, d, i]) =>
        `<label class="${k === 'ban' && !largo ? 'no' : ''}"><input type="radio" name="kind" value="${k}" ${k === tipo ? 'checked' : ''} ${k === 'ban' && !largo ? 'disabled' : ''}>${icon(i)}<span><b>${t}</b><small>${k === 'ban' && !largo ? 'Solo un Admin puede banear.' : d}</small></span></label>`,
    ).join('')}</div>
    <fieldset class="ad-plazos"><legend>Duración</legend>${Plazos.map(
      (h) => `<label><input type="radio" name="hours" value="${h}" ${h === 24 ? 'checked' : ''} ${h > tope ? 'disabled' : ''}><span>${plazo(h)}</span></label>`,
    ).join('')}<label><input type="radio" name="hours" value="otro"><span>A medida</span></label>
      <span class="ad-medida" hidden><input type="number" name="cantidad" min="1" max="999" value="2" aria-label="Cantidad"><select name="unidad" aria-label="Unidad"><option value="1">horas</option><option value="24" selected>días</option></select></span>
      ${largo ? '' : '<small>Tu nivel permite hasta 7 días.</small>'}</fieldset>
    ${frases(Motivos)}${motivo('Motivo', 'La persona lo verá tal cual.')}<p class="ad-previa"></p>`,
    aceptar: 'Aplicar',
    estilo: 'peligro',
    alAbrir: ponerFrases,
    async alEnviar(datos) {
      const kind = datos.get('kind');
      const horas = kind === 'aviso' || kind === 'ban' ? null : duracion(datos);
      if (horas !== null && (!Number.isInteger(horas) || horas < 1 || horas > tope))
        throw Object.assign(new Error(), { texto: `Elige entre 1 hora y ${plazo(tope)}.` });
      await ctx.api('sanction', { id: persona.id, kind, hours: horas, reason: datos.get('reason'), from: origen });
      ctx.toast('Medida aplicada');
      await alTerminar?.();
    },
  });
  const form = caja.querySelector('form'),
    previa = caja.querySelector('.ad-previa'),
    medida = caja.querySelector('.ad-medida'),
    plazos = caja.querySelector('.ad-plazos');
  function mirar() {
    const datos = new FormData(form),
      kind = datos.get('kind');
    plazos.hidden = kind === 'aviso' || kind === 'ban';
    medida.hidden = datos.get('hours') !== 'otro';
    const horas = duracion(datos);
    previa.textContent = {
      aviso: 'Verá la advertencia al entrar.',
      chat: `No podrá escribir durante ${plazo(horas)}. Se quita sola al terminar.`,
      suspension: `No podrá usar su cuenta durante ${plazo(horas)}. Se quita sola al terminar.`,
      ban: 'Perderá el acceso para siempre, salvo que alguien se lo quite.',
    }[kind];
  }
  form.addEventListener('input', mirar);
  mirar();
}

function duracion(datos) {
  const h = datos.get('hours');
  return h === 'otro' ? Number(datos.get('cantidad')) * Number(datos.get('unidad')) : Number(h);
}

export function quitar(ctx, sancion, alTerminar) {
  ventana(ctx.raiz, {
    titulo: 'Quitar la sanción',
    cuerpo: `<p>Recupera el acceso al momento. La sanción sigue en su historial.</p>${motivo('Por qué se quita')}`,
    aceptar: 'Quitar',
    async alEnviar(datos) {
      await ctx.api('lift', { id: sancion, reason: datos.get('reason') });
      ctx.toast('Sanción quitada');
      await alTerminar();
    },
  });
}

export { fallo };

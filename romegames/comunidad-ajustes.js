import { detectPlatform, socialPlatforms } from './comunidad-comun.js?v=2';

// Paginas de Configurar que solo dibujan: Nivel, Configuracion y Enlaces
export function ajustes({ c, featured, links, checkbox, path, esc, action, customForm }) {
  function nivel() {
    const hasPro = c.verified || (featured.length > 0 && c.members >= 2);
    const tier = hasPro ? 2 : c.members >= 1 ? 1 : 0;
    const capacidades = ['Anuncios, eventos y muro', 'Foros por categorías', 'Experiencias y tienda en Stars'];
    const requisitos = ['Estado de la cuenta al día', 'Perfil público verificado', 'Moderación y roles activos', 'Experiencia publicada o marca oficial'];
    // El data-label solo se ve en el movil, donde no cabe la columna de nombres
    const marca = (v, label) =>
      v === true
        ? `<span data-label="${label}"><i class="cg-tier-mark ok" role="img" aria-label="Cumplido">✓</i></span>`
        : v === false
          ? `<span data-label="${label}"><i class="cg-tier-mark no" role="img" aria-label="Pendiente">✕</i></span>`
          : `<span data-label="${label}">${v}</span>`;
    const niveles = [
      ['Básica', 'Comparte novedades e información con tus miembros', ['Todos los miembros', '—', '—'], [true, '—', '—', '—']],
      ['Social', 'Dale a tu comunidad foros por categoría y reacciones', ['Todos los miembros', true, true], [true, true, true, '—']],
      ['Profesional', 'Funciones de ROME Studio, fondos en Stars y analítica', ['Todos los miembros', 'Permisos por rol', 'Fondos y reparto'], [true, true, true, hasPro]],
    ];
    return `<section class="cg-block cg-tier">
      <h2>Nivel de la comunidad</h2>
      <p class="cg-subcopy">Cumple los requisitos que se indican a continuación y amplía las capacidades de tu comunidad.</p>
      <div class="cg-tier-grid">
        <div class="cg-tier-labels">
          <strong>Capacidades</strong>
          ${capacidades.map((t) => `<span>${t}</span>`).join('')}
          <strong>Requisitos</strong>
          ${requisitos.map((t) => `<span>${t}</span>`).join('')}
        </div>
        ${niveles
          .map(
            ([name, desc, caps, reqs], i) => `<article class="cg-tier-col ${i === tier ? 'is-current' : ''}">
              ${i === tier ? '<em class="cg-tier-badge">Actual</em>' : ''}
              <div class="cg-tier-name"><h3>${name}</h3><small>${desc}</small></div>
              ${caps.map((v, n) => marca(v, capacidades[n])).join('')}
              <div class="cg-tier-gap"></div>
              ${reqs.map((v, n) => marca(v, requisitos[n])).join('')}
            </article>`,
          )
          .join('')}
      </div>
      <div class="cg-save cg-left">${action('recheck', 'Volver a verificar')}</div>
    </section>`;
  }

  const radio = (name, value, on, title, hint) =>
    `<label class="cg-radio-row"><input type="radio" name="${name}" value="${value}" ${on ? 'checked' : ''}><span><b>${title}</b><small>${hint}</small></span></label>`;

  function configuracion({ showFunds, showGames, allowAffiliates, reserved }) {
    const fila = (name, title, hint, on) => checkbox(name, `<span><b>${title}</b><small>${hint}</small></span>`, on);
    return `<section class="cg-block cg-config-sections">
      ${customForm(
        'access',
        `<h2>Configuración</h2>
        <fieldset class="cg-options"><legend>¿Quién puede unirse a la comunidad?</legend>
          ${radio('private', '', !c.private, 'Cualquiera puede unirse', 'Los usuarios entran sin esperar una aprobación.')}
          ${radio('private', '1', c.private, 'Aprobación manual', 'Se deben aceptar las solicitudes de los usuarios para que se unan a la comunidad.')}
        </fieldset>
        <fieldset class="cg-options"><legend>¿Quién puede crear publicaciones?</legend>
          ${radio('restricted', '', !c.restricted, 'Todos los miembros', 'Cualquier miembro puede publicar y responder en los foros.')}
          ${radio('restricted', '1', c.restricted, 'Solo roles con permiso', 'Publican el propietario, los moderadores y los roles autorizados.')}
        </fieldset>`,
      )}
      <form data-cform="profilePrefs" class="form-ui">
        <h2>Perfil de la comunidad</h2>
        <div class="cg-switch-card">
          ${fila('showFunds', 'Los fondos de la comunidad son visibles para el público', 'Muestra las Stars de la comunidad en su cabecera.', showFunds)}
          ${fila('showGames', 'Las experiencias de la comunidad son visibles en la página de Inicio de la misma', 'Muestra la fila de Experiencias en la pestaña Inicio.', showGames)}
          ${fila('showMembers', 'La lista de miembros es visible para el público', 'Permite a los visitantes abrir el directorio de miembros.', !c.hidden)}
        </div>
        <h2>Afiliados</h2>
        <div class="cg-switch-card">
          ${fila('allowAffiliates', 'Permitir solicitudes de aliados y enemigos', 'Otras comunidades pueden enviarte solicitudes de afiliación.', allowAffiliates)}
        </div>
        <div class="cg-save"><button class="btn primary">Guardar</button></div>
      </form>
      <div class="cg-meta-row cg-owner-row">
        <div><b>Propiedad y estado</b><small>Cambia el propietario o desactiva la comunidad.</small></div>
        <div class="cg-meta-actions">
          ${!reserved ? `<a class="btn" href="${path('propiedad')}">Cambiar propietario ↗</a>` : ''}
          <a class="btn cg-danger-outline" href="${path('pausa')}">${c.paused ? 'Reactivar' : 'Desactivar'} grupo ↗</a>
        </div>
      </div>
    </section>`;
  }

  function enlaces() {
    return `<section class="cg-block">
      <h2>Enlaces sociales</h2>
      <p class="cg-subcopy">Puedes añadir hasta 3 enlaces sociales. Se admiten perfiles de X, canales de YouTube, servidores de Discord y páginas de Roblox.</p>
      <form data-cform="links" class="form-ui cg-social-editor">
        ${Array.from({ length: 3 }, (_, i) => {
          const item = links[i] || { url: '', name: '' };
          const platform = item.url ? detectPlatform(item.url) : socialPlatforms[i]?.[0] || 'x';
          return `<article class="cg-social-slot" data-link-slot="${i}">
            <input name="url${i}" type="url" maxlength="130" placeholder="${socialPlatforms.find((p) => p[0] === platform)?.[2] || 'https://'}" value="${esc(item.url)}" aria-label="URL del enlace ${i + 1}" data-social-url="${i}">
            <div class="cg-social-row2">
              <select data-social-platform="${i}" aria-label="Plataforma ${i + 1}">
                ${socialPlatforms.map(([id, labelText]) => `<option value="${id}" ${id === platform ? 'selected' : ''}>${labelText}</option>`).join('')}
              </select>
              <div class="cg-counted-field">
                <input name="name${i}" maxlength="35" placeholder="Título del enlace" value="${esc(item.name)}" aria-label="Título del enlace ${i + 1}" data-char-count>
                <small class="cg-counter">${(item.name || '').length}/35</small>
              </div>
            </div>
            <div class="cg-save">
              <button type="submit" class="btn">Guardar</button>
              <button type="button" class="btn" data-clear-link="${i}">Eliminar</button>
            </div>
          </article>`;
        }).join('')}
      </form>
    </section>`;
  }

  return { nivel, configuracion, enlaces };
}

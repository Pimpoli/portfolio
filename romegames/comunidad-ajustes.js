import { tr } from './idioma.js?v=1';
import { detectPlatform, socialPlatforms } from './comunidad-comun.js?v=6';

// Paginas de Configurar que solo dibujan: Nivel, Configuracion y Enlaces
export function ajustes({ c, featured, links, checkbox, path, esc, action, customForm }) {
  function nivel() {
    const hasPro = c.verified || (featured.length > 0 && c.members >= 2);
    const tier = hasPro ? 2 : c.members >= 1 ? 1 : 0;
    const capacidades = [tr`Anuncios, eventos y muro`, tr`Foros por categorías`, tr`Experiencias y tienda en Stars`];
    const requisitos = [tr`Estado de la cuenta al día`, tr`Perfil público verificado`, tr`Moderación y roles activos`, tr`Experiencia publicada o marca oficial`];
    // El data-label solo se ve en el movil, donde no cabe la columna de nombres
    const marca = (v, label) =>
      v === true
        ? `<span data-label="${label}"><i class="cg-tier-mark ok" role="img" aria-label="${tr`Cumplido`}">✓</i></span>`
        : v === false
          ? `<span data-label="${label}"><i class="cg-tier-mark no" role="img" aria-label="${tr`Pendiente`}">✕</i></span>`
          : `<span data-label="${label}">${v}</span>`;
    const niveles = [
      [tr`Básica`, tr`Comparte novedades e información con tus miembros`, [tr`Todos los miembros`, '—', '—'], [true, '—', '—', '—']],
      [tr`Social`, tr`Dale a tu comunidad foros por categoría y reacciones`, [tr`Todos los miembros`, true, true], [true, true, true, '—']],
      [tr`Profesional`, tr`Funciones de Romevox Studio, fondos en Stars y analítica`, [tr`Todos los miembros`, tr`Permisos por rol`, tr`Fondos y reparto`], [true, true, true, hasPro]],
    ];
    return `<section class="cg-block cg-tier">
      <h2>${tr`Nivel de la comunidad`}</h2>
      <p class="cg-subcopy">${tr`Cumple los requisitos que se indican a continuación y amplía las capacidades de tu comunidad.`}</p>
      <div class="cg-tier-grid">
        <div class="cg-tier-labels">
          <strong>${tr`Capacidades`}</strong>
          ${capacidades.map((t) => `<span>${t}</span>`).join('')}
          <strong>${tr`Requisitos`}</strong>
          ${requisitos.map((t) => `<span>${t}</span>`).join('')}
        </div>
        ${niveles
          .map(
            ([name, desc, caps, reqs], i) => `<article class="cg-tier-col ${i === tier ? 'is-current' : ''}">
              ${i === tier ? `<em class="cg-tier-badge">${tr`Actual`}</em>` : ''}
              <div class="cg-tier-name"><h3>${name}</h3><small>${desc}</small></div>
              ${caps.map((v, n) => marca(v, capacidades[n])).join('')}
              <div class="cg-tier-gap"></div>
              ${reqs.map((v, n) => marca(v, requisitos[n])).join('')}
            </article>`,
          )
          .join('')}
      </div>
      <div class="cg-save cg-left">${action('recheck', tr`Volver a verificar`)}</div>
    </section>`;
  }

  const radio = (name, value, on, title, hint) =>
    `<label class="cg-radio-row"><input type="radio" name="${name}" value="${value}" ${on ? 'checked' : ''}><span><b>${title}</b><small>${hint}</small></span></label>`;

  function configuracion({ showFunds, showGames, allowAffiliates, reserved }) {
    const fila = (name, title, hint, on) => checkbox(name, `<span><b>${title}</b><small>${hint}</small></span>`, on);
    return `<section class="cg-block cg-config-sections">
      ${customForm(
        'access',
        `<h2>${tr`Configuración`}</h2>
        <fieldset class="cg-options"><legend>${tr`¿Quién puede unirse a la comunidad?`}</legend>
          ${radio('private', '', !c.private, tr`Cualquiera puede unirse`, tr`Los usuarios entran sin esperar una aprobación.`)}
          ${radio('private', '1', c.private, tr`Aprobación manual`, tr`Se deben aceptar las solicitudes de los usuarios para que se unan a la comunidad.`)}
        </fieldset>
        <fieldset class="cg-options"><legend>${tr`¿Quién puede crear publicaciones?`}</legend>
          ${radio('restricted', '', !c.restricted, tr`Todos los miembros`, tr`Cualquier miembro puede publicar y responder en los foros.`)}
          ${radio('restricted', '1', c.restricted, tr`Solo roles con permiso`, tr`Publican el propietario, los moderadores y los roles autorizados.`)}
        </fieldset>`,
      )}
      <form data-cform="profilePrefs" class="form-ui">
        <h2>${tr`Perfil de la comunidad`}</h2>
        <div class="cg-switch-card">
          ${fila('showFunds', tr`Los fondos de la comunidad son visibles para el público`, tr`Muestra las Stars de la comunidad en su cabecera.`, showFunds)}
          ${fila('showGames', tr`Las experiencias de la comunidad son visibles en la página de Inicio de la misma`, tr`Muestra la fila de Experiencias en la pestaña Inicio.`, showGames)}
          ${fila('showMembers', tr`La lista de miembros es visible para el público`, tr`Permite a los visitantes abrir el directorio de miembros.`, !c.hidden)}
        </div>
        <h2>${tr`Afiliados`}</h2>
        <div class="cg-switch-card">
          ${fila('allowAffiliates', tr`Permitir solicitudes de aliados y enemigos`, tr`Otras comunidades pueden enviarte solicitudes de afiliación.`, allowAffiliates)}
        </div>
        <div class="cg-save"><button class="btn primary">${tr`Guardar`}</button></div>
      </form>
      <div class="cg-meta-row cg-owner-row">
        <div><b>${tr`Propiedad y estado`}</b><small>${tr`Cambia el propietario o desactiva la comunidad.`}</small></div>
        <div class="cg-meta-actions">
          ${!reserved ? `<a class="btn" href="${path('propiedad')}">${tr`Cambiar propietario ↗`}</a>` : ''}
          <a class="btn cg-danger-outline" href="${path('pausa')}">${tr`${c.paused ? tr`Reactivar` : tr`Desactivar`} grupo ↗`}</a>
        </div>
      </div>
    </section>`;
  }

  function enlaces() {
    return `<section class="cg-block">
      <h2>${tr`Enlaces sociales`}</h2>
      <p class="cg-subcopy">${tr`Puedes añadir hasta 3 enlaces sociales. Se admiten perfiles de X, canales de YouTube, servidores de Discord y páginas de Roblox.`}</p>
      <form data-cform="links" class="form-ui cg-social-editor">
        ${Array.from({ length: 3 }, (_, i) => {
          const item = links[i] || { url: '', name: '' };
          const platform = item.url ? detectPlatform(item.url) : socialPlatforms[i]?.[0] || 'x';
          return `<article class="cg-social-slot" data-link-slot="${i}">
            <input name="url${i}" type="url" maxlength="130" placeholder="${socialPlatforms.find((p) => p[0] === platform)?.[2] || 'https://'}" value="${esc(item.url)}" aria-label="${tr`URL del enlace ${i + 1}`}" data-social-url="${i}">
            <div class="cg-social-row2">
              <select data-social-platform="${i}" aria-label="${tr`Plataforma ${i + 1}`}">
                ${socialPlatforms.map(([id, labelText]) => `<option value="${id}" ${id === platform ? 'selected' : ''}>${labelText}</option>`).join('')}
              </select>
              <div class="cg-counted-field">
                <input name="name${i}" maxlength="35" placeholder="${tr`Título del enlace`}" value="${esc(item.name)}" aria-label="${tr`Título del enlace ${i + 1}`}" data-char-count>
                <small class="cg-counter">${(item.name || '').length}/35</small>
              </div>
            </div>
            <div class="cg-save">
              <button type="submit" class="btn">${tr`Guardar`}</button>
              <button type="button" class="btn" data-clear-link="${i}">${tr`Eliminar`}</button>
            </div>
          </article>`;
        }).join('')}
      </form>
    </section>`;
  }

  return { nivel, configuracion, enlaces };
}

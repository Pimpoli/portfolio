import { request } from './api.js?v=13';
import { escapeHtml as esc, markedName } from './accounts.js?v=24';
import { character } from './appearance.js?v=23';

// Ver perfil, añadir y bloquear a alguien de la partida. El juego solo dice a quién:
// lo que se hace lo confirma la persona aquí, en la página.
let abierto, cerrado = 0;

export async function persona({ id, action, token, toast, signal }) {
  if (!Number.isSafeInteger(id) || id < 1 || !['profile', 'friend', 'block'].includes(action)) return;
  // Un juego no puede llenar la pantalla de diálogos
  if (abierto || Date.now() - cerrado < 1500) return;
  abierto = true;
  const p = await request('social', { op: 'profile', id }, token).catch(() => null);
  if (!p || signal.aborted) {
    abierto = false;
    if (!signal.aborted) toast('No se pudo abrir ese perfil.');
    return;
  }
  const caja = document.createElement('dialog');
  caja.className = 'persona';
  caja.setAttribute('aria-labelledby', 'persona-nombre');
  const amigo = p.friend ? '<p>Ya son amigos</p>'
    : p.sent ? '<p>Solicitud enviada</p>'
    : p.received ? '<button class="btn primary" data-hacer="accept">Aceptar solicitud</button>'
    : p.accepts ? '<button class="btn primary" data-hacer="ask">Añadir amigo</button>'
    : '<p>No recibe solicitudes de amistad</p>';
  caja.innerHTML = `<span class="persona-cara">${p.avatar ? character(p.avatar, true) : ''}</span>
    <h2 id="persona-nombre">${markedName('@' + p.handle, p)}</h2>
    ${action === 'block' ? `<p>Si bloqueas a ${esc(p.handle)}, no podrá escribirte ni seguirte y dejarán de coincidir en las próximas partidas.</p>` : ''}
    <div class="persona-botones">
      ${action === 'block' ? '<button class="btn danger" data-hacer="block">Bloquear</button>'
        : `<a class="btn" href="#perfil/${p.userId || p.id}" target="_blank" rel="noopener">Ver perfil</a>${amigo}`}
      <button class="btn" data-hacer="cerrar">${action === 'block' ? 'Cancelar' : 'Volver al juego'}</button>
    </div>`;
  const quitar = () => {
    caja.remove();
    abierto = false;
    cerrado = Date.now();
  };
  caja.addEventListener('close', quitar);
  signal.addEventListener('abort', () => caja.close(), { once: true });
  caja.addEventListener('click', async (e) => {
    const boton = e.target.closest('[data-hacer]');
    if (!boton) return;
    const hacer = boton.dataset.hacer;
    if (hacer === 'cerrar') return caja.close();
    boton.disabled = true;
    try {
      await request('social', { op: 'relation', id: p.id, action: hacer }, token);
      toast({
        ask: 'Solicitud enviada a ' + p.handle + '.',
        accept: 'Ahora eres amigo de ' + p.handle + '.',
        block: 'Bloqueaste a ' + p.handle + '.',
      }[hacer]);
      caja.close();
    } catch (error) {
      boton.disabled = false;
      toast(error.code === 'friend_limit' ? 'Alcanzaste tu límite de amigos.'
        : error.code === 'peer_friend_limit' ? 'Esta persona ya alcanzó su límite de amigos.'
        : 'No se pudo hacer. Vuelve a intentarlo.');
    }
  });
  document.body.append(caja);
  caja.showModal();
}

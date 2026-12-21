// Cuenta de la comunidad. El servidor vuelve a comprobar la propiedad en cada operación.
const positive = (n) => Number.isSafeInteger(n) && n > 0;
const integer = (s) => /^[1-9][0-9]{0,15}$/.test(s) && positive(Number(s)) ? Number(s) : null;
const stars = (n) => n.toLocaleString('es-ES') + (n === 1 ? ' Star' : ' Stars');
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

export function panel(icon) {
  return `<section class="cg-funds" data-funds aria-labelledby="funds-title">
    <h2 id="funds-title">Fondos y pagos</h2>
    <div class="cg-balance">
      <span class="cg-coin">${icon('star')}</span>
      <div><span>Saldo de la comunidad</span><strong data-balance>—</strong></div>
      <button class="btn" data-refresh type="button">${icon('restart')} Actualizar</button>
    </div>
    <p class="cg-fund-note">${icon('lock')} Solo el propietario puede consultar el saldo y enviar Stars.</p>
    <form data-payout autocomplete="off" hidden>
      <h3>Enviar Stars</h3>
      <p>Usa el ID público de cualquier cuenta de ROME, aunque no pertenezca a esta comunidad.</p>
      <div class="cg-payout-fields">
        <label>ID del destinatario
          <input name="recipient" inputmode="numeric" maxlength="16" required placeholder="ID público">
        </label>
        <label>Cantidad de Stars
          <input name="amount" inputmode="numeric" maxlength="16" required placeholder="Cantidad entera">
        </label>
      </div>
      <div class="cg-payout-actions">
        <button type="button" class="btn" data-self>${icon('user')} Usar mi ID</button>
        <button class="btn primary" type="submit">Revisar pago ${icon('next')}</button>
      </div>
    </form>
    <section data-review hidden aria-labelledby="funds-review">
      <h3 id="funds-review" tabindex="-1">Confirmar pago</h3>
      <div class="cg-recipient">
        <div><div data-person></div><span data-number></span></div>
        <strong data-total></strong>
      </div>
      <p data-hint></p>
      <div class="cg-payout-actions">
        <button type="button" class="btn" data-edit>Editar</button>
        <button type="button" class="btn primary" data-pay></button>
      </div>
    </section>
    <p data-message role="status" aria-live="polite" aria-atomic="true"></p>
  </section>`;
}

export function bind(root, { api, clubId, ownerId, person, valid }) {
  const find = (sel) => root.querySelector(sel);
  const form = find('[data-payout]'), review = find('[data-review]');
  const recipient = form.elements.recipient, amount = form.elements.amount;
  const refresh = find('[data-refresh]'), pay = find('[data-pay]'), edit = find('[data-edit]');
  const key = 'rg.starPayout.' + ownerId + '.' + clubId;
  const live = () => root.isConnected && valid();
  const play = (op, data = {}) => api(op, { clubId, ...data }, 'play');
  let balance = null, busy = false, draft = null;
  function message(text, type = '') {
    const status = find('[data-message]');
    status.textContent = text;
    status.dataset.kind = type;
  }
  function lock(on) {
    busy = on;
    root.setAttribute('aria-busy', String(on));
    root.querySelectorAll('button,input').forEach((el) => el.disabled = on);
    refresh.disabled = on || !review.hidden;
  }
  function pending() {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const { userId, amount, requestId } = JSON.parse(raw);
    if (!positive(userId) || !positive(amount) || !uuid.test(requestId)) throw new Error('pending');
    return { userId, amount, requestId };
  }
  function clearPending(id) {
    try {
      if (pending()?.requestId === id) localStorage.removeItem(key);
    } catch {
      // Si el navegador conserva la operación, el servidor reconocerá el mismo ID.
    }
  }
  function showBalance(result) {
    if (!Number.isSafeInteger(result?.funds) || result.funds < 0 ||
        (result.clubId != null && result.clubId !== clubId)) throw new Error('funds');
    balance = result.funds;
    find('[data-balance]').textContent = stars(balance);
  }
  function block(text) {
    balance = draft = null;
    form.hidden = review.hidden = true;
    find('[data-balance]').textContent = '—';
    message(text, 'error');
  }
  function denied(status) {
    if (status === 401) block('Tu sesión caducó. Inicia sesión otra vez.');
    else if (status === 403) block('No tienes acceso a estos fondos o la comunidad está en pausa.');
    else return false;
    return true;
  }
  function showReview(payment, profile) {
    draft = payment;
    const retry = !!draft.requestId;
    form.hidden = true;
    review.hidden = false;
    find('#funds-review').textContent = retry ? 'Pago pendiente de confirmación' : 'Confirmar pago';
    find('[data-person]').innerHTML = profile?.handle ? person(profile, false) : '';
    find('[data-number]').textContent = 'ID ' + payment.userId + (payment.userId === ownerId ? ' · Tu cuenta' : '');
    find('[data-total]').textContent = stars(payment.amount);
    find('[data-hint]').textContent = retry
      ? 'No se recibió la confirmación. Reintenta este mismo pago para comprobar el resultado sin duplicarlo.'
      : (profile?.handle ? '' : 'El perfil no es visible. Verifica el ID antes de pagar. ') +
        'Tras el pago quedarían ' + stars(balance - payment.amount) + ' en la comunidad.';
    edit.hidden = retry;
    pay.textContent = retry ? 'Reintentar el mismo pago' : 'Pagar ' + stars(payment.amount);
    find('#funds-review').focus();
  }
  async function load() {
    if (busy || !live()) return;
    lock(true);
    message('Consultando saldo…');
    try {
      const result = await play('starFunds');
      if (!live()) return;
      showBalance(result);
      message('');
      const saved = pending();
      if (saved) showReview(saved);
      else {
        review.hidden = true;
        form.hidden = false;
        if (!balance) message('La comunidad todavía no tiene Stars para enviar.');
      }
    } catch (err) {
      if (live() && !denied(err.status)) block('No se pudo consultar el saldo o los pagos pendientes. Vuelve a intentarlo.');
    } finally {
      if (live()) lock(false);
    }
  }
  refresh.onclick = load;
  find('[data-self]').onclick = () => {
    recipient.value = String(ownerId);
    amount.focus();
  };
  form.onsubmit = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!live() || busy || form.hidden || balance === null) return;
    const userId = integer(recipient.value.trim()), value = integer(amount.value.trim());
    if (!userId || !value || value > balance) {
      (!userId ? recipient : amount).focus();
      return message(!userId ? 'Escribe un ID público válido.' : !value
        ? 'Escribe una cantidad entera mayor que cero.' : 'El pago supera el saldo disponible.', 'error');
    }
    lock(true);
    message('Comprobando el destinatario…');
    try {
      const profile = await api('profile', { id: userId }).catch((error) => {
        // Una cuenta puede recibir Stars aunque no tenga un alias público.
        if (error.status !== 404 && error.status !== 403) throw error;
        return null;
      });
      if (!live()) return;
      if (profile && profile.userId !== userId) throw new Error('profile');
      message('');
      showReview({ userId, amount: value }, profile);
    } catch (err) {
      if (live() && !denied(err.status)) message('No se pudo consultar el perfil. Inténtalo otra vez.', 'error');
    } finally {
      if (live()) lock(false);
    }
  };
  edit.onclick = () => {
    if (!draft || draft.requestId || busy || !live()) return;
    draft = null;
    form.hidden = false;
    review.hidden = true;
    lock(false);
    recipient.focus();
  };
  pay.onclick = async () => {
    if (busy || !live() || !draft || review.hidden) return;
    lock(true);
    let payment;
    try {
      // Escribir antes de enviar y recuperar el mismo ID incluso después de recargar.
      const saved = pending();
      if (saved && (saved.requestId !== draft.requestId || saved.userId !== draft.userId || saved.amount !== draft.amount)) {
        showReview(saved);
        return;
      }
      if (!saved && draft.requestId) {
        block('Este pago ya se revisó en otra pestaña. Actualiza el saldo.');
        return;
      }
      const confirmed = saved || { ...draft, requestId: crypto.randomUUID() };
      if (!saved) localStorage.setItem(key, JSON.stringify(confirmed));
      payment = confirmed;
      message('Enviando pago…');
      const result = await play('starPayout', payment);
      if (result?.userId !== payment.userId || result.amount !== payment.amount) throw new Error('receipt');
      if (live()) showBalance(result);
      clearPending(payment.requestId);
      if (!live()) return;
      draft = null;
      review.hidden = true;
      form.reset();
      form.hidden = false;
      message('Enviaste ' + stars(payment.amount) + ' a la cuenta con ID ' + payment.userId + '.', 'success');
    } catch (err) {
      if (!live()) return;
      if (!payment) {
        block('El navegador no permite guardar la referencia del pago. Revisa el almacenamiento y actualiza el saldo.');
      } else if (!denied(err.status)) {
        if ([400, 404, 409].includes(err.status)) {
          clearPending(payment.requestId);
          draft = null;
          review.hidden = true;
          form.hidden = false;
          message(err.status === 404 ? 'No se encontró una cuenta activa con ese ID.' :
            err.status === 409 ? 'No se pudo completar el pago. Actualiza el saldo y comprueba la cantidad.' :
              'Revisa el ID y la cantidad antes de enviarlos.', 'error');
        } else {
          showReview(payment);
          message(err.status === 429 ? 'Espera un minuto antes de reintentar.' : '', 'error');
        }
      }
    } finally {
      if (live()) lock(false);
    }
  };
  if (!positive(clubId) || !positive(ownerId)) block('No se pudo identificar la comunidad o la cuenta.');
  else load();
}

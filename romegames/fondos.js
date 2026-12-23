// Ganancias, ventas y pagos en Stars de la comunidad. El servidor valida propiedad e idempotencia.
import { region, tr } from './idioma.js?v=1';
const positive = (n) => Number.isSafeInteger(n) && n > 0;
const integer = (s) => (/^[1-9][0-9]{0,15}$/.test(s) && positive(Number(s)) ? Number(s) : null);
const stars = (n) => Number(n || 0).toLocaleString(region) + (Number(n) === 1 ? ' Star' : ' Stars');
const num = (n) => Number(n || 0).toLocaleString(region);
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const ringColors = ['#4f8cff', '#8158ff', '#36d5cf', '#ff8c55', '#f94d88', '#ffd264'];

let cachedClub = null;
let cachedResult = null;

export async function loadHeaderFunds({ api, clubId, root, valid }) {
  if (!positive(clubId)) return null;
  const target = root.querySelector('[data-head-funds]');
  if (cachedClub === clubId && cachedResult && target) {
    target.textContent = num(cachedResult.funds);
  }
  try {
    const res = await api('starFunds', { clubId }, 'play');
    if (!Number.isSafeInteger(res?.funds) || res.funds < 0) return null;
    cachedClub = clubId;
    cachedResult = res;
    if (valid() && root.isConnected) {
      root.querySelectorAll('[data-head-funds]').forEach((el) => (el.textContent = num(res.funds)));
    }
    return res;
  } catch {
    return null;
  }
}

export function panel(icon, mode = 'fondos', esc = (s) => String(s ?? '')) {
  if (mode === 'ingresos') {
    return `<section class="cg-funds cg-revenue" data-funds data-funds-mode="ingresos" aria-labelledby="rev-title">
      <div class="cg-line">
        <h2 id="rev-title">${tr`Resumen`}</h2>
        <div class="cg-tools">
          <select data-rev-period aria-label="${tr`Periodo`}">
            <option value="1">${tr`Día anterior`}</option>
            <option value="7" selected>${tr`Últimos 7 días`}</option>
            <option value="30">${tr`Últimos 30 días`}</option>
          </select>
        </div>
      </div>
      <div class="cg-rev-table" role="table" aria-label="${tr`Resumen de ganancias`}">
        <div class="cg-rev-head" role="row"><span>${tr`Categorías`}</span><span>${tr`Monto de la comunidad`}</span></div>
        <div class="cg-rev-row" role="row"><span>${tr`Venta de objetos y pases`}</span><b class="cg-star-amt">${icon('star')}<span data-rev="sales">0</span></b></div>
        <div class="cg-rev-row" role="row"><span>${tr`Retribuciones por tiempo jugado`}</span><b class="cg-star-amt">${icon('star')}<span data-rev="play">0</span></b></div>
        <div class="cg-rev-row" role="row"><span>${tr`Pagos enviados a colaboradores`}</span><b class="cg-star-amt">${icon('star')}<span data-rev="payouts">0</span></b></div>
        <div class="cg-rev-row cg-rev-total" role="row"><span>${tr`Total neto del periodo`}</span><b class="cg-star-amt">${icon('star')}<span data-rev="net">0</span></b></div>
        <div class="cg-rev-row cg-rev-funds" role="row"><span>${tr`Fondos actuales de la comunidad`}</span><b class="cg-star-amt">${icon('star')}<span data-balance>—</span></b></div>
      </div>
      <p data-message role="status" aria-live="polite" aria-atomic="true"></p>
    </section>`;
  }
  if (mode === 'ventas') {
    return `<section class="cg-funds cg-sales" data-funds data-funds-mode="ventas" aria-labelledby="sales-title">
      <div class="cg-line">
        <h2 id="sales-title">${tr`Venta de objetos`}</h2>
        <button type="button" class="btn" data-sales-csv title="${tr`Descargar CSV`}">${icon('download')} ${tr`Descargar CSV`}</button>
      </div>
      <div class="cg-info-banner">${icon('info')}<span>${tr`Las ventas de pases y artículos en las experiencias oficiales de la comunidad se acreditan directamente en Stars en los fondos del grupo.`}</span></div>
      <div class="cg-sales-table">
        <div class="cg-sales-head"><b>${tr`Fecha`}</b><b>${tr`Origen`}</b><b>${tr`Descripción`}</b><b>${tr`Monto de la comunidad`}</b></div>
        <div data-sales-rows></div>
      </div>
      <div class="cg-line" data-sales-foot hidden>
        <small data-sales-count></small>
        <div class="cg-pager">
          <button type="button" data-sales-step="-1" aria-label="${tr`Anterior`}" disabled>‹</button>
          <span>${tr`Página <b data-sales-page>1</b>`}</span>
          <button type="button" data-sales-step="1" aria-label="${tr`Siguiente`}" disabled>›</button>
        </div>
      </div>
      <p data-message role="status" aria-live="polite" aria-atomic="true"></p>
    </section>`;
  }
  return `<section class="cg-funds" data-funds data-funds-mode="fondos" aria-labelledby="funds-title">
    <div>
      <h2 id="funds-title">${tr`Pagos`}</h2>
      <p class="cg-subcopy">${tr`Los pagos de grupo te permiten distribuir Stars ganadas con los colaboradores que te ayudaron a desarrollar contenido en Romevox.`}</p>
    </div>
    <div class="cg-pay-cards">
      <article class="cg-pay-card">
        <div class="cg-line">
          <h3>${tr`Fondos del grupo`}</h3>
          <button class="btn" data-refresh type="button">${icon('restart')} ${tr`Actualizar`}</button>
        </div>
        <small>${tr`Stars en la cuenta de tu grupo`}</small>
        <strong class="cg-big-stars">${icon('star')} <span data-balance>—</span></strong>
      </article>
      <article class="cg-pay-card">
        <h3>${tr`Enviar un pago único`}</h3>
        <small>${tr`Da Stars a tus colaboradores`}</small>
        <div class="cg-pay-cta">
          <button class="btn primary" type="button" data-open-payout>${tr`Enviar Stars`}</button>
        </div>
      </article>
    </div>

    <section data-review hidden class="cg-review-card" aria-labelledby="funds-review">
      <h3 id="funds-review" tabindex="-1">${tr`Confirmar pago`}</h3>
      <div class="cg-recipient">
        <div><div data-person></div><span data-number></span></div>
        <strong data-total></strong>
      </div>
      <p data-hint></p>
      <div class="cg-payout-actions">
        <button type="button" class="btn" data-edit>${tr`Cancelar`}</button>
        <button type="button" class="btn primary" data-pay></button>
      </div>
    </section>

    <p data-message role="status" aria-live="polite" aria-atomic="true"></p>

    <section class="cg-splits">
      <div class="cg-rights-tabs" role="tablist" aria-label="${tr`Ámbito de divisiones`}">
        <button type="button" data-split-scope="group" aria-pressed="true">${tr`Grupo`}</button>
        <button type="button" data-split-scope="games" aria-pressed="false">${tr`Experiencias`}</button>
      </div>
      <div class="cg-splits-grid">
        <div class="cg-splits-list">
          <div class="cg-line">
            <h3>${tr`Divisiones`}</h3>
            <button type="button" class="btn" data-add-split>${tr`+ Añadir colaborador`}</button>
          </div>
          <p class="cg-subcopy" data-split-desc>${tr`Configura porcentajes de referencia para repartir los fondos de la comunidad entre colaboradores.`}</p>
          <div data-split-rows></div>
        </div>
        <div class="cg-donut-box">
          <svg class="cg-donut" viewBox="0 0 120 120" aria-hidden="true" data-donut></svg>
          <div class="cg-donut-legend" data-donut-legend></div>
        </div>
      </div>
    </section>

    <dialog class="cg-modal cg-payout-modal" data-payout-modal aria-labelledby="payout-modal-title">
      <div class="cg-modal-head">
        <h3 id="payout-modal-title">${tr`Enviar un pago único`}</h3>
        <button type="button" class="square" data-close-payout aria-label="${tr`Cerrar`}">${icon('close')}</button>
      </div>
      <form data-payout autocomplete="off">
        <label class="cg-search cg-payout-search">
          ${icon('search')}
          <input type="search" data-user-search placeholder="${tr`Buscar por nombre de usuario o ID`}" aria-label="${tr`Buscar destinatario por nombre de usuario o ID`}" maxlength="26">
        </label>
        <div class="cg-search-results" data-user-results hidden></div>
        <div class="cg-selected-recipient" data-selected-box hidden>
          <div data-selected-card></div>
          <button type="button" class="btn" data-clear-recipient>${tr`Cambiar`}</button>
        </div>
        <input type="hidden" name="recipient">
        <div class="cg-payout-fields">
          <label>${tr`Modo de cálculo`}
            <select name="calcMode" data-calc-mode>
              <option value="amount">${tr`Monto fijo (Stars)`}</option>
              <option value="percent">${tr`Porcentaje del saldo (%)`}</option>
            </select>
          </label>
          <label><span data-amount-label>${tr`Cantidad de Stars`}</span>
            <input name="amount" inputmode="numeric" maxlength="16" required placeholder="${tr`Cantidad entera`}">
          </label>
        </div>
        <small class="cg-calc-preview" data-calc-preview></small>
        <div class="cg-payout-actions">
          <button type="button" class="btn" data-self>${icon('user')} ${tr`Usar mi cuenta`}</button>
          <button class="btn primary" type="submit">${tr`Siguiente`}</button>
        </div>
      </form>
    </dialog>
  </section>`;
}

export function bind(root, { api, clubId, clubName = tr`Comunidad`, members = [], games = [], ownerId, ownerHandle = '', person, esc = (s) => String(s ?? ''), icon, valid }) {
  const find = (sel) => root.querySelector(sel);
  const mode = root.dataset.fundsMode || 'fondos';
  const key = 'rg.starPayout.' + ownerId + '.' + clubId;
  const splitKey = 'rg.starSplits.' + ownerId + '.' + clubId;
  const live = () => root.isConnected && valid();
  const play = (op, data = {}) => api(op, { clubId, ...data }, 'play');
  let balance = null, busy = false, draft = null, ledger = null, salesPage = 1;
  let selectedProfile = null, splitMode = 'group', pickingSplit = false;

  function message(text, type = '') {
    const status = find('[data-message]');
    if (!status) return;
    status.textContent = text;
    status.dataset.kind = type;
  }

  function syncHead(funds) {
    cachedClub = clubId;
    if (cachedResult) cachedResult.funds = funds;
    document.querySelectorAll('[data-head-funds]').forEach((el) => (el.textContent = num(funds)));
  }

  function showBalance(result) {
    if (!Number.isSafeInteger(result?.funds) || result.funds < 0 ||
        (result.clubId != null && result.clubId !== clubId)) throw new Error('funds');
    balance = result.funds;
    ledger = result;
    cachedClub = clubId;
    cachedResult = result;
    root.querySelectorAll('[data-balance]').forEach((el) => (el.textContent = num(balance)));
    syncHead(balance);
    if (mode === 'ingresos') renderSummary();
    if (mode === 'ventas') renderSales();
    if (mode === 'fondos') renderSplits();
  }

  function denied(status) {
    if (status === 401) message(tr`Tu sesión caducó. Inicia sesión otra vez.`, 'error');
    else if (status === 403) message(tr`Solo el propietario activo puede consultar fondos o enviar pagos.`, 'error');
    else return false;
    return true;
  }

  function renderSummary() {
    const days = Number(find('[data-rev-period]')?.value || 7);
    const cutoff = Math.floor(Date.now() / 1000) - days * 86400;
    const sales = (ledger?.sales || []).filter((s) => s.stamp >= cutoff);
    const payouts = (ledger?.payments || []).filter((p) => p.stamp >= cutoff);
    const salesSum = sales.reduce((a, b) => a + (b.price || 0), 0);
    const playSum = Number(ledger?.playStars?.[days] || 0);
    const paySum = payouts.reduce((a, b) => a + (b.amount || 0), 0);
    const set = (k, v) => {
      const el = find(`[data-rev="${k}"]`);
      if (el) el.textContent = num(v);
    };
    set('sales', salesSum);
    set('play', playSum);
    set('payouts', paySum ? -paySum : 0);
    set('net', salesSum + playSum - paySum);
  }

  function renderSales() {
    const box = find('[data-sales-rows]');
    if (!box) return;
    const rows = ledger?.sales || [];
    const perPage = 10;
    const pages = Math.max(1, Math.ceil(rows.length / perPage));
    salesPage = Math.min(Math.max(1, salesPage), pages);
    if (!rows.length) {
      box.innerHTML = `<p class="cg-empty">${tr`Aún no hay ventas de objetos o pases registradas para esta comunidad.`}</p>`;
      const foot = find('[data-sales-foot]');
      if (foot) foot.hidden = true;
      return;
    }
    const slice = rows.slice((salesPage - 1) * perPage, salesPage * perPage);
    box.innerHTML = slice.map((r) => {
      const date = new Date(r.stamp * 1000).toLocaleString(region, { dateStyle: 'short', timeStyle: 'short' });
      const who = r.buyerHandle ? `@${esc(r.buyerHandle)}` : tr`Cuenta #${r.buyer}`;
      const gameTitle = games.find((g) => g.id === r.game)?.title || r.game || '';
      const kindLabel = { gamepass: tr`Pase`, product: tr`Producto`, asset: tr`Objeto`, bundle: tr`Paquete` }[r.kind] || tr`Objeto`;
      return `<div class="cg-sales-row">
        <small>${esc(date)}</small>
        <span>${who}</span>
        <span><b>${esc(r.name || `${kindLabel} #${r.item}`)}</b>${gameTitle ? `<small>${esc(gameTitle)}</small>` : ''}</span>
        <b class="cg-star-amt">${icon('star')}${num(r.price)}</b>
      </div>`;
    }).join('');
    const foot = find('[data-sales-foot]');
    if (foot) {
      foot.hidden = rows.length <= perPage;
      find('[data-sales-count]').textContent = `${rows.length} ${rows.length === 1 ? tr`transacción` : tr`transacciones`}`;
      find('[data-sales-page]').textContent = `${salesPage} / ${pages}`;
      find('[data-sales-step="-1"]').disabled = salesPage <= 1;
      find('[data-sales-step="1"]').disabled = salesPage >= pages;
    }
  }

  function readSplits() {
    try {
      const raw = JSON.parse(localStorage.getItem(splitKey) || '[]');
      return Array.isArray(raw) ? raw.filter((x) => positive(x.userId) && Number.isInteger(x.pct) && x.pct > 0 && x.pct <= 100) : [];
    } catch {
      return [];
    }
  }

  function writeSplits(list) {
    try {
      localStorage.setItem(splitKey, JSON.stringify(list.slice(0, 12)));
    } catch {}
  }

  function renderSplits() {
    const rowsBox = find('[data-split-rows]');
    const svg = find('[data-donut]');
    const legend = find('[data-donut-legend]');
    if (!rowsBox || !svg || !legend) return;
    const list = readSplits();
    const used = Math.min(100, list.reduce((a, b) => a + b.pct, 0));
    const reserve = Math.max(0, 100 - used);
    const desc = find('[data-split-desc]');
    if (desc) {
      desc.textContent = splitMode === 'games'
        ? (games.length
            ? tr`Experiencias asociadas: ${games.map((g) => g.title).join(', ')}. Los ingresos netos se consolidan en los fondos del grupo.`
            : tr`Esta comunidad aún no tiene experiencias oficiales publicadas.`)
        : tr`Asigna porcentajes de referencia a tus colaboradores y envía pagos con un clic desde el saldo actual.`;
    }
    const reserveRow = `<div class="cg-split-row cg-split-reserve">
      <div><b>${esc(clubName)}</b><small>${tr`Reserva del grupo`}</small></div>
      <div class="cg-split-controls"><b>${reserve} %</b></div>
    </div>`;
    const itemsHtml = list.map((item, idx) => {
      const share = balance ? Math.floor((balance * item.pct) / 100) : 0;
      return `<div class="cg-split-row" data-split-user="${item.userId}">
        <div>
          <b>${esc(item.handle ? '@' + item.handle : 'ID ' + item.userId)}</b>
          <small>ID ${item.userId}${balance !== null ? tr` · equivale a ${stars(share)}` : ''}</small>
        </div>
        <div class="cg-split-controls">
          <label class="cg-pct-input"><input type="number" min="1" max="100" value="${item.pct}" data-split-pct="${idx}" aria-label="${tr`Porcentaje para ${esc(item.handle || item.userId)}`}"><span>%</span></label>
          ${share > 0 ? `<button type="button" class="btn" data-pay-split="${idx}">${tr`Enviar ${num(share)}`}</button>` : ''}
          <button type="button" class="btn" data-del-split="${idx}" aria-label="${tr`Quitar colaborador`}">✕</button>
        </div>
      </div>`;
    }).join('');
    rowsBox.innerHTML = reserveRow + itemsHtml;

    const segments = [
      { label: clubName, pct: reserve, color: ringColors[0] },
      ...list.map((x, i) => ({ label: x.handle ? '@' + x.handle : 'ID ' + x.userId, pct: x.pct, color: ringColors[(i + 1) % ringColors.length] })),
    ].filter((s) => s.pct > 0);
    const r = 44, c = 2 * Math.PI * r;
    let offset = 0;
    svg.innerHTML = `<circle cx="60" cy="60" r="${r}" fill="none" stroke="var(--cg-card)" stroke-width="15"/>` +
      segments.map((s) => {
        const len = (s.pct / 100) * c;
        const circle = `<circle cx="60" cy="60" r="${r}" fill="none" stroke="${s.color}" stroke-width="15" stroke-dasharray="${len} ${c - len}" stroke-dashoffset="${-offset}" transform="rotate(-90 60 60)"/>`;
        offset += len;
        return circle;
      }).join('') +
      `<text x="60" y="57" text-anchor="middle" fill="currentColor" font-size="13" font-weight="700">${used ? used + '%' : '100%'}</text>
       <text x="60" y="72" text-anchor="middle" fill="var(--muted)" font-size="9">${used ? tr`asignado` : tr`grupo`}</text>`;
    legend.innerHTML = segments.map((s) => `<span><i style="background:${s.color}"></i>${esc(s.label)} · <b>${s.pct}%</b></span>`).join('');
  }

  async function load() {
    if (busy || !live()) return;
    busy = true;
    root.setAttribute('aria-busy', 'true');
    message(tr`Consultando fondos…`);
    try {
      const result = await play('starFunds', { ledger: true }).catch((err) =>
        err.status === 400 ? play('starFunds') : Promise.reject(err),
      );
      if (!live()) return;
      showBalance(result);
      message('');
      if (mode === 'fondos') {
        const saved = pending();
        if (saved) showReview(saved);
        else if (!balance) message(tr`La comunidad todavía no tiene Stars disponibles para enviar.`);
      }
    } catch (err) {
      if (live() && !denied(err.status)) message(tr`No se pudo consultar el saldo de la comunidad. Vuelve a intentarlo.`, 'error');
    } finally {
      busy = false;
      if (live()) root.setAttribute('aria-busy', 'false');
    }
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
    } catch {}
  }

  if (mode === 'ingresos') {
    find('[data-rev-period]')?.addEventListener('change', renderSummary);
    if (positive(clubId) && positive(ownerId)) load();
    return;
  }

  if (mode === 'ventas') {
    root.addEventListener('click', (e) => {
      const step = e.target.closest('[data-sales-step]');
      if (step) {
        salesPage += Number(step.dataset.salesStep);
        renderSales();
      }
      if (e.target.closest('[data-sales-csv]')) {
        const rows = ledger?.sales || [];
        const csv = [
          tr`Fecha UTC,Comprador ID,Usuario,Juego,Tipo,Articulo,Stars`,
          ...rows.map((r) => [new Date(r.stamp * 1000).toISOString(), r.buyer, r.buyerHandle || '', r.game || '', r.kind || '', `"${String(r.name || r.item).replaceAll('"', '""')}"`, r.price].join(',')),
        ].join('\r\n');
        const a = document.createElement('a');
        a.download = `rome-ventas-comunidad-${clubId}.csv`;
        a.href = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }));
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      }
    });
    if (positive(clubId) && positive(ownerId)) load();
    return;
  }

  const modal = find('[data-payout-modal]');
  const form = find('[data-payout]'), review = find('[data-review]');
  const recipient = form.elements.recipient, amount = form.elements.amount, calcMode = form.elements.calcMode;
  const searchInput = find('[data-user-search]'), resultsBox = find('[data-user-results]');
  const selectedBox = find('[data-selected-box]'), selectedCard = find('[data-selected-card]');
  const refresh = find('[data-refresh]'), pay = find('[data-pay]'), edit = find('[data-edit]');

  function lock(on) {
    busy = on;
    root.setAttribute('aria-busy', String(on));
    root.querySelectorAll('button,input,select').forEach((el) => {
      if (!el.hasAttribute('data-close-payout')) el.disabled = on;
    });
    refresh.disabled = on || !review.hidden;
  }

  function selectRecipient(profile) {
    selectedProfile = profile;
    recipient.value = String(profile.userId);
    resultsBox.hidden = true;
    searchInput.closest('.cg-payout-search').hidden = true;
    selectedBox.hidden = false;
    selectedCard.innerHTML = profile.handle
      ? `${person(profile, false)}<small>ID ${profile.userId}</small>`
      : `<b>${tr`Cuenta #${profile.userId}`}</b>`;
    if (pickingSplit) {
      const list = readSplits();
      if (!list.some((x) => x.userId === profile.userId)) {
        const used = list.reduce((a, b) => a + b.pct, 0);
        if (used >= 100) {
          message(tr`Reduce otro porcentaje antes de añadir un colaborador nuevo.`, 'error');
        } else {
          list.push({ userId: profile.userId, handle: profile.handle || '', pct: Math.min(10, 100 - used) });
          writeSplits(list);
          renderSplits();
        }
      }
      pickingSplit = false;
      if (modal.open) modal.close();
      return;
    }
    updateCalcPreview();
    amount.focus();
  }

  function clearRecipient() {
    selectedProfile = null;
    recipient.value = '';
    selectedBox.hidden = true;
    searchInput.closest('.cg-payout-search').hidden = false;
    searchInput.value = '';
    resultsBox.hidden = true;
    updateCalcPreview();
    searchInput.focus();
  }

  function computedStars() {
    const raw = integer(amount.value.trim());
    if (!raw || balance === null) return null;
    if (calcMode.value === 'percent') {
      if (raw > 100) return null;
      return Math.floor((balance * raw) / 100);
    }
    return raw;
  }

  function updateCalcPreview() {
    const label = find('[data-amount-label]');
    const preview = find('[data-calc-preview]');
    const pct = calcMode.value === 'percent';
    label.textContent = pct ? tr`Porcentaje del fondo (1 a 100 %)` : tr`Cantidad de Stars`;
    amount.placeholder = pct ? tr`Ej. 25` : tr`Cantidad entera`;
    if (pickingSplit) {
      preview.textContent = tr`Busca y pulsa un usuario para añadirlo a las divisiones del grupo.`;
      return;
    }
    const val = computedStars();
    if (!val || balance === null) {
      preview.textContent = balance !== null ? tr`Disponible en el grupo: ${stars(balance)}` : '';
      return;
    }
    preview.textContent = val > balance
      ? tr`Supera el saldo disponible (${stars(balance)}).`
      : tr`Se enviarán ${stars(val)} · Quedarán ${stars(balance - val)} en el grupo.`;
  }

  function showReview(payment, profile) {
    draft = payment;
    const retry = !!draft.requestId;
    if (modal.open) modal.close();
    review.hidden = false;
    find('#funds-review').textContent = retry ? tr`Pago pendiente de confirmación` : tr`Confirmar pago único`;
    find('[data-person]').innerHTML = profile?.handle ? person(profile, false) : '';
    find('[data-number]').textContent = 'ID ' + payment.userId + (payment.userId === ownerId ? tr` · Tu cuenta` : '');
    find('[data-total]').textContent = stars(payment.amount);
    find('[data-hint]').textContent = retry
      ? tr`No se recibió la confirmación. Reintenta este mismo pago para comprobar el resultado sin duplicarlo.`
      : (profile?.handle ? '' : tr`El perfil no es visible públicamente. Verifica el ID antes de pagar. `) +
        (balance !== null ? tr`Tras el pago quedarían ${stars(Math.max(0, balance - payment.amount))} en la comunidad.` : '');
    edit.hidden = retry;
    pay.textContent = retry ? tr`Reintentar el mismo pago` : tr`Enviar ${stars(payment.amount)}`;
    find('#funds-review').focus();
  }

  let searchTimer;
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    const q = searchInput.value.trim().replace(/^@/, '');
    if (!q) {
      const quick = members.filter((m) => positive(m.userId)).slice(0, 6);
      if (!quick.length) {
        resultsBox.hidden = true;
        return;
      }
      resultsBox.hidden = false;
      resultsBox.innerHTML = quick.map((m) =>
        `<button type="button" class="cg-search-hit" data-pick-id="${m.userId}" data-pick-handle="${esc(m.handle || '')}">${person(m, false)}<small>ID ${m.userId}</small></button>`
      ).join('');
      return;
    }
    searchTimer = setTimeout(async () => {
      const numId = integer(q);
      const hits = new Map();
      for (const m of members) {
        if (positive(m.userId) && ((m.handle || '').toLowerCase().includes(q.toLowerCase()) || String(m.userId) === q)) {
          hits.set(m.userId, m);
        }
      }
      try {
        if (numId) {
          const prof = await api('profile', { id: numId }).catch(() => null);
          if (prof?.userId) hits.set(prof.userId, prof);
          else hits.set(numId, { userId: numId, handle: '' });
        }
        if (q.length >= 2) {
          const found = await api('find', { query: q }).catch(() => null);
          for (const u of found?.list || (Array.isArray(found) ? found : [])) {
            if (positive(u.userId)) hits.set(u.userId, u);
          }
        }
      } catch {}
      if (!live()) return;
      const arr = [...hits.values()].slice(0, 8);
      resultsBox.hidden = !arr.length;
      resultsBox.innerHTML = arr.map((u) =>
        `<button type="button" class="cg-search-hit" data-pick-id="${u.userId}" data-pick-handle="${esc(u.handle || '')}">${u.handle ? person(u, false) : `<b>ID ${u.userId}</b>`}<small>ID ${u.userId}</small></button>`
      ).join('');
    }, 180);
  });

  searchInput.addEventListener('focus', () => searchInput.dispatchEvent(new Event('input')));

  resultsBox.addEventListener('click', (e) => {
    const hit = e.target.closest('[data-pick-id]');
    if (!hit) return;
    const uid = Number(hit.dataset.pickId);
    const known = members.find((m) => m.userId === uid) || { userId: uid, handle: hit.dataset.pickHandle || '' };
    selectRecipient(known);
  });

  find('[data-clear-recipient]').onclick = clearRecipient;
  calcMode.onchange = updateCalcPreview;
  amount.oninput = updateCalcPreview;

  find('[data-open-payout]').onclick = () => {
    if (busy || !review.hidden) return;
    pickingSplit = false;
    find('#payout-modal-title').textContent = tr`Enviar un pago único`;
    form.querySelector('.cg-payout-fields').hidden = false;
    form.querySelector('button[type="submit"]').hidden = false;
    clearRecipient();
    form.reset();
    updateCalcPreview();
    modal.showModal();
  };

  find('[data-close-payout]').onclick = () => {
    pickingSplit = false;
    modal.close();
  };

  refresh.onclick = load;
  find('[data-self]').onclick = () => {
    const selfMember = members.find((m) => m.userId === ownerId) || { userId: ownerId, handle: ownerHandle };
    selectRecipient(selfMember);
  };

  root.addEventListener('click', (e) => {
    const scopeBtn = e.target.closest('[data-split-scope]');
    if (scopeBtn) {
      splitMode = scopeBtn.dataset.splitScope;
      root.querySelectorAll('[data-split-scope]').forEach((b) => b.setAttribute('aria-pressed', String(b === scopeBtn)));
      renderSplits();
      return;
    }
    if (e.target.closest('[data-add-split]')) {
      if (busy) return;
      pickingSplit = true;
      find('#payout-modal-title').textContent = tr`Añadir colaborador a divisiones`;
      clearRecipient();
      form.querySelector('.cg-payout-fields').hidden = true;
      form.querySelector('button[type="submit"]').hidden = true;
      updateCalcPreview();
      modal.showModal();
      return;
    }
    const delBtn = e.target.closest('[data-del-split]');
    if (delBtn) {
      const list = readSplits();
      list.splice(Number(delBtn.dataset.delSplit), 1);
      writeSplits(list);
      renderSplits();
      return;
    }
    const paySplit = e.target.closest('[data-pay-split]');
    if (paySplit && balance) {
      const item = readSplits()[Number(paySplit.dataset.paySplit)];
      if (!item) return;
      const val = Math.floor((balance * item.pct) / 100);
      if (val > 0) {
        const known = members.find((m) => m.userId === item.userId) || { userId: item.userId, handle: item.handle };
        showReview({ userId: item.userId, amount: val }, known);
      }
    }
  });

  root.addEventListener('change', (e) => {
    if (e.target.dataset.splitPct !== undefined) {
      const idx = Number(e.target.dataset.splitPct);
      const list = readSplits();
      if (!list[idx]) return;
      const others = list.reduce((a, b, i) => a + (i === idx ? 0 : b.pct), 0);
      const val = Math.max(1, Math.min(100 - others, Math.trunc(Number(e.target.value) || 1)));
      list[idx].pct = val;
      writeSplits(list);
      renderSplits();
    }
  });

  form.onsubmit = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!live() || busy || balance === null) return;
    const typedId = integer(searchInput.value.trim());
    const userId = integer(recipient.value.trim()) || typedId;
    const value = computedStars();
    if (!userId || !value || value > balance) {
      (!userId ? searchInput : amount).focus();
      return message(!userId ? tr`Selecciona un usuario o escribe un ID público válido.` : !value
        ? tr`Escribe una cantidad válida mayor que cero.` : tr`El pago supera los fondos disponibles del grupo.`, 'error');
    }
    lock(true);
    message(tr`Comprobando destinatario…`);
    try {
      const profile = selectedProfile?.userId === userId && selectedProfile.handle
        ? selectedProfile
        : await api('profile', { id: userId }).catch((error) => {
            if (error.status !== 404 && error.status !== 403) throw error;
            return null;
          });
      if (!live()) return;
      if (profile && profile.userId !== userId) throw new Error('profile');
      message('');
      showReview({ userId, amount: value }, profile);
    } catch (err) {
      if (live() && !denied(err.status)) message(tr`No se pudo consultar el perfil del destinatario. Inténtalo otra vez.`, 'error');
    } finally {
      if (live()) lock(false);
    }
  };

  edit.onclick = () => {
    if (!draft || draft.requestId || busy || !live()) return;
    draft = null;
    review.hidden = true;
    lock(false);
  };

  pay.onclick = async () => {
    if (busy || !live() || !draft || review.hidden) return;
    lock(true);
    let payment;
    try {
      const saved = pending();
      if (saved && (saved.requestId !== draft.requestId || saved.userId !== draft.userId || saved.amount !== draft.amount)) {
        showReview(saved);
        return;
      }
      if (!saved && draft.requestId) {
        message(tr`Este pago ya se revisó en otra pestaña. Actualiza el saldo.`, 'error');
        review.hidden = true;
        return;
      }
      const confirmed = saved || { ...draft, requestId: crypto.randomUUID() };
      if (!saved) localStorage.setItem(key, JSON.stringify(confirmed));
      payment = confirmed;
      message(tr`Enviando Stars…`);
      const result = await play('starPayout', payment);
      if (result?.userId !== payment.userId || result.amount !== payment.amount) throw new Error('receipt');
      if (live()) showBalance(result);
      clearPending(payment.requestId);
      if (!live()) return;
      draft = null;
      review.hidden = true;
      form.reset();
      message(tr`Enviaste ${stars(payment.amount)} a la cuenta con ID ${payment.userId}.`, 'success');
    } catch (err) {
      if (!live()) return;
      if (!payment) {
        message(tr`El navegador no permite guardar la referencia del pago. Revisa el almacenamiento.`, 'error');
      } else if (!denied(err.status)) {
        if ([400, 404, 409].includes(err.status)) {
          clearPending(payment.requestId);
          draft = null;
          review.hidden = true;
          message(err.status === 404 ? tr`No se encontró una cuenta activa con ese ID.` :
            err.status === 409 ? tr`No se pudo completar el pago. Actualiza el saldo y comprueba la cantidad.` :
              tr`Revisa el destinatario y la cantidad antes de enviar.`, 'error');
        } else {
          showReview(payment);
          message(err.status === 429 ? tr`Espera un minuto antes de reintentar.` : '', 'error');
        }
      }
    } finally {
      if (live()) lock(false);
    }
  };

  if (!positive(clubId) || !positive(ownerId)) message(tr`No se pudo identificar la comunidad o la cuenta.`, 'error');
  else load();
}

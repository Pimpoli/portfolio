// El juego sólo puede solicitar un artículo. Precio, cuenta y cobro pertenecen al portal.
import { tr } from './idioma.js?v=1';
export function gameShop(frame, play, tell, toast, game, ticket, userId, shop) {
  const keys = new Set((shop?.entitlements || []).map(i => i.kind + ':' + i.id));
  const items = (shop?.items || []).map(i => ({...i, owned: keys.has(i.kind + ':' + i.id)}));
  const receipts = shop?.receipts || [];
  const pending = new Set(receipts.map(r => r.purchaseId));
  const processing = new Set();
  let dialog, stopped = false, balance = shop?.stars, busy = false, uncertain = false;
  const current = () => !stopped && frame.isConnected;
  function close() {
    dialog?.close();
    dialog?.remove();
    dialog = null;
  }
  async function acknowledge(id) {
    if (!pending.has(id) || processing.has(id)) return;
    processing.add(id);
    try {
      await play('starAck', {purchaseId:id});
      pending.delete(id);
    } catch {
      if (current()) toast(tr`Tu compra se guardó. Se verificará al volver a entrar.`);
    } finally { processing.delete(id); }
  }
  function prompt({kind,id,requestId}) {
    if (!current() || typeof requestId !== 'string' || !/^[\w-]{1,64}$/.test(requestId)) return;
    const item = items.find(i => i.kind === kind && i.id === id);
    const finish = (status, purchaseId) => {
      if (current()) tell('purchaseResult', {requestId,kind,id,status,purchaseId,price:item?.price});
    };
    if (dialog || busy || uncertain || !userId || !item) {
      if (!busy && !dialog) toast(uncertain ? tr`Vuelve a entrar para verificar la compra pendiente.` :
        !userId ? tr`Inicia sesión para comprar con Star.` : tr`Artículo no disponible.`);
      return finish('failed');
    }
    if (item.owned) return finish('owned');
    if (kind === 'product' && pending.size) {
      toast(tr`El juego está procesando tu compra anterior.`);
      return finish('failed');
    }
    const box = dialog = document.createElement('dialog');
    box.className = 'game-star-purchase';
    box.setAttribute('aria-labelledby', 'star-confirm-title');
    box.innerHTML = `<small></small><h2 id="star-confirm-title"></h2><p></p><div><button autofocus class="btn">${tr`Cancelar`}</button><button class="btn primary"></button></div>`;
    box.querySelector('small').textContent = 'ROME Games · ' + game.title;
    box.querySelector('h2').textContent = item.name;
    box.querySelector('p').textContent = tr`Saldo de tu cuenta · ${balance} Star`;
    const [cancel, buy] = box.querySelectorAll('button');
    buy.textContent = tr`Comprar por ${item.price} Star`;
    buy.disabled = balance < item.price;
    if (buy.disabled) box.querySelector('p').textContent += tr` · Saldo insuficiente`;
    function dismiss() {
      if (box !== dialog || busy) return;
      close();
      finish('cancelled');
    }
    cancel.onclick = dismiss;
    box.oncancel = e => { e.preventDefault(); dismiss(); };
    buy.onclick = async e => {
      if (!e.isTrusted || box !== dialog || busy || !current() || !box.open || document.hidden) return;
      busy = cancel.disabled = buy.disabled = true;
      buy.textContent = tr`Procesando…`;
      const args = {ticket,kind,id,requestId:crypto.randomUUID(),expectedPrice:item.price};
      try {
        let result;
        try { result = await play('starBuy',args); }
        catch (err) {
          if (!current() || err.status < 500) throw err;
          result = await play('starBuy',args); // Repetir la misma operación nunca vuelve a cobrar.
        }
        if (!current()) return;
        const r = result.receipt;
        if (r?.id !== id || r.kind !== kind || r.price !== item.price || r.userId !== userId ||
            typeof r.purchaseId !== 'string' || !/^[\w-]{32}$/.test(r.purchaseId) ||
            !Number.isSafeInteger(result.stars) || result.stars < 0) throw new Error('receipt');
        balance = result.stars;
        if (kind === 'product') pending.add(r.purchaseId);
        else item.owned = true;
        finish('purchased',r.purchaseId);
        toast(tr`Compra confirmada · Saldo de ${balance} Star`);
      } catch (err) {
        if (!current()) return;
        uncertain = !err.status || err.status >= 500;
        toast(uncertain ? tr`Vuelve a entrar para comprobar el pago antes de comprar otra vez.` :
          tr`No se completó la compra. Comprueba el saldo y el precio al volver a entrar.`);
        finish('failed');
      } finally {
        busy = false;
        close();
      }
    };
    // El modal abre en el documento superior. El juego no puede confirmar ni cambiar el precio.
    document.exitPointerLock?.();
    frame.parentNode.append(box);
    box.showModal();
  }
  return {catalog:{items,receipts}, prompt, acknowledge, stop() { stopped = true; close(); }};
}

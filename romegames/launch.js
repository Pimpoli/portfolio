import { tr } from './idioma.js?v=1';
import { escapeHtml as esc } from './accounts.js?v=27';
import { appleTouch, chooseMode, modes, validMode, graphicsHistory } from './graphics.js?v=3';
import { Juegos } from './direcciones.js?v=1';
import { request } from './api.js?v=14';
import { gameShop } from './game-stars.js?v=3';
import { costume } from './winter.js?v=20';
import { wornPieces } from './zonas.js?v=14';
import { garments } from './items.js?v=25';
import { baseLook, resolve, gameAvatar, items, fabrics } from './appearance.js?v=24';
import { imagen } from './imagen.js?v=3';
import { persona } from './persona-juego.js?v=5';

export function cloudKey(profile, game) {
  return 'rg.cloud.' + profile?.id + '.' + game.id;
}
export function cloudSupported(game) {
  return ['meteor-miner', 'press-the-button', 'press-the-button-beta', 'build-a-mountain'].includes(game.id);
}
export function cloudOn(profile, game) {
  if (!profile?.id || !cloudSupported(game)) return false;
  try {
    return localStorage.getItem(cloudKey(profile, game)) !== 'off';
  } catch {
    return true;
  }
}

// Copia únicamente los JSON del juego antiguo. La base original se conserva intacta.
async function previous(id) {
  const pattern =
    id === 'meteor-miner'
      ? /^ds_MeteorMiner(?:%5F|_)v1_{1,2}[\w%-]{1,110}\.json$/
      : id === 'press-the-button'
        ? /^ds_PlayerData(?:%5F|_)V[26](?:(?:%5F|_)Studio)?_{1,2}[\w%-]{1,110}\.json$/
        : null;
  if (!pattern || !window.indexedDB) return {};
  const folder = id === 'meteor-miner' ? 'Meteor Miner' : 'PressTheButton';
  const roots = ['rome', 'godot'].map((engine) => '/userfs/' + engine + '/app_userdata/' + folder + '/');
  const stamps = {};
  return new Promise((resolve) => {
    const open = indexedDB.open('/userfs');
    open.onerror = open.onblocked = () => resolve({});
    open.onupgradeneeded = () => open.transaction.abort();
    open.onsuccess = () => {
      const db = open.result;
      if (!db.objectStoreNames.contains('FILE_DATA')) {
        db.close();
        resolve({});
        return;
      }
      const tx = db.transaction('FILE_DATA'),
        cursor = tx.objectStore('FILE_DATA').openCursor(),
        result = {};
      let size = 0;
      cursor.onsuccess = () => {
        const row = cursor.result;
        if (!row) return;
        const path = String(row.key),
          root = roots.find((prefix) => path.startsWith(prefix));
        const name = root ? path.slice(root.length) : '';
        const stamp = Number(row.value.timestamp) || 0;
        if (pattern.test(name) && row.value.contents && (!(name in stamps) || stamps[name] < stamp)) {
          stamps[name] = stamp;
          try {
            const bytes = new Uint8Array(row.value.contents);
            if ((size += bytes.length) > 380000 || Object.keys(result).length >= 32) {
              tx.abort();
              return;
            }
            JSON.parse(new TextDecoder().decode(bytes));
            let str = '';
            for (let i = 0; i < bytes.length; i += 8000) str += String.fromCharCode(...bytes.subarray(i, i + 8000));
            result[name] = btoa(str);
          } catch {}
        }
        row.continue();
      };
      tx.oncomplete = () => {
        db.close();
        resolve(result);
      };
      tx.onabort = () => {
        db.close();
        resolve({});
      };
    };
    setTimeout(() => resolve({}), 3500);
  });
}

export function launch(frame, game, info, { token, profile, toast, ready, mode, room }, signal) {
  const history = graphicsHistory(game);
  const automatic = mode === 'auto';
  const rescue = frame.parentNode.querySelector('[data-player="compat"]');
  const check = frame.parentNode.querySelector('[data-picture]');
  let restartWithGL = false;
  const origin = 'https://rome-' + game.id + Juegos;
  const play = (op, extra = {}) =>
    request('play', { op, game: game.id, ...extra }, token, op === 'launch' ? accessRequest.signal : undefined);
  const overlay = document.createElement('div');
  overlay.className = 'boot';
  overlay.innerHTML = `<div class="boot-body">${imagen(game.icon, { ancho: '112px' })}<h2>${esc(game.title)}</h2>
    <p role="status"></p><small data-boot="api" hidden></small><progress aria-label="${tr`Carga del juego`}" max="100"></progress><small></small>
    <div class="boot-buttons" hidden><button class="btn primary" data-boot="retry">${tr`Reintentar`}</button>
    <button class="btn" data-boot="safe">${tr`Usar WebGL 2`}</button><a class="btn" href="#juego/${game.gameId || game.id}">${tr`Salir`}</a></div>
    <div class="boot-choice" hidden><button class="btn primary" data-boot="cloud"></button>
    <button class="btn" data-boot="device"></button><a class="btn" href="#juego/${game.gameId || game.id}">${tr`Salir`}</a></div></div>`;
  frame.after(overlay);
  const $ = (s) => overlay.querySelector(s),
    title = $('p'),
    note = $('progress + small'),
    apiNote = $('[data-boot=api]'),
    activeApi = frame.closest('main')?.querySelector('[data-active-api]'),
    bar = $('progress'),
    buttons = $('.boot-buttons'),
    choice = $('.boot-choice');
  let lastFrame = 0,
    hasOutfit = false,
    serial = 0,
    pulse,
    exitTimer,
    accessRequest,
    startedAt,
    progressAt,
    slow,
    ticket,
    active = false,
    renderer = '',
    simple = false,
    cloud = false,
    rev = 0,
    initialized = false,
    saveScope = '',
    save = {},
    legacySave = {},
    saved = Promise.resolve(),
    writing = false,
    pending = null,
    readyOnce = false,
    phase = '',
    lastProgress = 0;
  const tell = (type, data = {}) => frame.contentWindow?.postMessage({ rome: 1, type, ...data }, origin);
  // En Chrome algunos toques se entregan al iframe en vez de entrar en el lienzo.
  // Un evento recibido dentro del juego nunca burbujea al documento exterior.
  let frameTouch = false;
  function passFrameTouch(event) {
    if (!frameTouch || !active || !readyOnce || !event.isTrusted || event.target !== frame) return;
    const rect = frame.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const rotated = frame.parentElement.classList.contains('sideways');
    const points = Array.from(event.changedTouches, (t) => {
      const x = (t.clientX - rect.left) / rect.width;
      const y = (t.clientY - rect.top) / rect.height;
      return [t.identifier, rotated ? y : x, rotated ? 1 - x : y];
    });
    if (event.cancelable) event.preventDefault();
    tell('frameTouch', { event: event.type, points });
  }
  for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel'])
    frame.addEventListener(type, passFrameTouch, { signal, passive: false });
  function backToGame() {
    if (!active || signal.aborted) return;
    active = false;
    clear();
    location.hash = restartWithGL ? '#jugar/' + (game.gameId || game.id) + '/webgl2' : '#juego/' + (game.gameId || game.id);
  }
  function waitForExit() {
    title.textContent = tr`Cerrando la partida…`;
    note.textContent = '';
    buttons.hidden = choice.hidden = bar.hidden = true;
    overlay.hidden = false;
    exitTimer = setTimeout(backToGame, 4200);
  }
  let gracefulExit = false;
  function useGL() {
    if (!active || !readyOnce || exitTimer || renderer !== 'WebGPU') return;
    history.failed('webgpu');
    restartWithGL = true;
    if (check) check.hidden = true;
    if (!gracefulExit) return backToGame();
    waitForExit();
    tell('quit');
  }
  rescue?.addEventListener('click', useGL, {signal});
  check?.querySelector('[data-recover]').addEventListener('click', useGL, {signal});
  check?.querySelector('[data-visible]').addEventListener('click', () => {
    if (readyOnce && active && renderer === 'WebGPU') history.confirm();
    check.hidden = true;
    frame.focus();
  }, {signal});
  frame.closest('main')?.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (!link || !active || !readyOnce || !gracefulExit ||
        link.getAttribute('href') !== '#juego/' + (game.gameId || game.id) ||
        event.defaultPrevented || event.button || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey)
      return;
    event.preventDefault();
    if (exitTimer) return;
    link.focus({ preventScroll: true });
    waitForExit();
    tell('quit');
  }, { signal });
  function clear() {
    if (check) check.hidden = true;
    if (rescue) rescue.hidden = true;
    shop?.stop();
    shop = null;
    clearTimers();
  }
  function clearTimers() {
    pauseTime();
    clearTimeout(exitTimer);
    exitTimer = null;
    accessRequest?.abort();
    clearInterval(slow);
    clearInterval(pulse);
  }
  function reportBootFailure() {
    if (active && ticket && !readyOnce) play('error', {ticket}).catch(() => {});
  }
  function fail(message) {
    reportBootFailure();
    active = false;
    clear();
    overlay.hidden = false;
    bar.hidden = true;
    choice.hidden = true;
    buttons.hidden = false;
    title.textContent = message;
    note.textContent = tr`Puedes reintentar o volver a la ficha del juego.`;
    info.report('fallo');
    frame.src = 'about:blank';
  }
  function explainDelay() {
    if (readyOnce || !choice.hidden || signal.aborted || performance.now() - startedAt < 12000) return;
    const waiting = performance.now() - progressAt > 10000;
    const cause = !navigator.onLine && phase !== 'scene' ? tr`El navegador indica que no hay conexión. Comprueba tu red.`
      : !active ? tr`Aún faltan el acceso o los datos de la partida.`
      : phase === 'scene' ? tr`El motor está preparando la escena y la primera imagen.`
      : phase === 'download' ? (waiting ? tr`El porcentaje de descarga lleva unos segundos sin cambiar. Comprueba tu conexión.`
        : tr`Aún se están descargando los archivos del juego.`)
      : tr`El navegador aún está iniciando el motor gráfico.`;
    const message = tr`La carga está tardando más de lo habitual. ${cause} Seguiremos esperando.`;
    if (note.textContent !== message) note.textContent = message;
    buttons.hidden = false;
  }
  function watch() {
    startedAt = progressAt = performance.now();
    slow = setInterval(explainDelay, 1000);
  }
  let shop, username, userId, avatar, menuAvatar, maxPlayers, badge, online;
  // La sala donde corre la partida con más gente. Sin ella el juego va solo en este dispositivo.
  async function findRoom() {
    if (!(maxPlayers > 1)) return null;
    const answer = await play('roomOnline', room && token ? { ticket, room } : { ticket }).catch((e) =>
      ({ offline: e.status === 409 ? 'room' : 'down' }));
    if (signal.aborted) return null;
    if (Number.isInteger(answer.port) && typeof answer.token === 'string')
      return { url: (answer.entry || origin.replace('http', 'ws') + '/sala') + '/' + answer.port, pase: answer.token };
    if (answer.offline)
      toast({ room: tr`Esa sala está llena o ya se cerró. Juegas por tu cuenta.`,
        full: tr`Ahora no caben más salas online. Juegas por tu cuenta.` }[answer.offline] ||
        tr`No se pudo entrar en la partida online. Juegas por tu cuenta.`);
    return null;
  }
  async function prepareCostume(look) {
    if (!look || !(wornPieces(look).length || look.extraWear?.length || look.tints || look.cap>=11 || look.back>=7 || look.glasses>=5 ||
        look.jacket>=9 || look.hair>=9 || look.neck || look.front || look.waist || look.pants===3)) return;
    try {
      const {gameCostume,gameLimbs} = await import('./figure.js?v=27');
      return [await gameCostume(look),gameLimbs];
    } catch { return null; }
  }
  // Solo el permiso de acceso es imprescindible. El avatar también tiene un modelo local.
  async function loadModel(look) {
    if (!look) return null;
    let timer;
    try {
      const models = await Promise.race([
        Promise.all([import('./studio.js?v=1').then(({ studio }) => studio[look.rig || 15]),prepareCostume(look)]),
        new Promise((resolve) => { timer = setTimeout(() => resolve(null), 6000); }),
      ]);
      if (models?.[1]) {
        look.costume=models[1][0];
        return models[1][1](look,models[0]);
      }
      return models?.[0] || null;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }
  async function accessFor(run) {
    try {
      return await play('launch');
    } catch (error) {
      // Repetir una sola vez si la red se interrumpió o el servicio se está reiniciando.
      if (![502, 503, 504].includes(error.status) && !(error instanceof TypeError) && error.name !== 'TimeoutError')
        throw error;
      if (run !== serial || signal.aborted) throw error;
      note.textContent = tr`Reconectando con Romevox…`;
      await new Promise((resolve) => setTimeout(resolve, 850));
      if (run !== serial || signal.aborted) throw error;
      return play('launch');
    }
  }
  let wearables = {},
    pulsed = false;
  const awards = new Map();
  function queueAward(key) {
    if (typeof key !== 'string' || !/^[a-z0-9][a-z0-9_-]{0,47}$/.test(key)) return;
    const reply = (status) => tell('awardResult', { key, status });
    if (!token) return reply('guest');
    if (!awards.has(key)) {
      if (awards.size >= 32) return reply('denied');
      awards.set(key, 'queued');
    }
    const state = awards.get(key);
    if (state === 'sending') return;
    if (state !== 'queued') return reply(state);
    if (!pulsed) return;
    const run = serial;
    awards.set(key, 'sending');
    play('grant', { ticket, key })
      .then(({ name, added }) => {
        if (run !== serial || !active || signal.aborted) return;
        awards.set(key, 'owned');
        reply(added ? 'granted' : 'owned');
        if (!added) return;
        const notice = document.createElement('div');
        notice.className = 'game-gift';
        notice.setAttribute('role', 'status');
        notice.textContent = tr`★ ${name} en tu inventario`;
        frame.parentElement.querySelector('.game-gift')?.remove();
        frame.after(notice);
        setTimeout(() => notice.remove(), 5200);
      })
      .catch((e) => {
        if (run !== serial || !active || signal.aborted) return;
        const denied = [400, 401, 403, 404].includes(e.status);
        if (denied) awards.set(key, 'denied');
        else awards.delete(key);
        reply(denied ? 'denied' : 'error');
      });
  }
  // Enviar los cambios de visibilidad en orden. El servidor mide los
  // segundos, deduplica sesiones y comprueba la entrega del juego.
  let creditOpen = false;
  let pendingTime = Promise.resolve();
  function pauseTime() {
    if (!creditOpen || !ticket) return;
    creditOpen = false;
    const ended = ticket;
    pendingTime = pendingTime.then(() => play('pulse', { ticket: ended, paused: true })).catch(() => {});
  }
  function heartbeat() {
    const run = serial;
    if (!document.hidden && active && readyOnce) {
      if (performance.now() - lastFrame > 55000) return pauseTime();
      const startedTicket = ticket;
      // Recuperar la plaza si se reasignó durante una pausa. Las salas elegidas
      // manualmente conservan sus controles y su propia opción de salir.
      const resumeAutomatic = pulsed && !creditOpen && !room;
      creditOpen = true; // La presencia de invitados también se pausa al ocultar la pestaña.
      pendingTime = pendingTime.then(() => play('pulse', { ticket: startedTicket }))
        .then(({ reward }) => {
          if (run !== serial || !active || signal.aborted) return;
          if (!pulsed || resumeAutomatic) {
            const selected = room;
            import('./salas.js?v=30').then(({joinParty, joinAutomatic}) => {
              if (signal.aborted || run !== serial || !active) return;
              if (selected && token) joinParty(frame.closest('main'), selected, play, startedTicket, signal);
              else return joinAutomatic(play, startedTicket, signal);
            }).catch(() => {
              if (selected && !signal.aborted) toast(tr`No se pudo abrir la sala. Puedes seguir jugando.`);
            });
          }
          pulsed = true;
          for (const [key, state] of awards) if (state === 'queued') queueAward(key);
          if (!reward) return;
          const item = items.find((i) => i.sku === reward.sku);
          const gained = (reward.stars || 0) + (reward.creatorSelf ? reward.creatorStars || 0 : 0);
          if (!gained && !item) return;
          const message = document.createElement('div');
          message.className = 'game-gift';
          message.setAttribute('role', 'status');
          message.textContent =
            [gained ? '★ +' + gained + (gained === 1 ? ' Star' : ' Stars') : '',
              item ? tr`${item.name} en tu inventario` : ''].filter(Boolean).join(' · ');
          frame.after(message);
          setTimeout(() => message.remove(), 4600);
        })
        .catch(() => {});
    }
  }
  function write(entries, attempt) {
    pending = { entries, attempt };
    if (writing) return;
    writing = true;
    saved = drain(serial);
  }
  async function drain(run) {
    try {
      while (pending) {
        const { entries: data, attempt } = pending;
        pending = null;
        const result = await play('save', { data, rev });
        rev = result.rev;
        if (run === serial && !signal.aborted) tell('saved', { attempt });
      }
    } catch (e) {
      pending = null;
      if (run !== serial || signal.aborted) return;
      if (e.status === 409) {
        cloud = false;
        toast(tr`Hay una partida más reciente en la nube. Vuelve a entrar para elegir cuál conservar.`);
      } else {
        toast(tr`No se sincronizó la última partida. Se conserva la copia del dispositivo.`);
        setTimeout(() => {
          if (run === serial && !signal.aborted) tell('retrySync');
        }, 20000);
      }
    } finally {
      writing = false;
    }
  }
  let retried = false;
  async function start(compat = false, fallback = false) {
    pulsed = false;
    awards.clear();
    if (fallback) reportBootFailure();
    retried = fallback;
    const run = ++serial;
    clear();
    active = false;
    initialized = false;
    readyOnce = false;
    renderer = '';
    apiNote.hidden = true;
    if (activeApi) activeApi.hidden = true;
    phase = '';
    lastProgress = 0;
    simple = compat;
    overlay.hidden = false;
    bar.hidden = false;
    bar.removeAttribute('value');
    buttons.hidden = true;
    choice.hidden = true;
    $('[data-boot=safe]').hidden = !game.gpuBytes || (compat && !navigator.gpu);
    $('[data-boot=safe]').textContent = compat ? tr`Probar WebGPU` : tr`Usar WebGL 2`;
    title.textContent = fallback ? tr`Probando otro motor gráfico…` : tr`Preparando la partida…`;
    note.textContent = tr`Comprobando acceso`;
    frame.src = 'about:blank';
    cloud = !!token && cloudOn(profile, game);
    accessRequest = new AbortController();
    watch();
    try {
      if (writing) await saved;
      if (run !== serial || signal.aborted) return;
      const [access, copy, legacy, inventory] = await Promise.all([
        accessFor(run),
        cloud ? play('read').catch(() => null) : null,
        previous(game.id).catch(() => ({})),
        token ? play('starShop').catch(() => null) : null,
      ]);
      if (run !== serial || signal.aborted) return;
      // Renovar la identidad pública con cada permiso. Nunca usar datos privados de acceso.
      const identity = token ? access.identity ?? profile : null;
      userId = Number.isSafeInteger(identity?.userId) && identity.userId > 0 ? identity.userId : 0;
      username = userId && typeof identity.handle === 'string' && /^[A-Za-z0-9_]{3,24}$/.test(identity.handle)
        ? identity.handle : userId ? 'Romevox_' + userId : '';
      const look = game.avatar || userId ? gameAvatar(identity) || resolve(baseLook) : null;
      if (look) look.costume = costume(look);
      const [studio, equipped] = await Promise.all([
        loadModel(look),
        garments(look).catch(() => {
          if (run === serial && !signal.aborted)
            toast(tr`No se pudo descargar un accesorio. Vuelve a entrar para reintentarlo.`);
          return {};
        }),
      ]);
      if (run !== serial || signal.aborted) return;
      if (cloud && !copy) {
        cloud = false;
        toast(tr`La nube no está disponible. Esta sesión usará el guardado local.`);
      }
      saveScope = token && cloudSupported(game) ? access?.saveScope : '';
      if (token && cloudSupported(game) && !/^[a-f0-9]{64}$/.test(saveScope))
        return fail(tr`Actualiza la página para abrir la partida de tu cuenta de forma segura.`);
      save = copy?.rev ? copy.data : token ? {} : legacy;
      legacySave = token && copy && !copy.rev ? legacy : {};
      rev = copy?.rev || 0;
      if (studio) look.studio = studio;
      if (look) {
        // Los juegos solo conocen el color de las primeras prendas: el resto va en el del cuerpo
        const { shirt, trousers } = fabrics(look);
        Object.assign(look, { suit: shirt, legs: trousers });
        // Un pantalón teñido: el juego le pondría su color de serie
        if (look.tints?.['pants' + look.pants]) look.pants = 0;
      }
      avatar = game.avatar ? look : null;
      menuAvatar = avatar ? null : look;
      wearables = equipped;
      ticket = access?.ticket;
      maxPlayers = access?.maxPlayers;
      // Si la persona oculta su insignia, el servidor manda 0
      badge = identity?.badge;
      if (typeof ticket !== 'string' || !/^[\w-]{32}$/.test(ticket))
        return fail(tr`El servidor no devolvió un permiso de juego válido. Vuelve a intentarlo.`);
      online = findRoom();
      shop = gameShop(frame, play, tell, toast, game, ticket, userId, inventory);
      active = true;
      note.textContent = tr`Iniciando el motor`;
      explainDelay();
      frame.src = origin + '/run/' + game.id + '/' + ticket + '/index.html';
    } catch (e) {
      if (run !== serial || signal.aborted) return;
      if (e.status === 403) return fail(tr`Solo las cuentas autorizadas pueden entrar en este juego.`);
      if (e.status === 401) return fail(tr`Tu sesión caducó. Vuelve a iniciar sesión.`);
      if (e.status === 429) return fail(tr`Demasiados intentos. Espera un minuto antes de volver a jugar.`);
      if (e.status >= 500) return fail(tr`El servidor de juegos está temporalmente fuera de servicio.`);
      if (e.status) return fail(tr`No se pudo iniciar la partida (HTTP ${e.status}).`);
      fail(tr`No se pudo contactar con Romevox. Comprueba tu conexión y vuelve a intentarlo.`);
    }
  }
  async function handle(e) {
    const data = e.data;
    if (!active || e.origin !== origin || e.source !== frame.contentWindow || data?.rome !== 1) return;
    if (data.type === 'hello' && !initialized) {
      if (saveScope && data.scopedSaves !== true)
        return fail(tr`Actualiza la página para abrir la partida de tu cuenta de forma segura.`);
      initialized = true;
      frameTouch = data.frameTouch === true;
      gracefulExit = data.gracefulExit === true;
      const run = serial;
      const sala = await online;
      if (run !== serial || !active || signal.aborted) return;
      tell('init', {
        room: sala,
        marketplace: shop.catalog,
        simple,
        mode,
        save,
        cloud,
        saveScope,
        legacySave,
        avatar,
        menuAvatar,
        wearables,
        userId,
        username,
        maxPlayers,
        badge,
        gameId: game.gameId,
      });
      return;
    }
    if (!initialized) return;
    if (data.type === 'purchaseAck') return shop?.acknowledge(data.purchaseId);
    if (data.type === 'purchase' && readyOnce) return shop?.prompt(data);
    if (data.type === 'award') return queueAward(data.key);
    // El motor ya cerró la partida y entregó su último guardado.
    // Cambiar de ruta libera el iframe, los temporizadores y la pantalla completa.
    if (data.type === 'exit') return backToGame();
    if (readyOnce && data.type === 'leaving' && !exitTimer) {
      // Algunas plantillas dejan de dibujar sin devolver el control a onExit.
      // Dar tiempo a Godot para vaciar userfs y recoger la última partida.
      waitForExit();
      return;
    }
    if (data.type === 'storageError') {
      cloud = false;
      toast(tr`El navegador no permite guardar esta partida. Revisa el almacenamiento del sitio.`);
    }
    if (data.type === 'warning') info.report('aviso');
    if (data.type === 'failed' && exitTimer) return;
    if (data.type === 'failed') {
      if (!readyOnce && data.reason === 'download') return fail(tr`Se interrumpió la descarga de los archivos del juego.`);
      if (simple && !data.gpu && (renderer === 'WebGL 2' || data.reason === 'engine')) {
        history.failed('webgl2');
        if (automatic && !readyOnce && !retried && game.gpuBytes && navigator.gpu && window.isSecureContext)
          return start(false, true);
      }
      if (data.gpu && !simple) history.failed('webgpu');
      if (!readyOnce && !retried && game.gpuBytes && data.gpu && !simple && (automatic || appleTouch)) return start(true, true);
      if (data.gpu && !simple) {
        if (data.reason === 'device-lost') return fail(tr`El navegador perdió la conexión con la GPU. Vuelve a iniciar el juego.`);
        if (data.reason === 'unavailable') return fail(tr`WebGPU no está disponible en esta sesión. Revisa la aceleración gráfica del navegador.`);
        if (data.reason === 'device') return fail(tr`WebGPU no pudo abrir un dispositivo gráfico. Prueba a reiniciar el navegador.`);
        return fail(tr`El juego no pudo iniciar con WebGPU. Puedes reintentar o elegir WebGL 2.`);
      }
      return fail(tr`El motor del juego no pudo continuar.`);
    }
    if (readyOnce) {
      if (data.type === 'person' && token && userId) {
        persona({ id: data.id, action: data.action, token, toast, signal });
        return;
      }
      if (data.type === 'graphics' && game.gpuBytes && validMode(data.mode)) {
        if (appleTouch && data.mode === 'webgpu') {
          toast(tr`Para comprobar la imagen, elige Probar WebGPU en Opciones para jugar.`);
          return;
        }
        const saved = chooseMode(data.mode);
        mode = data.mode;
        toast(modes[mode] + (saved ? tr` se usará en la próxima partida.` : tr` se usará en esta pestaña.`));
        return;
      }
      if (data.type === 'fps') {
        lastFrame = performance.now();
        history.sample(data.value);
        info.fps(data.value);
      }
      if (data.type === 'dressed' && data.count > 0 && !hasOutfit) {
        hasOutfit = true;
        info.report('avatar');
      }
      if (data.type === 'save' && cloud && data.entries && typeof data.entries === 'object')
        write(data.entries, data.attempt);
      return;
    }
    if (data.type === 'choose') {
      clearTimers();
      const importing = data.importGuest === true;
      title.textContent = importing ? tr`¿La partida anterior es tuya?` : tr`Hay dos partidas distintas`;
      note.textContent = importing
        ? tr`Este navegador tiene una partida sin cuenta. Cópiala solo si es tuya. La original se conservará en este dispositivo.`
        : tr`Elige la partida que quieres conservar en este dispositivo y en la nube. Se reemplazará la otra copia.`;
      $('[data-boot=cloud]').textContent = importing ? tr`Empezar de cero` : tr`Usar la nube`;
      $('[data-boot=device]').textContent = importing ? tr`Copiar mi partida` : tr`Usar la local`;
      bar.hidden = true;
      buttons.hidden = true;
      choice.hidden = false;
      return;
    }
    if (data.type === 'engine') {
      renderer = data.name === 'WebGPU' ? 'WebGPU' : 'WebGL 2';
      let explanation = renderer;
      if (renderer === 'WebGL 2' && game.gpuBytes) {
        if (retried) explanation = tr`WebGL 2 · WebGPU no pudo iniciar esta partida`;
        else if (!simple) explanation = tr`WebGL 2 · El navegador no ofrece WebGPU en esta sesión`;
        else if (automatic) explanation = appleTouch ? tr`WebGL 2 · Compatibilidad con iPhone y iPad` : tr`WebGL 2 · Selección automática`;
        else explanation = tr`WebGL 2 · Selección manual`;
      }
      apiNote.textContent = explanation;
      apiNote.hidden = false;
      if (activeApi) {
        activeApi.textContent = renderer;
        activeApi.title = explanation;
        activeApi.hidden = false;
      }
      if (renderer === 'WebGL 2' && game.gpuBytes && (retried || !simple)) toast(explanation);
      info.report(renderer);
      note.textContent = tr`Iniciando el motor`;
      explainDelay();
    }
    if (data.type === 'phase') {
      if (!['engine', 'download', 'scene'].includes(data.phase)) return;
      const part = Number.isFinite(data.part) ? Math.min(99, Math.max(0, Math.floor(data.part))) : 0;
      if (phase !== data.phase || part > lastProgress) progressAt = performance.now();
      phase = data.phase;
      lastProgress = part;
      if (phase === 'download') {
        bar.value = part;
        title.textContent = tr`Descargando el juego · ${part} %`;
      } else {
        bar.removeAttribute('value');
        title.textContent = phase === 'scene' ? tr`Abriendo la escena…` : tr`Iniciando el motor…`;
      }
      if (buttons.hidden) note.textContent = phase === 'scene' ? tr`Esperando la primera imagen` : '';
      explainDelay();
    }
    if (data.type === 'ready') {
      clearTimers();
      readyOnce = true;
      const confirmed = history.begin(renderer === 'WebGPU' ? 'webgpu' : 'webgl2');
      if (rescue) rescue.hidden = renderer !== 'WebGPU';
      if (check) check.hidden = confirmed;
      overlay.hidden = true;
      bar.value = 100;
      save = {};
      legacySave = {};
      info.report('imagen');
      if (data.dressed > 0) {
        hasOutfit = true;
        info.report('avatar');
      }
      lastFrame = performance.now();
      heartbeat();
      pulse = setInterval(heartbeat, token ? 15000 : 40000);
      ready();
      frame.focus();
    }
  }
  overlay.addEventListener(
    'click',
    (e) => {
      const a = e.target.closest('[data-boot]')?.dataset.boot;
      if (!a) return;
      if (a === 'retry' || a === 'safe') return start(a === 'safe' ? !simple : simple);
      tell('choice', { cloud: a === 'cloud' });
      choice.hidden = true;
      bar.hidden = false;
      watch();
      title.textContent = tr`Cargando la partida…`;
      note.textContent = '';
    },
    { signal },
  );
  window.addEventListener('message', handle, { signal });
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) {
        pauseTime();
        tell('flush');
      } else {
        lastFrame = performance.now();
        heartbeat();
      }
    },
    { signal },
  );
  signal.addEventListener(
    'abort',
    () => {
      serial++;
      clear();
      active = false;
      tell('stop');
    },
    { once: true },
  );
  window.addEventListener('pagehide', pauseTime, { signal });
  start(mode === 'webgl2' || (automatic && history.first() === 'webgl2'));
  return () => Promise.all([pendingTime, saved]);
}

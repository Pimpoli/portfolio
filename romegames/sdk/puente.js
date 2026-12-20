// Puente mínimo para juegos HTML alojados por ROME. La plantilla completa ya lo incorpora.
(() => {
  'use strict';
  if (window.ROMEPlayer || window.parent === window) return;
  const portal = 'https://pimpolidev.com';
  let started = false,
    ready = false,
    closed = false,
    listener,
    previous,
    frames = 0;
  const send = (type, data = {}) => {
    if (!closed) parent.postMessage({ rome: 1, type, ...data }, portal);
  };
  function tick(t) {
    if (closed) return;
    if (!previous) previous = t;
    frames++;
    if (t - previous >= 1100) {
      send('fps', { value: Math.round((1000 * frames) / (t - previous)) });
      previous = t;
      frames = 0;
    }
    requestAnimationFrame(tick);
  }
  window.addEventListener('message', (event) => {
    const d = event.data;
    if (closed || event.origin !== portal || event.source !== parent || d?.rome !== 1) return;
    if (d.type === 'stop') {
      closed = true;
      return;
    }
    if (d.type === 'awardResult' && started) {
      const { key, status } = d;
      listener?.(key, status);
      window.dispatchEvent(new CustomEvent('rome:award', { detail: { key, status } }));
      return;
    }
    if (d.type !== 'init' || started) return;
    started = true;
    const avatar = d.avatar || null,
      wearables = d.wearables || {},
      userId = Number.isSafeInteger(d.userId) && d.userId > 0 ? d.userId : 0;
    const api = Object.freeze({
      gameId: Number.isSafeInteger(d.gameId) ? d.gameId : 0,
      userId,
      username: userId && typeof d.username === 'string' && /^[A-Za-z0-9_]{3,24}$/.test(d.username) ? d.username : '',
      graphicsMode: d.mode || 'auto',
      setGraphicsMode: (mode) => send('graphics', { mode }),
      willExit: () => send('exit'),
      avatarJSON: JSON.stringify(avatar),
      menuAvatarJSON: JSON.stringify(d.menuAvatar || null),
      wearablesJSON: JSON.stringify(wearables),
      getAvatar: () => structuredClone(avatar),
      getWearables: () => structuredClone(wearables),
      listenAwards: (fn) => {
        if (typeof fn === 'function') listener = fn;
      },
      awardItem(model) {
        const key = String(model)
          .split('/')
          .pop()
          .replace(/\.glb$/i, '');
        if (!/^[a-z0-9][a-z0-9_-]{0,47}$/.test(key) || closed) return false;
        send('award', { key });
        return true;
      },
      dressed: (count) => send('dressed', { count }),
      painted(dressed = 0) {
        if (ready || closed) return;
        ready = true;
        send('ready', { dressed });
        requestAnimationFrame(tick);
      },
    });
    Object.defineProperty(window, 'ROMEPlayer', { value: api });
    send('phase', { phase: 'scene' });
    window.dispatchEvent(new CustomEvent('rome:avatar', { detail: api.getAvatar() }));
  });
  send('hello');
})();

// Saca y mete las partidas que guarda el navegador. Lo usan la pagina de mudanza y, dentro de cada juego, partidas.html
(() => {
  const Base = /^\/userfs(?:\.rome\.[a-f0-9]{64})?$/;
  const Sobra = /\/(?:shader_cache|vulkan|logs)(?:\/|$)/;
  const Tope = 1500000;

  const espera = (r) =>
    new Promise((listo, mal) => {
      r.onsuccess = () => listo(r.result);
      r.onerror = r.onblocked = () => mal(Error('partidas'));
    });
  const abrir = (nombre) => {
    const r = indexedDB.open(nombre, 21);
    r.onupgradeneeded = () => {
      if (!r.result.objectStoreNames.contains('FILE_DATA')) r.result.createObjectStore('FILE_DATA').createIndex('timestamp', 'timestamp');
    };
    return espera(r);
  };
  const aTexto = (bytes) => {
    let s = '';
    for (let i = 0; i < bytes.length; i += 8000) s += String.fromCharCode(...bytes.subarray(i, i + 8000));
    return btoa(s);
  };

  async function sacar() {
    const bases = {}, marcas = {};
    let pesa = 0;
    for (const { name } of await indexedDB.databases()) {
      if (!Base.test(name)) continue;
      const db = await abrir(name);
      try {
        const almacen = db.transaction('FILE_DATA').objectStore('FILE_DATA');
        const [rutas, filas] = await Promise.all([espera(almacen.getAllKeys()), espera(almacen.getAll())]);
        const base = {};
        rutas.forEach((ruta, i) => {
          const f = filas[i], bytes = f.contents && new Uint8Array(f.contents);
          if (typeof ruta !== 'string' || Sobra.test(ruta)) return;
          if (bytes && (pesa += bytes.length) > Tope) throw Error('tope');
          base[ruta] = [Number(f.timestamp) || 0, f.mode, bytes ? aTexto(bytes) : null];
        });
        if (Object.values(base).some((f) => f[2] !== null)) bases[name] = base;
      } finally {
        db.close();
      }
      const marca = localStorage.getItem(name + '.synced');
      if (marca) marcas[name] = marca;
    }
    return { bases, marcas };
  }

  async function meter({ bases, marcas }) {
    for (const [name, base] of Object.entries(bases)) {
      if (!Base.test(name)) continue;
      const db = await abrir(name);
      try {
        const t = db.transaction('FILE_DATA', 'readwrite'), almacen = t.objectStore('FILE_DATA');
        const fin = new Promise((listo, mal) => {
          t.oncomplete = listo;
          t.onabort = t.onerror = () => mal(Error('partidas'));
        });
        // Si aqui ya se jugo, manda lo de aqui
        const hay = (await espera(almacen.getAll())).some((f) => f.contents);
        if (!hay)
          for (const [ruta, [hora, mode, texto]] of Object.entries(base)) {
            const fila = { timestamp: new Date(hora), mode };
            if (texto !== null) fila.contents = Uint8Array.from(atob(texto), (c) => c.charCodeAt(0));
            almacen.put(fila, ruta);
          }
        await fin;
        if (!hay && typeof marcas?.[name] === 'string') localStorage.setItem(name + '.synced', marcas[name]);
      } finally {
        db.close();
      }
    }
  }

  window.Partidas = { sacar, meter };
  if (parent === window) return;
  const portal = 'https://pimpolidev.com';
  addEventListener('message', async (e) => {
    if (e.source !== parent || e.origin !== portal || e.data?.rome !== 1) return;
    try {
      if (e.data.type === 'sacar') parent.postMessage({ rome: 1, type: 'partidas', datos: await sacar() }, portal);
      if (e.data.type === 'meter') {
        await meter(e.data.datos);
        parent.postMessage({ rome: 1, type: 'partidas' }, portal);
      }
    } catch {
      parent.postMessage({ rome: 1, type: 'partidas', mal: true }, portal);
    }
  });
  parent.postMessage({ rome: 1, type: 'hola' }, portal);
})();

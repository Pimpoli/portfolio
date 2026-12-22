// Baja las imagenes, las reduce con Lanczos3 al pixel exacto y prepara las que se suben
const bajadas = new Map();
let guardado = 0;
let turno = Promise.resolve();

// Primer pixel de entrada y pesos de cada pixel de salida. Las mismas cuentas que hace Pillow
function pesos(total, salida, desde, tramo) {
  const paso = tramo / salida;
  const escala = Math.max(paso, 1);
  const lista = [];
  for (let i = 0; i < salida; i++) {
    const centro = desde + (i + 0.5) * paso;
    const primero = Math.max(0, Math.trunc(centro - 3 * escala + 0.5));
    const ultimo = Math.min(total, Math.trunc(centro + 3 * escala + 0.5));
    const w = new Float32Array(ultimo - primero);
    let suma = 0;
    for (let j = 0; j < w.length; j++) {
      const x = ((primero + j + 0.5 - centro) / escala) * Math.PI;
      w[j] = x === 0 ? 1 : Math.abs(x) >= 3 * Math.PI ? 0 : (3 * Math.sin(x) * Math.sin(x / 3)) / (x * x);
      suma += w[j];
    }
    for (let j = 0; j < w.length; j++) w[j] /= suma;
    lista.push({ primero, w });
  }
  return lista;
}

// Leemos la foto por franjas para que una enorme no llene la memoria
function reducir(foto, caja, W, H) {
  const ancho = foto.width;
  const columnas = pesos(ancho, W, caja.x, caja.w);
  const filas = pesos(foto.height, H, caja.y, caja.h);
  const suma = new Float32Array(W * H * 4);
  const fila = new Float32Array(W * 4);
  const ultima = filas[H - 1].primero + filas[H - 1].w.length;
  const lienzo = new OffscreenCanvas(ancho, 64);
  const ctx = lienzo.getContext('2d', { willReadFrequently: true });
  let opaca = true;
  let salida = 0;
  for (let y0 = filas[0].primero; y0 < ultima; y0 += 64) {
    const alto = Math.min(64, ultima - y0);
    ctx.clearRect(0, 0, ancho, 64);
    ctx.drawImage(foto, 0, -y0);
    const datos = ctx.getImageData(0, 0, ancho, alto).data;
    for (let i = 3; opaca && i < datos.length; i += 4) opaca = datos[i] === 255;
    for (let f = 0; f < alto; f++) {
      const base = f * ancho * 4;
      for (let x = 0; x < W; x++) {
        const { primero, w } = columnas[x];
        let r = 0, g = 0, b = 0, a = 0;
        for (let j = 0, p = base + primero * 4; j < w.length; j++, p += 4) {
          const alfa = opaca ? 255 : datos[p + 3];
          const peso = opaca ? w[j] : (w[j] * alfa) / 255;
          r += datos[p] * peso;
          g += datos[p + 1] * peso;
          b += datos[p + 2] * peso;
          a += w[j] * alfa;
        }
        fila[x * 4] = r;
        fila[x * 4 + 1] = g;
        fila[x * 4 + 2] = b;
        fila[x * 4 + 3] = a;
      }
      const y = y0 + f;
      while (salida < H && filas[salida].primero + filas[salida].w.length <= y) salida++;
      for (let s = salida; s < H && filas[s].primero <= y; s++) {
        const peso = filas[s].w[y - filas[s].primero];
        if (!peso) continue;
        for (let i = 0, p = s * W * 4; i < fila.length; i++, p++) suma[p] += fila[i] * peso;
      }
    }
  }
  const pixeles = new Uint8ClampedArray(suma.length);
  for (let i = 0; i < suma.length; i += 4) {
    const alfa = suma[i + 3];
    if (!opaca && alfa < 0.5) continue;
    const k = opaca ? 1 : 255 / Math.min(alfa, 255);
    pixeles[i] = suma[i] * k;
    pixeles[i + 1] = suma[i + 1] * k;
    pixeles[i + 2] = suma[i + 2] * k;
    pixeles[i + 3] = opaca ? 255 : alfa;
  }
  return new ImageData(pixeles, W, H);
}

function png(datos, W, H, x = 0, y = 0) {
  const lienzo = new OffscreenCanvas(W, H);
  lienzo.getContext('2d').putImageData(datos, x, y);
  return lienzo.convertToBlob({ type: 'image/png' });
}

function bajar(url) {
  let bajada = bajadas.get(url);
  if (!bajada) {
    bajada = fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' }).then((r) => {
      if (!r.ok) throw Error('Imagen ' + r.status);
      return r.blob();
    });
    bajada.then(
      (archivo) => {
        bajada.peso = archivo.size;
        guardado += archivo.size;
        // Guardamos las ultimas por si cambia el tamaño de la ventana
        for (const [otra, vieja] of bajadas) {
          if (guardado < 16e6) break;
          if (otra === url || !vieja.peso) continue;
          guardado -= vieja.peso;
          bajadas.delete(otra);
        }
      },
      () => bajadas.delete(url),
    );
  }
  bajadas.delete(url);
  bajadas.set(url, bajada);
  return bajada;
}

function enTurno(tarea) {
  const mia = turno.then(tarea);
  turno = mia.catch(() => {});
  return mia;
}

async function ajustar({ urls, W, H, modo, px, py }) {
  for (let i = 0; ; ) {
    const [url, pedido] = urls[i];
    let archivo;
    try {
      archivo = await bajar(url);
    } catch (e) {
      // Si falta la copia, directo a la real
      if (i === urls.length - 1) throw e;
      i = urls.length - 1;
      continue;
    }
    if (archivo.type.startsWith('image/svg')) return { real: archivo };
    const hecho = await enTurno(async () => {
      const foto = await createImageBitmap(archivo);
      try {
        const { width: w, height: h } = foto;
        if (w === W && h === H) return { archivo };
        const kx = W / w;
        const ky = H / h;
        const k = modo === 'contain' ? Math.min(kx, ky) : Math.max(kx, ky);
        if (k > 1) {
          // Si el servidor dio la real en vez de la copia, no hay otra mayor que pedir
          const otra = w === pedido ? urls.findIndex(([, n], j) => j > i && (n >= w * k || j === urls.length - 1)) : -1;
          if (otra > 0) return { otra };
          if (k > 1.01) return { real: archivo };
        }
        if (modo === 'contain') {
          const cw = Math.max(1, Math.round(w * k));
          const ch = Math.max(1, Math.round(h * k));
          const datos = reducir(foto, { x: 0, y: 0, w, h }, cw, ch);
          return { archivo: await png(datos, W, H, Math.round((W - cw) * px), Math.round((H - ch) * py)) };
        }
        const cw = modo === 'fill' ? w : W / k;
        const ch = modo === 'fill' ? h : H / k;
        const datos = reducir(foto, { x: (w - cw) * px, y: (h - ch) * py, w: cw, h: ch }, W, H);
        return { archivo: await png(datos, W, H) };
      } finally {
        foto.close();
      }
    });
    if (!hecho.otra) return hecho;
    i = hecho.otra;
  }
}

// wall y post son la portada y las fotos de las comunidades
const topes = { icon: [1024, 1024], cover: [1920, 1080], wall: [1920, 608] };

// Recorta solo si la forma es otra, encoge solo si se pasa y nunca agranda
async function preparar({ archivo, tipo }) {
  const foto = await createImageBitmap(archivo);
  try {
    const { width: w, height: h } = foto;
    const cabe = archivo.size <= 8 * 1024 * 1024;
    if (tipo === 'post') {
      // Van enteras, con la forma que tengan
      const k = Math.min(1, 1920 / Math.max(w, h), Math.sqrt(2.5e6 / (w * h)));
      if (k === 1 && cabe) return { archivo, ancho: w, alto: h };
      const W = Math.max(1, Math.floor(w * k));
      const H = Math.max(1, Math.floor(h * k));
      return { archivo: await png(reducir(foto, { x: 0, y: 0, w, h }, W, H), W, H), ancho: W, alto: H };
    }
    const [topeW, topeH] = topes[tipo];
    const forma = topeW / topeH;
    let cw = Math.min(w, Math.round(h * forma));
    let ch = Math.min(h, Math.round(w / forma));
    // 1366x768 y parecidas ya son 16:9, solo les baila un pixel
    if (tipo === 'cover' && w - cw < 2 && h - ch < 2) [cw, ch] = [w, h];
    if (cw > topeW || ch > topeH) {
      const caja = { w: Math.min(w, h * forma), h: Math.min(h, w / forma) };
      caja.x = (w - caja.w) / 2;
      caja.y = (h - caja.h) / 2;
      return { archivo: await png(reducir(foto, caja, topeW, topeH), topeW, topeH), ancho: topeW, alto: topeH };
    }
    if (cw === w && ch === h && cabe) return { archivo, ancho: w, alto: h };
    const lienzo = new OffscreenCanvas(cw, ch);
    lienzo.getContext('2d').drawImage(foto, -Math.floor((w - cw) / 2), -Math.floor((h - ch) / 2));
    return { archivo: await lienzo.convertToBlob({ type: 'image/png' }), ancho: cw, alto: ch };
  } finally {
    foto.close();
  }
}

// Algunos navegadores falsean lo que se lee de un canvas. Ahi no tocamos nada
function fiel() {
  const ctx = new OffscreenCanvas(16, 16).getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#c81e5a';
  ctx.fillRect(0, 0, 16, 16);
  const { data } = ctx.getImageData(0, 0, 16, 16);
  return data.every((v, i) => Math.abs(v - [200, 30, 90, 255][i % 4]) < 2);
}

let sirve = false;
try {
  sirve = fiel();
} catch {}
postMessage({ sirve });

onmessage = async ({ data }) => {
  try {
    postMessage({ id: data.id, ...(await (data.archivo ? enTurno(() => preparar(data)) : ajustar(data))) });
  } catch {
    postMessage({ id: data.id, fallo: true });
  }
};

// Una sola descarga del juego. Ambos motores usan el mismo paquete y los mismos guardados.
(async function () {
  const panel = document.getElementById('status');
  const message = document.getElementById('message');
  const progress = document.getElementById('progress');
  const retry = document.getElementById('retry');
  const gl = new URLSearchParams(location.search).get('api') === 'webgl2';
  const gpu = !gl && window.isSecureContext && !!navigator.gpu;
  const exe = gpu ? 'gpu' : 'index';
  const label = gpu ? 'WebGPU' : 'WebGL 2';
  const slow = setTimeout(() => { if (gpu) retry.hidden = false; }, 15000);

  try {
    await new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.onload = resolve;
      script.onerror = () => reject(new Error('No se pudo descargar el motor.'));
      script.src = exe + '.js';
      document.head.appendChild(script);
    });
    const config = {
      canvas: document.getElementById('canvas'),
      executable: exe,
      mainPack: 'index.pck',
      canvasResizePolicy: 2,
      focusCanvas: true,
      gdextensionLibs: ['godot_luau.web.template_release.wasm32.wasm'],
      fileSizes: {"godot_luau.web.template_release.wasm32.wasm": 15672887, "gpu.side.wasm": 46119263, "gpu.wasm": 1401765, "index.pck": 57917400, "index.side.wasm": 35146491, "index.wasm": 1348312},
    };
    if (gpu) config.renderingDriver = 'webgpu';
    const missing = Engine.getMissingFeatures({ threads: false, renderingDriver: config.renderingDriver });
    if (missing.length) throw new Error(missing.join(', '));

    // Pedir un dispositivo real antes de descargar los binarios. Algunos móviles
    // exponen navigator.gpu incluso cuando no ofrecen un adaptador compatible.
    if (gpu) config.preinitializedWebGPUDevice = await Engine.requestWebGPUDevice();
    document.documentElement.dataset.renderer = label;
    message.textContent = 'Cargando con ' + label + '…';
    const engine = new Engine(config);
    await engine.startGame({
      onProgress(loaded, total) {
        if (total > 0 && loaded > 0) {
          progress.max = total;
          progress.value = loaded;
          if (loaded >= total) message.textContent = 'Iniciando con ' + label + '…';
        } else progress.removeAttribute('value');
      },
    });
    panel.remove();
  } catch (error) {
    if (gpu) {
      console.warn('WebGPU no pudo iniciar. Se probará WebGL 2.', error);
      location.replace(retry.href);
      return;
    }
    console.error(error);
    progress.hidden = true;
    message.textContent = 'No se pudo iniciar el juego. Comprueba tu conexión y que tu navegador admita WebGL 2.';
    retry.textContent = 'Volver a intentar';
    retry.onclick = event => { event.preventDefault(); location.reload(); };
    retry.hidden = false;
  } finally {
    clearTimeout(slow);
  }
})();

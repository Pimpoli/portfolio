// js/dispositivo.js — En que aparato entra cada persona y si ya hay ROME Studio para el.
// Lo usan la pagina de ROME Studio, la de GodotLuau y ROME Games.

(function () {
  'use strict';

  const Agente = navigator.userAgent.toLowerCase();
  const Plataforma = (navigator.userAgentData?.platform || navigator.platform || '').toLowerCase();
  // El iPad dice que es un Mac, pero un Mac no tiene pantalla tactil
  const iPad = /ipad/.test(Agente) || (/mac/.test(Plataforma) && navigator.maxTouchPoints > 1);

  let Sistema = 'windows';
  if (/iphone|ipod/.test(Agente) || iPad) Sistema = 'ios';
  else if (/android/.test(Agente)) Sistema = 'android';
  else if (/mac/.test(Plataforma)) Sistema = 'mac';
  else if (/linux|cros/.test(Plataforma)) Sistema = 'linux';

  const Nombres = {
    windows: 'Windows',
    linux: 'Linux',
    mac: 'Mac',
    android: 'Android',
    ios: /iphone|ipod/.test(Agente) ? 'iPhone' : 'iPad',
  };

  window.Dispositivo = {
    Sistema,
    Nombre: Nombres[Sistema],
    // Poner true cuando se publique la version de ese sistema
    Listo: {
      windows: true,
      linux: false,
      mac: false,
      android: false,
      ios: false,
    },
  };
})();

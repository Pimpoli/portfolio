// Elige el idioma antes de pintar y traduce lo que ya viene escrito en el HTML
(() => {
  const Ingles = {
    'Saltar al contenido': 'Skip to content',
    'Menú': 'Menu',
    'Volver': 'Back',
    'Portal': 'Site',
    'Inicio': 'Home',
    'Destacados': 'Featured',
    'Mercado': 'Marketplace',
    'Crear': 'Create',
    'Buscar': 'Search',
    'Buscar en Romevox': 'Search Romevox',
    'Borrar búsqueda': 'Clear search',
    'Notificaciones': 'Notifications',
    'Configurar notificaciones': 'Notification settings',
    'Solicitudes de amistad': 'Friend requests',
    'Mensajes': 'Messages',
    'Avisos de juegos': 'Game alerts',
    'Social': 'Social',
    'Mis amistades': 'My friends',
    'Amigos': 'Friends',
    'Abrir chats': 'Open chats',
    'Chat': 'Chat',
    'Stars disponibles': 'Your Stars',
    'Registro': 'Sign up',
    'Entrar': 'Log in',
    'Ajustes': 'Settings',
    'Configuración': 'Settings',
    'Inicio de sesión rápido': 'Quick login',
    'Ayuda y seguridad': 'Help and safety',
    'Cambiar cuentas': 'Switch accounts',
    'Cerrar sesión': 'Log out',
    'Compartir juego': 'Share game',
    'Invitado': 'Guest',
    'Principal': 'Main',
    'Perfil': 'Profile',
    'Personaje': 'Character',
    'Inventario': 'Inventory',
    'Comunidades': 'Communities',
    'Temas': 'Themes',
    'Navidad en el mercado': 'Christmas in the Marketplace',
    'Más de Romevox': 'More from Romevox',
    'Herramientas': 'Tools',
    'Denuncias': 'Reports',
    'Avisos': 'Alerts',
    'Favoritos': 'Favorites',
    'Insignias': 'Badges',
    'Recientes': 'Recent',
    'Siguiendo': 'Following',
    'Comunidad': 'Community',
    'API gráfica': 'Graphics API',
    'Privacidad': 'Privacy',
    'Cargando juegos…': 'Loading games…',
    'Está tardando más de lo habitual. Aún se está cargando el portal y su catálogo. Puedes esperar o': "This is taking longer than usual. The site and its games are still loading. You can wait or",
    'Volver a intentar': 'Try again',
    'Pie de página': 'Footer',
    'Quiénes somos': 'About us',
    'Ayuda': 'Help',
    'Seguridad': 'Safety',
    'Preferencias del navegador': 'Browser preferences',
    'Idioma': 'Language',
    'Accesos rápidos': 'Shortcuts',
    'Mis juegos': 'My games',
    'Más': 'More',
    'Romevox · Juega desde el navegador': 'Romevox · Play in your browser',
    'Juega gratis en tu navegador, personaliza tu Personaje en 3D o 2D, consigue accesorios y encuentra comunidades en Romevox.':
      'Play for free in your browser, customize your Character in 3D or 2D, get accessories and find communities on Romevox.',
    'Press the Button, Meteor Miner y más juegos hechos con Romevox, gratis en tu navegador.': 'Press the Button, Meteor Miner and more games made with Romevox, free in your browser.',
    'Captura de Meteor Miner: un asteroide con vetas brillantes junto a la tienda de mejoras.': 'Meteor Miner screenshot: an asteroid with glowing veins next to the upgrade store.',
    'Entrar en Romevox': 'Log in to Romevox',
    'Comprobando tu acceso a Romevox…': 'Checking your Romevox login…',
    'Volver a los juegos': 'Back to the games',
    'Romevox estrena dirección': 'Romevox has a new address',
    'Llevando tu cuenta y tus partidas a romevox.com…': 'Taking your account and your saves to romevox.com…',
  };
  const html = document.documentElement;
  const vale = (x) => x === 'es' || x === 'en';
  const leer = (clave) => {
    try {
      return localStorage.getItem(clave);
    } catch {}
  };
  // Lo que pide el enlace, lo elegido en este navegador, lo de la cuenta y si no el del navegador
  const lista = [new URLSearchParams(location.search).get('lang'), leer('rg.idioma'), leer('rg.idioma.cuenta'), /^es\b/i.test(navigator.language) ? 'es' : 'en'];
  html.lang = lista.find(vale);
  const elegir = () => {
    for (const el of document.querySelectorAll('select[data-idioma]')) el.value = html.lang;
  };
  if (html.lang === 'es') return document.addEventListener('readystatechange', elegir, { once: true });

  const cambiar = (texto) => {
    const [, antes, clave, despues] = /^(\s*)([^]*?)(\s*)$/.exec(texto);
    return Object.hasOwn(Ingles, clave) ? antes + Ingles[clave] + despues : texto;
  };
  html.style.visibility = 'hidden';
  document.addEventListener(
    'readystatechange',
    () => {
      try {
        const textos = document.createTreeWalker(html, NodeFilter.SHOW_TEXT);
        while (textos.nextNode()) if (textos.currentNode.data.trim()) textos.currentNode.data = cambiar(textos.currentNode.data);
        for (const el of document.querySelectorAll('[aria-label], [placeholder], [title], [alt], meta[content]'))
          for (const k of ['aria-label', 'placeholder', 'title', 'alt', 'content']) if (el.hasAttribute(k)) el.setAttribute(k, cambiar(el.getAttribute(k)));
        elegir();
      } finally {
        html.style.visibility = '';
      }
    },
    { once: true },
  );
})();

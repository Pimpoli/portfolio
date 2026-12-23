// js/descargas.js — Páginas de ROME Studio y GodotLuau.
// La versión escrita en el HTML se compara con la última de GitHub: si sale una nueva,
// los botones, el tamaño, la huella y el historial se ponen al día sin tocar la página.

(function () {
  'use strict';

  const { t, el, cache, fetchJSON } = window.U;
  const Pagina = document.querySelector('[data-repo]');
  if (!Pagina) return;

  const Repo = Pagina.dataset.repo;
  const Ns = Pagina.dataset.ns;

  const Formatos = {
    windows: /windows.*\.(exe|zip)$/i,
    linux: /linux.*\.(zip|tar\.gz|appimage|x86_64)$/i,
    mac: /(macos|osx|darwin).*\.(zip|dmg)$/i,
    android: /android.*\.apk$/i,
  };

  // Sistema de quien visita, para enseñar el aviso o el botón que le toca
  const { Sistema, Nombre: Aparato } = window.Dispositivo;
  const Movil = Sistema === 'android' || Sistema === 'ios';
  const leToca = (Lista) => Lista.split(' ').some((S) => S === Sistema || (Movil && S === 'mobile'));

  document.querySelectorAll('[data-os-only]').forEach((Cosa) => { Cosa.hidden = !leToca(Cosa.dataset.osOnly); });
  document.querySelectorAll('[data-os-not]').forEach((Cosa) => {
    if (leToca(Cosa.dataset.osNot)) Cosa.hidden = true;
  });

  // Los botones grandes de ROME Studio bajan la version del aparato de quien visita.
  // El HTML ya trae la de Windows; las demas se activan solas cuando salen en GitHub
  const Archivos = {};

  function pintarDescarga() {
    if (Sistema === 'windows') return;
    const Archivo = Archivos[Sistema];
    let Texto = t(Ns + '.hero.downloadSoon', 'Coming soon for {os}');
    if (Archivo) Texto = t(Ns + '.hero.downloadFor', 'Download for {os}');
    else if (Sistema === 'ios') Texto = t(Ns + '.hero.downloadNo', 'Not available on {os}');

    document.querySelectorAll('[data-descarga]').forEach((Boton) => {
      Boton.querySelector('[data-descarga-texto]').textContent = Texto.replace('{os}', Aparato);
      Boton.classList.toggle('is-off', !Archivo);
      if (Archivo) {
        Boton.href = Archivo.url;
        Boton.removeAttribute('aria-disabled');
      } else {
        Boton.removeAttribute('href');
        Boton.setAttribute('aria-disabled', 'true');
      }
      const Peso = Boton.querySelector('.btn__size');
      if (!Peso) return;
      Peso.hidden = !Archivo;
      if (Archivo) Peso.textContent = megas(Archivo.size);
    });
    if (Archivo) document.querySelectorAll('[data-pronto]').forEach((Nota) => { Nota.hidden = true; });
  }

  // La lista de otras plataformas pasa de Planeado a un enlace
  function pintarFilas() {
    for (const [Nombre, Archivo] of Object.entries(Archivos)) {
      const Fila = document.querySelector(`[data-fila="${Nombre}"]`);
      if (!Fila) continue;
      const Nota = Fila.querySelector('.state-row__note');
      Nota.removeAttribute('data-i18n');
      Nota.textContent = `${Archivo.name} · ${megas(Archivo.size)}`;
      Fila.querySelector('.state').replaceWith(el('a', { class: 'state', href: Archivo.url, 'data-i18n': Ns + '.nav.download', text: t(Ns + '.nav.download', 'Download') }));
    }
  }

  // Fechas en el idioma elegido
  function pintarFechas() {
    const Formato = new Intl.DateTimeFormat(document.documentElement.lang || undefined, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    });
    document.querySelectorAll('time[data-date]').forEach((Fecha) => {
      Fecha.textContent = Formato.format(new Date(Fecha.getAttribute('datetime')));
    });
  }

  // Botón de copiar la huella SHA-256
  document.addEventListener('click', async (e) => {
    const Boton = e.target.closest('[data-copy]');
    if (!Boton) return;
    const Texto = document.getElementById(Boton.dataset.copy)?.textContent.trim();
    if (!Texto) return;
    try {
      await navigator.clipboard.writeText(Texto);
    } catch {
      return;
    }
    const Antes = Boton.textContent;
    Boton.textContent = t(Ns + '.dl.copied', 'Copied');
    setTimeout(() => { Boton.textContent = Antes; }, 1600);
  });

  // Ver todas las versiones del historial
  document.querySelectorAll('[data-more]').forEach((Boton) => {
    const Lista = document.getElementById(Boton.dataset.more);
    if (!Lista) return;
    const Pintar = () => {
      const Abierta = Lista.dataset.expanded === 'true';
      Boton.textContent = Abierta ? t(Ns + '.log.less', 'Show fewer versions') : t(Ns + '.log.more', 'Show all versions');
      Boton.setAttribute('aria-expanded', String(Abierta));
    };
    Boton.addEventListener('click', () => {
      Lista.dataset.expanded = Lista.dataset.expanded === 'true' ? 'false' : 'true';
      Pintar();
    });
    document.addEventListener('languageLoaded', Pintar);
    Pintar();
  });

  // Las notas de GitHub vienen en Markdown: se pasan a texto con sus listas
  function notas(Texto) {
    const Partes = [];
    let Lista = null;
    for (const Linea of Texto.split(/\r?\n/)) {
      // Las notas viejas de GitHub todavia dicen ROME
      const Limpia = Linea.trim().replace(/\*\*/g, '').replace(/\bROME( Studio| Engine)?\b(?![-/])/g, (T) => (T === 'ROME' ? 'Romevox' : 'Romevox Studio'));
      if (/^[-*] /.test(Limpia)) {
        if (!Lista) {
          Lista = el('ul');
          Partes.push(Lista);
        }
        Lista.append(el('li', { text: Limpia.slice(2) }));
      } else {
        Lista = null;
        if (Limpia) Partes.push(el('p', { class: 'release__summary', text: Limpia.replace(/^#+\s*/, '') }));
      }
    }
    return Partes;
  }

  // 178 MB o 9,4 MB, con la coma o el punto del idioma
  function megas(Bytes) {
    const Mb = Bytes / 1048576;
    const Redondo = Mb >= 100 ? Math.round(Mb) : Math.round(Mb * 10) / 10;
    return Redondo.toLocaleString(document.documentElement.lang || undefined) + ' MB';
  }

  async function buscarVersion() {
    const Clave = 'rel_' + Repo;
    let Lista = cache.get(Clave, 30 * 60_000);
    if (!Lista) {
      const Datos = await fetchJSON(`https://api.github.com/repos/${Repo}/releases?per_page=6`, {
        headers: {
          Accept: 'application/vnd.github+json',
        },
      });
      if (!Array.isArray(Datos)) return;
      Lista = Datos.filter((R) => !R.draft).map((R) => ({
        tag: R.tag_name,
        date: R.published_at,
        url: R.html_url,
        body: R.body || '',
        assets: (R.assets || []).map((A) => ({ name: A.name, size: A.size, url: A.browser_download_url })),
      }));
      cache.set(Clave, Lista);
    }

    const Ultima = Lista[0];
    if (!Ultima) return;
    if (document.querySelector('[data-descarga]')) {
      for (const Nombre of ['linux', 'mac', 'android']) {
        const Archivo = Ultima.assets.find((A) => Formatos[Nombre].test(A.name));
        if (Archivo) Archivos[Nombre] = Archivo;
      }
      pintarDescarga();
      pintarFilas();
    }
    if (Ultima.tag === Pagina.dataset.tag) return;
    if (new Date(Ultima.date) <= new Date(Pagina.dataset.date)) return;

    const Encontrada = Ultima.tag.match(/(\d+\.\d+(?:\.\d+)*(?:-(?:alpha|beta|rc)\.?\d*)?)/i);
    const Version = Encontrada ? Encontrada[1] : Ultima.tag;

    document.querySelectorAll('[data-release-version]').forEach((Cosa) => { Cosa.textContent = Version; });
    document.querySelectorAll('[data-release-short]').forEach((Cosa) => { Cosa.textContent = Version.replace(/^\d+\.\d+\.\d+-/, ''); });
    document.querySelectorAll('[data-release-date]').forEach((Fecha) => { Fecha.setAttribute('datetime', Ultima.date.slice(0, 10)); });
    document.querySelectorAll('[data-release-url]').forEach((Enlace) => { Enlace.href = Ultima.url; });

    for (const [Nombre, Formato] of Object.entries(Formatos)) {
      const Archivo = Ultima.assets.find((A) => Formato.test(A.name));
      if (!Archivo) continue;
      document.querySelectorAll(`[data-asset="${Nombre}"]`).forEach((Enlace) => { Enlace.href = Archivo.url; });
      document.querySelectorAll(`[data-asset-size="${Nombre}"]`).forEach((Cosa) => { Cosa.textContent = megas(Archivo.size); });
      document.querySelectorAll(`[data-asset-name="${Nombre}"]`).forEach((Cosa) => { Cosa.textContent = Ns === 'rome' ? `Romevox Studio ${Version} · x86_64` : Archivo.name; });
    }

    // La huella va escrita en las notas de ROME; si no está, se quita la vieja
    const Huella = Ultima.body.match(/\b[a-f0-9]{64}\b/i);
    document.querySelectorAll('[data-release-sha]').forEach((Codigo) => {
      if (Huella) Codigo.textContent = Huella[0];
      else Codigo.closest('.hash').hidden = true;
    });

    // Entrada nueva arriba del historial con las notas tal cual estan en GitHub
    const Historial = document.querySelector('.timeline');
    if (Historial) {
      Historial.querySelector('.is-latest')?.classList.remove('is-latest');
      const Entrada = el('article', { class: 'release release--live is-latest' }, [
        el('div', { class: 'release__head' }, [
          el('span', { class: 'release__version', text: Version }),
          el('span', { class: 'state', 'data-i18n': Ns + '.log.new', text: t(Ns + '.log.new', 'New') }),
          el('time', { class: 'release__date', 'data-date': '', datetime: Ultima.date.slice(0, 10) }),
        ]),
        ...notas(Ultima.body),
        el('div', { class: 'release__links' }, [
          el('a', { class: 'text-link', href: Ultima.url, target: '_blank', rel: 'noopener', 'data-i18n': Ns + '.log.github', text: t(Ns + '.log.github', 'Release notes on GitHub →') }),
        ]),
      ]);
      Historial.prepend(Entrada);
    }
    pintarFechas();
  }

  pintarFechas();
  pintarDescarga();
  document.addEventListener('languageLoaded', () => {
    pintarFechas();
    pintarDescarga();
  });
  buscarVersion();
})();

import { tr } from './idioma.js?v=1';
import { sceneLabels } from './escenas.js?v=4';
import { normalize } from './appearance.js?v=24';

export const stages = [
  tr`Estudio Romevox`,
  tr`Luz dorada`,
  tr`Noche polar`,
  tr`Cielo de meteoros`,
  tr`Sol de invierno`,
  tr`Aurora`,
  tr`Nebulosa`,
  tr`Horizonte`,
  tr`Bosque de nieve`,
  ...Object.values(sceneLabels),
];
export function stageIndex(n) {
  return Number.isInteger(n) && stages[n] ? n : 0;
}

// El borrador local nunca pasa por la ruta de compra o la de avatar público.
export function localLooks(profile) {
  const owner = profile?.id ?? profile?.userId ?? profile?.handle;
  const key = 'rg.dressing.' + (owner == null ? 'guest' : 'user.' + owner) + '.';
  function read(name, empty) {
    try {
      return JSON.parse(localStorage.getItem(key + name)) ?? empty;
    } catch {
      return empty;
    }
  }
  function write(name, value) {
    try {
      localStorage.setItem(key + name, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }
  const raw = read('sandbox', []);
  const saved = (Array.isArray(raw) ? raw : [])
    .filter((entry) => typeof entry?.name === 'string' && entry.avatar)
    .map((entry) => ({
      name: entry.name.slice(0, 32),
      avatar: normalize(entry.avatar),
      stage: stageIndex(entry.stage),
    }));
  function commit(next) {
    if (!write('sandbox', next)) return false;
    saved.splice(0, saved.length, ...next);
    return true;
  }
  function history() {
    const recent = read('recent', []);
    return Array.isArray(recent) ? recent.filter((k) => typeof k === 'string').slice(0, 50) : [];
  }
  return {
    saved,
    stage: stageIndex(read('stage', 0)),
    setStage: (n) => write('stage', stageIndex(n)),
    save(name, avatar, stage) {
      return commit([
        { name, avatar: normalize(avatar), stage: stageIndex(stage) },
        ...saved.filter((entry) => entry.name !== name),
      ]);
    },
    remove(index) {
      return commit(saved.filter((entry, i) => i !== index));
    },
    history,
    record(skus) {
      return write('recent', [...new Set([...skus, ...history()])].slice(0, 50));
    },
    sendToSandbox(avatar, stage) {
      try {
        sessionStorage.setItem(key + 'try', JSON.stringify({ avatar: normalize(avatar), stage: stageIndex(stage) }));
        return true;
      } catch {
        return false;
      }
    },
    receive() {
      try {
        const look = JSON.parse(sessionStorage.getItem(key + 'try'));
        sessionStorage.removeItem(key + 'try');
        return look?.avatar ? { avatar: normalize(look.avatar), stage: stageIndex(look.stage) } : null;
      } catch {
        return null;
      }
    },
  };
}

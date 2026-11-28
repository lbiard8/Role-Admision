// Stockage JSON : écriture atomique (fichier temporaire puis renommage),
// ancienne version gardée en .bak, repli sur le .bak si le fichier est corrompu.
import fs from 'node:fs';
import path from 'node:path';

function lireJson(chemin) {
  return JSON.parse(fs.readFileSync(chemin, 'utf8'));
}

export function createStorage(filePath) {
  const bak = filePath + '.bak';
  const tmp = filePath + '.tmp';

  function load() {
    if (fs.existsSync(filePath)) {
      try {
        return lireJson(filePath);
      } catch {
        // Fichier corrompu : on en garde une copie pour ne rien perdre, puis on tente le .bak.
        try { fs.copyFileSync(filePath, `${filePath}.corrompu-${Date.now()}`); } catch { /* ignoré */ }
      }
    }
    if (fs.existsSync(bak)) {
      try {
        return lireJson(bak);
      } catch { /* .bak illisible aussi */ }
    }
    return null;
  }

  function save(data) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
    if (fs.existsSync(filePath)) {
      try { fs.copyFileSync(filePath, bak); } catch { /* le .bak est un bonus */ }
    }
    fs.renameSync(tmp, filePath);
    return true;
  }

  return { load, save, filePath };
}

// Stockage JSON : écriture atomique (fichier temporaire puis renommage),
// ancienne version gardée en .bak (seulement si le fichier actuel est sain),
// repli sur le .bak si le fichier est corrompu, avec un rapport de ce qui s'est passé.
import fs from 'node:fs';
import path from 'node:path';

function lireJson(chemin) {
  return JSON.parse(fs.readFileSync(chemin, 'utf8'));
}

function estSain(chemin) {
  try { lireJson(chemin); return true; } catch { return false; }
}

export function createStorage(filePath) {
  const bak = filePath + '.bak';
  const tmp = filePath + '.tmp';
  // recovery : null | 'bak' (repli sur la sauvegarde) | 'corrupt-reset' (tout est illisible, départ à vide)
  let report = { recovery: null, copyPath: null, path: filePath };

  function load() {
    report = { recovery: null, copyPath: null, path: filePath };
    if (fs.existsSync(filePath)) {
      try {
        return lireJson(filePath);
      } catch {
        // Fichier corrompu : on en garde une copie pour ne rien perdre, puis on tente le .bak.
        const copie = `${filePath}.corrompu-${Date.now()}`;
        try { fs.copyFileSync(filePath, copie); report.copyPath = copie; } catch { /* ignoré */ }
        report.recovery = 'corrupt-reset';
      }
    }
    if (fs.existsSync(bak)) {
      try {
        const data = lireJson(bak);
        report.recovery = 'bak';
        return data;
      } catch {
        if (!report.recovery) report.recovery = 'corrupt-reset';
      }
    }
    return null;
  }

  function save(data) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
    // Le .bak ne vient que d'un fichier qui se relit correctement : jamais d'un fichier abîmé.
    if (fs.existsSync(filePath) && estSain(filePath)) {
      try { fs.copyFileSync(filePath, bak); } catch { /* le .bak est un bonus */ }
    }
    fs.renameSync(tmp, filePath);
    return true;
  }

  return { load, save, filePath, getReport: () => report };
}

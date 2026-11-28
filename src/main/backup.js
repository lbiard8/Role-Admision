// Sauvegardes manuelles : export / import d'un fichier .json choisi par l'utilisateur.
import { dialog, app } from 'electron';
import fs from 'node:fs';
import path from 'node:path';

export async function exportBackup(data, parent) {
  const date = new Date().toISOString().slice(0, 10);
  const options = {
    title: 'Exporter une sauvegarde',
    defaultPath: path.join(app.getPath('documents'), `Role-Admision sauvegarde ${date}.json`),
    filters: [{ name: 'Sauvegarde (.json)', extensions: ['json'] }],
  };
  const choix = parent ? await dialog.showSaveDialog(parent, options) : await dialog.showSaveDialog(options);
  if (choix.canceled || !choix.filePath) return null;
  fs.writeFileSync(choix.filePath, JSON.stringify(data, null, 2), 'utf8');
  return choix.filePath;
}

export async function importBackup(parent) {
  const options = {
    title: 'Importer une sauvegarde',
    properties: ['openFile'],
    filters: [{ name: 'Sauvegarde (.json)', extensions: ['json'] }],
  };
  const choix = parent ? await dialog.showOpenDialog(parent, options) : await dialog.showOpenDialog(options);
  if (choix.canceled || !choix.filePaths[0]) return null;
  try {
    return JSON.parse(fs.readFileSync(choix.filePaths[0], 'utf8'));
  } catch {
    throw new Error("Ce fichier n'est pas une sauvegarde valide (JSON illisible).");
  }
}

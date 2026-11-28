// HTML → PDF (A4 paysage, fonds imprimés) via une fenêtre cachée, puis boîte « Enregistrer sous ».
import { BrowserWindow, dialog, app } from 'electron';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/** Rend le HTML en PDF et renvoie le Buffer. */
export async function renderPdfBuffer(html) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'role-admision-'));
  const fichier = path.join(dossier, 'planning.html');
  fs.writeFileSync(fichier, html, 'utf8');
  const win = new BrowserWindow({
    show: false,
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, javascript: false },
  });
  try {
    await win.loadFile(fichier);
    return await win.webContents.printToPDF({
      landscape: true,
      pageSize: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
    });
  } finally {
    win.destroy();
    try { fs.rmSync(dossier, { recursive: true, force: true }); } catch { /* ignoré */ }
  }
}

function nomSur(nom) {
  const propre = String(nom || 'Planning').replace(/[\\/:*?"<>|]/g, '-').trim();
  return (propre || 'Planning').replace(/\.pdf$/i, '') + '.pdf';
}

/** Produit le PDF puis demande où l'enregistrer. Renvoie le chemin ou null (annulé). */
export async function exportPdf(html, nomParDefaut, parent) {
  const buffer = await renderPdfBuffer(html);
  const defaultPath = path.join(app.getPath('documents'), nomSur(nomParDefaut));
  const options = {
    title: 'Enregistrer le PDF',
    defaultPath,
    filters: [{ name: 'PDF', extensions: ['pdf'] }],
  };
  const choix = parent ? await dialog.showSaveDialog(parent, options) : await dialog.showSaveDialog(options);
  if (choix.canceled || !choix.filePath) return null;
  fs.writeFileSync(choix.filePath, buffer);
  return choix.filePath;
}

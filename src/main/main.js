// Processus principal : fenêtre, menu minimal en français, IPC.
import { app, BrowserWindow, ipcMain, Menu } from 'electron';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createStorage } from './storage.js';
import { exportPdf } from './pdf.js';
import { exportBackup, importBackup } from './backup.js';

const ici = path.dirname(fileURLToPath(import.meta.url));
let fenetre = null;

function creerFenetre() {
  fenetre = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1000,
    minHeight: 650,
    title: 'Role-Admision',
    backgroundColor: '#F4F6FA',
    webPreferences: {
      preload: path.join(ici, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  fenetre.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  fenetre.webContents.on('will-navigate', (e) => e.preventDefault());
  fenetre.on('closed', () => { fenetre = null; });
  fenetre.loadFile(path.join(ici, '..', 'renderer', 'index.html'));
}

function menu() {
  const dev = !app.isPackaged;
  return Menu.buildFromTemplate([
    { label: 'Fichier', submenu: [{ label: 'Quitter', role: 'quit' }] },
    {
      label: 'Édition',
      submenu: [
        { label: 'Annuler', role: 'undo' }, { label: 'Rétablir', role: 'redo' }, { type: 'separator' },
        { label: 'Couper', role: 'cut' }, { label: 'Copier', role: 'copy' },
        { label: 'Coller', role: 'paste' }, { label: 'Tout sélectionner', role: 'selectAll' },
      ],
    },
    {
      label: 'Affichage',
      submenu: [
        { label: 'Zoom avant', role: 'zoomIn' }, { label: 'Zoom arrière', role: 'zoomOut' },
        { label: 'Taille normale', role: 'resetZoom' }, { type: 'separator' },
        { label: 'Plein écran', role: 'togglefullscreen' },
        ...(dev ? [{ type: 'separator' }, { label: 'Outils de développement', role: 'toggleDevTools' }] : []),
      ],
    },
  ]);
}

app.whenReady().then(() => {
  const storage = createStorage(path.join(app.getPath('userData'), 'role-admision-data.json'));

  ipcMain.handle('data:load', () => storage.load());
  ipcMain.handle('data:save', (_e, data) => storage.save(data));
  ipcMain.handle('data:path', () => storage.filePath);
  ipcMain.handle('data:report', () => storage.getReport());
  ipcMain.handle('backup:export', (_e, data) => exportBackup(data, fenetre));
  ipcMain.handle('backup:import', () => importBackup(fenetre));
  ipcMain.handle('pdf:export', (_e, html, nom) => exportPdf(String(html), String(nom), fenetre));

  Menu.setApplicationMenu(menu());
  creerFenetre();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) creerFenetre(); });
});

app.on('window-all-closed', () => app.quit());

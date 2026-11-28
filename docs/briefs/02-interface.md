Project: Role-Admision — Windows desktop app (Electron) that fairly rotates roles among people over N weeks, with per-slot status constraints. Folder: C:\Travaile\projets perso\Perso\Role-Admision (run all commands from this folder). Today's date: 2026-11-28. Language: French (UI text, code comments, JOURNAL and your report).
Read first: CLAUDE.md, then docs/ARCHITECTURE.md (whole file: data model, engine contract, window.api, screens, milestone J1b), then maquette/index.html (the APPROVED mock-up: visual and functional reference; reuse its CSS palette and layout). docs/FICHE.md section 2 for the feature list.
Useful user context: user level intermediate; Windows 11, Node v25.5.0; electron 45.5.0 and electron-builder already installed in node_modules (devDependencies). End user: a teacher, not technical — everything in simple French, confirmations before deleting, nothing lost on restart. The app must stay generic (say "personnes", "statuts", not "élèves").
You write ONLY: src/main/**, src/renderer/**, and section "J1b interface" of docs/JOURNAL.md (if the file does not exist yet, create it with a title line; the engine agent writes its own section "J1a moteur" in the same file — append only, never rewrite other sections). You may edit package.json only to add fields (e.g. build.icon) — do not change "type", "main" or the scripts. Do not touch: src/core/**, test/**, docs/ARCHITECTURE.md, docs/FICHE.md, maquette/.
In parallel: agent "moteur" writes src/core/** (the engine, exact contract in ARCHITECTURE.md). Import it from the renderer via relative ES module paths (e.g. `import { generatePlanning } from '../core/index.js'`). If src/core/index.js is not there yet when you need to run the app, write the UI against the contract and check again later (re-check before finishing); never write your own engine or stubs inside src/core/. If a stub is needed to run meanwhile, put it in src/renderer/dev-stub.js and remove it before finishing.
Progress: section "J1b interface" in docs/JOURNAL.md, updated at each sub-step.
Budget: about 200k tokens. Reached: write your files and report TERMINÉ AVEC RÉSERVES.
Project dependencies allowed: none beyond those installed (no UI framework: vanilla JS + CSS).
Filter your commands' output (tail, grep). Never kill a process you did not start; close the Electron windows you open.

Role: developer of the Electron app (main + preload + renderer), vanilla JS ES modules, Electron 45.

To deliver (J1b):
- src/main/main.js (ESM): window 1280×800 min 1000×650, title "Role-Admision", contextIsolation true, nodeIntegration false, sandbox ok; IPC handlers for the window.api table; no menu bar clutter (keep default or minimal French menu).
- src/main/storage.js: userData/role-admision-data.json, atomic write (tmp + rename), previous version kept as .bak, fallback to .bak if JSON corrupt.
- src/main/pdf.js: hidden BrowserWindow, loads the HTML (data URL or temp file), printToPDF A4 landscape, printBackground true, then save dialog (default name like "Planning - Période 2.pdf").
- src/main/preload.cjs: contextBridge exposing exactly window.api from ARCHITECTURE.md.
- src/renderer/: index.html, styles.css (from the mock-up), app.js (state, navigation, autosave with debounce ~300 ms and the "✔ Enregistré" indicator), one module per screen in screens/ (personnes.js, roles.js, planning.js, historique.js), pdf-template.js (pure function building the printable HTML table: roles as rows, weeks as columns with "Sem. N" + date, names with status colour dots, title = planning name + dates, fits one landscape page for 10 roles × 7 weeks; font auto-shrinks for more weeks).
- Status management: add/rename/recolour/delete statuses (auto colour from a palette when created); a slot select lists the statuses + "Peu importe".
- Roles: − / + buttons change slot count (min 1), each slot has its status select; description textarea; delete with confirmation.
- Planning screen: name, start date (any date → snapped to its Monday via mondayOf, shown), weeks count (1–52), Générer; grid like the mock-up; click on a name → popup with listCandidates (replace), swap (pick another cell), lock toggle; Régénérer keeps locks; Absences dialog (per week, tick people); stats cards (min–max tasks, unfilled, consecutive repeats); "Enregistrer le planning" adds it to data.plannings; "Exporter en PDF".
- Historique screen: list of saved plannings (open for editing → changes autosaved; PDF; delete with confirmation), task counter table (computeStats), export/import backup (import → normalizeData → confirmation "remplacer toutes les données ?"), and the data file path.
- First launch with no data: empty state with a short French hint on each screen (no demo data with real names).

Criteria (measure; never announce unmeasured):
- `npm start` launches without error in the console (check main-process stderr and renderer console; you may launch with `npx electron . --enable-logging` and stop it yourself after checking).
- Data round-trip: create data, quit, relaunch → still there (explain how you checked: e.g. inspect the JSON file in %APPDATA%\role-admision\ — use a fake-data file and DELETE NOTHING that you did not create; if a data file already exists that you did not create, stop and report BESOIN DE CONTEXTE).
- PDF produced for a 10 roles × 7 weeks planning with fake names: file exists, size > 0 (you may trigger it via a small test hook only if it does not ship; prefer checking pdf.js with a dev-only script in src/main/ removed before finishing, or report "non vérifié" honestly).
- No direct fs/require in the renderer; all disk access via window.api.

Final report: 10 lines max, first line a status (TERMINÉ / TERMINÉ AVEC RÉSERVES / BESOIN DE CONTEXTE / BLOQUÉ), then what you verified by running, what is "non vérifié", any deviation from the contract.

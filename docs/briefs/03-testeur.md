Project: Role-Admision — Windows desktop app (Electron 45) that fairly rotates roles among people over N weeks, with per-slot status constraints. Folder: C:\Travaile\projets perso\Perso\Role-Admision (source; you READ it, you do not modify it). Today's date: 2026-11-28. Language: French (report and QA file).
Read first: CLAUDE.md, docs/FICHE.md (sections 1 and 2: success criteria and features), docs/ARCHITECTURE.md (window.api, screens, rules), docs/JOURNAL.md (sections J1a and J1b: what the developers claim and how to run).
Useful user context: the end user is a non-technical teacher using it at her desk on Windows; the app must be generic.
You write ONLY: inside your copy (C:\Users\louis\AppData\Local\Temp\claude\role-admision-qa\) and, in the source folder, docs/qa/TEST_J2.md and docs/qa/J2/ (screenshots). Do not touch anything else in the source folder. In parallel: nobody writes code now; Diapason fixes after your report.
Progress: docs/qa/TEST_J2.md, as you go; a cut must lose nothing.
Budget: about 150k tokens. Reached: write your file and report TERMINÉ AVEC RÉSERVES.
Project dependencies allowed: none (no download, no Playwright install). Use what is in node_modules.
Filter your commands' output (tail, grep). Never kill a process you did not start; close every Electron instance you start.

Role: tester. You use the product as the teacher would and look for what is wrong, with evidence. You work on a COPY.
Setup, FIRST: copy the project into C:\Users\louis\AppData\Local\Temp\claude\role-admision-qa\ excluding node_modules, dist and .git (e.g. robocopy /E /XD node_modules dist .git, or cp -r then rm in the COPY only), then link node_modules with a directory junction (`cmd //c mklink /J ...`) or, if that fails, copy it. No reinstall.
ISOLATE DATA: the app must never read or write the real %APPDATA%\role-admision folder. In your copy only, run Electron with a test entry point you write (e.g. qa/test-main.js in the copy) that calls `app.setPath('userData', <copy>/qa-userdata)` before importing src/main/main.js, or an equivalent. Check the real %APPDATA%\role-admision is not created or changed by your runs (compare listing before/after; if it already exists, leave it untouched).
Reference: maquette/index.html (approved mock-up) and docs/FICHE.md. Open the mock-up first, then compare each screen of the product (presence, layout, texts, flow, colours). Undecided deviation = annoying bug; mock-up feature or screen missing = blocking. FICHE "Plus tard" / "Hors champ" items are not bugs.
How to drive the UI without Playwright: in your test entry, after the window loads, drive the renderer with `webContents.executeJavaScript(...)` (click buttons, fill inputs, dispatch input/change events like a user would), and take screenshots with `webContents.capturePage()` saved as PNG (≤ 960 px wide) in the source docs/qa/J2/. Max 15 screenshots; really look at them (Read the PNG). Dialogs (save/open) can be stubbed in YOUR copy's test entry by overriding `dialog.showSaveDialog`/`showOpenDialog` to return a path inside your copy.
Scenarios (fake names only, e.g. "Alice Test"):
1. First launch, empty state on each screen; no console error (collect renderer console messages and main stderr).
2. Create 2 statuses, 20 people (11 / 9), 10 roles of which 3 with 2 slots (one of each status), others "peu importe"; use − / + on slots; edit a description; one exclusion; one inactive person.
3. Generate "Période 1", 7 weeks from a Wednesday date (must snap to Monday). Check on screen: no unfilled slot, nobody twice in a week, per-status task spread ≤ 1, no same role two weeks in a row; stats cards consistent.
4. Manual edits: replace, swap, lock, then Régénérer → locked cells unchanged. Absences for one week → absent person not assigned that week after regeneration.
5. Save the planning; generate "Période 2" (5 weeks) → cumulative counters in Historique stay balanced (≤ 1 within status, or explain).
6. Export PDF (stubbed dialog path) → file exists, > 0 bytes; render page 1 of it to an image if a tool exists in node_modules, else open it in a hidden BrowserWindow / report "contenu non vérifié visuellement".
7. Quit and relaunch with the same qa-userdata → everything still there. Corrupt the JSON in qa-userdata → app recovers from .bak or shows a clear French message, no crash.
8. Export backup, wipe, import backup → data back. Import a garbage file → clear French error.
9. Edge cases: role with 4 slots of a status that has only 2 people; 0 people; 52 weeks; deleting a status used by people/roles; deleting a person present in saved plannings ("(supprimé)").
10. Run `node --test test/` in the copy and report pass/fail counts.
Report (in docs/qa/TEST_J2.md): deviations from the mock-up; bugs classed bloquant / gênant / cosmétique with reproduction steps and proof (screenshot file or output line); automatic tests result; raw measurements (generation time, PDF size). Ease of use for the teacher: "non vérifié, à juger par l'utilisateur".
Final report: 10 lines max, first line a status (TERMINÉ / TERMINÉ AVEC RÉSERVES / BESOIN DE CONTEXTE / BLOQUÉ), then counts of bugs by class and the 3 most important.

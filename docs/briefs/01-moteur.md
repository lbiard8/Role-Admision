Project: Role-Admision — Windows desktop app (Electron) that fairly rotates roles among people over N weeks, with per-slot status constraints. Folder: C:\Travaile\projets perso\Perso\Role-Admision (run all commands from this folder). Today's date: 2026-11-28. Language: French (for code comments, user-facing messages, JOURNAL and your report).
Read first: CLAUDE.md, then docs/ARCHITECTURE.md (whole file, it is short: data model, engine contract, rules, milestone J1a). docs/FICHE.md section 2 only if needed.
Useful user context: user level intermediate; Node v25.5.0 on Windows 11, Git Bash. End user is a primary-school teacher (CP/CE1 class) but the engine must stay generic (any statuses).
You write ONLY: src/core/** and test/core/**, plus section "J1a moteur" of docs/JOURNAL.md (create the file if missing, with a title line; write only your section). Do not touch: package.json, src/main/**, src/renderer/**, docs/ARCHITECTURE.md, docs/FICHE.md, maquette/. In parallel: agent "interface" writes src/main/**, src/renderer/** against the same contract; it will import your modules from src/renderer via relative paths (`../core/index.js`), so use only standard ES modules, no Node built-ins (no fs, no crypto import — use Math.random-based or seeded PRNG), no dependencies.
Progress: create docs/JOURNAL.md section "J1a moteur" early and update it at each sub-step; a cut must lose nothing.
Budget: about 150k tokens. Reached: write your files and report TERMINÉ AVEC RÉSERVES.
Project dependencies allowed: none (node:test and node:assert only, in tests).
Filter your commands' output (tail, grep): no full output in your context.

Role: developer of the assignment engine; plain JavaScript ES modules (package.json already has "type": "module"). You are the SOLE writer of src/core/ and test/core/.

To deliver (J1a):
- src/core/index.js re-exporting every function of the contract table in docs/ARCHITECTURE.md, with exactly those names and signatures. Split into small single-responsibility modules (e.g. ids.js, dates.js, data.js, scheduler.js, edit.js, stats.js, random.js).
- The scheduler applying the 5 rules in the stated priority order, deterministic for a given `seed` (seeded PRNG), several attempts, keeps the best by a global cost (unfilled slots >> double bookings >> spread of totals within each status group >> role repetition >> consecutive weeks).
- History: counts from `data.plannings` with startDate before the requested startDate feed rules 3–5 (fairness continues across periods). Rule 5 also looks at the last week of the previous planning.
- `regeneratePlanning` keeps locked slots (they count as assigned for the week and for fairness).
- `planning.roles` is a frozen copy of the roles at generation; edit/stat functions use `planning.roles`, not `data.roles`.
- Pure functions: never mutate inputs (tests must check this for setAssignment/swap/toggleLock/generate).
- Error and warning messages in French.
- test/core/*.test.js with a fictitious fixture (fake names like "Personne A1"…): 20 people (11 status A, 9 status B), 10 roles of which 3 have 2 slots (A + B) and the rest "peu importe", 7 weeks.

Criteria (measure them, paste the command and the numbers in JOURNAL):
- `node --test test/` green (give the pass/fail count).
- On the fixture without history: 0 unfilled slot, 0 double booking, max−min of totals ≤ 1 within each status group, 0 same-role-two-weeks-in-a-row; generation time < 2 s (measure with performance.now and log it in the test).
- With a second planning generated after the first (history): cumulative spread within each status ≤ 1.
- Absences respected (absent person never assigned that week); exclusions respected; status of slot respected; inactive people never assigned.
- Not enough people of a status → slot left null, no crash, counted in `unfilled`.
- Same seed → identical result; different seeds → (usually) different.
- normalizeData: accepts createEmptyData(), fills missing fields, rejects garbage with a French Error.
- listCandidates: ineligible people flagged ok:false, warnings present for double booking and previous-week same role.

Final report: 10 lines max, first line a status (TERMINÉ / TERMINÉ AVEC RÉSERVES / BESOIN DE CONTEXTE / BLOQUÉ), then measured results, deviations from the contract (should be none; if needed, say exactly which signature changed and why).

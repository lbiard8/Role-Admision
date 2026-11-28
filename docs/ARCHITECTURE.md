# Architecture — Role-Admision

Rédigé par Diapason le 2026-11-28. Référence pour les agents. Fiche : `docs/FICHE.md`. Maquette : `maquette/index.html`.

## Vue d'ensemble
```
Electron
├─ processus principal  src/main/main.js      fenêtre, IPC, fichiers, PDF
│                       src/main/storage.js   lecture/écriture JSON (atomique + .bak)
│                       src/main/pdf.js       HTML → PDF (printToPDF, A4 paysage)
│                       src/main/preload.cjs  pont sécurisé window.api (contextBridge)
└─ rendu (interface)    src/renderer/index.html + styles.css + app.js + screens/*.js
                         └─ importe le moteur ↓ (ES modules, chemins relatifs)
Moteur pur              src/core/*.js         AUCUNE dépendance (ni Electron, ni DOM)
Tests                   test/core/*.test.js   `node --test test/`
```
- ES modules partout (`"type": "module"` dans `package.json`), sauf `preload.cjs` (CommonJS, exigé par le sandbox).
- `contextIsolation: true`, `nodeIntegration: false`. Le rendu n'accède au disque que via `window.api`.
- SOLID : le moteur (règles d'équité) ne connaît ni l'interface ni le stockage ; le stockage est derrière l'interface `window.api` ; chaque écran est un module.

## Modèle de données (fichier `role-admision-data.json`, dans `app.getPath('userData')`)
```js
{
  schemaVersion: 1,
  statuses: [{ id, name, color }],                 // ex. {id:'s1', name:'CP', color:'#F59E0B'}
  people:   [{ id, name, statusId /*ou null*/, active: true, excludedRoleIds: [] }],
  roles:    [{ id, name, description, slots: [{ statusId /*null = peu importe*/ }] }],
  plannings: [{
    id, name, startDate: 'YYYY-MM-DD',             // un lundi
    createdAt: 'ISO',
    roles: [/* copie figée des rôles au moment de la génération (id, name, description, slots) */],
    weeks: [{
      index: 0, date: 'YYYY-MM-DD',                // lundi de la semaine
      absentPersonIds: [],
      assignments: { [roleId]: [{ personId /*ou null = non pourvu*/, locked: false }] } // une entrée par place
    }]
  }]
}
```
- Les id sont des chaînes (`newId()`). Supprimer une personne ou un statut ne casse pas l'historique : les plannings gardent les id, l'interface affiche « (supprimé) ».
- `plannings` triés par `startDate`. Tout planning enregistré compte dans l'historique d'équité.

## Contrat du moteur (`src/core/index.js` réexporte tout)
| Fonction | Rôle |
|---|---|
| `newId()` | id unique (chaîne courte). |
| `createEmptyData()` | données vides valides (`schemaVersion: 1`, listes vides). |
| `normalizeData(raw)` → `{ data, warnings[] }` | valide/complète des données lues ou importées (champs manquants, id orphelins). Lève une `Error` en français si irrécupérable. |
| `mondayOf('YYYY-MM-DD')`, `addWeeks(date, n)`, `formatShort(date)` → `'04/01'` | dates sans fuseau (chaînes `YYYY-MM-DD`, calcul en UTC). |
| `generatePlanning(data, { name, startDate, weekCount, absences = {}, seed }) ` → `planning` | `absences` = `{ [weekIndex]: [personId] }`. N'enregistre rien : renvoie l'objet. `data.plannings` = historique pris en compte (ceux dont `startDate` < `startDate` demandé). |
| `regeneratePlanning(data, planning, { seed })` → `planning` | régénère en gardant les places `locked` et les absences. |
| `listCandidates(data, planning, weekIndex, roleId, slotIndex)` → `[{ personId, taskCount, ok, warnings[] }]` | pour la retouche manuelle ; trié du meilleur au moins bon ; `ok:false` = statut incompatible / absent / exclu ; warnings en français (« a déjà un rôle cette semaine », « avait ce rôle la semaine précédente »). |
| `setAssignment(planning, weekIndex, roleId, slotIndex, personId)`, `swapAssignments(planning, a, b)`, `toggleLock(planning, weekIndex, roleId, slotIndex)` | pures : renvoient une **copie** modifiée. `a`/`b` = `{ weekIndex, roleId, slotIndex }`. |
| `computeStats(data, plannings?)` → `{ perPerson: { [id]: { total, byRole: { [roleId]: n } } }, unfilled, consecutiveRepeats, doubleBookings }` | compteurs (tous plannings par défaut). |
| `peopleWithoutRole(data, planning, weekIndex)` → `[personId]` | ligne « Sans rôle ». |

## Règles de répartition (ordre de priorité si conflit)
1. **Dur** : la personne est active, a le statut de la place (ou place « peu importe »), n'est pas absente cette semaine, n'est pas exclue du rôle. Sinon la place reste `null` (non pourvue).
2. **Au plus 1 rôle par semaine** : dur tant qu'il reste un candidat éligible libre ; sinon on autorise un 2e rôle (compté dans `doubleBookings`).
3. **Égalité du nombre de tâches** (historique compris) : priorité à qui en a le moins.
4. **Rotation** : priorité à qui a eu ce rôle le moins souvent.
5. **Pas 2 semaines de suite** : pénalité si la personne avait un rôle la semaine précédente (et forte pénalité si c'était le même rôle).
- Méthode suggérée (déléguée à l'agent moteur) : glouton semaine par semaine, places les plus contraintes d'abord, coût pondéré + petit aléa contrôlé par `seed`, plusieurs essais (ex. 50 à 200) et on garde le meilleur. Déterministe à `seed` égal.

## Interface `window.api` (preload → main)
| Méthode | Effet |
|---|---|
| `loadData()` → `data \| null` | lit le fichier (null s'il n'existe pas ; si corrompu, tente `.bak`). |
| `saveData(data)` → `true` | écrit de façon atomique (fichier temporaire puis renommage), garde l'ancien en `.bak`. |
| `exportBackup(data)` → `chemin \| null` | boîte « Enregistrer sous » (.json). |
| `importBackup()` → `raw \| null` | boîte « Ouvrir » ; le rendu passe le résultat à `normalizeData`. |
| `exportPdf(html, nomParDefaut)` → `chemin \| null` | fenêtre cachée + `printToPDF` (A4 paysage, fond imprimé), boîte « Enregistrer sous ». |
| `getDataPath()` → chemin | affiché dans l'historique (« vos données sont ici »). |
| `getLoadReport()` → `{ recovery, copyPath, path }` (recovery : null, 'bak' ou 'corrupt-reset') | ajouté au tour 1 de correctifs : bandeau français si le fichier était abîmé. |

## Écrans (suivre la maquette)
Personnes · Rôles · Planning (génération, grille, popup remplacer/échanger/verrouiller, absences, stats, export PDF) · Historique (liste, ouvrir, PDF, supprimer avec confirmation, export/import de sauvegarde, compteur de tâches). Sauvegarde automatique après chaque modification (avec un indicateur « Enregistré »). Un planning généré est enregistré quand on clique « Enregistrer le planning » (avant, c'est un brouillon modifiable).

## Jalons
| Jalon | Qui | Critères mesurables |
|---|---|---|
| J1a moteur | agent `moteur` | `node --test test/` vert ; jeu de test fictif 20 personnes (11 statut A, 9 statut B), 10 rôles dont 3 à 2 places (A+B), 7 semaines : 0 place non pourvue, 0 double rôle, écart max–min des totaux ≤ 1 **dans chaque statut**, génération < 2 s ; absences et exclusions respectées ; places verrouillées conservées ; déterminisme à seed égal. |
| J1b appli | agent `interface` | `npm start` ouvre l'appli ; les 4 écrans de la maquette ; données relues après redémarrage ; PDF produit. |
| J2 tests | agent `testeur` | scénarios d'usage réels sur une copie, faux noms ; rapport de bugs. |
| J3 livraison | Diapason | corrections, `npm run dist` → `.exe` portable dans `dist/`, commit local. |

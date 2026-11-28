# Role-Admision

But : appli de bureau Windows qui répartit équitablement des rôles (places à statut imposé ou « peu importe ») entre des personnes sur X semaines, garde tout en local et exporte un PDF rôles × semaines. Générique (pas seulement scolaire). Taille : moyenne. Flux : logiciel (méthode Diapason).
Fiche : validée le 2026-11-28 (`docs/FICHE.md`). Maquette : `maquette/index.html` (validée le 2026-11-28).
Langue de travail : français.

## Machine (relevé du 2026-11-28)
- Windows 11, Node v25.5.0 + npm, Git Bash. Pas de Python. Electron 45.5.0, electron-builder (devDependencies).

## Contraintes
- Budget 0 €, hors ligne, Windows.
- Données personnelles (prénoms d'élèves) : jamais dans git (le dépôt a un remote GitHub). Tests et démos avec de faux noms.

## Lancer
- `npm start` : lance l'appli (données dans `%APPDATA%\role-admision\role-admision-data.json`, + `.bak`).
- `npm test` : tests du moteur (`node --test`, 30 tests).
- `npm run dist` : construit `dist/Role-Admision 0.1.0.exe` (portable, ~110 Mo, non signé).

## Contenu du dossier
- `docs/HANDOFF.md` : état, agents lancés, reprise. **À lire en premier.**
- `docs/FICHE.md` : fiche validée (référence). `docs/ARCHITECTURE.md` : modèle de données, contrat du moteur, `window.api`, jalons.
- `docs/JOURNAL.md` : ce que chaque agent a fait et mesuré. `docs/qa/TEST_J2.md` : rapport du testeur (+ captures `docs/qa/J2/`).
- `maquette/index.html` : maquette validée. `docs/briefs/` : consignes des agents.
- `src/core/` : moteur pur (répartition, stats, retouches, validation des données), aucune dépendance.
- `src/main/` : processus Electron (fenêtre, IPC, `storage.js` atomique + .bak, `pdf.js`, `backup.js`, `preload.cjs`).
- `src/renderer/` : interface (`app.js`, `dom.js`, `statuts.js`, `pdf-template.js`, `screens/` ×4) ; importe `../core` en ES modules.
- `test/core/` : tests du moteur (faux noms).

## Avancement
- Fait (2026-11-28) : J1 moteur + appli, J2 tests d'usage (11 bugs), correctifs tour 1, .exe construit et lancé.
- Reste : essai réel par l'utilisatrice ; écart 2 de la maquette non tranché (personnes modifiables directement dans la liste au lieu d'un bouton « Modifier »).
- Plus tard (fiche) : une page par semaine, sauter les vacances, export Excel, version Mac, icône d'appli.

## Décisions (datées)
- 2026-11-28 : Electron, Windows, statut par place, PDF rôles × semaines paysage, style clair et coloré, 4 règles d'équité, retouche + absences + historique (utilisateur).
- 2026-11-28 : travail dans le dossier existant `Role-Admision`, pas de préremplissage avec les vrais élèves (utilisateur).
- 2026-11-28 : moteur glouton multi-essais à graine ; règle dure « jamais deux places du même rôle la même semaine » (délégué).
- 2026-11-28 : PDF découpé en pages de 9 semaines max ; régénérer un planning enregistré rafraîchit ses rôles (délégué).
- 2026-11-28 : licence MIT, titulaire lbiard8 (utilisateur).
- 2026-11-28 : un brouillon non enregistré est perdu à la fermeture ; fichier illisible sans .bak copié en `.corrompu-*` (délégué).

## Pièges
- Sous Node 25, `node --test test/` échoue (« Cannot find module ») : utiliser `node --test`.
- Tester sans toucher aux vraies données : `--user-data-dir=<dossier temporaire NEUF>` ou `app.setPath('userData', …)` avant d'importer `main.js`. Un ancien dossier de test peut contenir des fichiers corrompus volontairement.
- Le .exe n'est pas signé : Windows SmartScreen affiche « Windows a protégé votre ordinateur » → « Informations complémentaires » → « Exécuter quand même ».
- Ne pas écrire de Markdown contenant des backticks via `node -e "..."` dans Bash : le shell les exécute.

## Règles du projet
- Méthode Diapason : la session principale pilote, délègue, vérifie. Un agent = une tâche = ses fichiers ; jamais deux rédacteurs sur les mêmes fichiers.
- Ne jamais annoncer comme fait ce qui n'est pas mesuré.
- Toujours demander avant : argent, installations, gros téléchargements, publication (`git push` : jamais, l'utilisateur pousse lui-même), envois, comptes, suppressions.
- Approche SOLID pragmatique : le moteur de répartition (`src/core/`) ne dépend ni d'Electron ni du DOM.
- Palette : fond #FFFFFF, fond doux #F4F6FA, accent #2F6FEB, texte #1F2937, une couleur par statut.
- Quota : géré par Diapason uniquement (seuils 60/75/85 %, hebdo 15/30/45 %).

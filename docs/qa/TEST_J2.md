# TEST J2 — Role-Admision (testeur, 2026-11-28)

Méthode : copie du projet dans `C:\Users\louis\AppData\Local\Temp\claude\role-admision-qa\` (node_modules en jonction), Electron lancé avec une entrée de test (`qa/test-main.js` dans la copie ; `userData` = dossier `qa-userdata` de la copie ; boîtes « Enregistrer sous » / « Ouvrir » remplacées par des chemins imposés). Interface pilotée par `executeJavaScript` (clics, saisies avec événements input/change), captures par `capturePage`. Faux noms uniquement (« EleveNN Test »).
Vrai `%APPDATA%\role-admision` : absent avant et après toutes mes exécutions (vérifié par `ls %APPDATA% | grep role-ad` : 0 résultat).

## Journal des scénarios
- [S1] Écrans vides : textes d'aide en français présents ; « Générer » sans rôle -> « Il manque des rôles ». Bug B1 (texte « null »). Fichier de données non créé tant qu'on ne modifie rien.
- [S2] Création : 2 statuts (couleurs auto #f59e0b, #10b981), 20 personnes (11 CP / 9 CE1), 10 rôles (3 à 2 places CP+CE1), − / + OK (2 -> 1, bouton − désactivé à 1 place), description relue après changement d'écran, exclusion (Eleve01 / Facteur), 1 inactif (Eleve05) : tout OK.
- [S3] Période 1, date saisie mercredi 02/12/2026 -> « → lundi 30/11/2026 », champ recalé sur 2026-11-30. 7 semaines, 13 places/semaine : 0 place vide, 0 double rôle, 0 même rôle 2 semaines de suite, 4–5 tâches par personne (CP 4–5, CE1 5), cartes de stats cohérentes avec la grille. Eleve01 jamais Facteur. Génération 164 ms.
- [S4] Remplacer / échanger (bandeau affiché) / verrouiller (3 verrous) OK. Régénérer : les 3 cases verrouillées identiques, cadenas conservés. Absence d'Eleve03 en sem. 3 : absent de la sem. 3 après régénération, affiché « Eleve03 Test (absent) » dans « Sans rôle ».
- [S5] Enregistrement (toast « Planning enregistré dans l'historique. »). Période 2 (5 sem., lundi 18/01/2027) : 129 ms, 0 vide, 3–4 tâches. Compteur cumulé de l'Historique : CP 8–8, CE1 8–9 (écart ≤ 1). Eleve05 (inactif) : 0 partout.
- [S6] PDF Période 2 : 67 328 octets, 673 ms, 1 page. Page 1 rendue (lecteur PDF de Chromium dans une fenêtre cachée) et regardée : docs/qa/J2/12-pdf-p1.png : paysage, titre, pastilles de statut, ligne « Sans rôle », lisible.
- [S7] Relance avec le même `qa-userdata` : 20 personnes + 2 plannings présents. JSON tronqué : repli sur .bak (B4). JSON et .bak illisibles : appli vide, aucune erreur ni plantage mais aucun message (B3).
- [S8] Sauvegarde exportée (35 139 octets, identique au fichier de données), données effacées, import : 20 personnes, 10 rôles, 2 plannings restaurés (capture 15-import-confirm.png). Fichiers poubelle : texte brut -> « n'est pas une sauvegarde valide (JSON illisible) » ; `[1,2,3]` -> « le fichier ne contient pas un objet de données » ; version 99 -> « créées par une version plus récente » ; `statuses` mal typé -> « doit être une liste » ; fichier vide -> « JSON illisible » ; `{"foo":"bar"}` ACCEPTÉ (B6).
- [S9] 52 semaines : 823 ms, 0 vide, 0 double, 0 répétition, 35–37 tâches ; PDF 187 592 octets, noms illisibles (B5). Nombre de semaines 0, 53, -3, 2.5, vide, « abc » : message français « entier entre 1 et 52 ». Date vidée : remise à l'ancienne valeur. 0 personne : « Il manque des personnes », sans plantage. Brouillon : confirmation « Remplacer le brouillon actuel ? ». Rôle 4 places CP / 2 CP : B8. Suppression d'une personne présente dans un planning enregistré : confirmation claire, cases « (supprimé) » (4 cases, aussi dans la fenêtre de retouche), PDF produit (84 794 o), personne absente du compteur. Suppression du statut CP : la confirmation annonce « 10 personne(s) passeront à Sans statut et 3 place(s) à Peu importe », appliqué ; B9 ensuite.
- Console du rendu : aucune erreur produite par l'application sur l'ensemble des scénarios (les 3 erreurs relevées viennent de mes scripts : regex mal écrite, clic sur élément absent, valeur « abc » posée par script). Stderr du processus principal : seulement les erreurs d'import volontairement provoquées (« Error occurred in handler for 'backup:import' », invisibles pour l'utilisatrice).

## Tests automatiques (dans la copie)
- `node --test "test/core/*.test.js"` : 24 tests, 24 réussis, 0 échec.
- `node --test` (sans argument) : 26 tests, 25 réussis, 1 échec ; l'échec est `qa\test-main.js` (mon point d'entrée, pris pour un test par Node), pas un test du projet.
- `node --test test/` : échoue sous Node v25.5.0 (« Cannot find module ...\test »), comme signalé par J1a (B10). `npm test` n'a pas été lancé tel quel.

## Écarts avec la maquette (non tranchés : à décider)
1. Libellé « Début » au lieu de « Début (lundi) » (compensé par « → lundi jj/mm/aaaa »).
2. Personnes : la maquette montre le statut en pastille et un bouton « Modifier » par ligne ; le produit a des champs et listes directement modifiables et un bouton « Supprimer ». La liste de statut n'a pas l'option « + Nouveau statut… » (passer par « Gérer les statuts »).
3. Indicateur « ✔ Enregistré » au lieu de « ✔ Enregistré automatiquement ».
4. Historique trié du plus ancien au plus récent (maquette : récent en premier).
5. À 1280 px : barre d'outils du Planning sur 2 lignes, 7e colonne coupée (défilement horizontal dans le tableau) ; la maquette tient sur une ligne.
6. Carte de stats « personne avec 2 rôles la même semaine » ajoutée (affichée seulement si > 0).
Aucune fonction ni écran de la maquette ne manque (4 écrans, popup remplacer/échanger/verrouiller, absences, stats, PDF, sauvegarde/import).

## Bugs : 1 bloquant, 8 gênants, 2 cosmétiques
| # | Classe | Description et reproduction | Preuve |
|---|---|---|---|
| B2 | bloquant | Un planning enregistré est renommé en silence quand on tape le nom du suivant. Repro : générer et enregistrer « Période 1 » ; taper « Période 2 » dans Nom ; cliquer Générer (le champ perd le focus, son événement change renomme le planning encore affiché) ; enregistrer. L'historique montre deux « Période 2 ». Cause : `onchange` de `champNom` (planning.js) appelle `valider({...ps.planning, name})`. | docs/qa/J2/11-historique.png |
| B1 | gênant | Le mot « null » s'affiche en clair sur l'écran Planning (sous la barre, toujours) et sur l'Historique sans compteur. Cause : `replaceChildren(..., cond ? x : null)` convertit `null` en texte. | 01-vide-planning.png, 06-planning-p1.png |
| B7 | gênant | Les absences saisies pour la Période 1 restent actives pour tout nouveau planning. Repro : absence d'Eleve03 en sem. 3 de Période 1, enregistrer, générer Période 2 : Eleve03 est absent en sem. 3 de Période 2 sans que rien ne l'indique (`ps.absences` jamais remis à zéro). | 12-pdf-p1.png (« Eleve03 Test (abs.) », colonne Sem. 3) |
| B3 | gênant | Fichier de données ET .bak illisibles : l'appli s'ouvre vide comme au premier lancement, sans message (toast vide). Les copies `.corrompu-*` existent mais l'utilisatrice l'ignore. Attendu : message français clair. Repro : écrire du texte dans role-admision-data.json et .bak, relancer. | mesure : écran Personnes « Aucune personne pour l'instant », toast inactif |
| B4 | gênant | Fichier principal corrompu, .bak sain : repli silencieux sur l'ancienne version (ici Période 2 perdue : 1 planning au lieu de 2) sans prévenir. Repro : tronquer role-admision-data.json à 500 octets, relancer. | mesure : Historique = « Période 1 » seule, toast inactif |
| B5 | gênant | PDF de 52 semaines : tout sur une page A4, les noms n'apparaissent plus (restent des pastilles). Seuil de lisibilité entre 7 et 52 semaines non mesuré. | docs/qa/J2/13-pdf-52sem.png |
| B6 | gênant | Un objet JSON quelconque est accepté comme sauvegarde : `{"foo":"bar"}` -> « 0 personne(s), 0 rôle(s), 0 planning(s) » ; si elle confirme, toutes les données sont remplacées par du vide. | mesure : « Remplacer toutes les données ? ... 0 personne(s) » puis « Sauvegarde importée. » |
| B8 | gênant (à décider) | Rôle de 4 places CP avec 2 CP seulement : aucune place vide, les 2 mêmes personnes occupent les 4 places (même personne 2 fois dans une case) ; stats « 6 personne avec 2 rôles », « 4 rôle répété », pendant que des CE1 restent « Sans rôle ». Conforme à la règle écrite (2e rôle plutôt que place vide), mais déroutant ; une place rouge vide serait plus lisible. | mesure : « Gros: Edge1/Edge2/Edge1/Edge2 », 0 case vide (capture non gardée : limite de 15) |
| B9 | gênant | Après suppression d'un statut, ouvrir un planning enregistré puis « Régénérer » : les places gardent l'ancien statut (copie figée des rôles), plus personne ne l'a, 21 places non pourvues, et le planning enregistré est écrasé (confirmation générique). | docs/qa/J2/19-regen-sans-statut.png |
| B10 | cosmétique | `node --test test/` échoue sous Node 25. | sortie ci-dessus |
| B11 | cosmétique | Voir écart n°5 (barre sur 2 lignes, colonne coupée à 1280 px). | 06-planning-p1.png |

## Mesures brutes
- Génération 7 sem. / 13 places : 164 ms (P1), 129 ms (P2, 5 sem.) ; 52 sem. : 823 ms (critère fiche : < 2 s).
- PDF : 7 sem. 67 328 o (673 ms) ; 52 sem. 187 592 o ; avec « (supprimé) » 84 794 o.
- Équité : P1 4–5 tâches (CP 4–5, CE1 5), P2 3–4 ; cumul P1+P2 CP 8–8, CE1 8–9 ; 52 sem. 35–37 (écart global 2, écart par statut non recalculé).
- Captures : docs/qa/J2/ (15 fichiers).

## Non vérifié
- Hachures des cellules « absent » (seul le texte « (absent) » de « Sans rôle » est vérifié).
- Vraies boîtes natives « Enregistrer sous » / « Ouvrir » (remplacées par des chemins imposés).
- Fermeture brutale pendant l'enregistrement différé de 300 ms ; .exe empaqueté ; autres tailles de fenêtre / HiDPI.
- Seuil de lisibilité du PDF entre 7 et 52 semaines.
- Facilité d'usage pour l'enseignante : non vérifié, à juger par l'utilisateur.

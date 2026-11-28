# Journal des jalons

## J1a moteur

Date : 2026-11-28. État : TERMINÉ AVEC RÉSERVES (voir bas de section).

### Fait
- src/core : ids, dates, random (mulberry32), clone, data (createEmptyData, normalizeData), history, eligibility, scheduler (generate/regenerate), edit, candidates (listCandidates, peopleWithoutRole), stats, index (réexporte exactement le contrat).
- test/core : fixture.js (20 personnes : 11 A + 9 B, 10 rôles dont 3 à 2 places A+B, 7 semaines, faux noms), scheduler.test.js, edit.test.js.
- Méthode : glouton semaine par semaine (place la plus contrainte d'abord ; coût d'une personne = écart au minimum de son groupe de statut x100 + rotation x20 + de suite x5 / même rôle de suite x80 + aléa), 100 essais par graine, meilleur coût global (non pourvu >> double rôle >> écart par statut >> répétition de rôle >> de suite).

### Mesuré
- Commande : `node --test` (depuis la racine) : tests 24, pass 24, fail 0 (3 exécutions de suite : fail 0 à chaque fois).
- Sans historique (graine 42) : unfilled 0, doubleBookings 0, consecutiveRepeats 0, écarts max-min par statut {A:1, B:0}. Idem pour 7 autres graines (test).
- Temps de génération 7 semaines : 189 à 205 ms (performance.now dans le test ; limite 2000 ms).
- Avec historique (2e planning de 7 semaines à la suite du 1er) : écart cumulé par statut {A:0, B:1}, même rôle de suite 0 (frontière comprise), unfilled 0, double 0.
- Absences, exclusions, statut de la place, inactifs : respectés (test). Pas assez de personnes d'un statut (aucune personne B) : places null, comptées dans unfilled (9 sur 3 semaines), aucun plantage. Pas assez de personnes libres : double rôle compté, 0 non pourvu.
- Même graine : `weeks` identiques ; graines 5 et 6 : différentes. Pureté (entrées gelées par Object.freeze) vérifiée pour generatePlanning, regeneratePlanning, setAssignment, swapAssignments, toggleLock, normalizeData.
- listCandidates : ok:false (absent, mauvais statut, inactif, exclu) ; avertissements « a déjà un rôle cette semaine » et « avait ce rôle la semaine précédente » (y compris à la frontière avec le planning précédent) testés.
- normalizeData : accepte createEmptyData() et la fixture, complète les champs manquants (avec warnings), rejette null / nombre / texte / liste / version inconnue / listes mal typées avec une Error en français.

### Réserves et écarts
- `node --test test/` (script « test » de package.json) échoue sur Node v25.5.0 : « Cannot find module ...\test » (v25 traite l'argument comme un fichier). `node --test` sans argument fonctionne, ainsi que `node --test "test/core/*.test.js"`. Le script est à corriger par Diapason (package.json), je n'y ai pas touché.
- Contrat respecté, aucune signature changée. Précisions : generatePlanning ramène startDate au lundi ; `id` et `createdAt` diffèrent d'un appel à l'autre (seul `weeks` est identique à graine égale) ; consecutiveRepeats = même rôle deux semaines de suite (dans un planning) ; peopleWithoutRole exclut absents et inactifs ; swapAssignments échange les personnes, le verrou reste sur la place ; la dernière semaine du planning précédent n'est prise en compte que si elle précède immédiatement startDate ; listCandidates liste aussi les inactifs (ok:false).
- Non mesuré : effectifs plus grands, beaucoup d'absences simultanées, temps au-delà de 20 personnes.

## J1b interface

Date : 2026-11-28. État : TERMINÉ AVEC RÉSERVES (voir bas de section).

### Fait
- src/main : main.js (fenêtre 1280×800, min 1000×650, contextIsolation, sandbox, menu FR minimal, IPC), storage.js (atomique tmp + rename, .bak, repli sur .bak, copie `.corrompu-*` d'un fichier illisible), pdf.js (fenêtre cachée, fichier HTML temporaire, printToPDF A4 paysage, boîte « Enregistrer sous »), backup.js (export/import .json), preload.cjs (window.api, 6 méthodes exactement).
- src/renderer : index.html (CSP), styles.css (palette de la maquette), app.js (état, navigation, autosave 300 ms, indicateur), dom.js (h(), modales, confirmations, sans innerHTML), statuts.js (gestion des statuts, couleur auto), pdf-template.js (fonction pure), screens/personnes|roles|planning|historique.js.

### Mesuré (commandes)
- Lancement : `npx electron . --enable-logging --remote-debugging-port=4181 --user-data-dir=<dossier de test>` ; stderr sans erreur, console du rendu pilotée via CDP : 0 erreur/avertissement sur tout le scénario.
- Scénario piloté dans la vraie fenêtre (faux noms : statuts A/B, 20 personnes, 10 rôles dont 3 à 2 places, 7 semaines) : état vide affiché ; couleurs auto distinctes ; date saisie un mercredi ramenée au lundi (2027-01-06 → 2027-01-04) ; génération : 91 places, 0 non pourvue, stats « 4 – 5 tâches par personne » ; enregistrement dans l'historique ; popup (21 options), verrouiller, remplacer, échanger (avec bandeau), absence (cellule hachurée), régénérer en gardant le verrou (même nom, même place) ; historique : 1 planning, compteur de 20 lignes, chemin des données affiché ; indicateur « ✔ Enregistré ».
- Aller-retour : fenêtre fermée, fichier JSON relu (20 personnes, 10 rôles, 1 planning, 1 absence), appli relancée : 20 lignes au compteur, 1 planning dans l'historique. Données de test dans un dossier temporaire (`--user-data-dir`), pas dans %APPDATA%.
- PDF (script dev jetable, supprimé) : planning 10 rôles × 7 semaines : 74 859 octets, 1 page ; 14 semaines : 76 087 octets, 1 page ; 26 semaines : 116 307 octets, 1 page (comptage de `/Type /Page` dans le PDF).

### Non vérifié / réserves
- Rendu visuel du PDF (lisibilité, coupures de noms) non regardé : aucun outil de rasterisation (pdftoppm absent).
- Boîtes natives « Enregistrer sous » / « Ouvrir » (PDF, export, import de sauvegarde) non exercées : seule la partie rendu + génération du PDF l'est. Parcours d'import (normalizeData + confirmation) non exécuté.
- Fermeture brutale pendant les 300 ms d'anti-rebond : une écriture est tentée sur `beforeunload`, non mesurée.
- Brouillon non enregistré : perdu à la fermeture (voulu : « brouillon »).
- Suppression d'une personne/statut/rôle avec confirmation : code écrit, non exécuté. Pas de test visuel au-delà de 1280×800.
- Écart : `exportPdf` n'est pas déclenché via un hook ; aucun fichier dev ne subsiste (dev-pdf-test.js supprimé).

## J1a – correctifs tour 1

Date : 2026-11-28 (rapport testeur docs/qa/TEST_J2.md).
- B8 : le scheduler n'attribue plus jamais deux places d'un même rôle à la même personne la même semaine (règle dure, au-dessus de la règle 2 ; 2e rôle différent toujours possible faute de candidat libre). listCandidates : ok:false + avertissement « a déjà une autre place de ce rôle cette semaine ».
- B6 : normalizeData lève « Ce fichier ne ressemble pas à une sauvegarde Role-Admision. » si l'objet n'a aucune des listes people / roles / statuses / plannings ; schemaVersion absent toléré.
- regeneratePlanning : verrous sur rôle ou place disparus de planning.roles ignorés sans plantage, rôle ajouté pris en compte (test).
- Mesuré : `npm test` -> tests 30, pass 30, fail 0. Nouveaux tests : rôle à 4 places A avec 2 personnes A (2 pourvues distinctes, 2 null, unfilled 6 sur 3 semaines), fixture 5 graines sans doublon de rôle, B6, listCandidates, regénération avec rôles rafraîchis.
- Non mesuré : verrous manuels plaçant volontairement la même personne deux fois dans un même rôle (conservés tels quels).

## J1b – correctifs tour 1

Date : 2026-11-28. Corrections d'après docs/qa/TEST_J2.md.

### Fait
- B2 : Nom / Début / Semaines ne servent plus qu'à la prochaine génération (le champ Nom ne touche plus au planning affiché). Une ligne « Planning affiché » a son propre champ pour renommer, et un badge « ✔ Enregistré dans l'historique » ou « Brouillon ».
- B7 : les absences appartiennent au planning affiché (bouton « Absences (n) ») ; un nouveau brouillon repart sans absence.
- B1 : `monter()` (dom.js) ignore null/false ; tous les écrans l'utilisent.
- B3/B4 : storage.js garde un rapport ; 7e méthode `window.api.getLoadReport()` (`{recovery: null|'bak'|'corrupt-reset', copyPath, path}`) ; bandeau d'alerte en français au démarrage ; le .bak n'est écrit que depuis un fichier qui se relit.
- B5 : PDF en pages de 9 semaines max (titre et colonne Rôle répétés, « page i/N »), police ≥ 9,7 pt à 9 semaines.
- B6 : refus d'une sauvegarde sans personne, ni rôle, ni planning (message demandé) ; l'erreur française de normalizeData reste affichée.
- B9 : Régénérer rafraîchit `planning.roles` d'après `data.roles` (cases verrouillées gardées si rôle et place existent encore) et demande la confirmation précisée.
- B11/écarts 1, 3, 4 : barre d'outils sur une ligne, « Début (lundi) », « ✔ Enregistré automatiquement », historique du plus récent au plus ancien.

### Mesuré (appli lancée, --user-data-dir temporaire, faux noms)
- B1 : texte « null » absent des 4 écrans. B2 : « Période 1 » enregistrée, Nom changé en « Période 2 » : le planning affiché garde « Période 1 » ; après Générer + Enregistrer, historique = Période 2 / Période 1 / Période test (3 noms distincts). B7 : bouton « Absences (1) » puis, après nouvelle génération, « Absences », 0 case hachurée.
- B9 : statut A supprimé, Période 1 ouverte, Régénérer : confirmation du texte demandé ; 0 place vide, 91 places.
- B4 : fichier tronqué à 500 octets → bandeau « .bak restauré », 20 personnes ; après ajout d'une personne, fichier 21 personnes et .bak toujours sain (20). B3 : fichier et .bak illisibles → bandeau avec chemin de la copie `.corrompu-*`, écran vide.
- B5 : PDF (script jetable supprimé) 7 sem. : 1 page ; 9 : 1 page, 9,70 pt ; 10 : 2 pages ; 20 : 3 pages (158 896 octets).
- B11 : fenêtre 1280 (zone utile 1266 px) : barre d'outils 1015/1015 px sur une ligne, grille 7 semaines 984/984 sans défilement horizontal. Console du rendu : 0 erreur.

### Non vérifié
- Rendu visuel du PDF paginé ; refus d'import « sauvegarde vide » (boîte native « Ouvrir » non pilotable) ; clic réel sur « Compris ».

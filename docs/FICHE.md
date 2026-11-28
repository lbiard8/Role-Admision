# Fiche projet : Role-Admision

Statut : validée le 2026-11-28 par l'utilisateur · Dernière modification : 2026-11-28
Une page, en mots simples. Rien n'est construit avant validation. Une décision produit changée après validation remet le statut en « brouillon ».

## 1. Pourquoi
- But : préparer en quelques clics, pour les X semaines à venir, un tableau des rôles réparti équitablement entre des personnes, en respectant des statuts imposés par place (ex. « 1 CP + 1 CE1 »), puis l'exporter en PDF.
- Pour qui : d'abord une enseignante (classe CP/CE1), mais l'appli reste générique (personnes, statuts, rôles), utilisable pour une équipe, une asso, une colocation…
- Critères de réussite :
  1. Je relance l'appli : mes personnes, rôles et plannings passés sont toujours là.
  2. Je génère 7 semaines pour 20 personnes et 10 rôles en moins de 2 secondes, sans place vide quand il y a assez de monde du bon statut.
  3. Sur une période, l'écart du nombre de tâches entre deux personnes disponibles est au plus de 1.
  4. J'exporte un PDF paysage lisible (rôles × semaines) en un clic.

## 2. Quoi
- Forme : application de bureau Windows (.exe à double-cliquer), hors ligne.
- Fonctions de la première version :
  - Personnes : nom + statut (statuts libres : CP, CE1… ou autre). Ajouter, modifier, supprimer, activer/désactiver.
  - Rôles : nom, description, nombre de places (boutons − / +), statut par place (un statut ou « peu importe »).
  - Génération d'un planning : date de début (lundi), nombre de semaines, nom (ex. « Période 2 »).
  - Équité : même nombre de tâches pour tous ; rotation des rôles (pas le même rôle avant d'avoir eu les autres) ; au plus 1 rôle par semaine ; pas de rôle 2 semaines de suite si possible.
  - Retouche manuelle : remplacer ou échanger une personne dans une case, verrouiller une case, régénérer le reste.
  - Absences / exclusions : une personne absente certaines semaines, ou exclue d'un rôle.
  - Historique : les plannings passés sont gardés ; le suivant tient compte des précédents pour l'équité.
  - Export PDF : tableau rôles en lignes × semaines en colonnes, paysage.
  - Sauvegarde automatique en local + export/import d'une sauvegarde (fichier .json).
- Plus tard : une page par semaine pour l'affichage en classe, sauter les semaines de vacances, export Excel, version Mac.
- Hors champ : comptes, synchronisation en ligne, plusieurs utilisateurs en même temps.

## 3. Comment
- Technique : Electron (HTML/CSS/JavaScript) · pourquoi : vraie appli Windows, données dans un fichier, PDF natif · prix : ~250 Mo de dépendances npm côté développement, .exe ~80 Mo · écartés : page web locale (données fragiles), site en ligne (vie privée).
- Données : un fichier JSON dans le dossier utilisateur Windows (AppData). Noms d'élèves = données personnelles : restent sur le PC, jamais dans git. Tests avec de faux noms.
- Style : clair et coloré. Fond #FFFFFF, accent #2F6FEB, texte #1F2937, une pastille de couleur par statut (couleur choisie automatiquement, modifiable).
- Contraintes : budget 0 €, Windows, aucune connexion internet nécessaire.

## 4. Décisions
| Sujet | Choix | Décidé par toi le… |
|---|---|---|
| Forme | Appli de bureau Electron | 2026-11-28 |
| Ordinateur cible | Windows | 2026-11-28 |
| Fonctions | Socle + retouche + absences + historique | 2026-11-28 |
| Équité | 4 règles (nb de tâches, rotation, 1/semaine, pas 2 de suite) | 2026-11-28 |
| Statuts | Statut par place | 2026-11-28 |
| PDF | Rôles × semaines, paysage | 2026-11-28 |
| Style | Clair et coloré | 2026-11-28 |
| Dossier | `Role-Admision` existant, CLAUDE.md créé | 2026-11-28 |
| Préremplissage | Non (elle saisit ses élèves ; import d'une sauvegarde possible) | 2026-11-28 |
| Semaines | Date du lundi de départ + nombre de semaines, libellé « Sem. N · jj/mm » | 2026-11-28 (validé avec la fiche) |
| Ordre des règles en cas de conflit | statut de la place > 1 rôle/semaine > égalité du nb de tâches > rotation > pas 2 de suite | 2026-11-28 (validé avec la fiche) |

Changements après validation : aucun

## 5. Suite
- Étape suivante et coût : voir le message de validation (workflow de 3 agents sonnet, 2 en parallèle).
- Maquette validée : `maquette/index.html` (validée le 2026-11-28)
- Outils vus au cadrage : navigateur intégré, Artifact privé, questions à boutons ; Node v25 + npm ; pas de Python.
- Questions ouvertes : aucune.

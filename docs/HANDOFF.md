# Handoff : Role-Admision (2026-11-28)

Dernière visite : 2026-11-28 17:00
Jalon : livré (J3) — en attente de l'essai par l'utilisatrice
Fiche : validée le 2026-11-28 · Maquette : `maquette/index.html` (validée le 2026-11-28)

Ordre de lecture : `CLAUDE.md`, ce fichier, `docs/ARCHITECTURE.md`, `docs/JOURNAL.md`, `docs/qa/TEST_J2.md`.

## Reprise
- Avec le skill : `/diapason C:\Travaile\projets perso\Perso\Role-Admision`.

Git : voir `git log` (dernier commit « Livraison… »). Plafond : 8 Ko.

## Demandes de l'utilisateur (mot pour mot)
- « Le but est que tu soit le plus autonome. Pause moi tt les questions au début et essaie de tout faire d'un coup. » (2026-11-28)
- « Tu est en ultracode don n'histe pas à créer un workflow d'agents. » (2026-11-28)

## État
- [V] `npm test` : 30/30 (2026-11-28, après correctifs).
- [V] Recontrôle indépendant du moteur (script hors projet, faux noms) : 0 place vide, 0 double rôle, 0 répétition, écart ≤ 1 par statut, 180 ms ; B6 et B8 corrigés.
- [V] Lancement de l'appli avec dossier de données neuf : pas de « null », barre d'outils sur une ligne, pas de faux bandeau ; bandeau « fichier illisible » vu sur un dossier corrompu.
- [V] `dist/Role-Admision 0.1.0.exe` construit (110 534 031 o) ; `win-unpacked` lancé 12 s sans plantage ; `%APPDATA%\role-admision` jamais créé par nos essais.
- [?] Rendu visuel du PDF paginé (> 9 semaines), boîtes natives Ouvrir/Enregistrer, refus d'import vide côté interface : rapportés par les agents, non revus par Diapason.
- Installé : electron 45.5.0, electron-builder (devDependencies, dans le projet).

## Agents lancés
| Agent | Tâche | Modèle | Fichier | Statut | Brief | Coût |
|---|---|---|---|---|---|---|
| moteur | J1a moteur + tests | sonnet | src/core, test/core | terminé [V] | `docs/briefs/01-moteur.md` | 60 k · 4,6 min |
| interface | J1b appli Electron | sonnet | src/main, src/renderer | terminé | `docs/briefs/02-interface.md` | 95 k · 10,8 min |
| testeur | J2 tests d'usage sur copie | sonnet | docs/qa/TEST_J2.md | terminé : 1 bloquant, 8 gênants, 2 cosmétiques | `docs/briefs/03-testeur.md` | 123 k · 12,6 min |
| moteur (tour 1) | B8, B6 | sonnet | src/core, test/core | terminé [V] | message | 66 k (cumulé) · 0,6 min |
| interface (tour 1) | B1-B7, B9, écarts 1/3/4/5 | sonnet | src/main, src/renderer | terminé [V partiel] | message | 140 k (cumulé) · 5,5 min |
Mesuré : J1 (2 agents) ≈ 13 % de la fenêtre 5 h, +2 % hebdo.

## Pistes échouées et pièges
- Quota hebdo à 40 % au départ (seuil 2 = 30 %) : pas d'agent opus, lots validés explicitement.
- `node --test test/` échoue sous Node 25 → script `node --test`.
- Dossier de test réutilisé = faux bandeau « fichier illisible » : toujours un dossier neuf.

## Reprise immédiate
1. Recueillir le retour de l'utilisatrice après essai du .exe ; trancher l'écart 2 (bouton « Modifier » sur les personnes).
2. Idées « plus tard » de la fiche (page par semaine, vacances, Excel, icône).

## En attente de l'utilisateur
- Essai réel (en cours par l'utilisateur).
- 2026-11-28 : push de main (c9be782) vers GitHub fait par Diapason sur autorisation explicite de l'utilisateur, pour ce push uniquement.

# Handoff : Role-Admision (2026-11-28)

Dernière visite : 2026-11-28 15:45
Jalon : cadrage — fiche + maquette à valider
Fiche : brouillon · Maquette : `maquette/index.html` (pas encore validée)

Ordre de lecture : `CLAUDE.md`, ce fichier, `docs/FICHE.md`, puis `docs/ARCHITECTURE.md` (à venir).

## Reprise
- Avec le skill : `/diapason C:\Travaile\projets perso\Perso\Role-Admision`.

Git : 8dfce09 (commit initial). Plafond : 8 Ko.

## Demandes de l'utilisateur (mot pour mot)
- « Le but est que tu soit le plus autonome. Pause moi tt les questions au début et essaie de tout faire d'un coup. » (2026-11-28)
- « Tu est en ultracode don n'histe pas à créer un workflow d'agents. » (2026-11-28)

## État
- Fait : cadrage (2 tours de questions), fiche brouillon, maquette 4 écrans [V] affichée dans le navigateur intégré.
- Hypothèses : libellé des semaines, ordre des règles en cas de conflit (voir fiche §4).
- Installé : rien.

## Agents lancés
| Agent | Tâche | Modèle | Fichier | Statut | Brief | Coût |
|---|---|---|---|---|---|---|
| moteur | J1a moteur + tests | sonnet | src/core, test/core | terminé [V] 25/25 tests + recontrôle indépendant | `docs/briefs/01-moteur.md` | 60 k · 4,6 min |
| interface | J1b appli Electron | sonnet | src/main, src/renderer | en cours | `docs/briefs/02-interface.md` | non mesuré |

## Pistes échouées et pièges
- Quota hebdo à 40 % le 2026-11-28 (seuil 2 = 30 %) : pas d'agent opus, chaque lot validé explicitement avec son coût.

## Reprise immédiate
1. Lire le quota.
2. Attendre la validation de la fiche + maquette, puis écrire `docs/ARCHITECTURE.md` et les briefs.

## En attente de l'utilisateur
- Validation fiche + maquette, accord sur les dépendances npm et sur le lot d'agents.

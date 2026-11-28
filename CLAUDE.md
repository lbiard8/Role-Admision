# Role-Admision

But : appli de bureau Windows qui répartit équitablement des rôles (places à statut imposé ou « peu importe ») entre des personnes sur X semaines, garde tout en local et exporte un PDF rôles × semaines. Générique (pas seulement scolaire). Taille : moyenne. Flux : logiciel (méthode Diapason).
Fiche : validée le 2026-11-28 (`docs/FICHE.md`). Maquette : `maquette/index.html` (validée le 2026-11-28).
Langue de travail : français.

## Machine (relevé du 2026-11-28)
- Windows 11, Node v25.5.0 + npm, Git Bash. Pas de Python.

## Contraintes
- Budget 0 €, hors ligne, Windows.
- Données personnelles (prénoms d'élèves) : jamais dans git (le dépôt a un remote GitHub). Tests et démos avec de faux noms.

## Contenu du dossier
- `docs/HANDOFF.md` : état, agents lancés, reprise. **À lire en premier.**
- `docs/FICHE.md` : fiche validée avec l'utilisateur. Référence ; pas de code avant validation.
- `maquette/index.html` : maquette cliquable (référence visuelle).
- `docs/briefs/` : consignes envoyées aux agents.
- (à venir) `docs/ARCHITECTURE.md`, `docs/JOURNAL.md`, `src/`, `test/`.

## Décisions (datées)
- 2026-11-28 : Electron, Windows, statut par place, PDF rôles × semaines paysage, style clair et coloré, 4 règles d'équité, retouche + absences + historique (utilisateur).
- 2026-11-28 : travail dans le dossier existant `Role-Admision`, pas de préremplissage avec les vrais élèves (utilisateur).

## Règles du projet
- Méthode Diapason : la session principale pilote, délègue, vérifie. Un agent = une tâche = ses fichiers ; jamais deux rédacteurs sur les mêmes fichiers.
- Ne jamais annoncer comme fait ce qui n'est pas mesuré.
- Toujours demander avant : argent, installations, gros téléchargements, publication (`git push` : jamais, l'utilisateur pousse lui-même), envois, comptes, suppressions.
- Approche SOLID pragmatique : le moteur de répartition (`src/core/`) ne dépend ni d'Electron ni du DOM.
- Palette : fond #FFFFFF, fond doux #F4F6FA, accent #2F6FEB, texte #1F2937, une couleur par statut.
- Quota : géré par Diapason uniquement (seuils 60/75/85 %, hebdo 15/30/45 %).

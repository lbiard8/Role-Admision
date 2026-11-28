// Point d'entrée : état, navigation, sauvegarde automatique (anti-rebond ~300 ms).
import { createEmptyData, normalizeData } from '../core/index.js';
import { toast, messageErreur } from './dom.js';
import * as personnes from './screens/personnes.js';
import * as roles from './screens/roles.js';
import * as planning from './screens/planning.js';
import * as historique from './screens/historique.js';

const ECRANS = { personnes, roles, planning, historique };
const DELAI_SAUVEGARDE = 300;

const indicateur = document.getElementById('save-indicator');
let timer = null;
let sale = false; // modifications non encore écrites

// État partagé entre les écrans.
const ctx = {
  data: createEmptyData(),
  current: 'personnes',
  // Écran Planning : brouillon ou planning ouvert, formulaire, absences par semaine.
  planningState: { planning: null, absences: {}, form: { name: '', startDate: '', weekCount: 4 } },

  /** À appeler après toute modification de ctx.data : sauvegarde automatique. */
  save() {
    sale = true;
    indicateur.className = 'save';
    indicateur.textContent = 'Enregistrement…';
    clearTimeout(timer);
    timer = setTimeout(ecrire, DELAI_SAUVEGARDE);
  },
  rerender() { afficher(ctx.current); },
  go(nom) { afficher(nom); },
  toast,
  /** Remplace toutes les données (import) et sauvegarde tout de suite. */
  async replaceData(data) {
    ctx.data = data;
    ctx.planningState = { planning: null, absences: {}, form: { name: '', startDate: '', weekCount: 4 } };
    await ecrire(true);
    afficher(ctx.current);
  },
};

async function ecrire(force = false) {
  clearTimeout(timer);
  if (!sale && !force) return;
  sale = false;
  try {
    await window.api.saveData(ctx.data);
    if (!sale) {
      indicateur.className = 'save';
      indicateur.textContent = '✔ Enregistré automatiquement';
    }
  } catch (e) {
    sale = true;
    indicateur.className = 'save err';
    indicateur.textContent = '⚠ Échec de l\'enregistrement';
    toast('Impossible d\'enregistrer : ' + messageErreur(e));
  }
}

function afficher(nom) {
  ctx.current = nom;
  document.querySelectorAll('nav button').forEach((b) => b.classList.toggle('on', b.dataset.s === nom));
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('on', s.id === nom));
  ECRANS[nom].render(document.getElementById(nom), ctx);
}

async function demarrer() {
  document.querySelectorAll('nav button').forEach((b) => b.addEventListener('click', () => afficher(b.dataset.s)));
  try {
    const brut = await window.api.loadData();
    if (brut) {
      const { data, warnings } = normalizeData(brut);
      ctx.data = data;
      if (warnings?.length) toast('Données relues avec ' + warnings.length + ' correction(s) automatique(s).');
    }
  } catch (e) {
    toast('Lecture des données impossible : ' + messageErreur(e));
  }
  await afficherRapport();
  afficher('personnes');
}

/** Bandeau d'avertissement si le fichier de données a dû être réparé au démarrage. */
async function afficherRapport() {
  let rapport = null;
  try { rapport = await window.api.getLoadReport(); } catch { return; }
  if (!rapport?.recovery) return;
  const texte = rapport.recovery === 'bak'
    ? 'Le fichier de données était abîmé : la dernière sauvegarde (.bak) a été restaurée — les modifications les plus récentes peuvent manquer.'
    : `Le fichier de données était illisible ; une copie a été gardée ici : ${rapport.copyPath ?? '(copie impossible)'}. L'appli repart à vide. Vous pouvez importer une sauvegarde (écran Historique).`;
  const bandeau = document.createElement('div');
  bandeau.className = 'alert';
  bandeau.setAttribute('role', 'alert');
  const span = document.createElement('span');
  span.textContent = '⚠ ' + texte;
  const fermer = document.createElement('button');
  fermer.className = 'btn sm';
  fermer.textContent = 'Compris';
  fermer.addEventListener('click', () => bandeau.remove());
  bandeau.append(span, fermer);
  document.querySelector('main').prepend(bandeau);
}

// Dernière écriture avant fermeture de la fenêtre.
window.addEventListener('beforeunload', () => { if (sale) ecrire(true); });

demarrer();

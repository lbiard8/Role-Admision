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
      indicateur.textContent = '✔ Enregistré';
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
  afficher('personnes');
}

// Dernière écriture avant fermeture de la fenêtre.
window.addEventListener('beforeunload', () => { if (sale) ecrire(true); });

demarrer();

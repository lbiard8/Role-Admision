// Générateur de plannings : glouton semaine par semaine, plusieurs essais, meilleur coût global.
import { newId } from './ids.js';
import { clone } from './clone.js';
import { mondayOf, addWeeks, isValidDate } from './dates.js';
import { createRng, seedToInt, mixSeed } from './random.js';
import { buildHistory } from './history.js';
import { eligibilityProblem } from './eligibility.js';

const ESSAIS = 100;

// Poids du coût d'un essai (ordre de priorité : non pourvu >> double rôle >> écart >> répétition >> de suite).
const POIDS = { nonPourvu: 1e7, doubleRole: 1e5, ecart: 1e3, repetitionRole: 10, memeRoleDeSuite: 30, deSuite: 1 };
// Poids du choix d'une personne pour une place (règles 3, 4, 5).
const CHOIX = { tache: 100, rotation: 20, deSuite: 5, memeRoleDeSuite: 80 };

const groupe = (p) => (p.statusId === null || p.statusId === undefined ? '' : p.statusId);

/** Un essai complet. `fixed[w][roleId][i]` = place verrouillée {personId, locked:true} ou null. */
function essai(ctx, rng, bruit) {
  const { people, roles, weekCount, absences, fixed, history } = ctx;
  const total = new Map(history.total);
  const byRole = new Map();
  for (const [pid, m] of history.byRole) byRole.set(pid, new Map(m));
  let prev = new Map(history.prevRoles); // personId -> Set(roleId) de la semaine précédente
  const weeks = [];
  let nonPourvus = 0, doubles = 0, deSuite = 0, memeRoleDeSuite = 0;

  for (let w = 0; w < weekCount; w++) {
    const absents = new Set(absences[w] || []);
    const assignments = {};
    const cetteSemaine = new Map(); // personId -> Set(roleId)
    const noter = (pid, roleId) => {
      total.set(pid, (total.get(pid) || 0) + 1);
      if (!byRole.has(pid)) byRole.set(pid, new Map());
      const m = byRole.get(pid);
      m.set(roleId, (m.get(roleId) || 0) + 1);
      if (!cetteSemaine.has(pid)) cetteSemaine.set(pid, new Set());
      cetteSemaine.get(pid).add(roleId);
    };
    const restantes = [];
    for (const r of roles) {
      assignments[r.id] = r.slots.map(() => ({ personId: null, locked: false }));
      r.slots.forEach((slot, i) => {
        const f = fixed && fixed[w] && fixed[w][r.id] && fixed[w][r.id][i];
        if (f && f.locked) {
          assignments[r.id][i] = { personId: f.personId || null, locked: true };
          if (f.personId) noter(f.personId, r.id);
          else nonPourvus++;
        } else {
          restantes.push({ roleId: r.id, i, slot, alea: rng() });
        }
      });
    }
    const actifsPresents = people.filter((p) => p.active && !absents.has(p.id));
    const eligibles = (s) => actifsPresents.filter((p) => eligibilityProblem(p, s.slot, s.roleId, absents) === null);

    while (restantes.length) {
      // place la plus contrainte d'abord : le moins de candidats libres éligibles
      let meilleure = -1, meilleurNb = Infinity, meilleurAlea = Infinity;
      for (let k = 0; k < restantes.length; k++) {
        const nb = eligibles(restantes[k]).filter((p) => !cetteSemaine.has(p.id)).length;
        if (nb < meilleurNb || (nb === meilleurNb && restantes[k].alea < meilleurAlea)) {
          meilleure = k; meilleurNb = nb; meilleurAlea = restantes[k].alea;
        }
      }
      const s = restantes.splice(meilleure, 1)[0];
      // dur : jamais deux places du même rôle pour la même personne la même semaine
      const elig = eligibles(s).filter((p) => !(cetteSemaine.has(p.id) && cetteSemaine.get(p.id).has(s.roleId)));
      const libres = elig.filter((p) => !cetteSemaine.has(p.id));
      const pool = libres.length ? libres : elig; // règle 2 : 2e rôle seulement si personne de libre
      if (!pool.length) { nonPourvus++; continue; }

      const minGroupe = new Map();
      for (const p of actifsPresents) {
        const g = groupe(p), t = total.get(p.id) || 0;
        if (!minGroupe.has(g) || t < minGroupe.get(g)) minGroupe.set(g, t);
      }
      let choisi = null, meilleurScore = Infinity;
      for (const p of pool) {
        const t = total.get(p.id) || 0;
        const nbRole = (byRole.get(p.id) && byRole.get(p.id).get(s.roleId)) || 0;
        const pr = prev.get(p.id);
        let score = (t - minGroupe.get(groupe(p))) * CHOIX.tache + nbRole * CHOIX.rotation;
        if (pr && pr.size) score += pr.has(s.roleId) ? CHOIX.memeRoleDeSuite : CHOIX.deSuite;
        score += rng() * bruit;
        if (score < meilleurScore) { meilleurScore = score; choisi = p; }
      }
      assignments[s.roleId][s.i] = { personId: choisi.id, locked: false };
      noter(choisi.id, s.roleId);
    }

    for (const [pid, roleSet] of cetteSemaine) {
      let n = 0;
      for (const r of roles) for (const sl of assignments[r.id]) if (sl.personId === pid) n++;
      if (n > 1) doubles += n - 1;
      const pr = prev.get(pid);
      if (pr && pr.size) {
        deSuite++;
        for (const rid of roleSet) if (pr.has(rid)) memeRoleDeSuite++;
      }
    }
    prev = cetteSemaine;
    weeks.push(assignments);
  }

  // écart des totaux (historique compris) par groupe de statut, parmi les personnes actives
  const extr = new Map();
  for (const p of people) {
    if (!p.active) continue;
    const g = groupe(p), t = total.get(p.id) || 0;
    const e = extr.get(g) || { min: Infinity, max: -Infinity };
    e.min = Math.min(e.min, t); e.max = Math.max(e.max, t); extr.set(g, e);
  }
  let ecart = 0;
  for (const e of extr.values()) ecart += e.max - e.min;
  let repetitions = 0;
  for (const m of byRole.values()) for (const n of m.values()) if (n > 1) repetitions += n - 1;

  const cout = nonPourvus * POIDS.nonPourvu + doubles * POIDS.doubleRole + ecart * POIDS.ecart
    + repetitions * POIDS.repetitionRole + memeRoleDeSuite * POIDS.memeRoleDeSuite + deSuite * POIDS.deSuite;
  return { cout, weeks };
}

function lancer(data, { roles, startDate, weekCount, absences, fixed, seed, excludeId }) {
  const history = buildHistory(data, startDate, excludeId);
  const ctx = { people: data.people || [], roles, weekCount, absences, fixed, history };
  const base = seedToInt(seed);
  let best = null;
  for (let k = 0; k < ESSAIS; k++) {
    const rng = createRng(mixSeed(base, k));
    const bruit = k === 0 ? 3 : 3 + rng() * 60;
    const r = essai(ctx, rng, bruit);
    if (!best || r.cout < best.cout) best = r;
  }
  return best;
}

function verifierEntrees(data, startDate, weekCount) {
  if (!data || !Array.isArray(data.people) || !Array.isArray(data.roles)) throw new Error('Données invalides : personnes ou rôles manquants.');
  if (!isValidDate(startDate)) throw new Error(`Date de début invalide : « ${startDate} ».`);
  if (!Number.isInteger(weekCount) || weekCount < 1 || weekCount > 104) throw new Error('Le nombre de semaines doit être un entier entre 1 et 104.');
}

function nettoyerAbsences(absences, weekCount) {
  const out = {};
  for (let w = 0; w < weekCount; w++) if (Array.isArray(absences[w]) && absences[w].length) out[w] = [...new Set(absences[w])];
  return out;
}

/** Génère un planning (n'enregistre rien). Pour une graine donnée, `weeks` est identique (id et createdAt changent). */
export function generatePlanning(data, { name, startDate, weekCount, absences = {}, seed } = {}) {
  verifierEntrees(data, startDate, weekCount);
  if (data.roles.length === 0) throw new Error('Aucun rôle à répartir : ajoutez au moins un rôle.');
  const debut = mondayOf(startDate);
  const roles = clone(data.roles);
  const abs = nettoyerAbsences(absences || {}, weekCount);
  const best = lancer(data, { roles, startDate: debut, weekCount, absences: abs, fixed: null, seed, excludeId: null });
  return {
    id: newId(),
    name: name || 'Planning',
    startDate: debut,
    createdAt: new Date().toISOString(),
    roles,
    weeks: best.weeks.map((assignments, i) => ({
      index: i, date: addWeeks(debut, i), absentPersonIds: abs[i] ? [...abs[i]] : [], assignments,
    })),
  };
}

/** Régénère en gardant les places verrouillées, les absences et les rôles figés du planning. */
export function regeneratePlanning(data, planning, { seed } = {}) {
  const weekCount = planning.weeks.length;
  verifierEntrees(data, planning.startDate, weekCount);
  const roles = clone(planning.roles);
  const abs = {};
  const fixed = {};
  planning.weeks.forEach((w, i) => {
    abs[i] = [...(w.absentPersonIds || [])];
    fixed[i] = {};
    for (const [rid, slots] of Object.entries(w.assignments)) {
      fixed[i][rid] = slots.map((s) => (s && s.locked ? { personId: s.personId, locked: true } : null));
    }
  });
  const best = lancer(data, { roles, startDate: planning.startDate, weekCount, absences: abs, fixed, seed, excludeId: planning.id });
  return {
    id: planning.id,
    name: planning.name,
    startDate: planning.startDate,
    createdAt: planning.createdAt,
    roles,
    weeks: best.weeks.map((assignments, i) => ({
      index: i, date: planning.weeks[i].date, absentPersonIds: abs[i], assignments,
    })),
  };
}

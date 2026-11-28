// Compteurs d'équité sur un ou plusieurs plannings.
import { personsOfWeek } from './history.js';

/**
 * - perPerson : total et détail par rôle (toutes les personnes de data.people, même à 0)
 * - unfilled : places sans personne
 * - consecutiveRepeats : (personne, semaine) où le même rôle est tenu deux semaines de suite (dans un planning)
 * - doubleBookings : rôles en trop dans une même semaine (2 rôles = 1, 3 rôles = 2…)
 */
export function computeStats(data, plannings = data.plannings || []) {
  const perPerson = {};
  const dest = (id) => (perPerson[id] ||= { total: 0, byRole: {} });
  for (const p of data.people || []) dest(p.id);
  let unfilled = 0, consecutiveRepeats = 0, doubleBookings = 0;

  for (const pl of plannings) {
    let prev = new Map();
    for (const w of pl.weeks) {
      const cette = new Map();
      for (const slots of Object.values(w.assignments)) for (const s of slots) if (!s.personId) unfilled++;
      for (const { personId, roleId } of personsOfWeek(w)) {
        const d = dest(personId);
        d.total++;
        d.byRole[roleId] = (d.byRole[roleId] || 0) + 1;
        if (!cette.has(personId)) cette.set(personId, new Set());
        cette.get(personId).add(roleId);
      }
      for (const [pid] of cette) {
        let n = 0;
        for (const slots of Object.values(w.assignments)) for (const s of slots) if (s.personId === pid) n++;
        if (n > 1) doubleBookings += n - 1;
      }
      for (const [pid, roleSet] of cette) {
        const pr = prev.get(pid);
        if (pr) for (const rid of roleSet) if (pr.has(rid)) consecutiveRepeats++;
      }
      prev = cette;
    }
  }
  return { perPerson, unfilled, consecutiveRepeats, doubleBookings };
}

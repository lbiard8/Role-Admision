// Historique : compteurs issus des plannings antérieurs (règles 3 à 5).
import { addWeeks } from './dates.js';

export function personsOfWeek(week) {
  const out = [];
  for (const [roleId, slots] of Object.entries(week.assignments)) {
    for (const s of slots) if (s && s.personId) out.push({ personId: s.personId, roleId });
  }
  return out;
}

/** Plannings d'historique pour une date de début donnée (startDate strictement antérieure). */
export function historyPlannings(data, startDate, excludeId = null) {
  return (data.plannings || []).filter((p) => p.startDate < startDate && p.id !== excludeId);
}

/**
 * Compteurs d'historique.
 * total: Map personId -> nb de tâches ; byRole: Map personId -> Map roleId -> n ;
 * prevRoles: Map personId -> Set roleId de la dernière semaine du planning précédent
 * (seulement si elle précède immédiatement `startDate`).
 */
export function buildHistory(data, startDate, excludeId = null) {
  const total = new Map();
  const byRole = new Map();
  const prevRoles = new Map();
  const plannings = historyPlannings(data, startDate, excludeId);
  for (const p of plannings) {
    for (const w of p.weeks) {
      for (const { personId, roleId } of personsOfWeek(w)) {
        total.set(personId, (total.get(personId) || 0) + 1);
        if (!byRole.has(personId)) byRole.set(personId, new Map());
        const m = byRole.get(personId);
        m.set(roleId, (m.get(roleId) || 0) + 1);
      }
    }
  }
  const dernier = plannings.reduce((acc, p) => (!acc || p.startDate > acc.startDate ? p : acc), null);
  if (dernier && dernier.weeks.length) {
    const w = dernier.weeks[dernier.weeks.length - 1];
    if (addWeeks(w.date, 1) === startDate) {
      for (const { personId, roleId } of personsOfWeek(w)) {
        if (!prevRoles.has(personId)) prevRoles.set(personId, new Set());
        prevRoles.get(personId).add(roleId);
      }
    }
  }
  return { total, byRole, prevRoles };
}

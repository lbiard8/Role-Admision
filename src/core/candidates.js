// Aide à la retouche manuelle : candidats pour une place, avec avertissements.
import { eligibilityProblem } from './eligibility.js';
import { buildHistory, personsOfWeek } from './history.js';

/**
 * Renvoie [{ personId, taskCount, ok, warnings[] }] trié du meilleur au moins bon.
 * taskCount = tâches de l'historique + du planning en cours.
 */
export function listCandidates(data, planning, weekIndex, roleId, slotIndex) {
  const week = planning.weeks[weekIndex];
  const role = planning.roles.find((r) => r.id === roleId);
  if (!week || !role) throw new Error('Semaine ou rôle inconnu dans ce planning.');
  const slot = role.slots[slotIndex];
  if (!slot) throw new Error(`Place inconnue : ${slotIndex}.`);

  const hist = buildHistory(data, planning.startDate, planning.id);
  const total = new Map(hist.total);
  for (const w of planning.weeks) {
    for (const { personId } of personsOfWeek(w)) total.set(personId, (total.get(personId) || 0) + 1);
  }
  const absents = new Set(week.absentPersonIds || []);

  // rôles tenus par chaque personne cette semaine (hors la place visée), la semaine d'avant et la suivante
  const ailleurs = new Map();
  const memeRole = new Set(); // déjà sur une autre place du même rôle cette semaine
  for (const [rid, slots] of Object.entries(week.assignments)) {
    slots.forEach((s, i) => {
      if (!s.personId || (rid === roleId && i === slotIndex)) return;
      ailleurs.set(s.personId, (ailleurs.get(s.personId) || 0) + 1);
      if (rid === roleId) memeRole.add(s.personId);
    });
  }
  const rolesDeSemaine = (w) => {
    const m = new Map();
    for (const { personId, roleId: rid } of personsOfWeek(w)) {
      if (!m.has(personId)) m.set(personId, new Set());
      m.get(personId).add(rid);
    }
    return m;
  };
  const avant = weekIndex > 0 ? rolesDeSemaine(planning.weeks[weekIndex - 1]) : hist.prevRoles;
  const apres = weekIndex + 1 < planning.weeks.length ? rolesDeSemaine(planning.weeks[weekIndex + 1]) : new Map();

  const res = data.people.map((p) => {
    const warnings = [];
    const probleme = eligibilityProblem(p, slot, roleId, absents);
    if (probleme) warnings.push(`${p.name} ${probleme}`);
    const dejaMemeRole = memeRole.has(p.id);
    if (dejaMemeRole) warnings.push('a déjà une autre place de ce rôle cette semaine');
    else if (ailleurs.get(p.id)) warnings.push('a déjà un rôle cette semaine');
    const av = avant.get(p.id);
    if (av && av.has(roleId)) warnings.push('avait ce rôle la semaine précédente');
    else if (av && av.size) warnings.push('avait déjà un rôle la semaine précédente');
    const ap = apres.get(p.id);
    if (ap && ap.has(roleId)) warnings.push('aura ce rôle la semaine suivante');
    return { personId: p.id, taskCount: total.get(p.id) || 0, ok: probleme === null && !dejaMemeRole, warnings, _nom: p.name || '' };
  });
  res.sort((x, y) => (Number(y.ok) - Number(x.ok))
    || (x.warnings.length - y.warnings.length)
    || (x.taskCount - y.taskCount)
    || x._nom.localeCompare(y._nom, 'fr'));
  return res.map(({ _nom, ...r }) => r);
}

/** Personnes actives, présentes et sans aucun rôle cette semaine (ligne « Sans rôle »). */
export function peopleWithoutRole(data, planning, weekIndex) {
  const week = planning.weeks[weekIndex];
  if (!week) throw new Error(`Semaine inconnue : ${weekIndex}.`);
  const pris = new Set(personsOfWeek(week).map((x) => x.personId));
  const absents = new Set(week.absentPersonIds || []);
  return data.people.filter((p) => p.active && !absents.has(p.id) && !pris.has(p.id)).map((p) => p.id);
}

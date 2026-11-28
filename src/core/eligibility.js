// Règle 1 (dure) : éligibilité d'une personne pour une place.
// Renvoie null si éligible, sinon la raison (texte français).
export function eligibilityProblem(person, slot, roleId, absentSet) {
  if (!person.active) return 'est inactif(ve)';
  if (absentSet.has(person.id)) return 'est absent(e) cette semaine';
  if ((person.excludedRoleIds || []).includes(roleId)) return 'est exclu(e) de ce rôle';
  if (slot.statusId !== null && slot.statusId !== undefined && person.statusId !== slot.statusId) {
    return "n'a pas le statut de cette place";
  }
  return null;
}

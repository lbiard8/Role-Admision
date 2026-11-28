// Retouches manuelles : fonctions pures, renvoient une copie modifiée.
import { clone } from './clone.js';

function trouverPlace(planning, weekIndex, roleId, slotIndex) {
  const week = planning.weeks[weekIndex];
  if (!week) throw new Error(`Semaine inconnue : ${weekIndex}.`);
  const slots = week.assignments[roleId];
  if (!slots) throw new Error('Rôle inconnu dans ce planning.');
  if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= slots.length) throw new Error(`Place inconnue : ${slotIndex}.`);
  return slots[slotIndex];
}

export function setAssignment(planning, weekIndex, roleId, slotIndex, personId) {
  trouverPlace(planning, weekIndex, roleId, slotIndex); // validation
  const copie = clone(planning);
  copie.weeks[weekIndex].assignments[roleId][slotIndex].personId = personId || null;
  return copie;
}

/** Échange les personnes de deux places (le verrou reste attaché à la place). */
export function swapAssignments(planning, a, b) {
  const pa = trouverPlace(planning, a.weekIndex, a.roleId, a.slotIndex);
  const pb = trouverPlace(planning, b.weekIndex, b.roleId, b.slotIndex);
  const copie = clone(planning);
  copie.weeks[a.weekIndex].assignments[a.roleId][a.slotIndex].personId = pb.personId;
  copie.weeks[b.weekIndex].assignments[b.roleId][b.slotIndex].personId = pa.personId;
  return copie;
}

export function toggleLock(planning, weekIndex, roleId, slotIndex) {
  const place = trouverPlace(planning, weekIndex, roleId, slotIndex);
  const copie = clone(planning);
  copie.weeks[weekIndex].assignments[roleId][slotIndex].locked = !place.locked;
  return copie;
}

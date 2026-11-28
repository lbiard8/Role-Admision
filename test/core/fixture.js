// Jeu de test fictif : 20 personnes (11 statut A, 9 statut B), 10 rôles dont 3 à 2 places (A + B), 7 semaines.
import { createEmptyData } from '../../src/core/index.js';

export function makeFixture() {
  const data = createEmptyData();
  data.statuses = [
    { id: 'sA', name: 'Statut A', color: '#F59E0B' },
    { id: 'sB', name: 'Statut B', color: '#10B981' },
  ];
  for (let i = 1; i <= 11; i++) data.people.push({ id: `a${i}`, name: `Personne A${i}`, statusId: 'sA', active: true, excludedRoleIds: [] });
  for (let i = 1; i <= 9; i++) data.people.push({ id: `b${i}`, name: `Personne B${i}`, statusId: 'sB', active: true, excludedRoleIds: [] });
  for (let i = 1; i <= 10; i++) {
    const deux = i <= 3;
    data.roles.push({
      id: `r${i}`, name: `Rôle ${i}`, description: '',
      slots: deux ? [{ statusId: 'sA' }, { statusId: 'sB' }] : [{ statusId: null }],
    });
  }
  return data;
}

export const START = '2026-01-05';

export function spreadByStatus(data, stats) {
  const res = {};
  for (const s of data.statuses) {
    const t = data.people.filter((p) => p.statusId === s.id && p.active).map((p) => stats.perPerson[p.id].total);
    res[s.id] = Math.max(...t) - Math.min(...t);
  }
  return res;
}

export function deepFreeze(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o)) deepFreeze(v);
  }
  return o;
}

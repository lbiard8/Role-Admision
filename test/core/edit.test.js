import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  generatePlanning, setAssignment, swapAssignments, toggleLock, listCandidates, peopleWithoutRole,
  computeStats, normalizeData, createEmptyData, mondayOf, addWeeks, formatShort, newId,
} from '../../src/core/index.js';
import { makeFixture, START, deepFreeze } from './fixture.js';

const gen = (data, o = {}) => generatePlanning(data, { name: 'T', startDate: START, weekCount: 4, seed: 11, ...o });

test('setAssignment / swapAssignments / toggleLock : purs', () => {
  const data = makeFixture();
  const pl = deepFreeze(gen(data));
  const s1 = setAssignment(pl, 0, 'r4', 0, 'a1');
  assert.equal(s1.weeks[0].assignments.r4[0].personId, 'a1');
  assert.notEqual(s1, pl);
  const a = { weekIndex: 0, roleId: 'r1', slotIndex: 0 }, b = { weekIndex: 1, roleId: 'r2', slotIndex: 1 };
  const pa = pl.weeks[0].assignments.r1[0].personId, pb = pl.weeks[1].assignments.r2[1].personId;
  const sw = swapAssignments(pl, a, b);
  assert.equal(sw.weeks[0].assignments.r1[0].personId, pb);
  assert.equal(sw.weeks[1].assignments.r2[1].personId, pa);
  const lk = toggleLock(pl, 2, 'r5', 0);
  assert.equal(lk.weeks[2].assignments.r5[0].locked, true);
  assert.equal(toggleLock(lk, 2, 'r5', 0).weeks[2].assignments.r5[0].locked, false);
  assert.equal(pl.weeks[2].assignments.r5[0].locked, false);
  assert.throws(() => setAssignment(pl, 99, 'r1', 0, 'a1'), /Semaine inconnue/);
  assert.throws(() => setAssignment(pl, 0, 'zz', 0, 'a1'), /Rôle inconnu/);
  assert.throws(() => toggleLock(pl, 0, 'r1', 5), /Place inconnue/);
});

test('listCandidates : ineligibles ok:false, avertissements, tri', () => {
  const data = makeFixture();
  data.people[0].excludedRoleIds = ['r4'];
  data.people[19].active = false;
  const pl = gen(data, { absences: { 1: ['a2'] } });
  deepFreeze(pl); deepFreeze(data);
  const l = listCandidates(data, pl, 1, 'r1', 0); // place statut A
  assert.equal(l.length, 20);
  const par = Object.fromEntries(l.map((c) => [c.personId, c]));
  assert.equal(par.a2.ok, false);              // absent
  assert.equal(par.b1.ok, false);              // mauvais statut
  assert.equal(par.b9.ok, false);              // inactif
  assert.equal(listCandidates(data, pl, 1, 'r4', 0).find((c) => c.personId === 'a1').ok, false); // exclu
  const premierKo = l.findIndex((c) => !c.ok);
  assert.ok(l.slice(premierKo).every((c) => !c.ok), 'les ok:true passent d\'abord');

  // avertissement : 2e rôle la même semaine
  const occupe = pl.weeks[1].assignments.r5[0].personId;
  const l2 = listCandidates(data, pl, 1, 'r6', 0);
  assert.ok(l2.find((c) => c.personId === occupe).warnings.includes('a déjà un rôle cette semaine'));
  // avertissement : même rôle la semaine précédente
  const prec = pl.weeks[0].assignments.r6[0].personId;
  assert.ok(l2.find((c) => c.personId === prec).warnings.includes('avait ce rôle la semaine précédente'));
  // taskCount cohérent avec les stats
  const st = computeStats(data, [pl]);
  for (const c of l) assert.equal(c.taskCount, st.perPerson[c.personId].total);
});

test('listCandidates : semaine 0 regarde le planning précédent', () => {
  const data = makeFixture();
  const p1 = gen(data);
  data.plannings.push(p1);
  const p2 = gen(data, { startDate: addWeeks(START, 4), seed: 3 });
  const prec = p1.weeks[3].assignments.r6[0].personId;
  const l = listCandidates(data, p2, 0, 'r6', 0);
  assert.ok(l.find((c) => c.personId === prec).warnings.includes('avait ce rôle la semaine précédente'));
});

test('peopleWithoutRole : actifs, présents, sans rôle', () => {
  const data = makeFixture();
  data.people[19].active = false;
  const pl = gen(data, { absences: { 0: ['a1'] } });
  const sans = peopleWithoutRole(data, pl, 0);
  const pris = new Set(Object.values(pl.weeks[0].assignments).flat().map((s) => s.personId));
  assert.ok(!sans.includes('a1') && !sans.includes('b9'));
  for (const id of sans) assert.ok(!pris.has(id));
  assert.equal(sans.length + pris.size, 18);
});

test('normalizeData : accepte createEmptyData et le jeu de test', () => {
  const vide = createEmptyData();
  const r = normalizeData(vide);
  assert.deepEqual(r.data, vide);
  assert.deepEqual(r.warnings, []);
  const f = makeFixture();
  f.plannings.push(gen(f));
  const rf = normalizeData(deepFreeze(JSON.parse(JSON.stringify(f))));
  assert.equal(rf.data.plannings[0].weeks.length, 4);
  assert.deepEqual(rf.data.people, f.people);
});

test('normalizeData : complète les champs manquants', () => {
  const { data, warnings } = normalizeData({
    statuses: [{ id: 's1', name: 'CP' }],
    people: [{ name: 'Personne X', statusId: 'inconnu' }, { id: 'p2', name: 'Personne Y', statusId: 's1', excludedRoleIds: ['fantôme'] }],
    roles: [{ id: 'r1', name: 'Rôle' }],
  });
  assert.equal(data.schemaVersion, 1);
  assert.deepEqual(data.plannings, []);
  assert.ok(data.people[0].id);
  assert.equal(data.people[0].statusId, null);
  assert.equal(data.people[0].active, true);
  assert.deepEqual(data.people[1].excludedRoleIds, []);
  assert.deepEqual(data.roles[0].slots, [{ statusId: null }]);
  assert.ok(data.statuses[0].color);
  assert.ok(warnings.length >= 3);
  assert.ok(warnings.every((w) => typeof w === 'string'));
});

test('normalizeData : rejette les données irrécupérables (erreur en français)', () => {
  for (const mauvais of [null, undefined, 42, 'texte', [], { schemaVersion: 'x' }, { schemaVersion: 99 }, { people: 'non' }, { roles: {} }]) {
    assert.throws(() => normalizeData(mauvais), (e) => e instanceof Error && /Données|Mettez|Ce fichier ne ressemble pas/.test(e.message));
  }
});

test('normalizeData : planning sans date valide ignoré, sans modifier l\'entrée', () => {
  const brut = deepFreeze({ plannings: [{ id: 'x', startDate: 'pas une date', weeks: [] }] });
  const { data, warnings } = normalizeData(brut);
  assert.equal(data.plannings.length, 0);
  assert.equal(warnings.length, 1);
});

test('dates : mondayOf, addWeeks, formatShort', () => {
  assert.equal(mondayOf('2026-01-04'), '2025-12-29'); // dimanche
  assert.equal(mondayOf('2026-01-05'), '2026-01-05');
  assert.equal(mondayOf('2026-01-11'), '2026-01-05');
  assert.equal(addWeeks('2026-12-28', 1), '2027-01-04');
  assert.equal(addWeeks('2026-01-05', -1), '2025-12-29');
  assert.equal(formatShort('2026-01-04'), '04/01');
  assert.throws(() => mondayOf('2026-02-30'), /Date invalide/);
  assert.throws(() => addWeeks('abc', 1), /Date invalide/);
});

test('newId : chaînes uniques', () => {
  const s = new Set();
  for (let i = 0; i < 5000; i++) s.add(newId());
  assert.equal(s.size, 5000);
  assert.equal(typeof newId(), 'string');
});

test('B6 : normalizeData rejette un objet sans aucune liste connue', () => {
  for (const mauvais of [{}, { foo: 1 }, { schemaVersion: 1 }, { people: 'non' }]) {
    assert.throws(() => normalizeData(mauvais), /Ce fichier ne ressemble pas à une sauvegarde Role-Admision\./);
  }
  assert.doesNotThrow(() => normalizeData(createEmptyData()));
  const sansVersion = createEmptyData(); delete sansVersion.schemaVersion;
  assert.equal(normalizeData(sansVersion).data.schemaVersion, 1);
});

test('B8 : listCandidates met ok:false qui occupe déjà une autre place du même rôle', () => {
  const data = makeFixture();
  const pl = gen(data);
  const autre = pl.weeks[0].assignments.r1[1].personId; // place B de r1
  const l = listCandidates(data, pl, 0, 'r1', 0);
  const c = l.find((x) => x.personId === autre);
  assert.equal(c.ok, false);
  assert.ok(c.warnings.some((w) => w.includes('autre place de ce rôle')));
});

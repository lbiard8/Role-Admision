import { test } from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { generatePlanning, regeneratePlanning, computeStats, toggleLock, addWeeks } from '../../src/core/index.js';
import { makeFixture, START, spreadByStatus, deepFreeze } from './fixture.js';

const gen = (data, opts = {}) => generatePlanning(data, { name: 'T', startDate: START, weekCount: 7, seed: 42, ...opts });
const slotsOf = (pl, w) => Object.values(pl.weeks[w].assignments).flat();

test('sans historique : objectifs d\'équité et temps', () => {
  const data = makeFixture();
  const t0 = performance.now();
  const pl = gen(data);
  const ms = performance.now() - t0;
  console.log(`  génération 20 personnes / 10 rôles / 7 semaines : ${ms.toFixed(0)} ms`);
  assert.ok(ms < 2000, `trop lent : ${ms} ms`);
  const st = computeStats(data, [pl]);
  assert.equal(st.unfilled, 0);
  assert.equal(st.doubleBookings, 0);
  assert.equal(st.consecutiveRepeats, 0);
  const sp = spreadByStatus(data, st);
  console.log('  écarts par statut :', JSON.stringify(sp));
  for (const v of Object.values(sp)) assert.ok(v <= 1);
});

test('plusieurs graines : objectifs tenus pour chacune', () => {
  const data = makeFixture();
  for (const seed of [1, 2, 3, 4, 5, 'abc', 123456]) {
    const pl = gen(data, { seed });
    const st = computeStats(data, [pl]);
    assert.equal(st.unfilled, 0, `seed ${seed}`);
    assert.equal(st.doubleBookings, 0, `seed ${seed}`);
    assert.equal(st.consecutiveRepeats, 0, `seed ${seed}`);
    for (const v of Object.values(spreadByStatus(data, st))) assert.ok(v <= 1, `seed ${seed}`);
  }
});

test('avec historique : écart cumulé ≤ 1 par statut', () => {
  const data = makeFixture();
  const p1 = gen(data);
  data.plannings.push(p1);
  const p2 = gen(data, { startDate: addWeeks(START, 7), seed: 7 });
  const st = computeStats(data, [p1, p2]);
  const sp = spreadByStatus(data, st);
  console.log('  écarts cumulés (2 plannings) :', JSON.stringify(sp), 'même rôle de suite :', st.consecutiveRepeats);
  for (const v of Object.values(sp)) assert.ok(v <= 1);
  assert.equal(st.unfilled, 0);
  assert.equal(st.doubleBookings, 0);
  // règle 5 à la frontière : le même rôle ne se suit pas entre les deux plannings
  const fin = p1.weeks[6].assignments, debut = p2.weeks[0].assignments;
  for (const [rid, slots] of Object.entries(debut)) {
    const avant = new Set(fin[rid].map((s) => s.personId));
    for (const s of slots) assert.ok(!avant.has(s.personId), `même rôle ${rid} de suite à la frontière`);
  }
});

test("l'historique postérieur n'est pas pris en compte", () => {
  const data = makeFixture();
  const futur = gen(data, { startDate: addWeeks(START, 20) });
  data.plannings.push(futur);
  const a = gen(data, { seed: 9 });
  const b = gen(makeFixture(), { seed: 9 });
  assert.deepEqual(a.weeks, b.weeks);
});

test('absences, exclusions, statut, inactifs respectés', () => {
  const data = makeFixture();
  data.people[0].excludedRoleIds = ['r1', 'r4'];
  data.people[11].excludedRoleIds = ['r2'];
  data.people[5].active = false;
  const absences = { 0: ['a1', 'b1'], 3: ['a2', 'a3', 'b2'] };
  const pl = gen(data, { absences });
  const parId = Object.fromEntries(data.people.map((p) => [p.id, p]));
  pl.weeks.forEach((w, wi) => {
    for (const [rid, slots] of Object.entries(w.assignments)) {
      const role = pl.roles.find((r) => r.id === rid);
      slots.forEach((s, i) => {
        if (!s.personId) return;
        const p = parId[s.personId];
        assert.ok(p.active, 'inactif assigné');
        assert.ok(!(absences[wi] || []).includes(p.id), 'absent assigné');
        assert.ok(!p.excludedRoleIds.includes(rid), 'exclu assigné');
        const st = role.slots[i].statusId;
        assert.ok(st === null || st === p.statusId, 'statut non respecté');
      });
    }
  });
  assert.deepEqual(pl.weeks[0].absentPersonIds, ['a1', 'b1']);
  assert.equal(computeStats(data, [pl]).unfilled, 0);
});

test('pas assez de monde dans un statut : place laissée vide, sans plantage', () => {
  const data = makeFixture();
  data.people = data.people.filter((p) => p.statusId !== 'sB'); // aucune personne B
  const pl = gen(data, { weekCount: 3 });
  const st = computeStats(data, [pl]);
  // 3 places B par semaine, aucune personne B
  assert.ok(st.unfilled === 9, `unfilled = ${st.unfilled}`);
  for (const s of slotsOf(pl, 0)) assert.ok(s.personId === null || typeof s.personId === 'string');
  const vides = slotsOf(pl, 0).filter((s) => s.personId === null).length;
  assert.equal(vides, 3);
});

test('personne de libre insuffisante : double rôle compté, aucune place vide', () => {
  const data = makeFixture();
  data.people = data.people.slice(0, 8).concat(data.people.filter((p) => p.statusId === 'sB').slice(0, 4)); // 8 A + 4 B = 12 pour 13 places
  const pl = gen(data, { weekCount: 2 });
  const st = computeStats(data, [pl]);
  assert.equal(st.unfilled, 0);
  assert.ok(st.doubleBookings >= 2);
});

test('même graine : résultat identique ; graines différentes : différent', () => {
  const data = makeFixture();
  const a = gen(data, { seed: 5 }), b = gen(data, { seed: 5 }), c = gen(data, { seed: 6 });
  assert.deepEqual(a.weeks, b.weeks);
  assert.notDeepEqual(a.weeks, c.weeks);
});

test('generatePlanning ne modifie pas ses entrées', () => {
  const data = deepFreeze(makeFixture());
  const absences = deepFreeze({ 1: ['a1'] });
  const pl = generatePlanning(data, { name: 'T', startDate: START, weekCount: 3, absences, seed: 1 });
  assert.equal(pl.weeks.length, 3);
});

test('planning.roles est une copie figée des rôles', () => {
  const data = makeFixture();
  const pl = gen(data, { weekCount: 2 });
  data.roles[0].name = 'Modifié';
  data.roles[0].slots.push({ statusId: null });
  assert.equal(pl.roles[0].name, 'Rôle 1');
  assert.equal(pl.roles[0].slots.length, 2);
});

test('dates : le départ est ramené au lundi', () => {
  const pl = gen(makeFixture(), { startDate: '2026-01-07', weekCount: 2 });
  assert.equal(pl.startDate, '2026-01-05');
  assert.equal(pl.weeks[1].date, '2026-01-12');
});

test('entrées invalides : erreurs en français', () => {
  const data = makeFixture();
  assert.throws(() => generatePlanning(data, { startDate: 'nimporte', weekCount: 3 }), /Date de début invalide/);
  assert.throws(() => generatePlanning(data, { startDate: START, weekCount: 0 }), /nombre de semaines/);
  assert.throws(() => generatePlanning({ people: [], roles: [] }, { startDate: START, weekCount: 2 }), /Aucun rôle/);
});

test('regeneratePlanning garde les places verrouillées et les absences', () => {
  const data = makeFixture();
  let pl = gen(data, { absences: { 2: ['a1'] } });
  const cibles = [[0, 'r1', 0], [3, 'r5', 0], [6, 'r2', 1]];
  for (const [w, r, i] of cibles) pl = toggleLock(pl, w, r, i);
  const avant = deepFreeze(JSON.parse(JSON.stringify(pl)));
  const re = regeneratePlanning(data, avant, { seed: 99 });
  for (const [w, r, i] of cibles) {
    assert.equal(re.weeks[w].assignments[r][i].personId, avant.weeks[w].assignments[r][i].personId);
    assert.equal(re.weeks[w].assignments[r][i].locked, true);
  }
  assert.deepEqual(re.weeks[2].absentPersonIds, ['a1']);
  assert.equal(re.id, avant.id);
  const st = computeStats(data, [re]);
  assert.equal(st.unfilled, 0);
  assert.equal(st.doubleBookings, 0);
  for (const v of Object.values(spreadByStatus(data, st))) assert.ok(v <= 1);
  // une place verrouillée compte comme occupée : la personne n'a pas d'autre rôle la même semaine
  const ids = slotsOf(re, 0).map((s) => s.personId);
  assert.equal(new Set(ids).size, ids.length);
  // régénération sans verrou : changement possible
  const libre = regeneratePlanning(data, gen(data), { seed: 1 });
  assert.equal(libre.weeks.length, 7);
});

test('regeneratePlanning utilise planning.roles, pas data.roles', () => {
  const data = makeFixture();
  const pl = gen(data, { weekCount: 2 });
  data.roles.pop();
  const re = regeneratePlanning(data, pl, { seed: 3 });
  assert.equal(re.roles.length, 10);
  assert.ok(re.weeks[0].assignments.r10);
});

test('B8 : jamais deux places du même rôle pour une même personne la même semaine', () => {
  const data = makeFixture();
  data.people = data.people.filter((p) => p.statusId === 'sB' || ['a1', 'a2'].includes(p.id));
  data.roles = [{ id: 'q', name: 'Rôle à 4 places', description: '', slots: [1, 2, 3, 4].map(() => ({ statusId: 'sA' })) }];
  const pl = gen(data, { weekCount: 3 });
  for (const w of pl.weeks) {
    const ids = w.assignments.q.map((s) => s.personId);
    assert.equal(ids.filter(Boolean).length, 2);
    assert.equal(new Set(ids.filter(Boolean)).size, 2);
    assert.equal(ids.filter((x) => x === null).length, 2);
  }
  assert.equal(computeStats(data, [pl]).unfilled, 6);
});

test('B8 : sur la fixture, jamais le même rôle deux fois la même semaine', () => {
  const data = makeFixture();
  for (let seed = 1; seed <= 5; seed++) {
    const pl = gen(data, { seed });
    for (const w of pl.weeks) for (const slots of Object.values(w.assignments)) {
      const ids = slots.map((s) => s.personId).filter(Boolean);
      assert.equal(new Set(ids).size, ids.length);
    }
  }
});

test('regeneratePlanning tolère un planning dont les rôles ont été rafraîchis', () => {
  const data = makeFixture();
  let pl = gen(data, { weekCount: 3 });
  pl = toggleLock(pl, 0, 'r1', 1); pl = toggleLock(pl, 1, 'r10', 0); pl = toggleLock(pl, 2, 'r2', 0);
  const p = JSON.parse(JSON.stringify(pl));
  p.roles = p.roles.filter((r) => r.id !== 'r10');             // rôle supprimé
  p.roles.find((r) => r.id === 'r2').slots = [{ statusId: 'sA' }]; // place 2 supprimée
  p.roles.find((r) => r.id === 'r1').slots = [{ statusId: 'sA' }]; // r1 n'a plus que la place 0 : le verrou sur la place 1 disparaît
  p.roles.push({ id: 'neuf', name: 'Nouveau', description: '', slots: [{ statusId: null }] }); // rôle ajouté, absent des assignments
  const re = regeneratePlanning(data, p, { seed: 4 });
  assert.equal(re.roles.length, 10);
  assert.ok(!re.weeks[1].assignments.r10);
  assert.equal(re.weeks[0].assignments.r1.length, 1);
  assert.equal(re.weeks[2].assignments.r2[0].personId, pl.weeks[2].assignments.r2[0].personId);
  assert.equal(re.weeks[0].assignments.neuf.length, 1);
});

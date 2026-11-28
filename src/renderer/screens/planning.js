// Écran Planning : génération, grille, retouche (remplacer / échanger / verrouiller), absences, stats, PDF.
import {
  generatePlanning, regeneratePlanning, listCandidates, peopleWithoutRole,
  setAssignment, swapAssignments, toggleLock, computeStats, mondayOf, addWeeks, formatShort,
} from '../../core/index.js';
import { h, monter, modal, confirmer, avertir, messageErreur, formatDateLongue } from '../dom.js';
import { buildPdfHtml } from '../pdf-template.js';

const graine = () => Math.floor(Math.random() * 2147483647);
const estEnregistre = (ctx, p) => !!p && ctx.data.plannings.some((x) => x.id === p.id);

/** Ouvre un planning de l'historique pour le modifier (appelé par l'écran Historique). */
export function ouvrirPlanning(ctx, planning) {
  const copie = structuredClone(planning);
  ctx.planningState = {
    planning: copie,
    absences: {},
    form: { name: copie.name, startDate: copie.startDate, weekCount: copie.weeks.length },
  };
  ctx.go('planning');
}

/** Exporte un planning en PDF (partagé avec l'historique). */
export async function exporterPdf(ctx, planning) {
  try {
    const chemin = await window.api.exportPdf(buildPdfHtml({ planning, data: ctx.data }), `Planning - ${planning.name}`);
    if (chemin) ctx.toast('PDF enregistré : ' + chemin);
  } catch (e) {
    avertir('Le PDF n\'a pas pu être créé', [messageErreur(e)]);
  }
}

/**
 * Remet les rôles du planning à jour d'après les rôles actuels (statuts supprimés, places ajoutées…).
 * Les cases verrouillées dont le rôle et la place existent encore sont gardées, les autres sont vidées.
 */
export function rafraichirRoles(planning, rolesActuels) {
  const copie = structuredClone(planning);
  const roles = structuredClone(rolesActuels);
  copie.roles = roles;
  for (const w of copie.weeks) {
    const anciennes = w.assignments;
    w.assignments = {};
    for (const r of roles) {
      w.assignments[r.id] = r.slots.map((_, i) => {
        const a = anciennes[r.id]?.[i];
        return a && a.locked ? { personId: a.personId, locked: true } : { personId: null, locked: false };
      });
    }
  }
  return copie;
}

export function render(root, ctx) {
  const { data } = ctx;
  const ps = ctx.planningState;
  const planning = ps.planning;
  const enregistre = estEnregistre(ctx, planning);

  if (!ps.form.startDate) ps.form.startDate = addWeeks(mondayOf(new Date().toISOString().slice(0, 10)), 1);
  if (!ps.form.name) ps.form.name = 'Planning ' + (data.plannings.length + 1);

  const personne = (id) => data.people.find((p) => p.id === id);
  const statut = (id) => data.statuses.find((s) => s.id === id);

  /** Remplace le planning courant ; s'il est enregistré, répercute dans les données (sauvegarde auto). */
  function valider(nouveau) {
    ps.planning = nouveau;
    if (estEnregistre(ctx, nouveau)) {
      const i = data.plannings.findIndex((x) => x.id === nouveau.id);
      data.plannings[i] = nouveau;
      ctx.save();
    }
    ctx.rerender();
  }

  // ----- Formulaire -----
  // Nom / Début / Semaines = paramètres de la PROCHAINE génération. Ils ne touchent jamais le planning affiché.
  const champNom = h('input', {
    value: ps.form.name, style: { width: '110px' },
    oninput: (e) => { ps.form.name = e.target.value; },
    onchange: (e) => { ps.form.name = e.target.value.trim() || ps.form.name; },
  });
  /** Absences du planning affiché, ou celles préparées pour la prochaine génération. */
  const absencesCourantes = () => {
    if (!planning) return ps.absences;
    const a = {};
    planning.weeks.forEach((w, i) => { if (w.absentPersonIds?.length) a[i] = w.absentPersonIds; });
    return a;
  };
  const nbAbsences = Object.values(absencesCourantes()).reduce((n, l) => n + l.length, 0);
  const infoLundi = h('span', { class: 'muted' }, '');
  const majInfoLundi = () => {
    infoLundi.textContent = ps.form.startDate ? `→ lundi ${formatDateLongue(mondayOf(ps.form.startDate))}` : '';
  };
  const champDate = h('input', {
    type: 'date', value: ps.form.startDate,
    onchange: (e) => {
      if (!e.target.value) { e.target.value = ps.form.startDate; return; }
      ps.form.startDate = mondayOf(e.target.value); // on se cale sur le lundi
      e.target.value = ps.form.startDate;
      majInfoLundi();
    },
  });
  const champSemaines = h('input', {
    type: 'number', min: 1, max: 52, value: ps.form.weekCount, style: { width: '70px' },
    oninput: (e) => { ps.form.weekCount = e.target.value; },
  });
  majInfoLundi();

  async function generer() {
    const n = Number(ps.form.weekCount);
    if (!data.roles.length) { avertir('Il manque des rôles', ['Créez d\'abord au moins un rôle dans l\'écran « Rôles ».']); return; }
    if (!data.people.some((p) => p.active)) { avertir('Il manque des personnes', ['Ajoutez d\'abord des personnes dans l\'écran « Personnes ».']); return; }
    if (!Number.isInteger(n) || n < 1 || n > 52) { avertir('Nombre de semaines invalide', ['Choisissez un nombre entier entre 1 et 52.']); return; }
    if (ps.planning && !enregistre && !await confirmer('Remplacer le brouillon actuel ?', { ok: 'Remplacer', detail: 'Les retouches non enregistrées seront perdues.' })) return;
    const absences = {};
    for (let i = 0; i < n; i++) if (ps.absences[i]?.length) absences[i] = ps.absences[i];
    try {
      ps.planning = generatePlanning(data, {
        name: ps.form.name, startDate: ps.form.startDate, weekCount: n, absences, seed: graine(),
      });
      ps.form.weekCount = n;
      ps.form.startDate = ps.planning.startDate;
      ps.absences = {}; // les absences appartiennent au planning généré : le suivant repart sans absence
      ps.swapFrom = null;
    } catch (e) {
      avertir('Génération impossible', [messageErreur(e)]);
      return;
    }
    ctx.rerender();
  }

  async function regenerer() {
    if (!ps.planning) return;
    if (enregistre && !await confirmer('Ce planning est déjà enregistré. Le régénérer remplacera ses affectations non verrouillées.', {
      ok: 'Régénérer',
    })) return;
    try {
      valider(regeneratePlanning(data, rafraichirRoles(ps.planning, data.roles), { seed: graine() }));
    } catch (e) {
      avertir('Régénération impossible', [messageErreur(e)]);
    }
  }

  // ----- Absences -----
  function ouvrirAbsences() {
    const nb = planning ? planning.weeks.length : Math.max(1, Math.min(52, Number(ps.form.weekCount) || 1));
    const debut = planning ? planning.startDate : mondayOf(ps.form.startDate);
    const actifs = data.people.filter((p) => p.active);
    const courantes = absencesCourantes();
    modal((close) => {
      const cases = [];
      const blocs = [];
      for (let i = 0; i < nb; i++) {
        const ligne = actifs.map((p) => {
          const box = h('input', { type: 'checkbox', checked: (courantes[i] || []).includes(p.id) });
          cases.push({ i, id: p.id, box });
          return h('label', {}, box, p.name);
        });
        blocs.push(h('h4', {}, `Sem. ${i + 1} · ${formatShort(addWeeks(debut, i))}`), h('div', { class: 'checks' }, ligne));
      }
      return h('div', {},
        h('b', {}, 'Absences'),
        h('p', { class: 'muted' }, 'Cochez les personnes absentes chaque semaine : elles n\'auront pas de rôle.'),
        actifs.length ? h('div', { class: 'weeks-abs' }, blocs) : h('p', { class: 'muted' }, 'Aucune personne active.'),
        planning ? h('p', { class: 'note' }, 'Après validation, cliquez sur « Régénérer » pour recalculer les places selon ces absences.') : null,
        h('div', { class: 'bar', style: { marginTop: '12px', marginBottom: 0 } },
          h('button', {
            class: 'btn p',
            onclick: () => {
              const abs = {};
              for (const c of cases) if (c.box.checked) (abs[c.i] ||= []).push(c.id);
              close();
              if (!ps.planning) ps.absences = abs;
              if (ps.planning) {
                const copie = structuredClone(ps.planning);
                copie.weeks.forEach((w, i) => { w.absentPersonIds = abs[i] ? [...abs[i]] : []; });
                valider(copie);
              } else ctx.rerender();
            },
          }, 'Valider'),
          h('button', { class: 'btn', onclick: close }, 'Annuler')));
    }, { wide: true });
  }

  // ----- Retouche d'une place -----
  function ouvrirPlace(weekIndex, roleId, slotIndex) {
    const role = ps.planning.roles.find((r) => r.id === roleId);
    const place = ps.planning.weeks[weekIndex].assignments[roleId][slotIndex];
    const slotStatut = statut(role.slots[slotIndex].statusId);
    const courant = place.personId ? personne(place.personId) : null;
    let candidats;
    try { candidats = listCandidates(data, ps.planning, weekIndex, roleId, slotIndex); } catch (e) { avertir('Retouche impossible', [messageErreur(e)]); return; }

    modal((close) => {
      const avert = h('p', { class: 'muted', style: { minHeight: '1.2em' } });
      const sel = h('select', { style: { width: '100%' } },
        h('option', { value: '' }, '— laisser vide —'),
        candidats.map((c) => {
          const p = personne(c.personId);
          const s = p && statut(p.statusId);
          const libelle = `${p?.name ?? '?'} (${s ? s.name : 'sans statut'}, ${c.taskCount} tâche${c.taskCount > 1 ? 's' : ''})`
            + (c.ok ? '' : ' — indisponible') + (c.ok && c.warnings.length ? ' ⚠' : '');
          return h('option', { value: c.personId, disabled: !c.ok && c.personId !== place.personId, selected: c.personId === place.personId }, libelle);
        }));
      const majAvert = () => {
        const c = candidats.find((x) => x.personId === sel.value);
        avert.textContent = c && c.warnings.length ? '⚠ ' + c.warnings.join(' · ') : '';
      };
      sel.addEventListener('change', majAvert);
      majAvert();
      return h('div', {},
        h('b', {}, `${role.name} · Sem. ${weekIndex + 1} · ${slotStatut ? 'place ' + slotStatut.name : 'place « peu importe »'}`),
        h('p', { class: 'muted' }, 'Actuellement : ' + (place.personId ? (courant?.name ?? '(supprimé)') : 'place non pourvue') + (place.locked ? ' 🔒' : '')),
        h('label', {}, 'Remplacer par ', sel), avert,
        h('div', { class: 'bar', style: { marginTop: '14px' } },
          h('button', {
            class: 'btn p',
            onclick: () => { close(); valider(setAssignment(ps.planning, weekIndex, roleId, slotIndex, sel.value || null)); },
          }, 'Remplacer'),
          h('button', {
            class: 'btn',
            onclick: () => { close(); ps.swapFrom = { weekIndex, roleId, slotIndex }; ctx.rerender(); },
          }, '⇄ Échanger avec…'),
          h('button', {
            class: 'btn',
            onclick: () => { close(); valider(toggleLock(ps.planning, weekIndex, roleId, slotIndex)); },
          }, place.locked ? '🔓 Déverrouiller' : '🔒 Verrouiller')),
        h('button', { class: 'btn sm', onclick: close }, 'Fermer'));
    });
  }

  function cliquerPlace(weekIndex, roleId, slotIndex) {
    if (ps.swapFrom) {
      const a = ps.swapFrom;
      ps.swapFrom = null;
      if (a.weekIndex === weekIndex && a.roleId === roleId && a.slotIndex === slotIndex) { ctx.rerender(); return; }
      valider(swapAssignments(ps.planning, a, { weekIndex, roleId, slotIndex }));
      return;
    }
    ouvrirPlace(weekIndex, roleId, slotIndex);
  }

  // ----- Grille -----
  function grille() {
    const p = ps.planning;
    const entetes = p.weeks.map((w, i) => h('th', {}, `Sem. ${i + 1}`, h('br'), h('span', { class: 'muted' }, formatShort(w.date))));
    const lignesRoles = p.roles.map((r) => h('tr', {},
      h('td', { class: 'role', title: r.description || '' }, r.name),
      p.weeks.map((w, wi) => h('td', {},
        h('div', { class: 'cell' }, r.slots.map((sl, si) => {
          const a = w.assignments[r.id]?.[si];
          const sw = ps.swapFrom && ps.swapFrom.weekIndex === wi && ps.swapFrom.roleId === r.id && ps.swapFrom.slotIndex === si;
          const classes = 'chip' + (a?.locked ? ' lock' : '') + (ps.swapFrom ? (sw ? ' source' : ' pick') : '');
          const clic = () => cliquerPlace(wi, r.id, si);
          if (!a || !a.personId) {
            const s = statut(sl.statusId);
            return h('div', { class: classes + ' empty', onclick: clic }, s ? `— ${s.name} manquant` : '— place vide');
          }
          const pers = personne(a.personId);
          const s = pers && statut(pers.statusId);
          return h('div', {
            class: classes, onclick: clic,
            style: s ? { background: s.color + '2E' } : { background: '#F4F6FA' },
          }, pers ? pers.name : '(supprimé)');
        }))))));
    const sansRole = h('tr', {},
      h('td', { class: 'role muted' }, 'Sans rôle'),
      p.weeks.map((w, wi) => {
        const libres = peopleWithoutRole(data, p, wi).map((id) => personne(id)?.name).filter(Boolean);
        const absents = (w.absentPersonIds || []).map((id) => (personne(id)?.name ?? '(supprimé)') + ' (absent)');
        return h('td', { class: 'muted' + (absents.length ? ' abs' : '') }, [...libres, ...absents].join(', '));
      }));
    return h('div', { class: 'plan' }, h('table', {}, h('tr', {}, h('th', {}, 'Rôle'), entetes), lignesRoles, sansRole));
  }

  function cartesStats() {
    const st = computeStats(data, [ps.planning]);
    const totaux = data.people.filter((p) => p.active).map((p) => st.perPerson[p.id]?.total ?? 0);
    const min = totaux.length ? Math.min(...totaux) : 0;
    const max = totaux.length ? Math.max(...totaux) : 0;
    const carte = (valeur, texte) => h('div', { class: 'card' }, h('b', {}, valeur), h('span', { class: 'muted' }, texte));
    return h('div', { class: 'stat', style: { marginTop: '16px' } },
      carte(min === max ? String(min) : `${min} – ${max}`, 'tâches par personne (ce planning)'),
      carte(st.unfilled, st.unfilled > 1 ? 'places non pourvues' : 'place non pourvue'),
      carte(st.consecutiveRepeats, 'rôle répété 2 semaines de suite'),
      st.doubleBookings ? carte(st.doubleBookings, 'personne avec 2 rôles la même semaine') : null);
  }

  async function enregistrer() {
    if (!ps.planning || enregistre) return;
    data.plannings.push(ps.planning);
    data.plannings.sort((a, b) => a.startDate.localeCompare(b.startDate));
    ctx.save();
    ctx.toast('Planning enregistré dans l\'historique.');
    ctx.rerender();
  }

  monter(root,
    h('h2', {}, 'Planning'),
    h('p', { class: 'sub' }, 'Génère les semaines à venir, puis retouche si besoin.'),
    h('div', { class: 'tools card' },
      h('label', {}, 'Nom ', champNom),
      h('label', {}, 'Début (lundi) ', champDate),
      h('label', {}, 'Semaines ', champSemaines),
      h('button', { class: 'btn p', onclick: generer }, '✨ Générer'),
      h('button', { class: 'btn', disabled: !planning, title: 'Recalcule les places non verrouillées (🔒 gardées)', onclick: regenerer }, '🔁 Régénérer'),
      h('span', { style: { flex: '1' } }),
      h('button', { class: 'btn', onclick: ouvrirAbsences }, nbAbsences ? `🚫 Absences (${nbAbsences})` : '🚫 Absences'),
      h('button', { class: 'btn p', disabled: !planning, onclick: () => exporterPdf(ctx, ps.planning) }, '📄 Exporter en PDF')),
    h('div', { class: 'note', style: { margin: '0 0 10px' } }, infoLundi,
      ' Nom, début et semaines servent à la prochaine génération ; ils ne modifient pas le planning affiché.'),
    planning ? h('div', { class: 'infoplan' },
      h('span', { class: 'muted' }, 'Planning affiché :'),
      h('input', {
        value: planning.name, style: { width: '170px', fontWeight: '600' }, title: 'Renommer le planning affiché',
        onchange: (e) => {
          const v = e.target.value.trim();
          if (v) valider({ ...ps.planning, name: v }); else e.target.value = planning.name;
        },
      }),
      enregistre ? h('span', { class: 'badge-ok' }, '✔ Enregistré dans l’historique') : h('span', { class: 'badge-draft' }, 'Brouillon, pas encore enregistré')) : null,
    ps.swapFrom ? h('div', { class: 'banner' }, 'Échange : cliquez sur l\'autre case à échanger.',
      h('button', { class: 'btn sm', onclick: () => { ps.swapFrom = null; ctx.rerender(); } }, 'Annuler')) : null,
    planning
      ? h('div', {},
        h('div', { class: 'legend', style: { margin: '8px 0 12px' } },
          h('span', {}, 'Clic sur un nom : remplacer / échanger / verrouiller'), h('span', {}, '🔒 verrouillé'),
          h('span', { style: { color: 'var(--danger)' } }, '■ place non pourvue'), h('span', {}, '▨ absent'),
          data.statuses.map((s) => h('span', {}, h('i', { class: 'dot', style: { background: s.color } }), ' ', s.name))),
        grille(), cartesStats(),
        h('div', { class: 'bar' },
          h('button', { class: 'btn p', disabled: enregistre, onclick: enregistrer }, enregistre ? '✔ Enregistré dans l\'historique' : 'Enregistrer le planning'),
          h('span', { class: 'muted' }, enregistre
            ? 'Vos retouches sont enregistrées automatiquement. Pour un nouveau planning, changez Nom / Début puis « Générer ».'
            : 'Brouillon : n\'est pas encore dans l\'historique et ne compte pas pour l\'équité des prochains plannings.')))
      : h('div', { class: 'empty-hint' },
        h('p', {}, h('b', {}, 'Aucun planning affiché.')),
        h('p', {}, !data.roles.length || !data.people.length
          ? 'Il faut d\'abord des personnes (écran « Personnes ») et des rôles (écran « Rôles »). Ensuite, revenez ici.'
          : 'Choisissez un nom, une date de début et un nombre de semaines, puis cliquez sur « Générer ».')));
}

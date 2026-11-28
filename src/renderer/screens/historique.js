// Écran Historique : plannings enregistrés, compteur de tâches, sauvegarde / import.
import { computeStats, normalizeData, addWeeks } from '../../core/index.js';
import { h, monter, confirmer, avertir, messageErreur, formatDateLongue } from '../dom.js';
import { ouvrirPlanning, exporterPdf } from './planning.js';

function dimanche(iso) {
  const [a, m, j] = iso.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, j + 6)).toISOString().slice(0, 10);
}

export function render(root, ctx) {
  const { data } = ctx;
  const cheminZone = h('code', { class: 'muted' }, '…');
  window.api.getDataPath().then((c) => { cheminZone.textContent = c; }).catch(() => { cheminZone.textContent = 'inconnu'; });

  async function exporter() {
    try {
      const chemin = await window.api.exportBackup(data);
      if (chemin) ctx.toast('Sauvegarde enregistrée : ' + chemin);
    } catch (e) { avertir('Export impossible', [messageErreur(e)]); }
  }

  async function importer() {
    let brut;
    try { brut = await window.api.importBackup(); } catch (e) { avertir('Import impossible', [messageErreur(e)]); return; }
    if (!brut) return;
    let resultat;
    try { resultat = normalizeData(brut); } catch (e) { avertir('Ce fichier ne peut pas être utilisé', [messageErreur(e)]); return; }
    const n = resultat.data;
    if (!n.people.length && !n.roles.length && !n.plannings.length) { avertir('Ce fichier ne ressemble pas à une sauvegarde Role-Admision.', ['Il ne contient aucune personne, aucun rôle et aucun planning. Vos données n’ont pas été touchées.']); return; }
    const detail = `Le fichier contient ${n.people.length} personne(s), ${n.roles.length} rôle(s) et ${n.plannings.length} planning(s). `
      + 'Vos données actuelles seront remplacées.' + (resultat.warnings?.length ? ` (${resultat.warnings.length} correction(s) automatique(s))` : '');
    if (!await confirmer('Remplacer toutes les données ?', { ok: 'Remplacer', danger: true, detail })) return;
    await ctx.replaceData(n);
    ctx.toast('Sauvegarde importée.');
  }

  async function supprimer(p) {
    if (!await confirmer(`Supprimer le planning « ${p.name} » ?`, {
      ok: 'Supprimer', danger: true, detail: 'Il ne comptera plus dans l\'équité des prochains plannings.',
    })) return;
    data.plannings = data.plannings.filter((x) => x.id !== p.id);
    if (ctx.planningState.planning?.id === p.id) ctx.planningState.planning = null;
    ctx.save();
    ctx.rerender();
  }

  const liste = data.plannings.length
    ? h('div', { class: 'card' }, h('table', {},
      h('tr', {}, ['Planning', 'Semaines', 'Du', 'Au', ''].map((t) => h('th', {}, t))),
      [...data.plannings].sort((a, b) => b.startDate.localeCompare(a.startDate)).map((p) => h('tr', {},
        h('td', {}, h('b', {}, p.name)),
        h('td', {}, p.weeks.length),
        h('td', {}, formatDateLongue(p.startDate)),
        h('td', {}, formatDateLongue(dimanche(addWeeks(p.startDate, p.weeks.length - 1)))),
        h('td', {},
          h('button', { class: 'btn sm', onclick: () => ouvrirPlanning(ctx, p) }, 'Ouvrir'), ' ',
          h('button', { class: 'btn sm', onclick: () => exporterPdf(ctx, p) }, '📄 PDF'), ' ',
          h('button', { class: 'btn sm danger', onclick: () => supprimer(p) }, 'Supprimer')))))
    )
    : h('div', { class: 'empty-hint' },
      h('p', {}, h('b', {}, 'Aucun planning enregistré.')),
      h('p', {}, 'Dans l\'écran « Planning », générez un planning puis cliquez sur « Enregistrer le planning » : il apparaîtra ici.'));

  const stats = computeStats(data);
  const compteur = data.people.length
    ? h('div', { class: 'card', style: { marginTop: '14px' } },
      h('b', {}, 'Compteur de tâches (tous plannings enregistrés)'),
      h('table', { style: { marginTop: '8px' } },
        h('tr', {}, h('th', {}, 'Nom'), h('th', {}, 'Total'), data.roles.map((r) => h('th', {}, r.name))),
        data.people.map((p) => {
          const s = stats.perPerson[p.id] ?? { total: 0, byRole: {} };
          return h('tr', {},
            h('td', {}, p.name + (p.active ? '' : ' (inactif)')), h('td', {}, h('b', {}, s.total)),
            data.roles.map((r) => h('td', {}, s.byRole[r.id] ?? 0)));
        })))
    : null;

  monter(root,
    h('h2', {}, 'Historique'),
    h('p', { class: 'sub' }, 'Les plannings enregistrés. Les prochains en tiennent compte pour l\'équité.'),
    h('div', { class: 'bar' },
      h('button', { class: 'btn', onclick: exporter }, '💾 Exporter une sauvegarde'),
      h('button', { class: 'btn', onclick: importer }, '📂 Importer une sauvegarde')),
    liste, compteur,
    h('p', { class: 'note' }, 'Vos données sont ici : ', cheminZone));
}

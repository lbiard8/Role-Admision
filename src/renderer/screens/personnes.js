// Écran Personnes : ajout, statut, exclusions de rôles, actif/inactif, suppression.
import { newId } from '../../core/index.js';
import { h, pastille, modal, confirmer } from '../dom.js';
import { ouvrirGestionStatuts } from '../statuts.js';

function selectStatut(statuts, valeur, onchange) {
  return h('select', { onchange: (e) => onchange(e.target.value || null) },
    h('option', { value: '', selected: !valeur }, 'Sans statut'),
    statuts.map((s) => h('option', { value: s.id, selected: s.id === valeur }, s.name)));
}

function ouvrirExclusions(ctx, personne) {
  modal((close) => {
    const coches = ctx.data.roles.map((r) => ({
      r, box: h('input', { type: 'checkbox', checked: personne.excludedRoleIds.includes(r.id) }),
    }));
    return h('div', {},
      h('b', {}, `Rôles que ${personne.name} ne peut pas tenir`),
      h('p', { class: 'muted' }, 'Cochez les rôles à ne jamais lui attribuer.'),
      ctx.data.roles.length
        ? h('div', { class: 'checks' }, coches.map(({ r, box }) => h('label', {}, box, r.name)))
        : h('p', { class: 'muted' }, 'Aucun rôle n\'existe encore.'),
      h('div', { class: 'bar', style: { marginTop: '12px', marginBottom: 0 } },
        h('button', {
          class: 'btn p',
          onclick: () => {
            personne.excludedRoleIds = coches.filter((c) => c.box.checked).map((c) => c.r.id);
            ctx.save();
            close();
          },
        }, 'Enregistrer'),
        h('button', { class: 'btn', onclick: close }, 'Annuler')));
  }, { onClose: () => ctx.rerender() });
}

export function render(root, ctx) {
  const { data } = ctx;
  const nom = h('input', { placeholder: 'Nom', style: { width: '180px' } });
  const sel = selectStatut(data.statuses, null, () => {});

  const ajouter = () => {
    const n = nom.value.trim();
    if (!n) { nom.focus(); return; }
    data.people.push({ id: newId(), name: n, statusId: sel.value || null, active: true, excludedRoleIds: [] });
    ctx.save();
    ctx.rerender();
    root.querySelector('input[placeholder="Nom"]')?.focus();
  };
  nom.addEventListener('keydown', (e) => { if (e.key === 'Enter') ajouter(); });

  const lignes = data.people.map((p) => {
    const exclus = p.excludedRoleIds.map((id) => data.roles.find((r) => r.id === id)?.name).filter(Boolean);
    return h('tr', {},
      h('td', {}, h('input', {
        value: p.name,
        onchange: (e) => {
          const v = e.target.value.trim();
          if (v) { p.name = v; ctx.save(); } else e.target.value = p.name;
        },
      })),
      h('td', {}, selectStatut(data.statuses, p.statusId, (v) => { p.statusId = v; ctx.save(); ctx.rerender(); })),
      h('td', {},
        h('button', { class: 'btn sm', onclick: () => ouvrirExclusions(ctx, p) }, exclus.length ? exclus.join(', ') : '—')),
      h('td', {}, h('input', {
        type: 'checkbox', checked: p.active, title: 'Actif : pris en compte dans les plannings',
        onchange: (e) => { p.active = e.target.checked; ctx.save(); },
      })),
      h('td', {}, h('button', {
        class: 'btn sm danger',
        onclick: async () => {
          if (!await confirmer(`Supprimer ${p.name} ?`, {
            ok: 'Supprimer', danger: true,
            detail: 'Les plannings déjà enregistrés garderont sa place, affichée comme « (supprimé) ». Pour garder son nom, décochez plutôt « Actif ».',
          })) return;
          data.people = data.people.filter((x) => x.id !== p.id);
          ctx.save();
          ctx.rerender();
        },
      }, 'Supprimer')));
  });

  const parStatut = data.statuses
    .map((s) => ({ s, n: data.people.filter((p) => p.statusId === s.id).length })).filter((x) => x.n);

  root.replaceChildren(
    h('h2', {}, 'Personnes'),
    h('p', { class: 'sub' }, 'Les personnes à qui on attribue des rôles. Le statut sert aux places réservées.'),
    h('div', { class: 'bar' }, nom, sel,
      h('button', { class: 'btn p', onclick: ajouter }, '+ Ajouter'),
      h('span', { style: { flex: '1' } }),
      h('button', { class: 'btn', onclick: () => ouvrirGestionStatuts(ctx) }, '⚙️ Gérer les statuts')),
    data.people.length
      ? h('div', { class: 'card' },
        h('table', {},
          h('tr', {}, ['Nom', 'Statut', 'Exclu(e) de', 'Actif', ''].map((t) => h('th', {}, t))),
          lignes),
        h('p', { class: 'note' },
          `${data.people.length} personne(s)` + (parStatut.length ? ' · ' + parStatut.map((x) => `${x.n} ${x.s.name}`).join(', ') : '') +
          '. « Actif » décoché = la personne n\'est plus prise en compte (départ…).'),
        h('div', { class: 'legend' }, data.statuses.map(pastille)))
      : h('div', { class: 'empty-hint' },
        h('p', {}, h('b', {}, 'Aucune personne pour l\'instant.')),
        h('p', {}, 'Commencez par créer vos statuts si certaines places sont réservées (bouton « Gérer les statuts »), puis tapez un nom ci-dessus et cliquez sur « + Ajouter ».')));
}

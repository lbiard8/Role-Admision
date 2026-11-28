// Écran Rôles : nom, description, nombre de places, statut de chaque place.
import { newId } from '../../core/index.js';
import { h, confirmer } from '../dom.js';

function carteRole(ctx, role) {
  const { data } = ctx;
  const changerPlaces = (delta) => {
    if (delta > 0) role.slots.push({ statusId: null });
    else if (role.slots.length > 1) role.slots.pop();
    ctx.save();
    ctx.rerender();
  };
  return h('div', { class: 'card' },
    h('input', {
      value: role.name, style: { fontWeight: '600', width: '100%' },
      onchange: (e) => {
        const v = e.target.value.trim();
        if (v) { role.name = v; ctx.save(); } else e.target.value = role.name;
      },
    }),
    h('textarea', {
      rows: 2, placeholder: 'Description (facultative)', style: { width: '100%', marginTop: '8px' },
      value: role.description || '',
      onchange: (e) => { role.description = e.target.value; ctx.save(); },
    }),
    h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px' } },
      h('span', {}, 'Places'),
      h('div', { class: 'counter' },
        h('button', { disabled: role.slots.length <= 1, title: 'Une place de moins', onclick: () => changerPlaces(-1) }, '−'),
        h('span', {}, role.slots.length),
        h('button', { title: 'Une place de plus', onclick: () => changerPlaces(1) }, '+'))),
    role.slots.map((slot, i) => h('div', { class: 'place' }, `Place ${i + 1}`,
      h('select', {
        onchange: (e) => { slot.statusId = e.target.value || null; ctx.save(); },
      },
      h('option', { value: '', selected: !slot.statusId }, 'Peu importe'),
      data.statuses.map((s) => h('option', { value: s.id, selected: s.id === slot.statusId }, s.name))))),
    h('div', { style: { marginTop: '12px', textAlign: 'right' } },
      h('button', {
        class: 'btn sm danger',
        onclick: async () => {
          if (!await confirmer(`Supprimer le rôle « ${role.name} » ?`, {
            ok: 'Supprimer', danger: true,
            detail: 'Les plannings déjà enregistrés gardent leur copie de ce rôle.',
          })) return;
          data.roles = data.roles.filter((r) => r.id !== role.id);
          data.people.forEach((p) => { p.excludedRoleIds = p.excludedRoleIds.filter((id) => id !== role.id); });
          ctx.save();
          ctx.rerender();
        },
      }, 'Supprimer le rôle')));
}

export function render(root, ctx) {
  const { data } = ctx;
  root.replaceChildren(
    h('h2', {}, 'Rôles'),
    h('p', { class: 'sub' }, 'Chaque rôle a une description, un nombre de places, et un statut par place.'),
    h('div', { class: 'bar' },
      h('button', {
        class: 'btn p',
        onclick: () => {
          data.roles.push({ id: newId(), name: 'Nouveau rôle', description: '', slots: [{ statusId: null }] });
          ctx.save();
          ctx.rerender();
          const champs = root.querySelectorAll('.grid2 .card > input');
          const dernier = champs[champs.length - 1];
          dernier?.focus();
          dernier?.select();
        },
      }, '+ Nouveau rôle')),
    data.roles.length
      ? h('div', { class: 'grid2' }, data.roles.map((r) => carteRole(ctx, r)))
      : h('div', { class: 'empty-hint' },
        h('p', {}, h('b', {}, 'Aucun rôle pour l\'instant.')),
        h('p', {}, 'Cliquez sur « + Nouveau rôle », donnez-lui un nom, puis réglez le nombre de places avec − et +. Pour chaque place, choisissez un statut ou « Peu importe ».')));
}

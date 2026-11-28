// Gestion des statuts (ajout, renommage, couleur, suppression) : fenêtre « Gérer les statuts ».
import { newId } from '../core/index.js';
import { h, modal, confirmer } from './dom.js';

export const PALETTE = ['#F59E0B', '#10B981', '#8B5CF6', '#EF4444', '#06B6D4', '#EC4899', '#84CC16', '#F97316', '#3B82F6', '#14B8A6'];

/** Prochaine couleur de la palette non utilisée (sinon on boucle). */
export function couleurAuto(statuts) {
  const prises = new Set(statuts.map((s) => s.color.toUpperCase()));
  return PALETTE.find((c) => !prises.has(c)) ?? PALETTE[statuts.length % PALETTE.length];
}

export function ouvrirGestionStatuts(ctx) {
  modal((close) => {
    const liste = h('div');
    const champ = h('input', { placeholder: 'Nouveau statut (ex. CP)', style: { flex: '1' } });

    const ajouterStatut = () => {
      const nom = champ.value.trim();
      if (!nom) return;
      ctx.data.statuses.push({ id: newId(), name: nom, color: couleurAuto(ctx.data.statuses) });
      champ.value = '';
      ctx.save();
      dessiner();
    };
    champ.addEventListener('keydown', (e) => { if (e.key === 'Enter') ajouterStatut(); });

    function dessiner() {
      liste.replaceChildren(...ctx.data.statuses.map((s) => h('div', { class: 'row' },
        h('input', {
          type: 'color', class: 'color-in', value: s.color, title: 'Couleur',
          onchange: (e) => { s.color = e.target.value.toUpperCase(); ctx.save(); },
        }),
        h('input', {
          value: s.name, style: { flex: '1' },
          onchange: (e) => {
            const v = e.target.value.trim();
            if (v) { s.name = v; ctx.save(); } else e.target.value = s.name;
          },
        }),
        h('button', { class: 'btn sm danger', onclick: () => supprimer(s) }, 'Supprimer'))));
      if (!ctx.data.statuses.length) {
        liste.append(h('p', { class: 'muted' }, 'Aucun statut pour l\'instant. Ajoutez-en un ci-dessous (ex. « CP », « CE1 »), ou laissez vide si tout le monde est interchangeable.'));
      }
    }

    async function supprimer(s) {
      const nbP = ctx.data.people.filter((p) => p.statusId === s.id).length;
      const nbS = ctx.data.roles.reduce((n, r) => n + r.slots.filter((sl) => sl.statusId === s.id).length, 0);
      const detail = (nbP || nbS)
        ? `${nbP} personne(s) passeront à « Sans statut » et ${nbS} place(s) à « Peu importe ». Les plannings déjà enregistrés ne changent pas.`
        : 'Aucune personne ni place ne l\'utilise.';
      if (!await confirmer(`Supprimer le statut « ${s.name} » ?`, { ok: 'Supprimer', danger: true, detail })) return;
      ctx.data.statuses = ctx.data.statuses.filter((x) => x.id !== s.id);
      ctx.data.people.forEach((p) => { if (p.statusId === s.id) p.statusId = null; });
      ctx.data.roles.forEach((r) => r.slots.forEach((sl) => { if (sl.statusId === s.id) sl.statusId = null; }));
      ctx.save();
      dessiner();
    }

    dessiner();
    return h('div', {},
      h('b', {}, 'Gérer les statuts'),
      h('p', { class: 'muted' }, 'Un statut sert à réserver une place à un groupe de personnes. La couleur s\'affiche dans les plannings.'),
      liste,
      h('div', { class: 'row' }, champ, h('button', { class: 'btn p', onclick: ajouterStatut }, '+ Ajouter')),
      h('div', { class: 'bar', style: { marginTop: '14px', marginBottom: 0 } },
        h('button', { class: 'btn', onclick: close }, 'Fermer')));
  }, { onClose: () => ctx.rerender() });
}

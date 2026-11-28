// Construit le HTML imprimable d'un planning (rôles en lignes, semaines en colonnes).
// Fonction pure : aucune dépendance à Electron ni au DOM.
import { formatShort } from '../core/index.js';

/** Au-delà, les semaines sont réparties sur plusieurs pages A4 paysage (rôles et titre répétés). */
export const SEMAINES_PAR_PAGE = 9;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function dateLongue(iso) {
  const [a, m, j] = iso.split('-');
  return `${j}/${m}/${a}`;
}

/** Dimanche de la semaine commençant le lundi `iso` (calcul en UTC, sans fuseau). */
function dimanche(iso) {
  const [a, m, j] = iso.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, j + 6)).toISOString().slice(0, 10);
}

/**
 * Taille de police (pt) pour une page : limitée par le nombre de semaines de la page
 * (jamais sous ~9,7 pt avec 9 semaines) et par le nombre de lignes (hauteur).
 */
export function taillePolice(nbSemaines, nbLignes) {
  const parLargeur = 11 * Math.sqrt(7 / Math.max(7, nbSemaines));
  // Hauteur utile ≈ 160 mm ; une ligne ≈ fs × 1,3 × 0,3528 mm + 1,6 mm de marge.
  const parHauteur = (160 / Math.max(1, nbLignes) - 1.6) / (1.3 * 0.3528);
  return Math.max(4.5, Math.min(11, parLargeur, parHauteur));
}

/**
 * @param {{planning:object, data:object}} p
 * @returns {string} document HTML complet
 */
export function buildPdfHtml({ planning, data }) {
  const statuts = new Map(data.statuses.map((s) => [s.id, s]));
  const personnes = new Map(data.people.map((p) => [p.id, p]));
  const semaines = planning.weeks;
  const roles = planning.roles;
  const nbLignes = roles.reduce((n, r) => n + r.slots.length, 0) + 1;
  const nbPages = Math.max(1, Math.ceil(semaines.length / SEMAINES_PAR_PAGE));
  const parPage = Math.max(1, Math.ceil(semaines.length / nbPages));
  const fs = taillePolice(parPage, nbLignes);
  const pad = Math.max(0.6, Math.min(1.6, fs / 8)); // marge verticale (mm)

  const nomHtml = (id) => {
    if (id === null || id === undefined) return '<span class="vide">—</span>';
    const p = personnes.get(id);
    if (!p) return '<span class="sup">(supprimé)</span>';
    const s = p.statusId ? statuts.get(p.statusId) : null;
    const point = s ? `<i class="pt" style="background:${esc(s.color)}"></i>` : '';
    return `<span class="nom">${point}${esc(p.name)}</span>`;
  };

  const premiere = semaines[0]?.date ?? planning.startDate;
  const derniere = semaines[semaines.length - 1]?.date ?? premiere;
  const titre = `${esc(planning.name || 'Planning')} — du ${dateLongue(premiere)} au ${dateLongue(dimanche(derniere))}`;

  const legende = data.statuses
    .map((s) => `<span class="lg"><i class="pt" style="background:${esc(s.color)}"></i>${esc(s.name)}</span>`).join('');

  const tableau = (debut, fin) => {
    const part = semaines.slice(debut, fin);
    const entete = part.map((w, k) =>
      `<th>Sem. ${debut + k + 1}<br><span class="d">${esc(formatShort(w.date))}</span></th>`).join('');
    const lignesRoles = roles.map((r) => {
      const cellules = part.map((w) => {
        const places = w.assignments?.[r.id] ?? [];
        const contenu = r.slots.map((_, i) => {
          const a = places[i];
          return `<div class="pl">${nomHtml(a ? a.personId : null)}</div>`;
        }).join('');
        return `<td>${contenu}</td>`;
      }).join('');
      return `<tr><td class="role">${esc(r.name)}</td>${cellules}</tr>`;
    }).join('');
    const sansRole = part.map((w) => {
      const pris = new Set(Object.values(w.assignments ?? {}).flat().map((a) => a.personId).filter(Boolean));
      const absents = new Set(w.absentPersonIds ?? []);
      const noms = data.people
        .filter((p) => p.active && !pris.has(p.id))
        .map((p) => esc(p.name) + (absents.has(p.id) ? ' (abs.)' : ''));
      return `<td class="sr">${noms.join(', ')}</td>`;
    }).join('');
    return `<table><thead><tr><th>Rôle</th>${entete}</tr></thead><tbody>${lignesRoles}<tr class="sans"><td class="role">Sans rôle</td>${sansRole}</tr></tbody></table>`;
  };

  const pages = [];
  for (let p = 0; p < nbPages; p++) {
    const suffixe = nbPages > 1 ? ` (page ${p + 1}/${nbPages})` : '';
    pages.push(`<section class="page"><h1>${titre}${suffixe}</h1>${tableau(p * parPage, Math.min(semaines.length, (p + 1) * parPage))}<div class="leg">${legende}</div></section>`);
  }

  return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><title>${titre}</title>
<style>
@page{size:A4 landscape;margin:10mm}
*{box-sizing:border-box}
body{margin:0;font-family:"Segoe UI",Arial,sans-serif;color:#1F2937;font-size:${fs.toFixed(2)}pt;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{page-break-after:always;break-after:page}
.page:last-child{page-break-after:auto;break-after:auto}
h1{font-size:15pt;margin:0 0 3mm;color:#2F6FEB}
table{border-collapse:collapse;width:100%;table-layout:fixed;page-break-inside:avoid}
th,td{border:0.3mm solid #D5DAE3;padding:${pad.toFixed(2)}mm 1.2mm;vertical-align:middle;text-align:left;overflow:hidden}
th{background:#F4F6FA;text-align:center;font-weight:600}
th:first-child{width:30mm}
.d{font-weight:400;color:#6B7280}
td.role{font-weight:600;background:#F9FAFC}
.pl{line-height:1.3;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
.pt{display:inline-block;width:0.9em;height:0.9em;border-radius:50%;margin-right:0.35em;vertical-align:-0.08em}
.vide{color:#DC2626}.sup{color:#9CA3AF;font-style:italic}
.sr{color:#6B7280;font-size:0.85em;line-height:1.25}
tr.sans td.role{color:#6B7280;font-weight:400}
.lg{margin-right:4mm}
.leg{margin-top:2.5mm;font-size:0.85em;color:#6B7280}
</style></head><body>
${pages.join('\n')}
</body></html>`;
}

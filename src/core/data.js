// Modèle de données : création, validation et complétion.
import { newId } from './ids.js';
import { clone } from './clone.js';
import { isValidDate } from './dates.js';

export const SCHEMA_VERSION = 1;

export function createEmptyData() {
  return { schemaVersion: SCHEMA_VERSION, statuses: [], people: [], roles: [], plannings: [] };
}

const estObjet = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const texte = (v, defaut = '') => (typeof v === 'string' ? v : defaut);

/** Garantit des id uniques ; renvoie la liste nettoyée. */
function avecIdsUniques(liste, nom, warnings) {
  const vus = new Set();
  return liste.map((x) => {
    if (typeof x.id !== 'string' || x.id === '') {
      x.id = newId();
      warnings.push(`${nom} sans identifiant : un identifiant a été créé.`);
    } else if (vus.has(x.id)) {
      x.id = newId();
      warnings.push(`${nom} en double : un nouvel identifiant a été créé.`);
    }
    vus.add(x.id);
    return x;
  });
}

function listeDe(raw, cle, warnings) {
  const v = raw[cle];
  if (v === undefined) return [];
  if (!Array.isArray(v)) throw new Error(`Données illisibles : « ${cle} » doit être une liste.`);
  const objets = v.filter(estObjet);
  if (objets.length !== v.length) warnings.push(`« ${cle} » : ${v.length - objets.length} entrée(s) invalide(s) ignorée(s).`);
  return objets;
}

function normaliserPlanning(p, data, warnings) {
  if (!isValidDate(p.startDate)) {
    warnings.push(`Planning « ${texte(p.name, '?')} » ignoré : date de début invalide.`);
    return null;
  }
  const out = {
    id: p.id,
    name: texte(p.name, 'Planning'),
    startDate: p.startDate,
    createdAt: texte(p.createdAt, new Date(0).toISOString()),
    roles: null,
    weeks: [],
  };
  if (Array.isArray(p.roles)) {
    out.roles = p.roles.filter(estObjet).map((r) => ({
      id: texte(r.id), name: texte(r.name), description: texte(r.description),
      slots: (Array.isArray(r.slots) && r.slots.length ? r.slots : [{ statusId: null }])
        .map((s) => ({ statusId: estObjet(s) && typeof s.statusId === 'string' ? s.statusId : null })),
    }));
  } else {
    out.roles = clone(data.roles);
    warnings.push(`Planning « ${out.name} » : copie des rôles absente, rôles actuels utilisés.`);
  }
  const weeks = Array.isArray(p.weeks) ? p.weeks.filter(estObjet) : [];
  out.weeks = weeks.map((w, i) => {
    const assignments = {};
    for (const r of out.roles) {
      const src = estObjet(w.assignments) && Array.isArray(w.assignments[r.id]) ? w.assignments[r.id] : [];
      assignments[r.id] = r.slots.map((_, k) => {
        const a = estObjet(src[k]) ? src[k] : {};
        return { personId: typeof a.personId === 'string' ? a.personId : null, locked: a.locked === true };
      });
    }
    return {
      index: i,
      date: isValidDate(w.date) ? w.date : out.startDate,
      absentPersonIds: Array.isArray(w.absentPersonIds) ? w.absentPersonIds.filter((x) => typeof x === 'string') : [],
      assignments,
    };
  });
  return out;
}

/**
 * Valide et complète des données lues ou importées.
 * Renvoie { data, warnings }. Lève une Error en français si irrécupérable.
 * N'altère jamais `raw`.
 */
export function normalizeData(raw) {
  if (!estObjet(raw)) throw new Error('Données illisibles : le fichier ne contient pas un objet de données.');
  const sv = raw.schemaVersion === undefined ? SCHEMA_VERSION : raw.schemaVersion;
  if (typeof sv !== 'number' || !Number.isInteger(sv) || sv < 1) {
    throw new Error('Données illisibles : version du format invalide.');
  }
  if (sv > SCHEMA_VERSION) {
    throw new Error(`Données créées par une version plus récente de l'application (format ${sv}). Mettez l'application à jour.`);
  }
  if (!['people', 'roles', 'statuses', 'plannings'].some((k) => Array.isArray(raw[k]))) {
    throw new Error('Ce fichier ne ressemble pas à une sauvegarde Role-Admision.');
  }
  const src = clone(raw);
  const warnings = [];

  const statuses = avecIdsUniques(listeDe(src, 'statuses', warnings), 'Statut', warnings)
    .map((s) => ({ id: s.id, name: texte(s.name, 'Statut'), color: texte(s.color, '#9CA3AF') }));
  const statusIds = new Set(statuses.map((s) => s.id));

  const roleListe = avecIdsUniques(listeDe(src, 'roles', warnings), 'Rôle', warnings);
  const roles = roleListe.map((r) => {
    let slots = Array.isArray(r.slots) ? r.slots.filter(estObjet) : [];
    if (slots.length === 0) {
      warnings.push(`Rôle « ${texte(r.name, '?')} » sans place : une place « peu importe » a été ajoutée.`);
      slots = [{ statusId: null }];
    }
    return {
      id: r.id, name: texte(r.name, 'Rôle'), description: texte(r.description),
      slots: slots.map((s) => {
        let statusId = typeof s.statusId === 'string' ? s.statusId : null;
        if (statusId !== null && !statusIds.has(statusId)) {
          warnings.push(`Rôle « ${texte(r.name, '?')} » : statut inconnu sur une place, remplacé par « peu importe ».`);
          statusId = null;
        }
        return { statusId };
      }),
    };
  });
  const roleIds = new Set(roles.map((r) => r.id));

  const people = avecIdsUniques(listeDe(src, 'people', warnings), 'Personne', warnings).map((p) => {
    let statusId = typeof p.statusId === 'string' ? p.statusId : null;
    if (statusId !== null && !statusIds.has(statusId)) {
      warnings.push(`Personne « ${texte(p.name, '?')} » : statut inconnu, remplacé par « aucun ».`);
      statusId = null;
    }
    const exc = Array.isArray(p.excludedRoleIds) ? p.excludedRoleIds.filter((x) => typeof x === 'string') : [];
    const excludedRoleIds = exc.filter((x) => roleIds.has(x));
    if (excludedRoleIds.length !== exc.length) warnings.push(`Personne « ${texte(p.name, '?')} » : exclusion d'un rôle inconnu ignorée.`);
    return { id: p.id, name: texte(p.name, 'Sans nom'), statusId, active: p.active !== false, excludedRoleIds };
  });

  const data = { schemaVersion: SCHEMA_VERSION, statuses, people, roles, plannings: [] };
  const brutPlannings = avecIdsUniques(listeDe(src, 'plannings', warnings), 'Planning', warnings);
  data.plannings = brutPlannings.map((p) => normaliserPlanning(p, data, warnings)).filter(Boolean)
    .sort((a, b) => (a.startDate < b.startDate ? -1 : a.startDate > b.startDate ? 1 : 0));
  return { data, warnings };
}

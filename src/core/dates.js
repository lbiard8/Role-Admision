// Dates sans fuseau : chaînes 'YYYY-MM-DD', calculs en UTC.
const FORMAT = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseDate(s) {
  const m = typeof s === 'string' ? FORMAT.exec(s) : null;
  if (!m) throw new Error(`Date invalide : « ${s} » (format attendu AAAA-MM-JJ).`);
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  if (d.getUTCFullYear() !== +m[1] || d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) {
    throw new Error(`Date invalide : « ${s} » n'existe pas au calendrier.`);
  }
  return d;
}

export function isValidDate(s) {
  try { parseDate(s); return true; } catch { return false; }
}

function toIso(d) {
  const p = (n, l = 2) => String(n).padStart(l, '0');
  return `${p(d.getUTCFullYear(), 4)}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}`;
}

/** Lundi de la semaine contenant la date. */
export function mondayOf(s) {
  const d = parseDate(s);
  const decalage = (d.getUTCDay() + 6) % 7; // lundi = 0
  d.setUTCDate(d.getUTCDate() - decalage);
  return toIso(d);
}

export function addWeeks(s, n) {
  const d = parseDate(s);
  d.setUTCDate(d.getUTCDate() + 7 * n);
  return toIso(d);
}

/** '2026-01-04' -> '04/01' */
export function formatShort(s) {
  const d = parseDate(s);
  return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

// Copie profonde de données JSON (le moteur ne modifie jamais ses entrées).
export function clone(v) {
  return v === undefined ? undefined : JSON.parse(JSON.stringify(v));
}

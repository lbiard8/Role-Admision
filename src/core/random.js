// PRNG à graine (mulberry32) : déterministe pour une graine donnée.
function hacherTexte(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Transforme une graine (nombre, texte, ou rien) en entier 32 bits. */
export function seedToInt(seed) {
  if (seed === undefined || seed === null) return Math.floor(Math.random() * 4294967296) >>> 0;
  if (typeof seed === 'number' && Number.isFinite(seed)) return (Math.floor(seed) >>> 0);
  return hacherTexte(String(seed));
}

/** Mélange deux entiers 32 bits (pour dériver la graine d'un essai). */
export function mixSeed(a, b) {
  let h = (a ^ Math.imul(b + 0x9e3779b9, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0;
  return (h ^ (h >>> 15)) >>> 0;
}

export function createRng(seedInt) {
  let a = seedInt >>> 0;
  return function rng() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Génération d'identifiants uniques (chaînes courtes). Sans dépendance.
let compteur = 0;

export function newId() {
  compteur = (compteur + 1) % 1679616; // 36^4
  const alea = Math.floor(Math.random() * 2821109907456).toString(36).padStart(8, '0');
  return `${Date.now().toString(36)}${compteur.toString(36).padStart(4, '0')}${alea}`.slice(-14);
}

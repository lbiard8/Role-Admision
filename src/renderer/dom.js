// Petits utilitaires DOM (sans innerHTML : les noms saisis ne sont jamais interprétés comme du HTML).

/** h('div', {class:'x', onclick: fn, style:{color:'red'}}, 'texte', autreNoeud, [liste]) */
export function h(tag, props = {}, ...enfants) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'value' || k === 'checked' || k === 'disabled' || k === 'selected') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  ajouter(el, enfants);
  return el;
}

function ajouter(el, enfants) {
  for (const e of enfants.flat(Infinity)) {
    if (e === null || e === undefined || e === false) continue;
    el.append(e instanceof Node ? e : document.createTextNode(String(e)));
  }
}

export function vider(el) {
  el.replaceChildren();
  return el;
}

/** Pastille de statut : point coloré + nom. */
export function pastille(statut) {
  if (!statut) return h('span', { class: 'pill any' }, 'Sans statut');
  return h('span', { class: 'pill', style: { background: statut.color + '26' } },
    h('i', { class: 'dot', style: { background: statut.color } }), statut.name);
}

let timerToast = null;
export function toast(message) {
  const t = document.getElementById('toast');
  t.textContent = message;
  t.classList.add('on');
  clearTimeout(timerToast);
  timerToast = setTimeout(() => t.classList.remove('on'), 3200);
}

/**
 * Fenêtre modale. `contenu(close)` renvoie le contenu de la carte.
 * Renvoie { close }. `onClose` est appelé à la fermeture (clic à côté, Échap, close()).
 */
export function modal(contenu, { wide = false, onClose } = {}) {
  const racine = document.getElementById('modals');
  const carte = h('div', { class: 'card' + (wide ? ' wide' : '') });
  const fond = h('div', { class: 'pop' }, carte);
  let ferme = false;
  const close = () => {
    if (ferme) return;
    ferme = true;
    document.removeEventListener('keydown', surTouche);
    fond.remove();
    onClose?.();
  };
  const surTouche = (e) => { if (e.key === 'Escape') close(); };
  fond.addEventListener('mousedown', (e) => { if (e.target === fond) close(); });
  document.addEventListener('keydown', surTouche);
  ajouter(carte, [contenu(close)]);
  racine.append(fond);
  return { close };
}

/** Confirmation en français ; renvoie une promesse booléenne. */
export function confirmer(message, { ok = 'Confirmer', danger = false, detail } = {}) {
  return new Promise((resolve) => {
    let reponse = false;
    modal((close) => h('div', {},
      h('b', {}, message),
      detail ? h('p', { class: 'muted' }, detail) : null,
      h('div', { class: 'bar', style: { marginTop: '14px', marginBottom: 0 } },
        h('button', { class: 'btn p' + (danger ? ' danger' : ''), onclick: () => { reponse = true; close(); } }, ok),
        h('button', { class: 'btn', onclick: close }, 'Annuler'))),
    { onClose: () => resolve(reponse) });
  });
}

/** Message d'information simple. */
export function avertir(titre, lignes = []) {
  modal((close) => h('div', {},
    h('b', {}, titre),
    lignes.map((l) => h('p', { class: 'muted' }, l)),
    h('div', { class: 'bar', style: { marginTop: '10px', marginBottom: 0 } },
      h('button', { class: 'btn p', onclick: close }, 'OK'))));
}

/** Nettoie le préfixe technique des erreurs IPC d'Electron. */
export function messageErreur(e) {
  return String(e?.message || e).replace(/^Error invoking remote method '[^']*':\s*(Error:\s*)?/, '');
}

export function formatDateLongue(iso) {
  const [a, m, j] = iso.split('-');
  return `${j}/${m}/${a}`;
}

/** Remplace le contenu de `el` en ignorant null / undefined / false (évite le texte « null »). */
export function monter(el, ...enfants) {
  el.replaceChildren(...enfants.flat(Infinity).filter((e) => e !== null && e !== undefined && e !== false)
    .map((e) => (e instanceof Node ? e : document.createTextNode(String(e)))));
  return el;
}

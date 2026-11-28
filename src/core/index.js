// Point d'entrée du moteur : réexporte le contrat de docs/ARCHITECTURE.md.
export { newId } from './ids.js';
export { mondayOf, addWeeks, formatShort } from './dates.js';
export { createEmptyData, normalizeData } from './data.js';
export { generatePlanning, regeneratePlanning } from './scheduler.js';
export { listCandidates, peopleWithoutRole } from './candidates.js';
export { setAssignment, swapAssignments, toggleLock } from './edit.js';
export { computeStats } from './stats.js';

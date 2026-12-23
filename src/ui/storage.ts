import type { League } from '../engine/types';

const KEY = 'hockey-simule';

export function load(): League | null {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return data?.version === 1 ? data : null;
  } catch {
    return null;
  }
}

/** Retourne faux si le navigateur refuse d'écrire (stockage plein ou bloqué). */
export function save(league: League | null): boolean {
  try {
    if (league) localStorage.setItem(KEY, JSON.stringify(league));
    else localStorage.removeItem(KEY);
    return true;
  } catch {
    return false;
  }
}

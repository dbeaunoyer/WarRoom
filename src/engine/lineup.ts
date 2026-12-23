import type { Lines, Player, Team } from './types';

export function overall(p: Player): number {
  if (p.pos === 'G') return p.goal;
  const [wOff, wDef] = p.pos === 'D' ? [0.35, 0.65] : [0.65, 0.35];
  return Math.round(p.off * wOff + p.def * wDef);
}

/** Meilleur alignement possible : les meilleurs joueurs sur les premières unités. */
export function autoLines(roster: Player[]): Lines {
  const best = (list: Player[]) => [...list].sort((a, b) => overall(b) - overall(a) || a.id - b.id);
  const forwards = best(roster.filter((p) => p.pos !== 'D' && p.pos !== 'G'));
  const centers = forwards.filter((p) => p.pos === 'C').slice(0, 4);
  const left = forwards.filter((p) => p.pos === 'AG').slice(0, 4);
  const right = forwards.filter((p) => p.pos === 'AD').slice(0, 4);
  const used = new Set([...centers, ...left, ...right].map((p) => p.id));
  const spares = forwards.filter((p) => !used.has(p.id));
  const trios = [0, 1, 2, 3].map((i) => [left[i], centers[i], right[i]].map((p) => (p ?? spares.shift()!).id));
  const d = best(roster.filter((p) => p.pos === 'D'));
  const g = best(roster.filter((p) => p.pos === 'G'));
  return {
    forwards: trios,
    defense: [0, 1, 2].map((i) => [d[i * 2].id, d[i * 2 + 1].id]),
    goalies: [g[0].id, g[1].id],
  };
}

/**
 * Place un joueur dans une case. S'il occupe déjà une autre case, les deux joueurs
 * sont échangés, donc l'alignement reste toujours complet et sans doublon.
 */
export function assignPlayer(
  team: Team,
  group: keyof Lines,
  unit: number,
  slot: number,
  playerId: number,
): void {
  const units = group === 'goalies' ? [team.lines.goalies] : team.lines[group];
  const target = units[group === 'goalies' ? 0 : unit];
  const previous = target[slot];
  for (const other of units) {
    const i = other.indexOf(playerId);
    if (i >= 0) other[i] = previous;
  }
  target[slot] = playerId;
}

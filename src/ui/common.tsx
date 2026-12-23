import type { League, Player } from '../engine/types';

export const teamName = (league: League, id: number) => `${league.teams[id].city} ${league.teams[id].name}`;

export function Badge({ league, id }: { league: League; id: number }) {
  const team = league.teams[id];
  return (
    <span className="badge" style={{ background: team.color }} title={teamName(league, id)}>
      {team.abbr}
    </span>
  );
}

export const POSITION_LABELS: Record<Player['pos'], string> = { C: 'C', AG: 'AG', AD: 'AD', D: 'D', G: 'G' };

export const savePct = (sa: number, ga: number) => (sa ? (1 - ga / sa).toFixed(3).replace('0.', ',') : '—');

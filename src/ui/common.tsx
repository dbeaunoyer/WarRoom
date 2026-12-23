import type { League } from '../engine/types';
import { Crest } from './Crest';

export const teamName = (league: League, id: number) => `${league.teams[id].city} ${league.teams[id].name}`;

export function TeamTag({ league, id, label }: { league: League; id: number; label?: string }) {
  const team = league.teams[id];
  return (
    <span className="tag" title={teamName(league, id)}>
      <Crest team={team} size={22} />
      {label ?? team.city}
    </span>
  );
}

export const savePct = (sa: number, ga: number) => (sa ? (1 - ga / sa).toFixed(3).replace('0.', ',') : '—');

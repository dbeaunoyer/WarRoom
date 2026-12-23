import type { Game, League } from '../engine/types';
import { Badge, teamName } from './common';

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const periodName = (p: number) => (p <= 3 ? `${p === 1 ? '1re' : `${p}e`} période` : `Prolongation${p > 4 ? ` ${p - 3}` : ''}`);
export const decisionLabel = { REG: '', PR: ' (Pr.)', TB: ' (TB)' };

export function BoxScore({ league, game, onClose }: { league: League; game: Game; onClose: () => void }) {
  const r = game.result!;
  const name = (id: number) => league.players[id].name;
  const periods = [...new Set(r.events.map((e) => e.period))].sort();
  return (
    <section className="card">
      <div className="row between">
        <h2>Sommaire{decisionLabel[r.decision]}</h2>
        <button onClick={onClose}>Fermer</button>
      </div>
      <table className="compact">
        <thead>
          <tr><th>Équipe</th><th>Buts</th><th>Tirs</th></tr>
        </thead>
        <tbody>
          <tr><td>{teamName(league, game.away)}</td><td>{r.awayGoals}</td><td>{r.awayShots}</td></tr>
          <tr><td>{teamName(league, game.home)}</td><td>{r.homeGoals}</td><td>{r.homeShots}</td></tr>
        </tbody>
      </table>
      {periods.map((p) => (
        <div key={p}>
          <h3>{periodName(p)}</h3>
          <ul className="events">
            {r.events
              .filter((e) => e.period === p)
              .sort((a, b) => a.time - b.time)
              .map((e, i) => (
                <li key={i}>
                  <span className="time">{clock(e.time)}</span>
                  <Badge league={league} id={e.team} />
                  {e.type === 'but' ? (
                    <span>
                      <strong>{name(e.scorer)}</strong>
                      {e.powerPlay && ' (AN)'} — {e.assists.length ? e.assists.map(name).join(', ') : 'sans aide'}
                    </span>
                  ) : (
                    <span className="muted">Punition mineure : {name(e.player)}</span>
                  )}
                </li>
              ))}
          </ul>
        </div>
      ))}
      {r.decision === 'TB' && <p>Décidé en tirs de barrage.</p>}
    </section>
  );
}

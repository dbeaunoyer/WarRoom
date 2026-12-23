import { useState } from 'react';
import { standings } from '../engine/league';
import type { Game, GameEvent, GoalEvent, League } from '../engine/types';
import { teamName } from './common';
import { Crest } from './Crest';

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const periodName = (p: number) => (p <= 3 ? `${p === 1 ? '1re' : `${p}e`} période` : `Prolongation${p > 4 ? ` ${p - 3}` : ''}`);
export const decisionLabel = { REG: '', PR: ' (Pr.)', TB: ' (TB)' };

/** Bandeau de pointage : visiteur à gauche, receveur à droite. */
export function Scoreboard({ league, game }: { league: League; game: Game }) {
  const r = game.result;
  const table = standings(league);
  const side = (id: number) => {
    const row = table.find((x) => x.team === id)!;
    return (
      <div className="side">
        <Crest team={league.teams[id]} size={56} />
        <strong>{league.teams[id].abbr}</strong>
        <small>{row.w}-{row.l}-{row.otl}</small>
      </div>
    );
  };
  return (
    <div
      className="scoreboard"
      style={{ '--away': league.teams[game.away].color, '--home': league.teams[game.home].color } as React.CSSProperties}
    >
      {side(game.away)}
      {r && <span className="score">{r.awayGoals}</span>}
      <span className="status">{r ? `Final${decisionLabel[r.decision]}` : '@'}</span>
      {r && <span className="score">{r.homeGoals}</span>}
      {side(game.home)}
    </div>
  );
}

export function BoxScore({ league, game, onClose }: { league: League; game: Game; onClose: () => void }) {
  const [tab, setTab] = useState<'but' | 'punition'>('but');
  const r = game.result!;
  const name = (id: number) => {
    const [first, ...rest] = league.players[id].name.split(' ');
    return `${first[0]}. ${rest.join(' ')}`;
  };
  const goals = r.events.filter((e): e is GoalEvent => e.type === 'but').sort((a, b) => a.period - b.period || a.time - b.time);
  const periods = [1, 2, 3, ...new Set(goals.filter((g) => g.period > 3).map((g) => g.period))];
  const scoreAfter = (goal: GoalEvent, team: number) => goals.slice(0, goals.indexOf(goal) + 1).filter((g) => g.team === team).length;
  const shown: GameEvent[] = r.events.filter((e) => e.type === tab);
  const teams = [game.away, game.home];

  return (
    <>
      <button className="link back" onClick={onClose}>← Retour</button>
      <Scoreboard league={league} game={game} />
      <section className="card">
        <div className="tabs">
          <button aria-pressed={tab === 'but'} onClick={() => setTab('but')}>Buts</button>
          <button aria-pressed={tab === 'punition'} onClick={() => setTab('punition')}>Punitions</button>
        </div>
        <table className="periods">
          <thead>
            <tr>
              <th />
              {periods.map((p) => <th key={p}>{p <= 3 ? p : 'Pr.'}</th>)}
              {r.decision === 'TB' && <th>TB</th>}
              <th>T</th>
              <th>Tirs</th>
            </tr>
          </thead>
          <tbody>
            {teams.map((id) => {
              const total = id === game.home ? r.homeGoals : r.awayGoals;
              const counted = goals.filter((g) => g.team === id).length;
              return (
                <tr key={id}>
                  <td>
                    <span className="tag"><Crest team={league.teams[id]} size={22} />{league.teams[id].name}</span>
                  </td>
                  {periods.map((p) => <td key={p}>{goals.filter((g) => g.team === id && g.period === p).length}</td>)}
                  {r.decision === 'TB' && <td>{total - counted}</td>}
                  <td><strong>{total}</strong></td>
                  <td>{id === game.home ? r.homeShots : r.awayShots}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {[...new Set(shown.map((e) => e.period))].sort((a, b) => b - a).map((p) => (
          <div key={p}>
            <div className="period-head">
              <span>{periodName(p)}</span>
              {tab === 'but' && <span className="runs">{teams.map((id) => <span key={id}>{league.teams[id].abbr}</span>)}</span>}
            </div>
            <ul className="events">
              {shown
                .filter((e) => e.period === p)
                .sort((a, b) => b.time - a.time)
                .map((e, i) => (
                  <li key={i}>
                    <span className="time">{clock(e.time)}</span>
                    <Crest team={league.teams[e.team]} size={26} />
                    {e.type === 'but' ? (
                      <>
                        <span className="what">
                          <strong>{name(e.scorer)}</strong> ({e.scorerTotal}){e.powerPlay && ' (avantage numérique)'}
                          <em>
                            {e.assists.length
                              ? `Aides : ${e.assists.map((id, n) => `${name(id)} (${e.assistTotals[n]})`).join(', ')}`
                              : 'Sans aide'}
                          </em>
                        </span>
                        <span className="runs">
                          {teams.map((id) => (
                            <span key={id} className={id === e.team ? 'scored' : ''}>{scoreAfter(e, id)}</span>
                          ))}
                        </span>
                      </>
                    ) : (
                      <span className="what">
                        <strong>{name(e.player)}</strong>
                        <em>{e.reason}, 2 minutes</em>
                      </span>
                    )}
                  </li>
                ))}
            </ul>
          </div>
        ))}
        {shown.length === 0 && <p className="muted">{tab === 'but' ? 'Aucun but.' : 'Aucune punition.'}</p>}
        {r.decision === 'TB' && <p className="muted">{teamName(league, r.homeGoals > r.awayGoals ? game.home : game.away)} l’emporte en tirs de barrage.</p>}
      </section>
    </>
  );
}

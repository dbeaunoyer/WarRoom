import { useState } from 'react';
import { CONFERENCES, CUP_NAME, ROUND_NAMES, seriesWinner, standings } from '../engine/league';
import type { League, StatBook } from '../engine/types';
import { Badge, savePct, teamName } from './common';

export function Standings({ league }: { league: League }) {
  const table = standings(league);
  return (
    <>
      {CONFERENCES.map((name, conf) => (
        <section className="card" key={name}>
          <h2>{name}</h2>
          <div className="scroll">
            <table>
              <thead>
                <tr><th>#</th><th>Équipe</th><th>PJ</th><th>V</th><th>D</th><th>DP</th><th>PTS</th><th>BP</th><th>BC</th></tr>
              </thead>
              <tbody>
                {table
                  .filter((r) => league.teams[r.team].conference === conf)
                  .map((r, i) => (
                    <tr key={r.team} className={`${r.team === league.userTeam ? 'mine' : ''} ${i === 3 ? 'cut' : ''}`}>
                      <td>{i + 1}</td>
                      <td><Badge league={league} id={r.team} /> {league.teams[r.team].name}</td>
                      <td>{r.gp}</td><td>{r.w}</td><td>{r.l}</td><td>{r.otl}</td>
                      <td><strong>{r.pts}</strong></td><td>{r.gf}</td><td>{r.ga}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
      <p className="muted">Les quatre premières équipes de chaque conférence participent aux séries.</p>
    </>
  );
}

export function Stats({ league }: { league: League }) {
  const [playoffs, setPlayoffs] = useState(false);
  const [mineOnly, setMineOnly] = useState(false);
  const book: StatBook = playoffs ? league.playoffs : league.regular;
  const teamOf = new Map(league.teams.flatMap((t) => t.roster.map((id) => [id, t.id] as const)));
  const keep = (id: number) => !mineOnly || teamOf.get(id) === league.userTeam;
  const skaters = Object.entries(book.skaters)
    .map(([id, s]) => ({ id: Number(id), ...s, pts: s.g + s.a }))
    .filter((s) => keep(s.id))
    .sort((a, b) => b.pts - a.pts || b.g - a.g || a.gp - b.gp)
    .slice(0, 30);
  const goalies = Object.entries(book.goalies)
    .map(([id, s]) => ({ id: Number(id), ...s }))
    .filter((s) => keep(s.id))
    .sort((a, b) => b.w - a.w || a.ga / a.sa - b.ga / b.sa);

  const player = (id: number) => (
    <>
      <td><Badge league={league} id={teamOf.get(id)!} /> {league.players[id].name}</td>
    </>
  );

  return (
    <>
      <div className="row">
        <label className="check"><input type="checkbox" checked={playoffs} onChange={(e) => setPlayoffs(e.target.checked)} /> Séries</label>
        <label className="check"><input type="checkbox" checked={mineOnly} onChange={(e) => setMineOnly(e.target.checked)} /> Mon équipe seulement</label>
      </div>
      <section className="card">
        <h2>Pointeurs</h2>
        {skaters.length === 0 ? <p className="muted">Aucune statistique pour le moment.</p> : (
          <div className="scroll">
            <table>
              <thead><tr><th>Joueur</th><th>PJ</th><th>B</th><th>A</th><th>PTS</th><th>+/-</th><th>PUN</th><th>Tirs</th></tr></thead>
              <tbody>
                {skaters.map((s) => (
                  <tr key={s.id}>
                    {player(s.id)}
                    <td>{s.gp}</td><td>{s.g}</td><td>{s.a}</td><td><strong>{s.pts}</strong></td>
                    <td>{s.pm > 0 ? `+${s.pm}` : s.pm}</td><td>{s.pim}</td><td>{s.shots}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <section className="card">
        <h2>Gardiens</h2>
        {goalies.length === 0 ? <p className="muted">Aucune statistique pour le moment.</p> : (
          <div className="scroll">
            <table>
              <thead><tr><th>Gardien</th><th>PJ</th><th>V</th><th>D</th><th>DP</th><th>Moy.</th><th>% arr.</th><th>BL</th></tr></thead>
              <tbody>
                {goalies.slice(0, 32).map((s) => (
                  <tr key={s.id}>
                    {player(s.id)}
                    <td>{s.gp}</td><td>{s.w}</td><td>{s.l}</td><td>{s.otl}</td>
                    <td>{(s.ga / s.gp).toFixed(2).replace('.', ',')}</td>
                    <td>{savePct(s.sa, s.ga)}</td><td>{s.so}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

export function Playoffs({ league }: { league: League }) {
  return (
    <>
      {league.rounds.length === 0 && (
        <section className="card"><p>Les séries commencent après la saison : huit équipes, séries 4 de 7.</p></section>
      )}
      {league.rounds.map((round, i) => (
        <section className="card" key={i}>
          <h2>{ROUND_NAMES[i]}</h2>
          {round.map((s) => (
            <div className="series" key={s.high}>
              {([[s.high, s.highWins], [s.low, s.lowWins]] as const).map(([id, wins]) => (
                <div className={`row between ${seriesWinner(s) === id ? 'winner' : ''}`} key={id}>
                  <span><Badge league={league} id={id} /> {teamName(league, id)}</span>
                  <span>{wins}</span>
                </div>
              ))}
            </div>
          ))}
        </section>
      ))}
      {league.history.length > 0 && (
        <section className="card">
          <h2>Palmarès de la {CUP_NAME}</h2>
          <ul>
            {league.history.map((h) => (
              <li key={h.season}>Saison {h.season} : {teamName(league, h.champion)}</li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

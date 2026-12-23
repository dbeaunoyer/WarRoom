import { useState } from 'react';
import { CUP_NAME, regularDone, totalDays } from '../engine/league';
import type { Game, League } from '../engine/types';
import { BoxScore, decisionLabel, Scoreboard } from './BoxScore';
import { TeamTag, teamName } from './common';
import { Crest } from './Crest';

export function myGames(league: League): Game[] {
  const mine = league.schedule.filter((g) => g.home === league.userTeam || g.away === league.userTeam);
  return [...mine, ...league.playoffGames];
}

export function GameRow({ league, game, onOpen }: { league: League; game: Game; onOpen: (g: Game) => void }) {
  const r = game.result;
  const home = game.home === league.userTeam;
  const opponent = home ? game.away : game.home;
  const [mine, theirs] = r ? (home ? [r.homeGoals, r.awayGoals] : [r.awayGoals, r.homeGoals]) : [0, 0];
  return (
    <tr>
      <td className="muted">{game.day + 1}</td>
      <td>
        {home ? 'vs' : '@'} <TeamTag league={league} id={opponent} />
      </td>
      <td>
        {r ? (
          <button className={`link ${mine > theirs ? 'win' : 'loss'}`} onClick={() => onOpen(game)}>
            {mine > theirs ? 'V' : 'D'} {mine}-{theirs}
            {decisionLabel[r.decision]}
          </button>
        ) : (
          <span className="muted">à venir</span>
        )}
      </td>
    </tr>
  );
}

interface Props {
  league: League;
  onSim: (days: number) => void;
  onNewSeason: () => void;
}

export function Dashboard({ league, onSim, onNewSeason }: Props) {
  const [open, setOpen] = useState<Game | null>(null);
  const games = myGames(league);
  const played = games.filter((g) => g.result);
  const next = games.find((g) => !g.result);
  const done = regularDone(league);
  const series = league.rounds.at(-1)?.find((s) => s.high === league.userTeam || s.low === league.userTeam);

  if (open) return <BoxScore league={league} game={open} onClose={() => setOpen(null)} />;

  const lastDay = league.schedule.filter((g) => g.day === league.day - 1 && g.result);

  return (
    <>
      {!done && lastDay.length > 0 && (
        <div className="strip" aria-label="Pointages de la dernière journée">
          {lastDay.map((g) => (
            <div className="mini" key={g.home}>
              {([[g.away, g.result!.awayGoals], [g.home, g.result!.homeGoals]] as const).map(([id, goals]) => (
                <div key={id}>
                  <TeamTag league={league} id={id} label={league.teams[id].abbr} />
                  <strong>{goals}</strong>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {league.champion !== null ? (
        <section className="card center">
          <Crest team={league.teams[league.champion]} size={96} />
          <p className="champion">
            {teamName(league, league.champion)} : champions de la {CUP_NAME}
          </p>
          <button className="primary" onClick={onNewSeason}>Commencer la saison {league.season + 1}</button>
        </section>
      ) : (
        <section className="next">
          <h2>{next ? 'Prochain match' : done ? 'Séries éliminatoires' : ''}</h2>
          {!done && next && <Scoreboard league={league} game={next} />}
          {done && series && (
            <p>
              Série : {league.teams[series.high].city} {series.highWins} - {series.lowWins} {league.teams[series.low].city}
            </p>
          )}
          {done && !series && <p>Ton équipe est éliminée.</p>}
          <div className="actions">
            <button className="primary" onClick={() => onSim(1)}>Simuler une journée</button>
            <button onClick={() => onSim(7)}>7 journées</button>
            <button onClick={() => onSim(done ? Infinity : totalDays(league) - league.day)}>
              {done ? 'Finir les séries' : 'Finir la saison'}
            </button>
          </div>
        </section>
      )}

      <section className="card">
        <h2>Derniers résultats</h2>
        {played.length === 0 ? (
          <p className="muted">Aucun match joué.</p>
        ) : (
          <table className="games">
            <tbody>
              {played.slice(-5).reverse().map((g) => (
                <GameRow key={`${g.day}-${g.home}`} league={league} game={g} onOpen={setOpen} />
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}

export function Calendar({ league }: { league: League }) {
  const [open, setOpen] = useState<Game | null>(null);
  if (open) return <BoxScore league={league} game={open} onClose={() => setOpen(null)} />;

  return (
    <>
      <section className="card">
        <h2>Calendrier de mon équipe</h2>
        <table className="games">
          <thead>
            <tr><th>Jour</th><th>Adversaire</th><th>Résultat</th></tr>
          </thead>
          <tbody>
            {myGames(league).map((g) => (
              <GameRow
                key={`${g.day}-${g.home}`}
                league={league}
                game={g}
                onOpen={(x) => {
                  setOpen(x);
                  window.scrollTo(0, 0);
                }}
              />
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}

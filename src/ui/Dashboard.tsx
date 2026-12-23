import { useState } from 'react';
import { CUP_NAME, regularDone, standings, totalDays } from '../engine/league';
import type { Game, League } from '../engine/types';
import { BoxScore, decisionLabel } from './BoxScore';
import { Badge, teamName } from './common';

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
        {home ? 'vs' : '@'} <Badge league={league} id={opponent} /> {league.teams[opponent].name}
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
  const table = standings(league);
  const rank = table.findIndex((r) => r.team === league.userTeam);
  const me = table[rank];
  const games = myGames(league);
  const played = games.filter((g) => g.result);
  const next = games.find((g) => !g.result);
  const done = regularDone(league);
  const series = league.rounds.at(-1)?.find((s) => s.high === league.userTeam || s.low === league.userTeam);

  return (
    <>
      <section className="card">
        <h2>
          <Badge league={league} id={league.userTeam} /> {teamName(league, league.userTeam)}
        </h2>
        <p>
          Saison {league.season} · {done ? 'séries éliminatoires' : `journée ${league.day} de ${totalDays(league)}`} ·{' '}
          <strong>
            {me.w}-{me.l}-{me.otl}
          </strong>
          , {me.pts} points, {rank + 1}
          {rank === 0 ? 'er' : 'e'} sur {table.length}
        </p>
        {league.champion !== null ? (
          <>
            <p className="champion">
              {teamName(league, league.champion)} remporte la {CUP_NAME}.
            </p>
            <button className="primary" onClick={onNewSeason}>Commencer la saison {league.season + 1}</button>
          </>
        ) : (
          <>
            {!done && next && (
              <p>
                Prochain match : {next.home === league.userTeam ? 'à domicile contre ' : 'à l’étranger contre '}
                {teamName(league, next.home === league.userTeam ? next.away : next.home)}
              </p>
            )}
            {done && series && (
              <p>
                Série : {league.teams[series.high].name} {series.highWins} - {series.lowWins} {league.teams[series.low].name}
              </p>
            )}
            {done && !series && <p>Ton équipe est éliminée.</p>}
            <div className="row">
              <button className="primary" onClick={() => onSim(1)}>Simuler une journée</button>
              <button onClick={() => onSim(7)}>Simuler 7 journées</button>
              <button onClick={() => onSim(done ? Infinity : totalDays(league) - league.day)}>
                {done ? 'Terminer les séries' : 'Terminer la saison'}
              </button>
            </div>
          </>
        )}
      </section>
      {open && <BoxScore league={league} game={open} onClose={() => setOpen(null)} />}
      <section className="card">
        <h2>Derniers résultats</h2>
        {played.length === 0 ? (
          <p className="muted">Aucun match joué.</p>
        ) : (
          <table>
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
  return (
    <>
      {open && <BoxScore league={league} game={open} onClose={() => setOpen(null)} />}
      <section className="card">
        <h2>Calendrier de mon équipe</h2>
        <table>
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

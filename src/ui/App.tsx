import { useMemo, useState } from 'react';
import { createLeague, newSeason, playDay, regularDone, standings, totalDays } from '../engine/league';
import { overall } from '../engine/lineup';
import type { League } from '../engine/types';
import { teamName } from './common';
import { Crest } from './Crest';
import { Calendar, Dashboard } from './Dashboard';
import { Playoffs, Standings, Stats } from './League';
import { Lineup } from './Lineup';
import { load, save } from './storage';

const TABS = {
  Bureau: 'M4 11l8-7 8 7v9H4zM10 20v-6h4v6',
  Équipe: 'M9 4.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM3 20c0-4 3-6 6-6s6 2 6 6M16 5a3.5 3.5 0 0 1 0 6.5M18 14c2 .8 3 3 3 6',
  Calendrier: 'M4 5h16v15H4zM4 10h16M8 3v4M16 3v4',
  Ligue: 'M8 4h8v5a4 4 0 0 1-8 0zM8 5H4c0 4 2 5 4 5M16 5h4c0 4-2 5-4 5M12 13v4M8 20h8M10 17h4',
};
type Tab = keyof typeof TABS;
const LEAGUE_VIEWS = ['Classement', 'Statistiques', 'Séries'] as const;

export function App() {
  const [league, setLeague] = useState<League | null>(load);
  const [tab, setTab] = useState<Tab>('Bureau');
  const [view, setView] = useState<(typeof LEAGUE_VIEWS)[number]>('Classement');
  const [saveFailed, setSaveFailed] = useState(false);
  // Confirmation dans la page : window.confirm est ignoré dans un cadre isolé.
  const [confirmReset, setConfirmReset] = useState(false);

  const commit = (next: League | null) => {
    setSaveFailed(!save(next));
    setLeague(next);
  };

  /** Applique une modification à une copie de la ligue, puis sauvegarde. */
  const update = (mutate: (draft: League) => void) => {
    const draft = structuredClone(league!);
    mutate(draft);
    commit(draft);
  };

  if (!league) return <NewGame onStart={commit} />;

  const team = league.teams[league.userTeam];
  const table = standings(league);
  const rank = table.findIndex((r) => r.team === league.userTeam);
  const me = table[rank];

  return (
    <>
      <header style={{ background: team.color }}>
        <div className="wrap">
          <Crest team={team} size={52} />
          <div className="grow">
            <h1>{team.name}</h1>
            <p>
              {me.w}-{me.l}-{me.otl}, {me.pts} points, {rank + 1}{rank === 0 ? 'er' : 'e'} rang ·{' '}
              {regularDone(league) ? 'séries' : `journée ${league.day} de ${totalDays(league)}`}
            </p>
          </div>
          {!confirmReset && <button className="ghost" onClick={() => setConfirmReset(true)}>Nouvelle partie</button>}
        </div>
        {confirmReset && (
          <div className="wrap">
            <span className="grow">Effacer la partie ?</span>
            <button
              className="ghost"
              onClick={() => {
                commit(null);
                setTab('Bureau');
                setConfirmReset(false);
              }}
            >
              Oui, effacer
            </button>
            <button className="ghost" onClick={() => setConfirmReset(false)}>Annuler</button>
          </div>
        )}
      </header>
      <main>
        {saveFailed && <p className="warning">La sauvegarde a échoué : la partie sera perdue à la fermeture de la page.</p>}
        {tab === 'Bureau' && (
          <Dashboard
            league={league}
            onSim={(days) =>
              update((d) => {
                for (let i = 0; i < days && d.champion === null; i++) playDay(d);
              })
            }
            onNewSeason={() => update(newSeason)}
          />
        )}
        {tab === 'Équipe' && <Lineup league={league} onChange={update} />}
        {tab === 'Calendrier' && <Calendar league={league} />}
        {tab === 'Ligue' && (
          <>
            <div className="tabs">
              {LEAGUE_VIEWS.map((v) => (
                <button key={v} aria-pressed={v === view} onClick={() => setView(v)}>{v}</button>
              ))}
            </div>
            {view === 'Classement' && <Standings league={league} />}
            {view === 'Statistiques' && <Stats league={league} />}
            {view === 'Séries' && <Playoffs league={league} />}
          </>
        )}
      </main>
      <nav aria-label="Sections">
        <div>
          {(Object.keys(TABS) as Tab[]).map((t) => (
            <button
              key={t}
              aria-current={t === tab ? 'page' : undefined}
              onClick={() => {
                setTab(t);
                window.scrollTo(0, 0);
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={TABS[t]} /></svg>
              {t}
            </button>
          ))}
        </div>
      </nav>
    </>
  );
}

function NewGame({ onStart }: { onStart: (league: League) => void }) {
  const [seed] = useState(() => Math.floor(Math.random() * 2 ** 32));
  const league = useMemo(() => createLeague(seed), [seed]);
  const strength = (id: number) => {
    const lines = league.teams[id].lines;
    const ids = [...lines.forwards.flat(), ...lines.defense.flat(), lines.goalies[0]];
    return Math.round(ids.reduce((s, p) => s + overall(league.players[p]), 0) / ids.length);
  };
  return (
    <main>
      <h1>Hockey simulé</h1>
      <p>Choisis l’équipe que tu vas diriger.</p>
      <div className="teams">
        {league.teams.map((t) => (
          <button key={t.id} onClick={() => onStart({ ...league, userTeam: t.id })}>
            <Crest team={t} size={44} />
            <span>{teamName(league, t.id)}</span>
            <span className="muted">Cote {strength(t.id)}</span>
          </button>
        ))}
      </div>
    </main>
  );
}

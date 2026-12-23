import { useMemo, useState } from 'react';
import { createLeague, newSeason, playDay } from '../engine/league';
import { overall } from '../engine/lineup';
import type { League } from '../engine/types';
import { Badge, teamName } from './common';
import { Calendar, Dashboard } from './Dashboard';
import { Playoffs, Standings, Stats } from './League';
import { Lineup } from './Lineup';
import { load, save } from './storage';

const TABS = ['Accueil', 'Alignement', 'Calendrier', 'Classement', 'Statistiques', 'Séries'] as const;
type Tab = (typeof TABS)[number];

export function App() {
  const [league, setLeague] = useState<League | null>(load);
  const [tab, setTab] = useState<Tab>('Accueil');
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

  return (
    <>
      <header>
        <h1>Hockey simulé</h1>
        {confirmReset ? (
          <div className="row">
            <span>Effacer la partie ?</span>
            <button
              onClick={() => {
                commit(null);
                setTab('Accueil');
                setConfirmReset(false);
              }}
            >
              Oui, effacer
            </button>
            <button onClick={() => setConfirmReset(false)}>Annuler</button>
          </div>
        ) : (
          <button onClick={() => setConfirmReset(true)}>Nouvelle partie</button>
        )}
      </header>
      <nav>
        {TABS.map((t) => (
          <button key={t} className={t === tab ? 'active' : ''} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </nav>
      <main>
        {saveFailed && <p className="warning">La sauvegarde a échoué : la partie sera perdue à la fermeture de la page.</p>}
        {tab === 'Accueil' && (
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
        {tab === 'Alignement' && <Lineup league={league} onChange={update} />}
        {tab === 'Calendrier' && <Calendar league={league} />}
        {tab === 'Classement' && <Standings league={league} />}
        {tab === 'Statistiques' && <Stats league={league} />}
        {tab === 'Séries' && <Playoffs league={league} />}
      </main>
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
            <Badge league={league} id={t.id} />
            <span>{teamName(league, t.id)}</span>
            <span className="muted">Cote {strength(t.id)}</span>
          </button>
        ))}
      </div>
    </main>
  );
}

import { autoLines, assignPlayer, overall } from '../engine/lineup';
import type { League, Lines, Player } from '../engine/types';

interface Props {
  league: League;
  onChange: (mutate: (draft: League) => void) => void;
}

export function Lineup({ league, onChange }: Props) {
  const team = league.teams[league.userTeam];
  const roster = team.roster.map((id) => league.players[id]).sort((a, b) => overall(b) - overall(a));
  const skaters = roster.filter((p) => p.pos !== 'G');
  const goalies = roster.filter((p) => p.pos === 'G');
  const dressed = new Set([...team.lines.forwards.flat(), ...team.lines.defense.flat(), ...team.lines.goalies]);

  const slot = (group: keyof Lines, unit: number, index: number, id: number, label: string, pool: Player[]) => (
    <label className="slot" key={`${group}-${unit}-${index}`}>
      <span className="muted">{label} · {overall(league.players[id])}</span>
      <b>{league.players[id].name}</b>
      <select
        value={id}
        onChange={(e) =>
          onChange((d) => assignPlayer(d.teams[d.userTeam], group, unit, index, Number(e.target.value)))
        }
      >
        {pool.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name} ({p.pos}) {overall(p)}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <>
      <section className="card">
        <div className="row between">
          <h2>Alignement</h2>
          <button
            onClick={() =>
              onChange((d) => {
                const t = d.teams[d.userTeam];
                t.lines = autoLines(t.roster.map((id) => d.players[id]));
              })
            }
          >
            Alignement automatique
          </button>
        </div>
        <h3>Trios</h3>
        {team.lines.forwards.map((line, u) => (
          <div className="unit three" key={u}>
            {line.map((id, i) => slot('forwards', u, i, id, `${u + 1} · ${['AG', 'C', 'AD'][i]}`, skaters))}
          </div>
        ))}
        <h3>Paires de défense</h3>
        {team.lines.defense.map((line, u) => (
          <div className="unit two" key={u}>
            {line.map((id, i) => slot('defense', u, i, id, `${u + 1} · ${['DG', 'DD'][i]}`, skaters))}
          </div>
        ))}
        <h3>Gardiens</h3>
        <div className="unit two">
          {team.lines.goalies.map((id, i) => slot('goalies', 0, i, id, ['Partant', 'Auxiliaire'][i], goalies))}
        </div>
        <p className="muted">L’auxiliaire obtient environ 30 % des départs en saison.</p>
      </section>
      <section className="card">
        <h2>Effectif</h2>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Joueur</th><th>Pos.</th><th>Âge</th><th>Cote</th><th>Att.</th><th>Déf.</th><th>Disc.</th><th>Gardien</th>
              </tr>
            </thead>
            <tbody>
              {roster.map((p) => (
                <tr key={p.id} className={dressed.has(p.id) ? '' : 'muted'}>
                  <td>{p.name}{!dressed.has(p.id) && ' (laissé de côté)'}</td>
                  <td>{p.pos}</td>
                  <td>{p.age}</td>
                  <td><strong>{overall(p)}</strong></td>
                  <td>{p.pos === 'G' ? '—' : p.off}</td>
                  <td>{p.pos === 'G' ? '—' : p.def}</td>
                  <td>{p.pos === 'G' ? '—' : p.discipline}</td>
                  <td>{p.pos === 'G' ? p.goal : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

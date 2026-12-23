import type { Game, League, Player, Position, Series, Team } from './types';
import { FIRST_NAMES, LAST_NAMES, TEAM_SEEDS } from './names';
import { autoLines } from './lineup';
import { simulateGame } from './sim';
import { Rng } from './rng';

export const CUP_NAME = 'Coupe Boréale';
export const CONFERENCES = ['Conférence Est', 'Conférence Ouest'] as const;
export const ROUND_NAMES = ['Demi-finales de conférence', 'Finales de conférence', 'Finale de la Coupe Boréale'];

const ROSTER: Position[] = [
  ...Array<Position>(5).fill('C'),
  ...Array<Position>(5).fill('AG'),
  ...Array<Position>(4).fill('AD'),
  ...Array<Position>(7).fill('D'),
  ...Array<Position>(2).fill('G'),
];

const clamp = (v: number) => Math.round(Math.min(99, Math.max(25, v)));

function makePlayer(rng: Rng, id: number, pos: Position, strength: number, names: Set<string>): Player {
  let name: string;
  do {
    name = `${rng.pick(FIRST_NAMES)} ${rng.pick(LAST_NAMES)}`;
  } while (names.has(name));
  names.add(name);
  const talent = rng.normal(68 + strength, 8);
  return {
    id,
    name,
    pos,
    age: rng.int(18, 36),
    off: clamp(talent + rng.normal(pos === 'D' ? -5 : 2, 5)),
    def: clamp(talent + rng.normal(pos === 'D' ? 3 : -3, 5)),
    discipline: clamp(rng.normal(70, 12)),
    goal: pos === 'G' ? clamp(rng.normal(71 + strength, 6)) : 25,
  };
}

/** Calendrier par la méthode du cercle : chaque équipe affronte chaque autre quatre fois. */
function makeSchedule(rng: Rng, teamCount: number): Game[] {
  const ids = rng.shuffle([...Array(teamCount).keys()]);
  const rounds: [number, number][][] = [];
  const rotating = ids.slice(1);
  for (let r = 0; r < teamCount - 1; r++) {
    const order = [ids[0], ...rotating];
    rounds.push(
      Array.from({ length: teamCount / 2 }, (_, i) => {
        const pair: [number, number] = [order[i], order[teamCount - 1 - i]];
        return (r + i) % 2 ? pair : [pair[1], pair[0]];
      }),
    );
    rotating.unshift(rotating.pop()!);
  }
  const all = [0, 1, 2, 3].flatMap((cycle) =>
    rounds.map((round) => round.map(([h, a]): [number, number] => (cycle % 2 ? [a, h] : [h, a]))),
  );
  return rng.shuffle(all).flatMap((round, day) => round.map(([home, away]) => ({ day, home, away })));
}

export function createLeague(seed: number, userTeam = 0): League {
  const rng = new Rng(seed >>> 0);
  const names = new Set<string>();
  const players: Player[] = [];
  const teams: Team[] = TEAM_SEEDS.map((t, id) => {
    const strength = rng.normal(0, 2.5);
    const roster = ROSTER.map((pos) => {
      const p = makePlayer(rng, players.length, pos, strength, names);
      players.push(p);
      return p;
    });
    return {
      ...t,
      id,
      conference: id < 8 ? 0 : 1,
      roster: roster.map((p) => p.id),
      lines: autoLines(roster),
    };
  });
  const schedule = makeSchedule(rng, teams.length);
  return {
    version: 1,
    season: 1,
    rngState: rng.state,
    userTeam,
    teams,
    players,
    schedule,
    day: 0,
    regular: { skaters: {}, goalies: {} },
    playoffs: { skaters: {}, goalies: {} },
    rounds: [],
    playoffGames: [],
    champion: null,
    history: [],
  };
}

export const playerMap = (league: League) => new Map(league.players.map((p) => [p.id, p]));
export const totalDays = (league: League) => league.schedule[league.schedule.length - 1].day + 1;
export const regularDone = (league: League) => league.day >= totalDays(league);

export interface Standing {
  team: number;
  gp: number;
  w: number;
  l: number;
  otl: number;
  pts: number;
  gf: number;
  ga: number;
}

export function standings(league: League): Standing[] {
  const table = league.teams.map((t) => ({ team: t.id, gp: 0, w: 0, l: 0, otl: 0, pts: 0, gf: 0, ga: 0 }));
  for (const game of league.schedule) {
    const r = game.result;
    if (!r) continue;
    const sides = [
      [table[game.home], r.homeGoals, r.awayGoals],
      [table[game.away], r.awayGoals, r.homeGoals],
    ] as const;
    for (const [row, gf, ga] of sides) {
      row.gp++;
      row.gf += gf;
      row.ga += ga;
      if (gf > ga) {
        row.w++;
        row.pts += 2;
      } else if (r.decision === 'REG') row.l++;
      else {
        row.otl++;
        row.pts++;
      }
    }
  }
  return table.sort((a, b) => b.pts - a.pts || b.w - a.w || b.gf - b.ga - (a.gf - a.ga) || b.gf - a.gf || a.team - b.team);
}

const series = (high: number, low: number): Series => ({ high, low, highWins: 0, lowWins: 0 });
export const seriesWinner = (s: Series) => (s.highWins === 4 ? s.high : s.lowWins === 4 ? s.low : null);

function startPlayoffs(league: League): void {
  const table = standings(league);
  league.rounds = [
    [0, 1].flatMap((conf) => {
      const top = table.filter((r) => league.teams[r.team].conference === conf).slice(0, 4);
      return [series(top[0].team, top[3].team), series(top[1].team, top[2].team)];
    }),
  ];
}

/** Forme le tour suivant une fois toutes les séries du tour terminées. */
function advanceRound(league: League): void {
  const current = league.rounds[league.rounds.length - 1];
  const winners = current.map(seriesWinner);
  if (winners.some((w) => w === null)) return;
  if (current.length === 1) {
    league.champion = winners[0];
    league.history.push({ season: league.season, champion: winners[0]! });
    return;
  }
  const rank = standings(league).map((r) => r.team);
  const next: Series[] = [];
  for (let i = 0; i < winners.length; i += 2) {
    const [a, b] = [winners[i]!, winners[i + 1]!].sort((x, y) => rank.indexOf(x) - rank.indexOf(y));
    next.push(series(a, b));
  }
  league.rounds.push(next);
}

/** Avance d'une journée : journée de saison, ou un match dans chaque série en cours. */
export function playDay(league: League): void {
  if (league.champion !== null) return;
  const rng = new Rng(league.rngState);
  const players = playerMap(league);
  const user = league.userTeam;

  if (!regularDone(league)) {
    for (const game of league.schedule) {
      if (game.day !== league.day) continue;
      game.result = simulateGame(rng, league.teams[game.home], league.teams[game.away], players, league.regular);
      // Seuls les matchs de l'utilisateur gardent leur sommaire (taille de la sauvegarde).
      if (game.home !== user && game.away !== user) game.result.events = [];
    }
    league.day++;
    if (regularDone(league)) startPlayoffs(league);
  } else {
    for (const s of league.rounds[league.rounds.length - 1]) {
      if (seriesWinner(s) !== null) continue;
      const n = s.highWins + s.lowWins;
      const highHome = [0, 1, 4, 6].includes(n); // format 2-2-1-1-1
      const [home, away] = highHome ? [s.high, s.low] : [s.low, s.high];
      const result = simulateGame(rng, league.teams[home], league.teams[away], players, league.playoffs, true);
      const winner = result.homeGoals > result.awayGoals ? home : away;
      if (winner === s.high) s.highWins++;
      else s.lowWins++;
      if (home === user || away === user) league.playoffGames.push({ day: league.day, home, away, result });
    }
    league.day++;
    advanceRound(league);
  }
  league.rngState = rng.state;
}

/** Repart une saison avec les mêmes équipes (le vieillissement arrivera avec la version 2). */
export function newSeason(league: League): void {
  const rng = new Rng(league.rngState);
  league.schedule = makeSchedule(rng, league.teams.length);
  league.rngState = rng.state;
  league.season++;
  league.day = 0;
  league.regular = { skaters: {}, goalies: {} };
  league.playoffs = { skaters: {}, goalies: {} };
  league.rounds = [];
  league.playoffGames = [];
  league.champion = null;
}

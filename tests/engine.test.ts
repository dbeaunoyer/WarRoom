import { describe, expect, it } from 'vitest';
import { createLeague, newSeason, playDay, regularDone, standings, totalDays } from '../src/engine/league';
import { assignPlayer } from '../src/engine/lineup';
import type { League } from '../src/engine/types';

function playSeason(league: League) {
  while (league.champion === null) playDay(league);
  return league;
}

const sum = <T>(list: T[], f: (x: T) => number) => list.reduce((s, x) => s + f(x), 0);

describe('ligue', () => {
  const league = createLeague(1234);

  it('génère 16 équipes avec des alignements complets et sans doublon', () => {
    expect(league.teams).toHaveLength(16);
    for (const t of league.teams) {
      const skaters = [...t.lines.forwards.flat(), ...t.lines.defense.flat()];
      expect(new Set(skaters).size).toBe(18);
      expect(new Set(t.lines.goalies).size).toBe(2);
    }
  });

  it('donne 60 matchs par équipe, 30 à domicile, un seul par jour', () => {
    expect(totalDays(league)).toBe(60);
    for (const t of league.teams) {
      const games = league.schedule.filter((g) => g.home === t.id || g.away === t.id);
      expect(games).toHaveLength(60);
      expect(new Set(games.map((g) => g.day)).size).toBe(60);
      expect(games.filter((g) => g.home === t.id)).toHaveLength(30);
    }
  });

  it('est reproductible avec la même graine', () => {
    const a = createLeague(99);
    const b = createLeague(99);
    playDay(a);
    playDay(b);
    expect(a).toEqual(b);
  });
});

describe('saison complète', () => {
  const league = playSeason(createLeague(42));
  const table = standings(league);
  const skaters = Object.values(league.regular.skaters);
  const goalies = Object.values(league.regular.goalies);

  it('équilibre les statistiques', () => {
    expect(regularDone(league)).toBe(true);
    expect(sum(table, (r) => r.w)).toBe(480);
    const goalEvents = sum(skaters, (s) => s.g);
    expect(sum(goalies, (g) => g.ga)).toBe(goalEvents);
    expect(sum(goalies, (g) => g.sa)).toBe(sum(skaters, (s) => s.shots));
  });

  it('reste dans des valeurs réalistes', () => {
    const teamGames = 960;
    const goals = sum(skaters, (s) => s.g) / teamGames;
    const shots = sum(skaters, (s) => s.shots) / teamGames;
    const pim = sum(skaters, (s) => s.pim) / teamGames;
    const save = 1 - sum(goalies, (g) => g.ga) / sum(goalies, (g) => g.sa);
    const topPoints = Math.max(...skaters.map((s) => s.g + s.a));
    console.log({ goals, shots, pim, save, topPoints, first: table[0].pts, last: table[15].pts });
    expect(goals).toBeGreaterThan(2.5);
    expect(goals).toBeLessThan(3.6);
    expect(shots).toBeGreaterThan(26);
    expect(shots).toBeLessThan(34);
    expect(save).toBeGreaterThan(0.885);
    expect(save).toBeLessThan(0.925);
    expect(topPoints).toBeGreaterThan(55);
    expect(topPoints).toBeLessThan(120);
  });

  it('couronne un champion après trois tours de séries 4 de 7', () => {
    expect(league.rounds.map((r) => r.length)).toEqual([4, 2, 1]);
    for (const s of league.rounds.flat()) expect(Math.max(s.highWins, s.lowWins)).toBe(4);
    expect(league.history).toEqual([{ season: 1, champion: league.champion }]);
  });

  it('repart une nouvelle saison en gardant le palmarès', () => {
    newSeason(league);
    expect(league.season).toBe(2);
    expect(league.champion).toBeNull();
    expect(league.history).toHaveLength(1);
    expect(league.schedule.every((g) => !g.result)).toBe(true);
  });
});

describe('alignement', () => {
  it('échange les joueurs au lieu de créer un doublon', () => {
    const team = createLeague(5).teams[0];
    const [first, fourth] = [team.lines.forwards[0][0], team.lines.forwards[3][2]];
    assignPlayer(team, 'forwards', 0, 0, fourth);
    expect(team.lines.forwards[0][0]).toBe(fourth);
    expect(team.lines.forwards[3][2]).toBe(first);
    const [starter, backup] = team.lines.goalies;
    assignPlayer(team, 'goalies', 0, 0, backup);
    expect(team.lines.goalies).toEqual([backup, starter]);
  });
});

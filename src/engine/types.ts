import type { Emblem } from './names';

export type Position = 'C' | 'AG' | 'AD' | 'D' | 'G';

export interface Player {
  id: number;
  name: string;
  pos: Position;
  age: number;
  /** Cotes de 25 à 99. Pour un gardien, seule `goal` compte. */
  off: number;
  def: number;
  discipline: number;
  goal: number;
}

export interface Lines {
  forwards: number[][]; // 4 trios
  defense: number[][]; // 3 paires
  goalies: number[]; // [partant, auxiliaire]
}

export interface Team {
  id: number;
  city: string;
  name: string;
  abbr: string;
  color: string;
  accent: string;
  emblem: Emblem;
  conference: 0 | 1;
  roster: number[];
  lines: Lines;
}

export interface GoalEvent {
  type: 'but';
  period: number;
  time: number; // secondes écoulées dans la période
  team: number;
  scorer: number;
  assists: number[];
  /** Totaux de la saison (ou des séries) après ce but. */
  scorerTotal: number;
  assistTotals: number[];
  powerPlay: boolean;
}

export interface PenaltyEvent {
  type: 'punition';
  period: number;
  time: number;
  team: number;
  player: number;
  reason: string;
}

export type GameEvent = GoalEvent | PenaltyEvent;
export type Decision = 'REG' | 'PR' | 'TB';

export interface GameResult {
  homeGoals: number;
  awayGoals: number;
  homeShots: number;
  awayShots: number;
  decision: Decision;
  events: GameEvent[];
}

export interface Game {
  day: number;
  home: number;
  away: number;
  result?: GameResult;
}

export interface SkaterStats {
  gp: number;
  g: number;
  a: number;
  pm: number;
  pim: number;
  shots: number;
}

export interface GoalieStats {
  gp: number;
  w: number;
  l: number;
  otl: number;
  sa: number;
  ga: number;
  so: number;
}

export interface StatBook {
  skaters: Record<number, SkaterStats>;
  goalies: Record<number, GoalieStats>;
}

export interface Series {
  high: number; // équipe avec l'avantage de la glace
  low: number;
  highWins: number;
  lowWins: number;
}

export interface League {
  version: 2;
  season: number;
  rngState: number;
  userTeam: number;
  teams: Team[];
  players: Player[];
  schedule: Game[];
  day: number; // prochaine journée à jouer
  regular: StatBook;
  playoffs: StatBook;
  rounds: Series[][];
  playoffGames: Game[]; // matchs de séries de l'équipe de l'utilisateur
  champion: number | null;
  history: { season: number; champion: number }[];
}

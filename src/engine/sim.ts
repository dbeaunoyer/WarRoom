import type { GameEvent, GameResult, Player, StatBook, Team } from './types';
import { Rng } from './rng';

const FORWARD_USAGE = [0.32, 0.28, 0.23, 0.17];
const DEFENSE_USAGE = [0.4, 0.34, 0.26];
const PERIOD = 1200;
/** Le match avance par tranches de 30 secondes. */
const TICK = 30;

const SHOT_CHANCE = 0.245; // par tranche et par équipe, à forces égales
const GOAL_CHANCE = 0.097; // par tir, tireur et gardien moyens
const PENALTY_CHANCE = 0.028; // par tranche et par équipe
const BACKUP_START = 0.3;
const PENALTIES = ['Accrochage', 'Retenue', 'Bâton élevé', 'Obstruction', 'Cinglage', 'Rudesse', 'Double échec', 'Avoir fait trébucher'];

interface Side {
  team: Team;
  goalie: Player;
  players: Map<number, Player>;
  goals: number;
  shots: number;
  penalty: number; // secondes restantes en désavantage
}

export function emptySkater() {
  return { gp: 0, g: 0, a: 0, pm: 0, pim: 0, shots: 0 };
}
export function emptyGoalie() {
  return { gp: 0, w: 0, l: 0, otl: 0, sa: 0, ga: 0, so: 0 };
}

const skater = (book: StatBook, id: number) => (book.skaters[id] ??= emptySkater());
const keeper = (book: StatBook, id: number) => (book.goalies[id] ??= emptyGoalie());

const average = (list: Player[], f: (p: Player) => number) => list.reduce((s, p) => s + f(p), 0) / list.length;

function unit(rng: Rng, side: Side, lines: number[][], usage: number[]): Player[] {
  const index = rng.weighted([...lines.keys()], (i) => usage[i]);
  return lines[index].map((id) => side.players.get(id)!);
}

function onIce(rng: Rng, side: Side): Player[] {
  return [
    ...unit(rng, side, side.team.lines.forwards, FORWARD_USAGE),
    ...unit(rng, side, side.team.lines.defense, DEFENSE_USAGE),
  ];
}

/** En avantage ou en désavantage numérique, on envoie les meilleures unités. */
function specialUnit(rng: Rng, side: Side, powerPlay: boolean): Player[] {
  const { forwards, defense } = side.team.lines;
  const f = forwards[rng.next() < 0.6 ? 0 : 1];
  const d = defense[rng.next() < 0.6 ? 0 : 1];
  const ids = powerPlay ? [...f, ...d] : [...f.slice(0, 2), ...d];
  return ids.map((id) => side.players.get(id)!);
}

export function simulateGame(
  rng: Rng,
  home: Team,
  away: Team,
  playerById: Map<number, Player>,
  book: StatBook,
  playoff = false,
): GameResult {
  const makeSide = (team: Team): Side => ({
    team,
    goalie: playerById.get(team.lines.goalies[!playoff && rng.next() < BACKUP_START ? 1 : 0])!,
    players: playerById,
    goals: 0,
    shots: 0,
    penalty: 0,
  });
  const sides: [Side, Side] = [makeSide(home), makeSide(away)];
  const events: GameEvent[] = [];

  for (const side of sides) {
    for (const id of [...side.team.lines.forwards.flat(), ...side.team.lines.defense.flat()]) skater(book, id).gp++;
    keeper(book, side.goalie.id).gp++;
  }

  /** Joue une tranche. Retourne vrai si un but a été marqué. */
  const tick = (period: number, start: number, overtime: boolean): boolean => {
    let scored = false;
    const order = rng.next() < 0.5 ? [0, 1] : [1, 0];
    const ice = sides.map((s, i) => {
      const other = sides[1 - i];
      if (s.penalty > 0 && other.penalty === 0) return specialUnit(rng, s, false);
      if (other.penalty > 0 && s.penalty === 0) return specialUnit(rng, s, true);
      return onIce(rng, s);
    });

    for (const i of order) {
      if (scored) break;
      const att = sides[i];
      const def = sides[1 - i];
      const advantage = def.penalty > 0 && att.penalty === 0;
      const shorthanded = att.penalty > 0 && def.penalty === 0;

      let chance = SHOT_CHANCE;
      chance *= 1 + (average(ice[i], (p) => p.off) - average(ice[1 - i], (p) => p.def)) / 90;
      chance *= i === 0 ? 1.03 : 0.97; // avantage de la glace
      if (advantage) chance *= 1.55;
      if (shorthanded) chance *= 0.4;
      if (overtime) chance *= 1.2;
      if (rng.next() >= chance) continue;

      const shooter = rng.weighted(ice[i], (p) => (p.off / 70) ** 3 * (p.pos === 'D' ? 0.4 : 1));
      att.shots++;
      skater(book, shooter.id).shots++;
      keeper(book, def.goalie.id).sa++;

      let goalChance = GOAL_CHANCE * (1 + (shooter.off - 68) / 80) * (1 - (def.goalie.goal - 70) / 100);
      if (advantage) goalChance *= 1.3;
      if (rng.next() >= goalChance) continue;

      scored = true;
      att.goals++;
      keeper(book, def.goalie.id).ga++;
      skater(book, shooter.id).g++;

      const roll = rng.next();
      const count = roll < 0.08 ? 0 : roll < 0.3 ? 1 : 2;
      const pool = ice[i].filter((p) => p.id !== shooter.id);
      const assists: number[] = [];
      for (let n = 0; n < count && pool.length > 0; n++) {
        const helper = rng.weighted(pool, (p) => (p.off / 70) ** 2);
        pool.splice(pool.indexOf(helper), 1);
        assists.push(helper.id);
        skater(book, helper.id).a++;
      }
      // Le +/- ne compte pas les buts en avantage numérique.
      if (!advantage) {
        for (const p of ice[i]) skater(book, p.id).pm++;
        for (const p of ice[1 - i]) skater(book, p.id).pm--;
      }
      events.push({
        type: 'but',
        period,
        time: start + rng.int(0, TICK - 1),
        team: att.team.id,
        scorer: shooter.id,
        assists,
        scorerTotal: skater(book, shooter.id).g,
        assistTotals: assists.map((id) => skater(book, id).a),
        powerPlay: advantage,
      });
      if (advantage) def.penalty = 0; // la punition mineure prend fin
    }

    sides.forEach((s, i) => {
      s.penalty = Math.max(0, s.penalty - TICK);
      if (!overtime && !scored && s.penalty === 0 && rng.next() < PENALTY_CHANCE) {
        const culprit = rng.weighted(ice[i], (p) => (110 - p.discipline) ** 2);
        skater(book, culprit.id).pim += 2;
        s.penalty = 120;
        events.push({ type: 'punition', period, time: start + rng.int(0, TICK - 1), team: s.team.id, player: culprit.id, reason: rng.pick(PENALTIES) });
      }
    });
    return scored;
  };

  for (let period = 1; period <= 3; period++) {
    for (let t = 0; t < PERIOD; t += TICK) tick(period, t, false);
  }

  let decision: GameResult['decision'] = 'REG';
  if (sides[0].goals === sides[1].goals) {
    decision = 'PR';
    sides.forEach((s) => (s.penalty = 0));
    // Saison : une prolongation de 5 minutes. Séries : jusqu'au premier but.
    let done = false;
    for (let period = 4; !done; period++) {
      const length = playoff ? PERIOD : 300;
      for (let t = 0; t < length && !done; t += TICK) done = tick(period, t, true);
      if (!playoff) break;
    }
    if (!done) {
      decision = 'TB';
      const skill = sides.map((s) => average(s.team.lines.forwards[0].map((id) => playerById.get(id)!), (p) => p.off));
      const edge = (skill[0] - skill[1] + sides[0].goalie.goal - sides[1].goalie.goal) / 200;
      sides[rng.next() < 0.5 + edge ? 0 : 1].goals++;
    }
  }

  sides.forEach((s, i) => {
    const other = sides[1 - i];
    const stats = keeper(book, s.goalie.id);
    if (s.goals > other.goals) stats.w++;
    else if (decision === 'REG') stats.l++;
    else stats.otl++;
    // Un 0-0 décidé en tirs de barrage donne aussi un blanchissage.
    if (other.goals === 0 || (decision === 'TB' && other.goals === 1 && s.goals === 0)) stats.so++;
  });

  return {
    homeGoals: sides[0].goals,
    awayGoals: sides[1].goals,
    homeShots: sides[0].shots,
    awayShots: sides[1].shots,
    decision,
    events,
  };
}

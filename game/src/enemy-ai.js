// Enemy AI: every activation is scored, never random. For each reachable

import { tileAt, coverAgainst, manhattan } from './board-terrain.js';
import { reachableTiles, pathFromReach } from './pathfinding.js';
import { forecastAttack, weaponOf } from './combat-forecast.js';

function targetWorth(state, foe) {
  let worth = foe.value || 14;
  if (foe.classId === 'waveCleric') worth += 16;      // kill the healer first
  if (foe.classId === 'tidecaller') worth += 8;
  if (foe.status.marked) worth += 10;
  worth += (1 - foe.hp / foe.maxHp) * 22;             // finish the wounded
  if (foe.hp <= 8) worth += 18;                       // secure the kill
  if (foe.captive) worth += 20;                       // stop the rescue
  return worth;
}

function tileSafety(state, unit, x, y) {
  const tile = tileAt(state.tiles, x, y);
  let score = tile.height * 7;                        // high ground is power
  if (tile.cover) score += tile.cover * 0.5;
  if (tile.soaks) score -= 6;                         // avoid standing soaked
  if (tile.burns) score -= 26;                        // never camp in embers
  // Prefer tiles with a cover object between us and the nearest hero.
  const ghost = { ...unit, x, y };
  let bestCover = 0;
  for (const foe of state.units) {
    if (foe.alive && foe.side !== unit.side) {
      bestCover = Math.max(bestCover, coverAgainst(state.tiles, ghost, foe));
    }
  }
  score += bestCover * 0.8;
  return score;
}

// Decide one enemy activation. Returns {path, target|null, holdPosition}
export function planEnemyActivation(state, unit) {
  const budget = unit.status.soaked ? Math.max(2, unit.move - 2) : unit.move;
  const reach = reachableTiles(state.tiles, state.units, unit, budget);
  const spots = [{ x: unit.x, y: unit.y, cost: 0 }, ...reach.values()];
  const foes = state.units.filter((u) => u.alive && u.side !== unit.side && !u.escaped && (!u.captive || u.freed));
  const objective = state.objectivePoint; // beacon / exit / null

  let best = null;
  for (const spot of spots) {
    const ghost = { ...unit, x: spot.x, y: spot.y };
    const safety = tileSafety(state, unit, spot.x, spot.y) - spot.cost * 0.6;
    for (const foe of foes) {
      const fc = forecastAttack(state, ghost, foe, weaponOf(unit));
      if (!fc.canAttack) continue;
      const expected = (fc.hit / 100) * ((fc.damage[0] + fc.damage[1]) / 2);
      let score = safety + expected * 4 + targetWorth(state, foe) * 0.55;
      if (fc.damage[1] >= foe.hp + foe.shield) score += 30; // lethal
      if (unit.weaponRange > 1 && manhattan(spot.x, spot.y, foe.x, foe.y) <= 1) score -= 10; // kite
      if (!best || score > best.score) best = { score, spot, target: foe };
    }
    // Attacking the beacon is how raiders win Mission 2.
    if (objective && objective.hp > 0 && state.mission.objective === 'hold') {
      const d = manhattan(spot.x, spot.y, objective.x, objective.y);
      if (d <= Math.max(1, unit.weaponRange)) {
        const score = safety + 33;
        if (!best || score > best.score) best = { score, spot, target: 'beacon' };
      }
    }
  }

  if (best) {
    const path = (best.spot.x === unit.x && best.spot.y === unit.y)
      ? [] : pathFromReach(reach, unit, best.spot.x, best.spot.y);
    return { path, target: best.target, reason: 'scored attack' };
  }

  // No shot anywhere: advance on the objective or the nearest hero,
  const goal = (objective && state.mission.objective === 'hold')
    ? objective
    : foes.sort((a, b) => manhattan(unit.x, unit.y, a.x, a.y) - manhattan(unit.x, unit.y, b.x, b.y))[0];
  if (!goal) return { path: [], target: null, reason: 'hold' };
  let bestSpot = { x: unit.x, y: unit.y, cost: 0 };
  let bestScore = -Infinity;
  for (const spot of spots) {
    const progress = -manhattan(spot.x, spot.y, goal.x, goal.y) * 6;
    const score = progress + tileSafety(state, unit, spot.x, spot.y) - spot.cost * 0.4;
    if (score > bestScore) { bestScore = score; bestSpot = spot; }
  }
  const path = (bestSpot.x === unit.x && bestSpot.y === unit.y)
    ? [] : pathFromReach(reach, unit, bestSpot.x, bestSpot.y);
  return { path, target: null, reason: 'advance' };
}

// Panicked units flee toward their own edge instead of fighting.
export function planPanicFlight(state, unit) {
  const reach = reachableTiles(state.tiles, state.units, unit, unit.move, { ignoreZoc: true });
  const homeX = unit.side === 'hero' ? 0 : 11;
  let bestSpot = null, bestScore = -Infinity;
  for (const spot of reach.values()) {
    const score = -Math.abs(spot.x - homeX) * 8 + tileSafety(state, unit, spot.x, spot.y);
    if (score > bestScore) { bestScore = score; bestSpot = spot; }
  }
  if (!bestSpot) return { path: [], target: null, reason: 'panic-hold' };
  return { path: pathFromReach(reach, unit, bestSpot.x, bestSpot.y), target: null, reason: 'panic' };
}

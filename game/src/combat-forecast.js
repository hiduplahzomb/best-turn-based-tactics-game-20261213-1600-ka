// The damage forecast shown before any attack is committed: hit chance and

import { tileAt, coverAgainst, hasLineOfSight, manhattan } from './board-terrain.js';

export function isFlanking(units, attacker, defender) {
  if (manhattan(attacker.x, attacker.y, defender.x, defender.y) > 1) return false;
  // An ally on the far side of the defender pins it: classic flank.
  return units.some((u) => u.alive && u !== attacker && u.side === attacker.side &&
    Math.abs(u.x - defender.x) + Math.abs(u.y - defender.y) === 1 &&
    (u.x - defender.x) === -(attacker.x - defender.x) &&
    (u.y - defender.y) === -(attacker.y - defender.y));
}

export function isBackstab(units, attacker, defender) {
  if (manhattan(attacker.x, attacker.y, defender.x, defender.y) > 1) return false;
  // Defender faces its nearest foe of the attacker; striking from the
  if (attacker.backstabReady) return true;
  const facing = defender.facing || { x: -1, y: 0 };
  return (attacker.x - defender.x) === -facing.x && (attacker.y - defender.y) === -facing.y;
}

// forecastAttack(state, attacker, defender, weapon) where weapon is
export function forecastAttack(state, attacker, defender, weapon) {
  const tiles = state.tiles;
  const dist = manhattan(attacker.x, attacker.y, defender.x, defender.y);
  const inRange = dist <= weapon.range && dist >= 1;
  const los = weapon.range <= 1 || hasLineOfSight(tiles, attacker, defender);
  const atkTile = tileAt(tiles, attacker.x, attacker.y);
  const defTile = tileAt(tiles, defender.x, defender.y);
  const heightDiff = (atkTile ? atkTile.height : 0) - (defTile ? defTile.height : 0);
  const cover = weapon.pierce ? 0 : coverAgainst(tiles, defender, attacker);
  const flanking = isFlanking(state.units, attacker, defender);
  const backstab = isBackstab(state.units, attacker, defender);
  const marked = !!defender.status.marked;
  const soaked = !!defender.status.soaked;

  const lines = [];
  let hit = 72 + attacker.aim;
  lines.push(['Base + aim', 72 + attacker.aim]);
  if (weapon.hitBonus) { hit += weapon.hitBonus; lines.push(['Weapon bonus', weapon.hitBonus]); }
  if (cover) { hit -= cover; lines.push(['Cover', -cover]); }
  if (heightDiff !== 0) { hit += heightDiff * 10; lines.push(['Height advantage', heightDiff * 10]); }
  if (flanking) { hit += 15; lines.push(['Flanking', 15]); }
  if (backstab) { hit += 20; lines.push(['Backstab', 20]); }
  if (marked) { hit += 12; lines.push(['Marked target', 12]); }
  if (soaked) { hit += 6; lines.push(['Soaked target', 6]); }
  if (dist > weapon.range - 1 && weapon.range >= 5) { hit -= 8; lines.push(['Long range', -8]); }
  hit = Math.max(5, Math.min(98, hit));

  let [lo, hi] = weapon.damage;
  if (heightDiff > 0) { lo += heightDiff; hi += heightDiff; }
  if (marked) { lo += 2; hi += 2; }
  if (backstab) { lo = Math.round(lo * 1.5); hi = Math.round(hi * 1.5); }
  lo = Math.max(1, lo - defender.armor);
  hi = Math.max(lo, hi - defender.armor);
  const crit = Math.min(45, 8 + (flanking ? 12 : 0) + (backstab ? 20 : 0) + (marked ? 5 : 0));

  return {
    attacker, defender, weapon, dist, inRange, los, cover, heightDiff,
    flanking, backstab, marked, soaked, hit, damage: [lo, hi], crit, lines,
    canAttack: inRange && los,
    reason: !inRange ? 'Out of range' : !los ? 'No line of sight' : '',
  };
}

export function weaponOf(unit, ability) {
  if (ability && ability.damage) {
    return {
      name: ability.name, range: ability.range, damage: ability.damage,
      hitBonus: ability.hitBonus || 0, pierce: !!ability.pierce,
    };
  }
  return {
    name: unit.weapon, range: unit.weaponRange, damage: unit.weaponDamage,
    hitBonus: 0, pierce: false,
  };
}

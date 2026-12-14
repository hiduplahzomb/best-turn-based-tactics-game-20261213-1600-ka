// Movement: Dijkstra reachability for the blue move overlay (with terrain

import { BOARD_W, BOARD_H, tileAt } from './board-terrain.js';

const key = (x, y) => x + ',' + y;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// Tiles an enemy of `unit` threatens: entering one ends the move there
export function zoneOfControlTiles(units, unit) {
  const zoc = new Set();
  for (const other of units) {
    if (!other.alive || other.side === unit.side) continue;
    for (const [dx, dy] of DIRS) zoc.add(key(other.x + dx, other.y + dy));
  }
  return zoc;
}

// Every tile `unit` can reach with `budget` movement points.
export function reachableTiles(tiles, units, unit, budget, options = {}) {
  const occupied = new Set(
    units.filter((u) => u.alive && u !== unit).map((u) => key(u.x, u.y)),
  );
  const zoc = options.ignoreZoc ? new Set() : zoneOfControlTiles(units, unit);
  const startKey = key(unit.x, unit.y);
  const best = new Map([[startKey, { x: unit.x, y: unit.y, cost: 0, parent: null }]]);
  const frontier = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    const curBest = best.get(key(cur.x, cur.y));
    if (!curBest || cur.cost > curBest.cost) continue;
    // Zone of control: you may stop in a threatened tile, never pass through.
    if (key(cur.x, cur.y) !== startKey && zoc.has(key(cur.x, cur.y))) continue;
    for (const [dx, dy] of DIRS) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= BOARD_W || ny >= BOARD_H) continue;
      const tile = tileAt(tiles, nx, ny);
      if (!tile.passable || occupied.has(key(nx, ny))) continue;
      const climb = Math.max(0, tile.height - tileAt(tiles, cur.x, cur.y).height);
      const cost = cur.cost + tile.moveCost + climb;
      if (cost > budget) continue;
      const existing = best.get(key(nx, ny));
      if (!existing || cost < existing.cost) {
        best.set(key(nx, ny), { x: nx, y: ny, cost, parent: key(cur.x, cur.y) });
        frontier.push({ x: nx, y: ny, cost });
      }
    }
  }
  best.delete(startKey);
  return best;
}

export function pathFromReach(reach, unit, tx, ty) {
  const path = [];
  let node = reach.get(key(tx, ty));
  if (!node) return path;
  while (node) {
    path.unshift({ x: node.x, y: node.y });
    node = node.parent ? reach.get(node.parent) : null;
    if (node && node.x === unit.x && node.y === unit.y) break;
  }
  return path;
}

// A* over terrain costs for a single destination (AI repositioning, knockback
export function astarPath(tiles, units, unit, tx, ty, budget = 99) {
  const occupied = new Set(
    units.filter((u) => u.alive && u !== unit && !(u.x === tx && u.y === ty))
      .map((u) => key(u.x, u.y)),
  );
  const heuristic = (x, y) => Math.abs(x - tx) + Math.abs(y - ty);
  const open = [{ x: unit.x, y: unit.y, g: 0, f: heuristic(unit.x, unit.y), parent: null }];
  const seen = new Map([[key(unit.x, unit.y), open[0]]]);
  while (open.length) {
    open.sort((a, b) => a.f - b.f);
    const cur = open.shift();
    if (cur.x === tx && cur.y === ty) {
      const path = [];
      let node = cur;
      while (node && !(node.x === unit.x && node.y === unit.y)) {
        path.unshift({ x: node.x, y: node.y });
        node = node.parent;
      }
      return path;
    }
    for (const [dx, dy] of DIRS) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= BOARD_W || ny >= BOARD_H) continue;
      const tile = tileAt(tiles, nx, ny);
      if (!tile.passable || occupied.has(key(nx, ny))) continue;
      const g = cur.g + tile.moveCost;
      if (g > budget) continue;
      const existing = seen.get(key(nx, ny));
      if (existing && existing.g <= g) continue;
      const node = { x: nx, y: ny, g, f: g + heuristic(nx, ny), parent: cur };
      seen.set(key(nx, ny), node);
      open.push(node);
    }
  }
  return [];
}

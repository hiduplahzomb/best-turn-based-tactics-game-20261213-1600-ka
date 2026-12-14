// The isometric board: terrain kinds, biome palettes, tile height, cover

export const BOARD_W = 12;
export const BOARD_H = 9;

// moveCost: tiles of movement to enter. cover: hit-chance penalty this tile
export const TERRAIN = {
  floor:   { label: 'Flooded street', moveCost: 1, cover: 0,  passable: true },
  planks:  { label: 'Dock planks',    moveCost: 1, cover: 0,  passable: true },
  water:   { label: 'Shallow water',  moveCost: 2, cover: 0,  passable: true, soaks: true },
  high:    { label: 'High ground',    moveCost: 1, cover: 0,  passable: true },
  terrace: { label: 'Citadel terrace', moveCost: 1, cover: 0, passable: true },
  rubble:  { label: 'Rubble',         moveCost: 1, cover: 15, passable: true },
  ember:   { label: 'Ember bed',      moveCost: 1, cover: 0,  passable: true, burns: true },
  exit:    { label: 'Escape skiff',   moveCost: 1, cover: 0,  passable: true },
  crate:   { label: 'Brass crates',   moveCost: 99, cover: 0, passable: false, coverObject: 25 },
  stall:   { label: 'Market stall',   moveCost: 99, cover: 0, passable: false, coverObject: 25 },
  building:{ label: 'Drowned house',  moveCost: 99, cover: 0, passable: false, coverObject: 25, blocksSight: true },
  beacon:  { label: 'Harbour beacon', moveCost: 99, cover: 0, passable: false, coverObject: 15 },
};

const CHAR_TO_TILE = {
  '.': ['floor', 0], '~': ['water', 0], '=': ['planks', 0], '^': ['high', 1],
  'H': ['terrace', 2], 'C': ['crate', 0], 'S': ['stall', 0], 'R': ['rubble', 0],
  '#': ['building', 0], '*': ['ember', 0], 'B': ['beacon', 0], 'X': ['exit', 0],
};

// Five biome palettes: dawn docks, flooded market, ember foundry, ashen
export const BIOMES = {
  dawnDocks: {
    label: 'Dawn Docks', skyTop: '#2c4a6e', skyBottom: '#e8a56b', sun: '#ffd9a0',
    floor: '#7d7466', floorAlt: '#8a7f6d', planks: '#9a6b3f', water: '#2e7d9c',
    high: '#978a74', terrace: '#a3947c', rubble: '#6e6255', ember: '#7a3a22',
    crate: '#a8742f', stall: '#b8552f', building: '#5d4a3a', side: '#4c4136',
    accent: '#ffc46b', fog: 'rgba(255,205,150,0.10)',
  },
  floodedMarket: {
    label: 'Flooded Market', skyTop: '#3d7ea6', skyBottom: '#cfe8dd', sun: '#fff3c4',
    floor: '#8d8474', floorAlt: '#9a9180', planks: '#a87c4c', water: '#35a3b8',
    high: '#a3977f', terrace: '#b0a28a', rubble: '#7a6f60', ember: '#7a3a22',
    crate: '#b3813a', stall: '#c94f38', building: '#6e5844', side: '#574a3e',
    accent: '#ffd166', fog: 'rgba(220,245,240,0.10)',
  },
  emberFoundry: {
    label: 'Ember Foundry', skyTop: '#3a2430', skyBottom: '#c25e33', sun: '#ffb03c',
    floor: '#6b5a52', floorAlt: '#77645c', planks: '#8a5a36', water: '#4a5a66',
    high: '#7d6a60', terrace: '#8a766a', rubble: '#5d4d45', ember: '#e86a24',
    crate: '#9a6428', stall: '#a84a30', building: '#4c3a34', side: '#3e2f2a',
    accent: '#ff9a3c', fog: 'rgba(255,150,80,0.10)',
  },
  ashenSteps: {
    label: 'Ashen Steps', skyTop: '#4a4e57', skyBottom: '#b8b0a4', sun: '#e8e0d0',
    floor: '#8a857c', floorAlt: '#969087', planks: '#8a6a48', water: '#5d7d8c',
    high: '#9c968c', terrace: '#a8a29a', rubble: '#76716a', ember: '#a85a30',
    crate: '#9a7438', stall: '#a85a40', building: '#5d5850', side: '#4a4640',
    accent: '#e8c97a', fog: 'rgba(230,225,215,0.12)',
  },
  nightCitadel: {
    label: 'Night Citadel', skyTop: '#0d1526', skyBottom: '#2c3e5e', sun: '#dfe9ff',
    floor: '#4c5566', floorAlt: '#576274', planks: '#6e5236', water: '#1e4a66',
    high: '#5f6a7e', terrace: '#6e7a90', rubble: '#454e5e', ember: '#c25e24',
    crate: '#8a6228', stall: '#8c4030', building: '#333e52', side: '#28303f',
    accent: '#ffd166', fog: 'rgba(150,180,255,0.08)',
  },
};

export function buildBoard(mapRows) {
  const tiles = [];
  for (let y = 0; y < BOARD_H; y++) {
    for (let x = 0; x < BOARD_W; x++) {
      const ch = (mapRows[y] || '')[x] || '.';
      const [kind, height] = CHAR_TO_TILE[ch] || ['floor', 0];
      tiles.push({ x, y, kind, height, ...TERRAIN[kind] });
    }
  }
  return tiles;
}

export const tileAt = (tiles, x, y) =>
  (x < 0 || y < 0 || x >= BOARD_W || y >= BOARD_H) ? null : tiles[y * BOARD_W + x];

export const manhattan = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);

// Cover a defender gets against an attacker: standing cover plus a cover
export function coverAgainst(tiles, defender, attacker) {
  const own = tileAt(tiles, defender.x, defender.y);
  let cover = own ? own.cover : 0;
  const dx = Math.sign(attacker.x - defender.x);
  const dy = Math.sign(attacker.y - defender.y);
  for (const [ox, oy] of [[dx, 0], [0, dy]]) {
    if (ox === 0 && oy === 0) continue;
    const t = tileAt(tiles, defender.x + ox, defender.y + oy);
    if (t && t.coverObject) cover = Math.max(cover, t.coverObject + (own ? own.cover : 0));
  }
  return cover;
}

// Bresenham line-of-sight: tall buildings block, unless the shooter stands
export function hasLineOfSight(tiles, from, to) {
  const fromTile = tileAt(tiles, from.x, from.y);
  if (fromTile && fromTile.height >= 2) return true;
  let x = from.x, y = from.y;
  const dx = Math.abs(to.x - from.x), dy = Math.abs(to.y - from.y);
  const sx = from.x < to.x ? 1 : -1, sy = from.y < to.y ? 1 : -1;
  let err = dx - dy, guard = 0;
  while ((x !== to.x || y !== to.y) && guard++ < 40) {
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
    if (x === to.x && y === to.y) break;
    const t = tileAt(tiles, x, y);
    if (t && t.blocksSight) return false;
  }
  return true;
}

export function tilesInRadius(cx, cy, radius) {
  const out = [];
  for (let y = cy - radius; y <= cy + radius; y++) {
    for (let x = cx - radius; x <= cx + radius; x++) {
      if (manhattan(cx, cy, x, y) <= radius && x >= 0 && y >= 0 && x < BOARD_W && y < BOARD_H) {
        out.push({ x, y });
      }
    }
  }
  return out;
}

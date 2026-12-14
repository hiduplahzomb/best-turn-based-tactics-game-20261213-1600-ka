// Isometric battlefield rendering: biome sky and skyline, extruded tiles

import { BOARD_W, BOARD_H, tileAt } from './board-terrain.js';
import { drawUnitFigure, drawUnitOverhead } from './render-units.js';

export const TILE_W = 84;
export const TILE_H = 46;
export const ORIGIN_X = 398;
export const ORIGIN_Y = 132;
const HEIGHT_STEP = 17;

export function project(x, y, height = 0) {
  return {
    x: ORIGIN_X + (x - y) * (TILE_W / 2),
    y: ORIGIN_Y + (x + y) * (TILE_H / 2) - height * HEIGHT_STEP,
  };
}

export function pickTile(state, px, py) {
  let best = null, bestScore = Infinity;
  for (const tile of state.tiles) {
    const c = project(tile.x, tile.y, tile.height);
    const dx = Math.abs(px - c.x) / (TILE_W / 2);
    const dy = Math.abs(py - c.y) / (TILE_H / 2);
    const score = dx + dy;
    if (score < 1.15 && score < bestScore) { best = tile; bestScore = score; }
  }
  return best;
}

function diamond(ctx, cx, cy, w = TILE_W, h = TILE_H) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - h / 2);
  ctx.lineTo(cx + w / 2, cy);
  ctx.lineTo(cx, cy + h / 2);
  ctx.lineTo(cx - w / 2, cy);
  ctx.closePath();
}

function shade(hex, factor) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * factor));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * factor));
  const b = Math.min(255, Math.round((n & 255) * factor));
  return `rgb(${r},${g},${b})`;
}

export function drawBackdrop(ctx, palette, biomeId, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, palette.skyTop);
  grad.addColorStop(0.62, palette.skyBottom);
  grad.addColorStop(1, shade(palette.skyBottom, 0.55));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 720);

  const night = biomeId === 'nightCitadel';
  // Sun or moon with a soft halo.
  const sx = 842, sy = 146;
  const halo = ctx.createRadialGradient(sx, sy, 4, sx, sy, 120);
  halo.addColorStop(0, night ? 'rgba(220,235,255,0.5)' : 'rgba(255,220,160,0.65)');
  halo.addColorStop(1, 'rgba(255,220,160,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sx - 120, sy - 120, 240, 240);
  ctx.beginPath();
  ctx.arc(sx, sy, night ? 25 : 23, 0, Math.PI * 2);
  ctx.fillStyle = palette.sun;
  ctx.fill();
  if (night) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 70; i++) {
      const x = (i * 173) % 1280, y = (i * 97) % 300;
      ctx.globalAlpha = 0.35 + ((i * 31) % 10) / 16;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // Distant drowned skyline and the great lighthouse.
  ctx.fillStyle = 'rgba(16,22,32,0.55)';
  const skyline = [40, 90, 60, 130, 80, 160, 70, 110, 55, 140, 85, 65, 120, 75, 100, 60];
  skyline.forEach((h, i) => {
    const x = i * 84 - 20;
    ctx.fillRect(x, 330 - h, 62, h + 60);
    ctx.beginPath();
    ctx.moveTo(x - 4, 330 - h);
    ctx.lineTo(x + 31, 306 - h);
    ctx.lineTo(x + 66, 330 - h);
    ctx.closePath();
    ctx.fill();
  });
  ctx.fillStyle = 'rgba(255,214,140,0.8)';
  for (let i = 0; i < 46; i++) {
    ctx.globalAlpha = 0.35 + ((i * 17) % 10) / 15;
    ctx.fillRect((i * 271) % 1240 + 14, 238 + ((i * 53) % 110), 4, 6);
  }
  ctx.globalAlpha = 1;
  // Lighthouse on the left point, beam sweeping slowly.
  const lx = 66, ly = 348;
  ctx.fillStyle = 'rgba(20,26,36,0.8)';
  ctx.beginPath();
  ctx.moveTo(lx - 17, ly); ctx.lineTo(lx - 10, ly - 150);
  ctx.lineTo(lx + 10, ly - 150); ctx.lineTo(lx + 17, ly);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,214,140,0.85)';
  ctx.fillRect(lx - 12, ly - 108, 24, 13);
  ctx.fillRect(lx - 14, ly - 58, 28, 13);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(lx - 8, ly - 166, 16, 16);
  const beamAngle = Math.sin(time * 0.35) * 0.5 - 0.15;
  ctx.save();
  ctx.translate(lx, ly - 158);
  ctx.rotate(beamAngle);
  const beam = ctx.createLinearGradient(0, 0, 430, 0);
  beam.addColorStop(0, 'rgba(255,233,168,0.17)');
  beam.addColorStop(1, 'rgba(255,233,168,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(320, -26); ctx.lineTo(320, 30);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  // Harbour water below the board.
  const sea = ctx.createLinearGradient(0, 470, 0, 720);
  sea.addColorStop(0, shade(palette.water, 0.8));
  sea.addColorStop(1, shade(palette.water, 0.4));
  ctx.fillStyle = sea;
  ctx.fillRect(0, 548, 1280, 172);
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const y = 562 + i * 6.2;
    const off = Math.sin(time * 1.4 + i * 1.3) * 14;
    ctx.beginPath();
    ctx.moveTo((i * 197 + off) % 1280, y);
    ctx.lineTo((i * 197 + off) % 1280 + 46, y);
    ctx.stroke();
  }
  ctx.fillStyle = palette.fog;
  ctx.fillRect(0, 300, 1280, 210);
}

function drawTileTop(ctx, state, tile, time) {
  const p = state.palette;
  const c = project(tile.x, tile.y, tile.height);
  const depth = 11 + tile.height * HEIGHT_STEP;
  // Extruded sides give the board its 2.5D height.
  ctx.beginPath();
  ctx.moveTo(c.x - TILE_W / 2, c.y);
  ctx.lineTo(c.x, c.y + TILE_H / 2);
  ctx.lineTo(c.x, c.y + TILE_H / 2 + depth);
  ctx.lineTo(c.x - TILE_W / 2, c.y + depth);
  ctx.closePath();
  ctx.fillStyle = shade(p.side, 0.82);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(c.x + TILE_W / 2, c.y);
  ctx.lineTo(c.x, c.y + TILE_H / 2);
  ctx.lineTo(c.x, c.y + TILE_H / 2 + depth);
  ctx.lineTo(c.x + TILE_W / 2, c.y + depth);
  ctx.closePath();
  ctx.fillStyle = shade(p.side, 0.62);
  ctx.fill();

  const base = p[tile.kind] || p.floor;
  diamond(ctx, c.x, c.y);
  ctx.fillStyle = (tile.x + tile.y) % 2 === 0 ? base : shade(base, 0.93);
  ctx.fill();
  ctx.strokeStyle = 'rgba(12,16,24,0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.save();
  diamond(ctx, c.x, c.y);
  ctx.clip();
  if (tile.kind === 'water') {
    ctx.strokeStyle = 'rgba(220,250,255,0.55)';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      const off = Math.sin(time * 2 + tile.x * 1.7 + tile.y + i * 2) * 5;
      ctx.beginPath();
      ctx.moveTo(c.x - 26 + off, c.y + i * 9);
      ctx.quadraticCurveTo(c.x + off, c.y + i * 9 - 4, c.x + 26 + off, c.y + i * 9);
      ctx.stroke();
    }
  } else if (tile.kind === 'planks') {
    ctx.strokeStyle = 'rgba(70,44,20,0.55)';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(c.x - 38, c.y + i * 9 - 8);
      ctx.lineTo(c.x + 38, c.y + i * 9 + 8);
      ctx.stroke();
    }
  } else if (tile.kind === 'ember') {
    const pulse = 0.65 + Math.sin(time * 3.4 + tile.x * 2.1 + tile.y) * 0.3;
    const g = ctx.createRadialGradient(c.x, c.y, 2, c.x, c.y, 36);
    g.addColorStop(0, `rgba(255,180,70,${0.55 * pulse})`);
    g.addColorStop(0.55, `rgba(232,106,36,${0.5 * pulse})`);
    g.addColorStop(1, 'rgba(120,40,16,0)');
    ctx.fillStyle = g;
    ctx.fillRect(c.x - 40, c.y - 24, 80, 48);
    ctx.fillStyle = '#ffd166';
    for (let i = 0; i < 4; i++) {
      const ex = c.x + ((tile.x * 13 + i * 19) % 44) - 22;
      const ey = c.y + ((tile.y * 7 + i * 11) % 20) - 10;
      ctx.fillRect(ex, ey, 3, 3);
    }
  } else if (tile.kind === 'rubble') {
    ctx.fillStyle = shade(p.rubble, 0.75);
    for (let i = 0; i < 5; i++) {
      const rx = c.x + ((tile.x * 17 + i * 23) % 48) - 24;
      const ry = c.y + ((tile.y * 11 + i * 13) % 22) - 11;
      ctx.beginPath();
      ctx.ellipse(rx, ry, 6, 3.6, i, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (tile.height > 0) {
    ctx.strokeStyle = 'rgba(255,214,140,0.65)';
    ctx.lineWidth = 2;
    diamond(ctx, c.x, c.y, TILE_W - 12, TILE_H - 7);
    ctx.stroke();
  }
  ctx.restore();
  return c;
}

function drawProp(ctx, state, tile, time) {
  const p = state.palette;
  const c = project(tile.x, tile.y, tile.height);
  if (tile.kind === 'crate') {
    for (const [ox, oy, w, h] of [[-16, -26, 30, 26], [6, -20, 24, 20], [-6, -46, 24, 21]]) {
      ctx.fillStyle = p.crate;
      ctx.fillRect(c.x + ox, c.y + oy, w, h);
      ctx.strokeStyle = 'rgba(60,38,14,0.8)';
      ctx.lineWidth = 2;
      ctx.strokeRect(c.x + ox, c.y + oy, w, h);
      ctx.beginPath();
      ctx.moveTo(c.x + ox, c.y + oy);
      ctx.lineTo(c.x + ox + w, c.y + oy + h);
      ctx.moveTo(c.x + ox + w, c.y + oy);
      ctx.lineTo(c.x + ox, c.y + oy + h);
      ctx.stroke();
      ctx.fillStyle = '#ffc46b';
      ctx.fillRect(c.x + ox + w / 2 - 2, c.y + oy + 2, 4, 4);
    }
  } else if (tile.kind === 'stall') {
    ctx.fillStyle = '#6e4f2e';
    ctx.fillRect(c.x - 24, c.y - 22, 48, 22);
    ctx.fillStyle = '#8a6228';
    ctx.fillRect(c.x - 24, c.y - 22, 48, 5);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#e8e3d3' : p.stall;
      ctx.beginPath();
      ctx.moveTo(c.x - 30 + i * 10, c.y - 24);
      ctx.lineTo(c.x - 24 + i * 10, c.y - 42);
      ctx.lineTo(c.x - 14 + i * 10, c.y - 42);
      ctx.lineTo(c.x - 20 + i * 10, c.y - 24);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#ffd166';
    for (let i = 0; i < 4; i++) ctx.beginPath(), ctx.arc(c.x - 15 + i * 10, c.y - 13, 3.4, 0, Math.PI * 2), ctx.fill();
  } else if (tile.kind === 'building') {
    const h = 56 + ((tile.x * 7 + tile.y * 13) % 16);
    ctx.fillStyle = shade(p.building, 0.8);
    ctx.beginPath();
    ctx.moveTo(c.x - 34, c.y + 8); ctx.lineTo(c.x, c.y + 22);
    ctx.lineTo(c.x, c.y + 22 - h); ctx.lineTo(c.x - 34, c.y + 8 - h);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = p.building;
    ctx.beginPath();
    ctx.moveTo(c.x + 34, c.y + 8); ctx.lineTo(c.x, c.y + 22);
    ctx.lineTo(c.x, c.y + 22 - h); ctx.lineTo(c.x + 34, c.y + 8 - h);
    ctx.closePath(); ctx.fill();
    // Flood line and lit windows.
    ctx.fillStyle = 'rgba(53,163,184,0.4)';
    ctx.fillRect(c.x - 33, c.y - 2, 66, 12);
    ctx.fillStyle = '#ffd98a';
    for (let i = 0; i < 4; i++) {
      const wx = c.x - 24 + (i % 2) * 30, wy = c.y - h + 22 + Math.floor(i / 2) * 26;
      ctx.globalAlpha = 0.75 + ((tile.x + i * 3) % 3) * 0.1;
      ctx.fillRect(wx, wy, 9, 12);
    }
    ctx.globalAlpha = 1;
    // Roof.
    ctx.fillStyle = shade(p.building, 0.55);
    ctx.beginPath();
    ctx.moveTo(c.x - 40, c.y + 6 - h); ctx.lineTo(c.x, c.y - 16 - h);
    ctx.lineTo(c.x + 40, c.y + 6 - h); ctx.lineTo(c.x, c.y + 24 - h);
    ctx.closePath(); ctx.fill();
  } else if (tile.kind === 'beacon') {
    const hpFrac = state.beacon ? Math.max(0, state.beacon.hp / state.beacon.maxHp) : 1;
    ctx.fillStyle = '#5d4a3a';
    ctx.beginPath();
    ctx.moveTo(c.x - 15, c.y + 10); ctx.lineTo(c.x - 8, c.y - 62);
    ctx.lineTo(c.x + 8, c.y - 62); ctx.lineTo(c.x + 15, c.y + 10);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b98a2f';
    ctx.fillRect(c.x - 12, c.y - 40, 24, 7);
    ctx.fillRect(c.x - 14, c.y - 16, 28, 7);
    const flicker = hpFrac > 0 ? 0.8 + Math.sin(time * 6) * 0.2 : 0.15;
    const g = ctx.createRadialGradient(c.x, c.y - 74, 2, c.x, c.y - 74, 52);
    g.addColorStop(0, `rgba(255,230,160,${0.9 * flicker})`);
    g.addColorStop(1, 'rgba(255,200,90,0)');
    ctx.fillStyle = g;
    ctx.fillRect(c.x - 52, c.y - 126, 104, 104);
    ctx.fillStyle = '#3a2c1c';
    ctx.fillRect(c.x - 10, c.y - 86, 20, 24);
    ctx.fillStyle = hpFrac > 0 ? '#ffe9a8' : '#4a4038';
    ctx.fillRect(c.x - 6, c.y - 82, 12, 16);
    poly2(ctx, [[c.x - 13, c.y - 86], [c.x, c.y - 100], [c.x + 13, c.y - 86]], '#6e4f1e');
    // Beacon HP pips.
    ctx.fillStyle = 'rgba(10,14,20,0.8)';
    ctx.fillRect(c.x - 26, c.y - 118, 52, 8);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(c.x - 25, c.y - 117, 50 * hpFrac, 6);
  } else if (tile.kind === 'exit') {
    // Escape skiff bobbing at the tile edge.
    const bob = Math.sin(time * 2.2 + tile.y) * 2;
    ctx.fillStyle = '#6e4f2e';
    ctx.beginPath();
    ctx.moveTo(c.x - 30, c.y + 2 + bob); ctx.lineTo(c.x + 30, c.y + 2 + bob);
    ctx.lineTo(c.x + 18, c.y + 15 + bob); ctx.lineTo(c.x - 18, c.y + 15 + bob);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3fa7a0';
    ctx.fillRect(c.x - 30, c.y - 2 + bob, 60, 5);
    ctx.strokeStyle = '#5d4a3a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(c.x, c.y + bob); ctx.lineTo(c.x, c.y - 34 + bob);
    ctx.stroke();
    poly2(ctx, [[c.x, c.y - 34 + bob], [c.x + 20, c.y - 16 + bob], [c.x, c.y - 12 + bob]], '#e8e3d3');
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(c.x - 24, c.y - 8 + bob, 4, 0, Math.PI * 2); ctx.fill();
  }
}

function poly2(ctx, points, fill) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function overlayTile(ctx, tile, fill, stroke, inset = 3) {
  const c = project(tile.x, tile.y, tile.height);
  diamond(ctx, c.x, c.y, TILE_W - inset * 2, TILE_H - inset);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function drawBattlefield(ctx, state, time) {
  drawBackdrop(ctx, state.palette, state.mission.biome, time);

  const sorted = [...state.tiles].sort((a, b) => (a.x + a.y) - (b.x + b.y));
  for (const tile of sorted) drawTileTop(ctx, state, tile, time);

  // Range overlays sit on the tiles, under props and units.
  if (state.moveTiles) {
    for (const node of state.moveTiles.values()) {
      const tile = tileAt(state.tiles, node.x, node.y);
      overlayTile(ctx, tile, 'rgba(56,150,255,0.46)', 'rgba(170,220,255,0.95)');
    }
  }
  if (state.attackTiles) {
    for (const k of state.attackTiles) {
      const [x, y] = k.split(',').map(Number);
      const tile = tileAt(state.tiles, x, y);
      if (tile) overlayTile(ctx, tile, 'rgba(255,64,48,0.07)', 'rgba(255,96,72,0.8)', 7);
    }
  }
  if (state.aoeTiles) {
    for (const t of state.aoeTiles) {
      const tile = tileAt(state.tiles, t.x, t.y);
      if (tile) overlayTile(ctx, tile, 'rgba(255,140,30,0.55)', 'rgba(255,240,200,1)', 1);
    }
  }
  if (state.pathPreview && state.pathPreview.length) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (const step of state.pathPreview) {
      const tile = tileAt(state.tiles, step.x, step.y);
      const c = project(step.x, step.y, tile ? tile.height : 0);
      ctx.beginPath(); ctx.arc(c.x, c.y, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Props and units share one painter sort so tall things occlude correctly.
  const drawables = [];
  for (const tile of state.tiles) {
    if (['crate', 'stall', 'building', 'beacon', 'exit'].includes(tile.kind)) {
      drawables.push({ depth: tile.x + tile.y, kind: 'prop', tile });
    }
  }
  for (const unit of state.units) {
    if (unit.alive && !unit.escaped) {
      drawables.push({ depth: unit.renderX + unit.renderY + 0.4, kind: 'unit', unit });
    }
  }
  drawables.sort((a, b) => a.depth - b.depth);
  const overhead = [];
  for (const d of drawables) {
    if (d.kind === 'prop') { drawProp(ctx, state, d.tile, time); continue; }
    const u = d.unit;
    const tile = tileAt(state.tiles, Math.round(u.renderX), Math.round(u.renderY));
    const c = project(u.renderX, u.renderY, tile ? tile.height : 0);
    if (state.selected === u) {
      const pulse = 1 + Math.sin(time * 5) * 0.06;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y + 3, 27 * pulse, 11 * pulse, 0, 0, Math.PI * 2);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ffd166';
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(c.x, c.y + 3, 21 * pulse, 8.5 * pulse, 0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,209,102,0.5)';
      ctx.stroke();
    }
    if (state.forecastTarget === u) {
      ctx.beginPath();
      ctx.ellipse(c.x, c.y + 3, 25, 10, 0, 0, Math.PI * 2);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ff5c48';
      ctx.stroke();
      // Crosshair ticks.
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2.4;
      for (const [dx, dy] of [[-30, 0], [30, 0], [0, -58], [0, 14]]) {
        ctx.beginPath();
        ctx.moveTo(c.x + dx * 0.8, c.y - 24 + dy * 0.8);
        ctx.lineTo(c.x + dx, c.y - 24 + dy);
        ctx.stroke();
      }
    }
    drawUnitFigure(ctx, u, c.x, c.y + 4, 1.0, time);
    overhead.push([u, c]);
  }
  for (const [u, c] of overhead) drawUnitOverhead(ctx, u, c.x, c.y + 4, 1.0);

  // Grid cursor (keyboard) and hover ring.
  const ring = (tile, color, width) => {
    if (!tile) return;
    const c = project(tile.x, tile.y, tile.height);
    diamond(ctx, c.x, c.y, TILE_W - 2, TILE_H - 1);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  };
  ring(state.hoverTile, 'rgba(255,255,255,0.75)', 2);
  if (state.cursorTile && state.cursorTile !== state.hoverTile) {
    ring(state.cursorTile, '#ffd166', 2.6);
  }

  drawEffects(ctx, state, time);
}

export function drawEffects(ctx, state, time) {
  for (const p of state.projectiles) {
    const t = p.t;
    const x = p.x1 + (p.x2 - p.x1) * t;
    const y = p.y1 + (p.y2 - p.y1) * t - Math.sin(t * Math.PI) * (p.arc || 26);
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - (p.x2 - p.x1) * 0.06, y - (p.y2 - p.y1) * 0.06 + 4);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = '#fff3d6'; ctx.fill();
  }
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of state.floaters) {
    const rise = f.age * 34;
    ctx.globalAlpha = Math.max(0, 1 - f.age / f.life);
    ctx.font = `bold ${f.size || 19}px Arial, sans-serif`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(10,14,20,0.85)';
    ctx.strokeText(f.text, f.x, f.y - rise);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y - rise);
  }
  ctx.globalAlpha = 1;
}

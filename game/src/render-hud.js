// HUD rendering: objective banner, initiative turn-order ribbon, selected

import { HERO_CLASS_COUNT, ABILITY_COUNT, ABILITIES } from './hero-classes.js';
import { ENEMY_KIND_COUNT } from './enemy-roster.js';
import { MISSION_COUNT } from './campaign-missions.js';
import { drawBackdrop } from './render-board.js';

export const COUNTS_LINE =
  `${HERO_CLASS_COUNT} HERO CLASSES · ${ABILITY_COUNT} ABILITIES · ${ENEMY_KIND_COUNT} ENEMY KINDS + BOSS · ${MISSION_COUNT} MISSIONS`;

const PANEL = 'rgba(13,19,28,0.92)';
const PANEL_EDGE = 'rgba(255,196,107,0.55)';
const INK = '#f2ead8';
const DIM = '#b9c4d4';
const GOLD = '#ffc46b';

function panel(ctx, x, y, w, h, radius = 10) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = INK, align = 'left', weight = 'bold', font = 'Arial') {
  ctx.font = `${weight} ${size}px ${font}, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function bar(ctx, x, y, w, h, frac, color) {
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect(x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2); ctx.fill();
  }
}

function button(ctx, state, id, x, y, w, h, label, opts = {}) {
  const hover = state.mouse.x >= x && state.mouse.x <= x + w &&
                state.mouse.y >= y && state.mouse.y <= y + h;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 9);
  ctx.fillStyle = opts.disabled ? 'rgba(70,78,92,0.85)'
    : opts.active ? '#b98a2f'
    : hover ? '#33506e' : '#22344a';
  ctx.fill();
  ctx.strokeStyle = opts.active ? '#ffe9a8' : PANEL_EDGE;
  ctx.lineWidth = opts.active ? 2.4 : 1.4;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2, opts.size || 16,
       opts.disabled ? '#8a94a6' : '#fff6e0', 'center');
  if (!opts.disabled) state.buttons.push({ id, x, y, w, h, data: opts.data });
  return hover;
}

export function drawBattleHud(ctx, state, time) {
  // ---- Top bar: title, objective banner with urgency, round clock.
  ctx.fillStyle = 'rgba(10,15,22,0.94)';
  ctx.fillRect(0, 0, 1280, 58);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, 58, 1280, 2);
  text(ctx, 'TIDEBRASS', 18, 24, 27, '#ffe9a8', 'left', 'bold', 'Georgia');
  text(ctx, state.mission.timeLabel, 18, 47, 13, DIM);
  // Objective banner, centre.
  const obj = state.objectiveLine;
  panel(ctx, 352, 6, 576, 46, 10);
  text(ctx, '⚑ ' + obj.title, 640, 22, 18, '#ffe9a8', 'center');
  text(ctx, obj.detail, 640, 42, 14, obj.urgent ? '#ff9a7a' : DIM, 'center');
  text(ctx, state.mission.name.toUpperCase(), 1262, 20, 15, INK, 'right');
  text(ctx, `ROUND ${state.round} · ${state.phase === 'player' ? 'YOUR TURN' : 'ENEMY TURN'}`,
       1262, 42, 15, state.phase === 'player' ? '#3fd68f' : '#ff9a7a', 'right');

  drawTurnRibbon(ctx, state);
  drawRightPanel(ctx, state);
  drawAbilityBar(ctx, state, time);

  if (state.banner && state.banner.until > time) {
    const a = Math.min(1, (state.banner.until - time) * 2);
    ctx.globalAlpha = a;
    panel(ctx, 340, 250, 600, 84, 14);
    text(ctx, state.banner.title, 640, 282, 38, '#ffe9a8', 'center', 'bold', 'Georgia');
    text(ctx, state.banner.detail || '', 640, 316, 17, DIM, 'center');
    ctx.globalAlpha = 1;
  }
  if (state.screen === 'victory' || state.screen === 'defeat') drawEndPanel(ctx, state);
}

function drawTurnRibbon(ctx, state) {
  panel(ctx, 12, 66, 896, 44, 9);
  text(ctx, 'TURN ORDER', 24, 88, 13, GOLD);
  const order = state.initiativeOrder();
  let x = 118;
  for (const u of order) {
    if (x > 856) break;
    const active = state.phase === 'player' ? (u.side === 'hero' && u.ap > 0) : u === state.actingUnit;
    ctx.beginPath();
    ctx.roundRect(x, 72, 52, 32, 7);
    ctx.fillStyle = !u.alive ? 'rgba(60,60,66,0.7)'
      : u.side === 'hero' ? (active ? '#1e5a50' : '#274b5e')
      : (active ? '#7a2e22' : '#4c2c34');
    ctx.fill();
    ctx.strokeStyle = state.selected === u ? '#ffd166' : 'rgba(255,255,255,0.22)';
    ctx.lineWidth = state.selected === u ? 2.4 : 1.2;
    ctx.stroke();
    const initials = u.name.split(' ').map((w) => w[0]).slice(0, 2).join('');
    text(ctx, u.boss ? '♛' : initials, x + 26, 84, 15, u.alive ? '#fff6e0' : '#8a94a6', 'center');
    bar(ctx, x + 6, 96, 40, 5, u.hp / u.maxHp, u.side === 'hero' ? '#3fd68f' : '#ff5c48');
    x += 57;
  }
}

function statusWords(u) {
  const words = [];
  if (u.status.burning) words.push('BURNING');
  if (u.status.soaked) words.push('SOAKED');
  if (u.status.stunned) words.push('STUNNED');
  if (u.status.marked) words.push('MARKED');
  if (u.status.rooted) words.push('ROOTED');
  if (u.status.overwatch) words.push('OVERWATCH');
  if (u.shield > 0) words.push(`SHIELD ${u.shield}`);
  if (u.panicked) words.push('PANICKED');
  return words;
}

function drawRightPanel(ctx, state) {
  const x = 922, w = 346;
  panel(ctx, x, 66, w, 540, 12);
  const u = state.selected || state.hoverUnit;
  let y = 88;
  if (u) {
    text(ctx, u.name.toUpperCase(), x + 16, y, 20, u.side === 'hero' ? '#ffe9a8' : '#ff9a7a');
    y += 24;
    text(ctx, u.className + (u.role ? ' · ' + u.role : ''), x + 16, y, 13.5, DIM);
    y += 22;
    bar(ctx, x + 16, y - 6, 210, 13, u.hp / u.maxHp, u.side === 'hero' ? '#3fd68f' : '#ff5c48');
    text(ctx, `HP ${u.hp}/${u.maxHp}`, x + 236, y, 15, INK);
    y += 22;
    const apPips = u.side === 'hero' ? '●'.repeat(u.ap) + '○'.repeat(Math.max(0, 2 - u.ap)) : '—';
    text(ctx, `AP ${apPips}   MOVE ${u.move}   ARMOR ${u.armor}`, x + 16, y, 14, INK);
    y += 21;
    bar(ctx, x + 16, y - 5, 130, 10, u.morale / 100, u.morale < 30 ? '#ff5c48' : '#ffd166');
    text(ctx, `MORALE ${Math.round(u.morale)}`, x + 156, y, 14, u.morale < 30 ? '#ff9a7a' : DIM);
    y += 21;
    text(ctx, `⚔ ${u.weapon} · rng ${u.weaponRange} · dmg ${u.weaponDamage[0]}–${u.weaponDamage[1]}`,
         x + 16, y, 14, DIM);
    y += 20;
    const words = statusWords(u);
    text(ctx, words.length ? words.join(' · ') : 'No status effects', x + 16, y, 13.5,
         words.length ? '#ffd166' : DIM);
    y += 16;
  } else {
    text(ctx, 'Select a hero', x + 16, y, 19, '#ffe9a8');
    y += 40;
  }
  ctx.fillStyle = 'rgba(255,196,107,0.4)';
  ctx.fillRect(x + 14, y, w - 28, 1.6);
  y += 14;

  if (state.forecast) y = drawForecast(ctx, state, x, y, w);
  else if (state.aoePreview) y = drawAoePreview(ctx, state, x, y, w);
  else y = drawTacticalNotes(ctx, state, x, y, w);

  // Battle log pinned to the panel foot.
  const logY = 470;
  ctx.fillStyle = 'rgba(255,196,107,0.4)';
  ctx.fillRect(x + 14, logY - 12, w - 28, 1.6);
  text(ctx, 'BATTLE LOG', x + 16, logY, 13, GOLD);
  state.log.slice(-6).forEach((line, i) => {
    text(ctx, line, x + 16, logY + 20 + i * 18, 13.5, i === state.log.slice(-6).length - 1 ? INK : DIM,
         'left', 'normal');
  });
}

function drawForecast(ctx, state, x, y, w) {
  const f = state.forecast;
  text(ctx, 'DAMAGE FORECAST', x + 16, y, 14, GOLD);
  y += 23;
  text(ctx, `${f.attacker.name} → ${f.defender.name}`, x + 16, y, 16, INK);
  y += 22;
  text(ctx, f.weapon.name, x + 16, y, 14, DIM);
  y += 30;
  text(ctx, `${f.hit}%`, x + 16, y, 40, f.hit >= 65 ? '#3fd68f' : f.hit >= 40 ? '#ffd166' : '#ff9a7a');
  text(ctx, 'HIT CHANCE', x + 112, y - 9, 13, DIM);
  text(ctx, `DMG ${f.damage[0]}–${f.damage[1]} · CRIT ${f.crit}%`, x + 112, y + 12, 15, INK);
  y += 34;
  for (const [label, delta] of f.lines.slice(1)) {
    text(ctx, label, x + 16, y, 13.5, DIM, 'left', 'normal');
    text(ctx, (delta > 0 ? '+' : '') + delta, x + w - 20, y, 13.5,
         delta > 0 ? '#3fd68f' : '#ff9a7a', 'right');
    y += 18;
  }
  const tags = [];
  if (f.cover) tags.push(`COVER −${f.cover}`);
  if (f.heightDiff > 0) tags.push('HIGH GROUND');
  if (f.flanking) tags.push('FLANKING');
  if (f.backstab) tags.push('BACKSTAB ×1.5');
  if (f.marked) tags.push('MARKED');
  if (f.soaked) tags.push('SOAKED');
  if (tags.length) { text(ctx, tags.join(' · '), x + 16, y + 2, 13.5, '#ffd166'); y += 20; }
  text(ctx, f.canAttack ? 'Click the target again to strike' : f.reason,
       x + 16, y + 4, 14, f.canAttack ? '#3fd68f' : '#ff9a7a');
  return y + 24;
}

function drawAoePreview(ctx, state, x, y, w) {
  const p = state.aoePreview;
  text(ctx, 'AREA TARGETING', x + 16, y, 14, GOLD);
  y += 24;
  text(ctx, p.ability.name, x + 16, y, 18, '#ffe9a8');
  y += 23;
  text(ctx, p.ability.blurb, x + 16, y, 13.5, DIM, 'left', 'normal');
  y += 24;
  if (p.targets.length === 0) {
    text(ctx, 'No units in the blast. Move the cursor.', x + 16, y, 14, '#ff9a7a');
    y += 20;
  }
  for (const t of p.targets) {
    text(ctx, `${t.side === 'hero' ? '⚠' : '✸'} ${t.name}`, x + 16, y, 15,
         t.side === 'hero' ? '#ff9a7a' : INK);
    text(ctx, `HP ${t.hp}`, x + w - 20, y, 14, DIM, 'right');
    y += 20;
  }
  text(ctx, 'Click to unleash · Esc to cancel', x + 16, y + 4, 14, '#3fd68f');
  return y + 26;
}

function drawTacticalNotes(ctx, state, x, y, w) {
  text(ctx, 'TACTICS', x + 16, y, 14, GOLD);
  y += 23;
  const notes = state.tacticalNotes();
  for (const note of notes) {
    text(ctx, '· ' + note, x + 16, y, 13.5, DIM, 'left', 'normal');
    y += 19;
  }
  return y + 6;
}

function drawAbilityBar(ctx, state, time) {
  panel(ctx, 12, 614, 896, 96, 12);
  const u = state.selected;
  const canAct = state.phase === 'player' && u && u.side === 'hero' && u.alive && !state.animating;
  const actions = state.availableActions();
  let x = 24;
  actions.forEach((action, i) => {
    const w = 168;
    const active = state.armedAction === action.id;
    const disabled = !canAct || action.disabled;
    ctx.beginPath();
    ctx.roundRect(x, 626, w, 72, 9);
    ctx.fillStyle = disabled ? 'rgba(56,64,78,0.9)' : active ? '#8a6228' : '#22344a';
    ctx.fill();
    ctx.strokeStyle = active ? '#ffe9a8' : PANEL_EDGE;
    ctx.lineWidth = active ? 2.6 : 1.4;
    ctx.stroke();
    // Hotkey badge.
    ctx.beginPath(); ctx.arc(x + 16, 642, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#10151d'; ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 1.4; ctx.stroke();
    text(ctx, String(i + 1), x + 16, 643, 14, '#ffe9a8', 'center');
    text(ctx, action.icon, x + w - 18, 642, 19, disabled ? '#8a94a6' : GOLD, 'center');
    text(ctx, action.name, x + 10, 664, 15.5, disabled ? '#8a94a6' : '#fff6e0');
    text(ctx, action.sub, x + 10, 686, 13, disabled ? '#77808f' : DIM, 'left', 'normal');
    if (action.cooldownLeft > 0) {
      // Small pill in the top-right corner (over the icon slot) so the
      // ability name and sub-line stay fully readable during cooldown.
      const pillW = 48, pillH = 22;
      const pillX = x + w - pillW - 6, pillY = 632;
      ctx.beginPath(); ctx.roundRect(pillX, pillY, pillW, pillH, pillH / 2);
      ctx.fillStyle = 'rgba(10,14,20,0.92)'; ctx.fill();
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.3; ctx.stroke();
      text(ctx, `⏳ ${action.cooldownLeft}`, pillX + pillW / 2, pillY + pillH / 2 + 0.5, 14, '#ffd166', 'center');
    }
    if (!disabled) state.buttons.push({ id: 'action', x, y: 626, w, h: 72, data: action.id });
    x += w + 10;
  });
  button(ctx, state, 'undo', 748, 626, 70, 34, '↩ Undo', { size: 14, disabled: !state.canUndo() });
  button(ctx, state, 'map', 748, 664, 70, 34, 'Map', { size: 14 });
  button(ctx, state, 'endTurn', 826, 626, 72, 72, '', { size: 16, disabled: state.phase !== 'player' || state.animating });
  // Fix the two-line end-turn label.
  text(ctx, 'END', 862, 650, 17, '#fff6e0', 'center');
  text(ctx, 'TURN ⏎', 862, 674, 15, '#fff6e0', 'center');
}

function drawEndPanel(ctx, state) {
  ctx.fillStyle = 'rgba(8,12,18,0.62)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 390, 196, 500, 330, 16);
  const win = state.screen === 'victory';
  text(ctx, win ? 'THE BEACON HOLDS' : 'THE TIDE TAKES ALL', 640, 248, 36,
       win ? '#ffe9a8' : '#ff9a7a', 'center', 'bold', 'Georgia');
  if (win) {
    const stars = state.starsEarned;
    text(ctx, '★'.repeat(stars) + '☆'.repeat(3 - stars), 640, 296, 44, '#ffd166', 'center');
  }
  text(ctx, state.endSummary, 640, 340, 16, DIM, 'center', 'normal');
  text(ctx, state.endStats, 640, 368, 15, INK, 'center');
  if (win && state.nextMissionIndex !== null) {
    button(ctx, state, 'nextMission', 470, 398, 340, 48, 'Next Mission →', { size: 18 });
  }
  button(ctx, state, 'retry', 470, 456, 162, 44, 'Retry', { size: 16 });
  button(ctx, state, 'campaignMap', 648, 456, 162, 44, 'Campaign Map', { size: 16 });
}

// ------------------------------------------------------------ campaign map
export function drawCampaignMap(ctx, state, time) {
  drawBackdrop(ctx, state.palette, 'nightCitadel', time);
  ctx.fillStyle = 'rgba(8,12,18,0.45)';
  ctx.fillRect(0, 0, 1280, 720);
  text(ctx, 'TIDEBRASS', 640, 62, 54, '#ffe9a8', 'center', 'bold', 'Georgia');
  text(ctx, 'Turn-based tactics of the flooded brass port — hold the beacon, drown the rust.',
       640, 102, 17, '#dfe9f5', 'center', 'normal');
  text(ctx, COUNTS_LINE, 640, 128, 14, GOLD, 'center');

  // Winding mission path across the drowned city.
  const nodes = state.mapNodes();
  ctx.strokeStyle = 'rgba(255,209,102,0.75)';
  ctx.lineWidth = 3.4;
  ctx.setLineDash([9, 8]);
  ctx.beginPath();
  nodes.forEach((n, i) => (i === 0 ? ctx.moveTo(n.x, n.y) : ctx.lineTo(n.x, n.y)));
  ctx.stroke();
  ctx.setLineDash([]);
  nodes.forEach((n, i) => {
    const unlocked = i <= state.progress.unlocked;
    const chosen = state.mapChoice === i;
    const pulse = chosen ? 1 + Math.sin(time * 4) * 0.07 : 1;
    ctx.beginPath();
    ctx.arc(n.x, n.y, 34 * pulse, 0, Math.PI * 2);
    ctx.fillStyle = unlocked ? (chosen ? '#b98a2f' : '#274b5e') : 'rgba(50,56,68,0.9)';
    ctx.fill();
    ctx.strokeStyle = chosen ? '#ffe9a8' : PANEL_EDGE;
    ctx.lineWidth = chosen ? 3.4 : 2;
    ctx.stroke();
    text(ctx, unlocked ? String(i + 1) : '🔒', n.x, n.y - 4, 26, '#fff6e0', 'center');
    const stars = state.progress.stars[i] || 0;
    if (stars) text(ctx, '★'.repeat(stars), n.x, n.y + 17, 15, '#ffd166', 'center');
    text(ctx, n.short, n.x, n.y + 54, 15, unlocked ? INK : DIM, 'center');
    if (unlocked) state.buttons.push({ id: 'missionNode', x: n.x - 38, y: n.y - 38, w: 76, h: 76, data: i });
  });

  // Mission briefing card.
  const m = state.mapMission();
  panel(ctx, 120, 492, 640, 196, 14);
  text(ctx, m.name.toUpperCase(), 144, 522, 22, '#ffe9a8');
  text(ctx, `${m.timeLabel} · ${m.objectiveText}`, 144, 550, 15, GOLD);
  wrapText(ctx, m.intro, 144, 580, 592, 16, DIM);
  button(ctx, state, 'deploy', 144, 626, 220, 48, '⚑  DEPLOY', { size: 19 });
  text(ctx, 'Click a node, then deploy. Progress saves automatically.',
       384, 650, 14, DIM, 'left', 'normal');

  // Skirmish / daily / how-to card.
  panel(ctx, 788, 492, 372, 196, 14);
  text(ctx, 'PATROLS', 812, 522, 19, '#ffe9a8');
  text(ctx, `Skirmish seed: ${state.skirmishSeed}`, 812, 550, 15, DIM);
  button(ctx, state, 'skirmish', 812, 568, 160, 42, 'Skirmish', { size: 16 });
  button(ctx, state, 'daily', 984, 568, 152, 42, 'Daily Seed', { size: 16 });
  button(ctx, state, 'newSeed', 812, 620, 160, 40, '↻ New Seed', { size: 15 });
  text(ctx, `Today: ${state.dailyLabel}`, 984, 640, 14, DIM, 'left', 'normal');

  panel(ctx, 120, 150, 1040, 40, 10);
  text(ctx, 'HOW TO PLAY · Click hero → blue tiles move → red tiles attack (forecast first) · Keys 1–4 abilities · Enter end turn · U undo · Tab next hero · WASD cursor',
       640, 171, 14.5, INK, 'center', 'normal');
}

function wrapText(ctx, str, x, y, maxWidth, size, color) {
  ctx.font = `normal ${size}px Arial, sans-serif`;
  const words = str.split(' ');
  let line = '', ly = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxWidth && line) {
      text(ctx, line.trim(), x, ly, size, color, 'left', 'normal');
      line = ''; ly += size + 6;
    }
    line += word + ' ';
  }
  if (line) text(ctx, line.trim(), x, ly, size, color, 'left', 'normal');
}

export { ABILITIES };


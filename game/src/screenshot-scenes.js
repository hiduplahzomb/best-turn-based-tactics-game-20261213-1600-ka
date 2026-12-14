// Deterministic screenshot scenes (?shot=1..4): real mid/late-battle states

import { MISSIONS } from './campaign-missions.js';
import { forecastAttack, weaponOf } from './combat-forecast.js';
import { tilesInRadius } from './board-terrain.js';

function hero(game, classId) {
  return game.units.find((u) => u.classId === classId);
}

function enemy(game, kindId, nth = 0) {
  return game.units.filter((u) => u.kindId === kindId)[nth];
}

function place(unit, x, y, opts = {}) {
  unit.x = x; unit.y = y;
  unit.renderX = x; unit.renderY = y;
  if (opts.hp !== undefined) unit.hp = opts.hp;
  if (opts.ap !== undefined) unit.ap = opts.ap;
  if (opts.shield !== undefined) unit.shield = opts.shield;
  if (opts.morale !== undefined) unit.morale = opts.morale;
  if (opts.status) unit.status = { ...opts.status };
  if (opts.cooldowns) unit.cooldowns = { ...opts.cooldowns };
  if (opts.facing) unit.facing = { x: opts.facing, y: 0 };
  return unit;
}

function stageCommon(game, round, logLines) {
  game.round = round;
  game.banner = null;
  game.log = [...logLines];
  game.updateObjectiveLine();
}

export function setupShot(game, shot) {
  if (shot === 1) return shotDawnDocks(game);
  if (shot === 2) return shotFloodedMarket(game);
  if (shot === 3) return shotEmberFoundry(game);
  return shotNightCitadel(game);
}

// Shot 1 (cover): dawn docks, harpooner on high ground, blue move range,
function shotDawnDocks(game) {
  game.startMission(MISSIONS[0], 0, 'shot-1');
  place(hero(game, 'warden'), 5, 4, { hp: 27, ap: 1, shield: 8, morale: 84 });
  const harpooner = place(hero(game, 'harpooner'), 8, 3,
    { hp: 21, ap: 2, morale: 78, cooldowns: { snareNet: 2 } });
  place(hero(game, 'brasswright'), 4, 5, { hp: 24, ap: 2, cooldowns: { emberMortar: 2 } });
  place(hero(game, 'tidecaller'), 5, 2, { hp: 19, ap: 1, status: { soaked: 1 } });
  place(hero(game, 'shadeRunner'), 6, 5, { hp: 23, ap: 2, status: { overwatch: 1 } });
  place(hero(game, 'waveCleric'), 4, 4, { hp: 25, ap: 0 });
  const husk = place(enemy(game, 'rustHusk', 0), 9, 4, { hp: 11, facing: -1 });
  place(enemy(game, 'rustHusk', 1), 10, 4, { hp: 16, facing: -1 });
  place(enemy(game, 'rustHusk', 2), 7, 6, { hp: 9, facing: -1, status: { burning: 1 } });
  place(enemy(game, 'ashSkitter'), 8, 5, { hp: 8, facing: -1, status: { marked: 2 } });
  place(enemy(game, 'emberCultist'), 10, 3, { hp: 15, facing: -1 });
  place(enemy(game, 'drownedMarksman'), 9, 3, { hp: 13, facing: -1 });
  place(enemy(game, 'saltRevenant'), 9, 6, { hp: 17, facing: -1, status: { soaked: 2 } });
  stageCommon(game, 3, [
    'Mara Vane swears the Bulwark Oath — 4 shielded.',
    'Nix Hallow takes overwatch on the planks.',
    'Ivo Kett climbs to the high crates.',
    'Sable Marr is soaked to the bone.',
    'Forecast: cover and high ground counted.',
  ]);
  game.selectUnit(harpooner, true);
  game.armedAction = 'attack';
  game.refreshOverlays();
  game.forecast = forecastAttack(game, harpooner, husk, weaponOf(harpooner));
  game.forecastTarget = husk;
  game.confirmTarget = husk;
  game.hoverTile = game.tiles[husk.y * 12 + husk.x];
  game.burst(hero(game, 'warden'), '#ffd166', 10, 55);
  game.floater(enemy(game, 'ashSkitter'), 'MARKED', '#ff9a7a', 16);
  game.floaters[game.floaters.length - 1].x -= 58;
  game.updateObjectiveLine();
}

// Shot 2: flooded market at midday, Maelstrom being aimed — orange blast
function shotFloodedMarket(game) {
  game.startMission(MISSIONS[1], 1, 'shot-2');
  game.beacon.hp = 27;
  place(hero(game, 'warden'), 7, 4, { hp: 24, ap: 1, shield: 6, status: { soaked: 1 } });
  place(hero(game, 'harpooner'), 8, 2, { hp: 20, ap: 2 });
  place(hero(game, 'brasswright'), 4, 6, { hp: 22, ap: 0, status: { soaked: 2 } });
  const tidecaller = place(hero(game, 'tidecaller'), 6, 5,
    { hp: 22, ap: 2, cooldowns: { riptideSurge: 1 } });
  place(hero(game, 'shadeRunner'), 7, 3, { hp: 18, ap: 2, status: { marked: 1 } });
  place(hero(game, 'waveCleric'), 2, 4, { hp: 25, ap: 1 });
  const huskA = place(enemy(game, 'rustHusk', 0), 9, 4, { hp: 14, facing: -1 });
  const huskB = place(enemy(game, 'rustHusk', 1), 9, 3, { hp: 16, facing: -1 });
  const skitter = place(enemy(game, 'ashSkitter', 0), 10, 4, { hp: 11, facing: -1 });
  place(enemy(game, 'ashSkitter', 1), 8, 6, { hp: 7, facing: -1, status: { burning: 1 } });
  place(enemy(game, 'chainWraith'), 8, 5, { hp: 15, facing: -1 });
  place(enemy(game, 'emberCultist'), 10, 3, { hp: 12, facing: -1 });
  place(enemy(game, 'drownedMarksman'), 10, 6, { hp: 15, facing: -1 });
  stageCommon(game, 3, [
    'Raiders batter the beacon for 6!',
    'Petra Cog wades the flooded channel.',
    'Odile Fen mends Mara Vane for 10.',
    'The market stalls give hard cover.',
    'Sable Marr gathers the Maelstrom…',
  ]);
  game.selectUnit(tidecaller, true);
  game.armedAction = 'maelstrom';
  game.refreshOverlays();
  const center = { x: 9, y: 4 };
  game.aoeTiles = tilesInRadius(center.x, center.y, 1);
  game.aoePreview = {
    ability: { name: 'Maelstrom', blurb: 'A drowning vortex: area damage, soaks all hit. 2 AP.' },
    targets: [huskA, huskB, skitter],
    center,
  };
  game.hoverTile = game.tiles[center.y * 12 + center.x];
  game.burst(tidecaller, '#9fd8ff', 16, 70);
  game.floater(hero(game, 'warden'), 'SOAKED', '#9fd8ff', 15);
  game.updateObjectiveLine();
}

// Shot 3: ember foundry at dusk, enemy turn — overwatch set, burn and soak
function shotEmberFoundry(game) {
  game.startMission(MISSIONS[2], 2, 'shot-3');
  place(hero(game, 'warden'), 6, 5, { hp: 22, ap: 0, shield: 5, status: { burning: 1 } });
  const harpooner = place(hero(game, 'harpooner'), 6, 2,
    { hp: 18, ap: 0, status: { overwatch: 1 }, cooldowns: { piercingHarpoon: 1 } });
  place(hero(game, 'brasswright'), 5, 6, { hp: 20, ap: 0, status: { soaked: 1 } });
  place(hero(game, 'tidecaller'), 6, 3, { hp: 16, ap: 0, morale: 58 });
  place(hero(game, 'shadeRunner'), 6, 7, { hp: 21, ap: 0, status: { overwatch: 1 } });
  place(hero(game, 'waveCleric'), 3, 4, { hp: 23, ap: 0 });
  const brute = place(enemy(game, 'cinderBrute'), 7, 5, { hp: 29, facing: -1, status: { burning: 2 } });
  place(enemy(game, 'emberCultist', 0), 9, 2, { hp: 12, facing: -1 });
  place(enemy(game, 'emberCultist', 1), 10, 7, { hp: 15, facing: -1 });
  place(enemy(game, 'rustHusk', 0), 7, 6, { hp: 10, facing: -1, status: { soaked: 2 } });
  place(enemy(game, 'rustHusk', 1), 7, 1, { hp: 13, facing: -1 });
  place(enemy(game, 'hullbreaker'), 9, 5, { hp: 24, facing: -1 });
  place(enemy(game, 'ashSkitter'), 7, 3, { hp: 9, facing: -1, status: { marked: 2 } });
  const captives = game.units.filter((u) => u.captive);
  place(captives[0], 10, 4, { facing: -1 });
  place(captives[1], 11, 6, { facing: -1 });
  stageCommon(game, 4, [
    '— Enemy turn —',
    'Cinder Brute burns for 3.',
    'Ivo Kett and Nix Hallow hold overwatch.',
    'Ember Cultist sets Mara Vane burning!',
    'Captives wait beyond the slag channel.',
  ]);
  game.selectUnit(harpooner, true);
  game.phase = 'enemy';
  game.actingUnit = brute;
  game.moveTiles = null;
  game.attackTiles = null;
  const from = game.screenPointOf(harpooner);
  const to = game.screenPointOf(brute);
  game.projectiles.push({
    x1: from.x, y1: from.y, x2: to.x, y2: to.y, t: 0.55, dur: 1, arc: 30, color: '#ffe9a8',
  });
  game.burst(brute, '#ff9a3c', 18, 110);
  game.floater(hero(game, 'warden'), 'BURN −3', '#ff9a3c', 17);
  game.floater(brute, 'OVERWATCH!', '#ffe9a8', 17);
  game.floaters[game.floaters.length - 1].x += 86;
  game.updateObjectiveLine();
}

// Shot 4: night citadel finale — Vesper on her terrace, marked and burning,
function shotNightCitadel(game) {
  game.startMission(MISSIONS[4], 4, 'shot-4');
  place(hero(game, 'warden'), 6, 6, { hp: 26, ap: 1, shield: 8 });
  place(hero(game, 'harpooner'), 4, 7, { hp: 19, ap: 2 });
  place(hero(game, 'brasswright'), 5, 6, { hp: 21, ap: 0, cooldowns: { emberMortar: 2 } });
  const tidecaller = place(hero(game, 'tidecaller'), 5, 4,
    { hp: 18, ap: 2, cooldowns: { maelstrom: 2 } });
  place(hero(game, 'shadeRunner'), 7, 5, { hp: 20, ap: 2, status: { overwatch: 1 } });
  place(hero(game, 'waveCleric'), 4, 5, { hp: 24, ap: 1 });
  const boss = place(game.bossUnit, 8, 3,
    { hp: 57, facing: -1, status: { marked: 2, burning: 1 } });
  place(enemy(game, 'saltRevenant'), 10, 4, { hp: 16, facing: -1, status: { soaked: 1 } });
  place(enemy(game, 'chainWraith'), 9, 5, { hp: 12, facing: -1, status: { stunned: 1 } });
  place(enemy(game, 'drownedMarksman'), 7, 2, { hp: 15, facing: -1 });
  place(enemy(game, 'hullbreaker'), 8, 6, { hp: 22, facing: -1 });
  place(enemy(game, 'emberCultist'), 10, 6, { hp: 11, facing: -1 });
  place(enemy(game, 'ashSkitter'), 6, 7, { hp: 8, facing: -1, status: { marked: 1 } });
  stageCommon(game, 6, [
    'Nix Hallow marks Vesper for the deep.',
    'Ember Mortar sets the Rust Saint burning!',
    'Chain Wraith is stunned by Lantern Slam.',
    'Her bell tolls this round — spread out!',
    'Sable Marr lines up the Saltwater Lash.',
  ]);
  game.selectUnit(tidecaller, true);
  game.armedAction = 'attack';
  game.refreshOverlays();
  game.forecast = forecastAttack(game, tidecaller, boss, weaponOf(tidecaller));
  game.forecastTarget = boss;
  game.confirmTarget = boss;
  game.hoverTile = game.tiles[boss.y * 12 + boss.x];
  game.burst(boss, '#ffb03c', 20, 120);
  game.floater(boss, 'MARKED', '#ff9a7a', 17);
  game.floaters[game.floaters.length - 1].x += 64;
  game.updateObjectiveLine();
}

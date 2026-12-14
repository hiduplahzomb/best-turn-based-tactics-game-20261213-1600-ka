// TIDEBRASS game engine: mission state, action points, movement, attacks,

import { HERO_CLASSES, ABILITIES, PARTY_ORDER } from './hero-classes.js';
import { ENEMY_KINDS, BOSS } from './enemy-roster.js';
import { MISSIONS, makeSkirmishMission } from './campaign-missions.js';
import { BIOMES, buildBoard, tileAt, manhattan, hasLineOfSight, tilesInRadius } from './board-terrain.js';
import { reachableTiles, pathFromReach } from './pathfinding.js';
import { forecastAttack, weaponOf } from './combat-forecast.js';
import { planEnemyActivation, planPanicFlight } from './enemy-ai.js';
import { makeRng, dailySeedLabel } from './seeded-random.js';
import { project } from './render-board.js';
import { sfx } from './procedural-audio.js';

let nextUnitId = 1;

function makeUnit(side, def, x, y, extra = {}) {
  return {
    id: nextUnitId++, side, x, y, renderX: x, renderY: y,
    name: def.heroName || def.name, className: def.className || def.name,
    role: def.role || def.trait || '', silhouette: def.silhouette,
    coat: def.coat, trim: def.trim, skin: def.skin || '#c98d64',
    hp: def.hp, maxHp: def.hp, move: def.move, initiative: def.initiative,
    aim: def.aim, armor: def.armor, morale: def.morale,
    weapon: def.weapon, weaponRange: def.weaponRange, weaponDamage: def.weaponDamage,
    abilities: def.abilities || [], cooldowns: {}, value: def.value || 14,
    ap: 2, shield: 0, status: {}, alive: true, escaped: false,
    facing: { x: side === 'hero' ? 1 : -1, y: 0 },
    animating: false, animPhase: (nextUnitId * 1.37) % 6.28, flash: 0,
    backstabReady: false, panicked: false, pathQueue: [], onArrive: null,
    ...extra,
  };
}

export class TidebrassGame {
  constructor() {
    this.screen = 'map';
    this.buttons = [];
    this.mouse = { x: -99, y: -99 };
    this.progress = this.loadProgress();
    this.mapChoice = Math.min(this.progress.unlocked, MISSIONS.length - 1);
    this.skirmishSeed = 'brass-' + Math.floor(1000 + Math.random() * 9000);
    this.dailyLabel = dailySeedLabel();
    this.palette = BIOMES.nightCitadel;
    this.units = [];
    this.tiles = [];
    this.log = [];
    this.particles = [];
    this.floaters = [];
    this.projectiles = [];
    this.timers = [];
    this.phase = 'player';
    this.round = 1;
    this.selected = null;
    this.forecast = null;
    this.aoePreview = null;
    this.banner = null;
    this.shotMode = false;
    this.mission = MISSIONS[0];
    this.objectiveLine = { title: '', detail: '', urgent: false };
  }

  // ---------------------------------------------------------- persistence
  loadProgress() {
    try {
      const raw = window.localStorage.getItem('tidebrass-progress');
      if (raw) {
        const parsed = JSON.parse(raw);
        return { unlocked: parsed.unlocked || 0, stars: parsed.stars || [] };
      }
    } catch (err) { /* storage unavailable: play session-only */ }
    return { unlocked: 0, stars: [] };
  }

  saveProgress() {
    try {
      window.localStorage.setItem('tidebrass-progress', JSON.stringify(this.progress));
    } catch (err) { /* ignore */ }
  }

  // ---------------------------------------------------------- mission setup
  startMission(mission, missionIndex = null, seedLabel = null) {
    this.mission = mission;
    this.missionIndex = missionIndex;
    this.seedLabel = seedLabel || mission.id;
    this.rng = makeRng(this.seedLabel + ':' + mission.id);
    this.tiles = buildBoard(mission.map);
    this.palette = BIOMES[mission.biome];
    this.units = [];
    this.log = [];
    this.particles = [];
    this.floaters = [];
    this.projectiles = [];
    this.timers = [];
    this.round = 1;
    this.phase = 'player';
    this.screen = 'battle';
    this.forecast = null;
    this.forecastTarget = null;
    this.confirmTarget = null;
    this.aoePreview = null;
    this.aoeTiles = null;
    this.undoSnapshot = null;
    this.kills = 0;
    this.heroesDown = 0;
    this.escapedCount = 0;
    this.freedCount = 0;
    this.actingUnit = null;
    this.banner = null;

    for (const [classId, x, y] of mission.heroes) {
      const def = HERO_CLASSES[classId];
      this.units.push(makeUnit('hero', def, x, y, { classId }));
    }
    for (const [kindId, x, y] of mission.enemies) this.spawnEnemy(kindId, x, y);
    if (mission.boss) {
      const [x, y] = mission.boss;
      this.bossUnit = makeUnit('enemy', BOSS, x, y, { kindId: 'vesper', boss: true });
      this.units.push(this.bossUnit);
    } else this.bossUnit = null;
    for (const [x, y] of mission.captives || []) {
      this.units.push(makeUnit('hero', {
        name: 'Foundry Hand', className: 'Captive', silhouette: 'captive',
        hp: 14, move: 5, initiative: 6, aim: 4, armor: 0, morale: 50,
        weapon: 'Wrench', weaponRange: 1, weaponDamage: [2, 4],
        coat: '#7a6a55', trim: '#c9b896', skin: '#c98d64', value: 16,
      }, x, y, { captive: true, freed: false, ap: 0 }));
    }
    const beaconTile = this.tiles.find((t) => t.kind === 'beacon');
    this.beacon = beaconTile
      ? { x: beaconTile.x, y: beaconTile.y, hp: mission.beaconHp || 34, maxHp: mission.beaconHp || 34 }
      : null;
    this.objectivePoint = this.beacon;
    this.selected = this.units.find((u) => u.side === 'hero' && !u.captive);
    this.cursorTile = tileAt(this.tiles, this.selected.x, this.selected.y);
    this.hoverTile = null;
    this.armedAction = 'attack';
    this.addLog(mission.intro);
    this.addLog('Blue tiles move. Red tiles are weapon range.');
    this.refreshOverlays();
    this.updateObjectiveLine();
    this.showBanner(mission.name.split('·')[1]?.trim() || mission.name, mission.objectiveText, 2.6);
  }

  spawnEnemy(kindId, x, y) {
    const def = ENEMY_KINDS[kindId];
    const unit = makeUnit('enemy', def, x, y, { kindId });
    this.units.push(unit);
    return unit;
  }

  mapNodes() {
    const spots = [[170, 300], [380, 238], [590, 318], [800, 238], [1010, 310]];
    const shorts = ['Dawn Docks', 'Flooded Market', 'Ember Foundry', 'Ashen Steps', 'Night Citadel'];
    return spots.map(([x, y], i) => ({ x, y, short: shorts[i] }));
  }

  mapMission() { return MISSIONS[this.mapChoice]; }

  initiativeOrder() {
    return [...this.units]
      .filter((u) => !u.escaped)
      .sort((a, b) => b.initiative - a.initiative || a.id - b.id);
  }

  // ---------------------------------------------------------- objectives
  updateObjectiveLine() {
    const m = this.mission;
    const enemiesLeft = this.units.filter((u) => u.side === 'enemy' && u.alive).length;
    let detail = '';
    let urgent = false;
    if (m.objective === 'eliminate') detail = `${enemiesLeft} raiders remain · Round ${this.round}`;
    else if (m.objective === 'hold') {
      const left = Math.max(0, m.holdRounds - this.round + 1);
      detail = `Beacon HP ${this.beacon.hp}/${this.beacon.maxHp} · Hold ${left} more round${left === 1 ? '' : 's'}`;
      urgent = this.beacon.hp <= 12 || left <= 1;
    } else if (m.objective === 'rescue') {
      detail = `Freed ${this.freedCount}/2 · Escaped ${this.escapedCount}/2 · Reach the west skiff`;
      urgent = this.units.some((u) => u.captive && u.alive && u.hp <= 6);
    } else if (m.objective === 'survive') {
      const left = Math.max(0, m.holdRounds - this.round + 1);
      detail = `Survive ${left} more round${left === 1 ? '' : 's'} · ${enemiesLeft} ash-born on the steps`;
      urgent = left <= 1;
    } else if (m.objective === 'boss') {
      const b = this.bossUnit;
      detail = b && b.alive ? `VESPER HP ${b.hp}/${b.maxHp} · Her bell tolls every 3rd round` : 'The bell is silent';
      urgent = b && b.alive && b.hp <= 30;
    }
    this.objectiveLine = { title: m.objectiveText, detail, urgent };
  }

  tacticalNotes() {
    const notes = [
      'Cover −25 hit · high ground +10 hit, +1 dmg',
      'Flank +15 · backstab ×1.5 dmg · mark +12 hit',
      'Shallow water slows + soaks · embers burn',
      'Entering enemy zone of control ends movement',
      'Overwatch fires on moving enemies',
      'Morale collapse makes units panic and flee',
    ];
    if (this.mission.objective === 'rescue') notes.unshift('End a hero beside a captive to free them');
    if (this.mission.objective === 'hold') notes.unshift('Raiders will attack the beacon itself');
    return notes.slice(0, 6);
  }

  checkObjectives() {
    if (this.screen !== 'battle') return;
    const heroesAlive = this.units.some((u) => u.side === 'hero' && !u.captive && u.alive);
    const enemiesAlive = this.units.some((u) => u.side === 'enemy' && u.alive);
    const m = this.mission;
    if (!heroesAlive) return this.endBattle(false, 'Every lantern of the Watch has gone out.');
    if (m.objective === 'eliminate' && !enemiesAlive) {
      return this.endBattle(true, 'The docks are quiet. Gulls return to the brass roofs.');
    }
    if (m.objective === 'hold' && this.beacon.hp <= 0) {
      return this.endBattle(false, 'The beacon falls dark and the skiffs turn away.');
    }
    if (m.objective === 'rescue') {
      if (this.units.some((u) => u.captive && !u.alive)) {
        return this.endBattle(false, 'A captive was lost to the foundry. The Watch does not forget.');
      }
      if (this.escapedCount >= 2) {
        return this.endBattle(true, 'Both foundry hands are safe aboard the skiff.');
      }
    }
    if (m.objective === 'boss' && this.bossUnit && !this.bossUnit.alive) {
      return this.endBattle(true, 'Vesper sinks beneath the citadel, bell and all.');
    }
    this.updateObjectiveLine();
  }

  endBattle(won, summary) {
    this.screen = won ? 'victory' : 'defeat';
    this.endSummary = summary;
    const heroes = this.units.filter((u) => u.side === 'hero' && !u.captive);
    const hpFrac = heroes.reduce((s, u) => s + Math.max(0, u.hp), 0) /
                   heroes.reduce((s, u) => s + u.maxHp, 0);
    this.starsEarned = won
      ? 1 + (this.heroesDown === 0 ? 1 : 0) + (hpFrac > 0.55 ? 1 : 0)
      : 0;
    this.endStats = `Rounds ${this.round} · Raiders felled ${this.kills} · Heroes down ${this.heroesDown}`;
    this.nextMissionIndex = (won && this.missionIndex !== null && this.missionIndex < MISSIONS.length - 1)
      ? this.missionIndex + 1 : null;
    if (won && this.missionIndex !== null) {
      const i = this.missionIndex;
      this.progress.stars[i] = Math.max(this.progress.stars[i] || 0, this.starsEarned);
      this.progress.unlocked = Math.max(this.progress.unlocked, Math.min(MISSIONS.length - 1, i + 1));
      this.saveProgress();
    }
    if (won) sfx.victory(); else sfx.defeat();
  }

  // ---------------------------------------------------------- overlays
  availableActions() {
    const u = this.selected;
    if (!u || u.side !== 'hero') {
      return [{ id: 'attack', name: 'Attack', icon: '⚔', sub: 'Select a hero', disabled: true, cooldownLeft: 0 }];
    }
    if (u.captive) {
      return [
        { id: 'sprint', name: 'Sprint', icon: '»', sub: '1 AP · +3 move', disabled: u.ap < 1 || !u.freed, cooldownLeft: 0 },
        { id: 'wait', name: 'Wait', icon: '◷', sub: 'Hold position', disabled: false, cooldownLeft: 0 },
      ];
    }
    const actions = [{
      id: 'attack', name: 'Attack', icon: '⚔',
      sub: `1 AP · rng ${u.weaponRange} · ${u.weaponDamage[0]}–${u.weaponDamage[1]} dmg`,
      disabled: u.ap < 1, cooldownLeft: 0,
    }];
    for (const abilityId of u.abilities) {
      const a = ABILITIES[abilityId];
      const cd = u.cooldowns[abilityId] || 0;
      actions.push({
        id: abilityId, name: a.name, icon: a.icon,
        sub: `${a.ap} AP · CD ${a.cooldown} · ${a.kind === 'aoe' ? 'area' : 'rng ' + a.range}`,
        disabled: u.ap < a.ap || cd > 0, cooldownLeft: cd,
      });
    }
    actions.push({
      id: 'overwatch', name: 'Overwatch', icon: '◉', sub: '1 AP · fire on movers',
      disabled: u.ap < 1 || !!u.status.overwatch, cooldownLeft: 0,
    });
    return actions;
  }

  armedAbility() {
    return ABILITIES[this.armedAction] || null;
  }

  moveBudget(u) {
    let budget = u.move;
    if (u.status.soaked) budget -= 2;
    if (u.status.rooted) budget = 0;
    if (u.sprintBonus) budget += u.sprintBonus;
    return Math.max(0, budget);
  }

  refreshOverlays() {
    this.moveTiles = null;
    this.attackTiles = null;
    this.pathPreview = null;
    const u = this.selected;
    if (this.screen !== 'battle' || this.phase !== 'player' || !u || u.side !== 'hero' || !u.alive) return;
    const ability = this.armedAbility();
    if (ability && ability.kind === 'dash') {
      if (u.ap >= ability.ap) {
        this.moveTiles = reachableTiles(this.tiles, this.units, u, ability.dashTiles, { ignoreZoc: true });
      }
      return;
    }
    if (u.ap >= 1 && (!u.captive || u.freed)) {
      const budget = this.moveBudget(u);
      if (budget > 0) this.moveTiles = reachableTiles(this.tiles, this.units, u, budget);
    }
    const range = ability ? ability.range : u.weaponRange;
    const offensive = !ability || ['attack', 'aoe', 'markOnly'].includes(ability.kind);
    if (offensive && range > 0 && u.ap >= (ability ? ability.ap : 1)) {
      this.attackTiles = new Set();
      for (const tile of this.tiles) {
        const d = manhattan(u.x, u.y, tile.x, tile.y);
        if (d >= 1 && d <= range && (range <= 1 || hasLineOfSight(this.tiles, u, tile))) {
          this.attackTiles.add(tile.x + ',' + tile.y);
        }
      }
    }
  }

  selectUnit(unit, silent = false) {
    this.selected = unit;
    this.confirmTarget = null;
    if (!this.shotMode) { this.forecast = null; this.forecastTarget = null; }
    this.armedAction = unit && unit.captive ? 'sprint' : 'attack';
    if (unit) this.cursorTile = tileAt(this.tiles, unit.x, unit.y);
    if (!silent) sfx.select();
    this.refreshOverlays();
  }

  cycleUnit() {
    const heroes = this.units.filter((u) => u.side === 'hero' && u.alive && !u.escaped && (!u.captive || u.freed));
    if (!heroes.length) return;
    const i = heroes.indexOf(this.selected);
    const next = heroes[(i + 1) % heroes.length];
    this.selectUnit(next);
  }

  armAction(actionId) {
    const action = this.availableActions().find((a) => a.id === actionId);
    if (!action || action.disabled) return;
    if (actionId === 'overwatch') return this.setOverwatch();
    if (actionId === 'sprint') {
      const u = this.selected;
      u.ap -= 1;
      u.sprintBonus = (u.sprintBonus || 0) + 3;
      u.ap += 1; // sprint converts the AP into movement, move still costs 1
      this.addLog(`${u.name} sprints for the skiff!`);
      sfx.step();
      this.refreshOverlays();
      return;
    }
    if (actionId === 'wait') { this.selected.ap = 0; this.refreshOverlays(); return; }
    this.armedAction = actionId;
    this.confirmTarget = null;
    const ability = this.armedAbility();
    if (ability && ['shieldAll', 'healAll'].includes(ability.kind)) {
      this.executeSelfAbility(ability);
      return;
    }
    sfx.click();
    this.refreshOverlays();
    this.updateHoverPreview();
  }

  // ---------------------------------------------------------- input actions
  unitAt(x, y) {
    return this.units.find((u) => u.alive && !u.escaped && u.x === x && u.y === y) || null;
  }

  setHover(tile) {
    this.hoverTile = tile;
    this.hoverUnit = tile ? this.unitAt(tile.x, tile.y) : null;
    this.updateHoverPreview();
  }

  updateHoverPreview() {
    if (this.shotMode || this.screen !== 'battle') return;
    const u = this.selected;
    const tile = this.hoverTile;
    this.pathPreview = null;
    if (u && tile && this.moveTiles && this.moveTiles.has(tile.x + ',' + tile.y)) {
      this.pathPreview = pathFromReach(this.moveTiles, u, tile.x, tile.y);
    }
    const ability = this.armedAbility();
    if (ability && ability.kind === 'aoe' && u && tile &&
        manhattan(u.x, u.y, tile.x, tile.y) <= ability.range &&
        hasLineOfSight(this.tiles, u, tile)) {
      this.aoeTiles = tilesInRadius(tile.x, tile.y, ability.radius);
      const targets = this.units.filter((t) => t.alive && !t.escaped &&
        this.aoeTiles.some((a) => a.x === t.x && a.y === t.y));
      this.aoePreview = { ability, targets, center: tile };
      this.forecast = null;
      this.forecastTarget = null;
      return;
    }
    this.aoeTiles = null;
    this.aoePreview = null;
    const target = this.hoverUnit;
    if (u && u.side === 'hero' && target && target.side === 'enemy' &&
        this.phase === 'player' && (!ability || ['attack', 'markOnly'].includes(ability.kind))) {
      this.forecast = forecastAttack(this, u, target, weaponOf(u, ability));
      this.forecastTarget = target;
    } else if (!this.confirmTarget) {
      this.forecast = null;
      this.forecastTarget = null;
    }
  }

  clickTile(tile) {
    if (this.screen !== 'battle' || this.phase !== 'player' || this.animating || !tile) return;
    this.cursorTile = tile;
    const u = this.selected;
    const clicked = this.unitAt(tile.x, tile.y);
    const ability = this.armedAbility();

    // Area abilities fire at the clicked tile.
    if (ability && ability.kind === 'aoe' && u && u.side === 'hero') {
      if (manhattan(u.x, u.y, tile.x, tile.y) <= ability.range &&
          hasLineOfSight(this.tiles, u, tile) && u.ap >= ability.ap) {
        this.executeAoe(ability, tile);
      } else this.addLog('Out of range or no line of sight.');
      return;
    }
    if (clicked && clicked.side === 'enemy' && u && u.side === 'hero' && !u.captive) {
      if (ability && !['attack', 'markOnly'].includes(ability.kind)) {
        this.addLog('That ability targets allies.');
        return;
      }
      const fc = forecastAttack(this, u, clicked, weaponOf(u, ability));
      this.forecast = fc;
      this.forecastTarget = clicked;
      if (!fc.canAttack) { this.addLog(`${clicked.name}: ${fc.reason.toLowerCase()}.`); return; }
      if (this.confirmTarget === clicked) {
        this.confirmTarget = null;
        this.executeAttack(u, clicked, ability);
      } else {
        this.confirmTarget = clicked;
        sfx.click();
      }
      return;
    }
    if (clicked && clicked.side === 'hero') {
      if (clicked.captive && !clicked.freed) {
        if (u && !u.captive && manhattan(u.x, u.y, clicked.x, clicked.y) <= 1 && u.ap >= 1) {
          this.freeCaptive(u, clicked);
        } else this.selectUnit(clicked);
        return;
      }
      if (ability && ['healAlly', 'shieldAlly'].includes(ability.kind) && u && u !== clicked || 
          ability && ['healAlly', 'shieldAlly'].includes(ability.kind) && u === clicked) {
        if (manhattan(u.x, u.y, clicked.x, clicked.y) <= ability.range && u.ap >= ability.ap) {
          this.executeAllyAbility(ability, clicked);
          return;
        }
        this.addLog('Ally out of ability range.');
        return;
      }
      this.selectUnit(clicked);
      return;
    }
    // Empty tile: move if reachable.
    if (u && u.side === 'hero' && this.moveTiles && this.moveTiles.has(tile.x + ',' + tile.y)) {
      const path = pathFromReach(this.moveTiles, u, tile.x, tile.y);
      const dashing = ability && ability.kind === 'dash';
      this.undoSnapshot = { unit: u, x: u.x, y: u.y, ap: u.ap };
      u.ap -= 1;
      if (dashing) {
        u.cooldowns[ability.id] = ability.cooldown;
        u.backstabReady = true;
        this.armedAction = 'attack';
        this.addLog(`${u.name} slipstreams through the spray!`);
      }
      this.moveUnitAlong(u, path, () => {
        this.afterHeroMove(u);
        this.refreshOverlays();
      });
      this.refreshOverlays();
      return;
    }
    this.confirmTarget = null;
  }

  afterHeroMove(u) {
    const tile = tileAt(this.tiles, u.x, u.y);
    if (tile.soaks && !u.status.soaked) {
      u.status.soaked = 2;
      this.addLog(`${u.name} is soaked to the bone.`);
      sfx.splash();
    }
    if (tile.burns) {
      this.addLog(`${u.name} stands in the embers!`);
      this.applyDamage(u, 3, 'ember bed');
      u.status.burning = 2;
    }
    // Free adjacent captives automatically.
    for (const c of this.units) {
      if (c.captive && c.alive && !c.freed && !u.captive &&
          manhattan(u.x, u.y, c.x, c.y) <= 1) {
        this.freeCaptive(u, c, true);
      }
    }
    if (u.captive && u.freed && tile.kind === 'exit') {
      u.escaped = true;
      u.alive = false;
      this.escapedCount += 1;
      this.addLog(`${u.name} escapes aboard the skiff! (${this.escapedCount}/2)`);
      sfx.heal();
      if (this.selected === u) {
        const next = this.units.find((h) => h.side === 'hero' && h.alive && !h.escaped);
        if (next) this.selectUnit(next, true);
      }
      this.checkObjectives();
    }
    this.updateObjectiveLine();
  }

  freeCaptive(hero, captive, free = false) {
    if (!free) hero.ap -= 1;
    captive.freed = true;
    captive.ap = 2;
    captive.name = 'Freed Hand';
    this.freedCount += 1;
    this.addLog(`${hero.name} cuts the ropes — captive freed! Walk them west.`);
    sfx.heal();
    this.burst(captive, '#3fd68f', 14);
    this.selectUnit(captive, true);
    this.updateObjectiveLine();
  }

  canUndo() {
    return !!(this.undoSnapshot && this.phase === 'player' && !this.animating &&
              this.undoSnapshot.unit.alive);
  }

  undoMove() {
    if (!this.canUndo()) return;
    const snap = this.undoSnapshot;
    snap.unit.x = snap.x;
    snap.unit.y = snap.y;
    snap.unit.renderX = snap.x;
    snap.unit.renderY = snap.y;
    snap.unit.ap = snap.ap;
    snap.unit.backstabReady = false;
    this.undoSnapshot = null;
    this.selectUnit(snap.unit, true);
    this.addLog(`${snap.unit.name} steps back. Move undone.`);
    sfx.click();
  }

  setOverwatch() {
    const u = this.selected;
    if (!u || u.ap < 1) return;
    u.ap -= 1;
    u.status.overwatch = 1;
    this.undoSnapshot = null;
    this.addLog(`${u.name} takes overwatch.`);
    sfx.select();
    this.refreshOverlays();
  }

  cancel() {
    this.confirmTarget = null;
    this.forecast = null;
    this.forecastTarget = null;
    this.aoePreview = null;
    this.aoeTiles = null;
    this.armedAction = 'attack';
    this.refreshOverlays();
  }

  // ---------------------------------------------------------- combat
  screenPointOf(unit) {
    const tile = tileAt(this.tiles, Math.round(unit.renderX), Math.round(unit.renderY));
    const c = project(unit.renderX, unit.renderY, tile ? tile.height : 0);
    return { x: c.x, y: c.y - 34 };
  }

  burst(unit, color, count = 12, speed = 90) {
    const p = this.screenPointOf(unit);
    for (let i = 0; i < count; i++) {
      const a = this.rng() * Math.PI * 2;
      const v = speed * (0.35 + this.rng() * 0.8);
      this.particles.push({
        x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 46,
        age: 0, life: 0.45 + this.rng() * 0.4, size: 2 + this.rng() * 3, color,
      });
    }
  }

  floater(unit, textValue, color, size = 19) {
    const p = this.screenPointOf(unit);
    this.floaters.push({ x: p.x, y: p.y - 34, text: textValue, color, size, age: 0, life: 1.15 });
  }

  addLog(line) {
    this.log.push(line);
    if (this.log.length > 40) this.log.shift();
  }

  rollDamage(range) {
    return range[0] + Math.floor(this.rng() * (range[1] - range[0] + 1));
  }

  executeAttack(attacker, defender, ability = null, opts = {}) {
    const weapon = weaponOf(attacker, ability);
    const fc = forecastAttack(this, attacker, defender, weapon);
    if (!opts.free) {
      attacker.ap -= ability ? ability.ap : 1;
      if (ability) attacker.cooldowns[ability.id] = ability.cooldown;
    }
    this.undoSnapshot = null;
    attacker.facing = { x: Math.sign(defender.x - attacker.x) || attacker.facing.x, y: 0 };
    defender.facing = { x: Math.sign(attacker.x - defender.x) || defender.facing.x, y: 0 };
    const from = this.screenPointOf(attacker);
    const to = this.screenPointOf(defender);
    if (weapon.range > 1) {
      this.projectiles.push({
        x1: from.x, y1: from.y, x2: to.x, y2: to.y, t: 0, dur: 0.32,
        arc: ability && ability.kind === 'aoe' ? 70 : 22,
        color: attacker.side === 'hero' ? '#ffe9a8' : '#ff9a7a',
      });
      sfx.shoot();
    } else sfx.swing();

    const resolve = () => {
      if (!defender.alive) return;
      const hitRoll = this.rng() * 100;
      if (ability && ability.kind === 'markOnly') {
        defender.status.marked = 2;
        this.addLog(`${attacker.name} marks ${defender.name} for the deep.`);
        this.floater(defender, 'MARKED', '#ff9a7a', 17);
        sfx.stun();
      } else if (hitRoll <= fc.hit) {
        let dmg = this.rollDamage(fc.damage);
        const crit = this.rng() * 100 <= fc.crit;
        if (crit) dmg = Math.round(dmg * 1.5);
        this.addLog(`${attacker.name} ${crit ? 'CRITS' : 'hits'} ${defender.name} for ${dmg}` +
                    (fc.backstab ? ' (backstab!)' : fc.flanking ? ' (flanked)' : '') + '.');
        this.floater(defender, (crit ? 'CRIT ' : '') + '-' + dmg, crit ? '#ffd166' : '#fff6e0', crit ? 24 : 20);
        if (crit) sfx.crit(); else sfx.hit();
        this.applyDamage(defender, dmg, attacker.name);
        if (defender.alive) this.applyHitEffects(attacker, defender, ability);
      } else {
        this.addLog(`${attacker.name} misses ${defender.name} (${fc.hit}% shot).`);
        this.floater(defender, 'MISS', '#b9c4d4', 17);
        sfx.miss();
      }
      if (attacker.backstabReady && weapon.range <= 1) attacker.backstabReady = false;
      this.forecast = null;
      this.forecastTarget = null;
      this.refreshOverlays();
      this.checkObjectives();
    };
    if (weapon.range > 1) this.schedule(0.34, resolve);
    else this.schedule(0.16, resolve);
    this.refreshOverlays();
  }

  applyHitEffects(attacker, defender, ability) {
    if (ability) {
      if (ability.stun) { defender.status.stunned = 1; this.floater(defender, 'STUNNED', '#ffd166', 16); sfx.stun(); }
      if (ability.mark) defender.status.marked = 2;
      if (ability.root) { defender.status.rooted = 1; this.floater(defender, 'ROOTED', '#7ac74f', 16); }
      if (ability.soak) defender.status.soaked = 2;
      if (ability.burn) defender.status.burning = 2;
      if (ability.knockback) this.knockback(attacker, defender, ability.knockback);
      return;
    }
    // Enemy traits ride on their basic attacks.
    if (attacker.kindId === 'ashSkitter' || attacker.kindId === 'emberCultist') {
      defender.status.burning = 2;
      this.floater(defender, 'BURNING', '#ff9a3c', 16);
    }
    if (attacker.kindId === 'saltRevenant') defender.status.soaked = 2;
    if (attacker.kindId === 'cinderBrute') this.knockback(attacker, defender, 1);
    if (attacker.kindId === 'chainWraith') this.pullToward(attacker, defender);
  }

  knockback(attacker, defender, steps) {
    const dx = Math.sign(defender.x - attacker.x);
    const dy = Math.sign(defender.y - attacker.y);
    for (let i = 0; i < steps; i++) {
      const nx = defender.x + dx, ny = defender.y + dy;
      const tile = tileAt(this.tiles, nx, ny);
      if (!tile || !tile.passable || this.unitAt(nx, ny)) {
        this.applyDamage(defender, 2, 'collision');
        this.addLog(`${defender.name} slams into the scenery!`);
        break;
      }
      defender.x = nx; defender.y = ny;
      defender.renderX = nx; defender.renderY = ny;
    }
    this.burst(defender, '#b9c4d4', 8, 60);
  }

  pullToward(attacker, defender) {
    const dx = Math.sign(attacker.x - defender.x);
    const dy = Math.sign(attacker.y - defender.y);
    const nx = defender.x + (Math.abs(attacker.x - defender.x) >= Math.abs(attacker.y - defender.y) ? dx : 0);
    const ny = defender.y + (Math.abs(attacker.x - defender.x) >= Math.abs(attacker.y - defender.y) ? 0 : dy);
    const tile = tileAt(this.tiles, nx, ny);
    if (tile && tile.passable && !this.unitAt(nx, ny)) {
      defender.x = nx; defender.y = ny;
      defender.renderX = nx; defender.renderY = ny;
      this.addLog(`The chain drags ${defender.name} out of position!`);
    }
  }

  executeAoe(ability, centerTile) {
    const u = this.selected;
    u.ap -= ability.ap;
    u.cooldowns[ability.id] = ability.cooldown;
    this.undoSnapshot = null;
    const from = this.screenPointOf(u);
    const tile = tileAt(this.tiles, centerTile.x, centerTile.y);
    const c = project(centerTile.x, centerTile.y, tile.height);
    this.projectiles.push({
      x1: from.x, y1: from.y, x2: c.x, y2: c.y - 10, t: 0, dur: 0.42, arc: 90,
      color: ability.id === 'emberMortar' ? '#ffb03c' : '#9fd8ff',
    });
    if (ability.id === 'emberMortar') sfx.burn(); else sfx.splash();
    this.addLog(`${u.name} unleashes ${ability.name}!`);
    this.schedule(0.44, () => {
      const area = tilesInRadius(centerTile.x, centerTile.y, ability.radius);
      for (const target of this.units) {
        if (!target.alive || target.escaped) continue;
        if (!area.some((a) => a.x === target.x && a.y === target.y)) continue;
        const dmg = Math.max(1, this.rollDamage(ability.damage) - target.armor);
        this.floater(target, '-' + dmg, '#ffd166', 20);
        this.burst(target, ability.burn ? '#ff9a3c' : '#9fd8ff', 16, 120);
        this.applyDamage(target, dmg, ability.name);
        if (target.alive) {
          if (ability.burn) target.status.burning = 2;
          if (ability.soak) target.status.soaked = 2;
        }
      }
      this.aoePreview = null;
      this.aoeTiles = null;
      this.armedAction = 'attack';
      this.refreshOverlays();
      this.checkObjectives();
    });
    this.refreshOverlays();
  }

  executeAllyAbility(ability, target) {
    const u = this.selected;
    u.ap -= ability.ap;
    u.cooldowns[ability.id] = ability.cooldown;
    this.undoSnapshot = null;
    if (ability.kind === 'healAlly') {
      const amount = this.rollDamage(ability.heal);
      target.hp = Math.min(target.maxHp, target.hp + amount);
      target.morale = Math.min(100, target.morale + 14);
      target.panicked = false;
      this.floater(target, '+' + amount, '#3fd68f', 21);
      this.burst(target, '#3fd68f', 14, 70);
      this.addLog(`${u.name} mends ${target.name} for ${amount}.`);
      sfx.heal();
    } else if (ability.kind === 'shieldAlly') {
      target.shield += ability.shield;
      this.floater(target, 'SHIELD +' + ability.shield, '#9fd8ff', 17);
      this.burst(target, '#9fd8ff', 12, 70);
      this.addLog(`${u.name} rivets an aegis onto ${target.name}.`);
      sfx.shield();
    }
    this.armedAction = 'attack';
    this.refreshOverlays();
  }

  executeSelfAbility(ability) {
    const u = this.selected;
    if (!u || u.ap < ability.ap) return;
    u.ap -= ability.ap;
    u.cooldowns[ability.id] = ability.cooldown;
    this.undoSnapshot = null;
    const allies = this.units.filter((t) => t.alive && !t.escaped && t.side === 'hero' &&
      manhattan(u.x, u.y, t.x, t.y) <= ability.radius);
    if (ability.kind === 'shieldAll') {
      for (const ally of allies) {
        ally.shield += ability.shield;
        this.floater(ally, 'SHIELD +' + ability.shield, '#9fd8ff', 16);
        this.burst(ally, '#9fd8ff', 8, 60);
      }
      this.addLog(`${u.name} swears the Bulwark Oath — ${allies.length} shielded.`);
      sfx.shield();
    } else if (ability.kind === 'healAll') {
      for (const ally of allies) {
        const amount = this.rollDamage(ability.heal);
        ally.hp = Math.min(ally.maxHp, ally.hp + amount);
        delete ally.status.burning;
        delete ally.status.stunned;
        delete ally.status.rooted;
        ally.morale = Math.min(100, ally.morale + 12);
        ally.panicked = false;
        this.floater(ally, '+' + amount, '#3fd68f', 18);
        this.burst(ally, '#3fd68f', 10, 70);
      }
      this.addLog(`The Sanctuary Bell rings — ${allies.length} restored and cleansed.`);
      sfx.bell();
    }
    this.armedAction = 'attack';
    this.refreshOverlays();
  }

  applyDamage(unit, amount, source) {
    if (!unit.alive || amount <= 0) return;
    let remaining = amount;
    if (unit.shield > 0) {
      const absorbed = Math.min(unit.shield, remaining);
      unit.shield -= absorbed;
      remaining -= absorbed;
      if (absorbed > 0) this.floater(unit, 'shield −' + absorbed, '#9fd8ff', 14);
    }
    unit.hp -= remaining;
    unit.flash = 0.28;
    this.burst(unit, unit.side === 'hero' ? '#ff9a7a' : '#ffb03c', 10, 95);
    if (unit.hp / unit.maxHp < 0.28 && unit.hp > 0) unit.morale = Math.max(0, unit.morale - 8);
    if (unit.hp <= 0) this.killUnit(unit, source);
    this.updateObjectiveLine();
  }

  killUnit(unit, source) {
    unit.hp = 0;
    unit.alive = false;
    unit.ap = 0;
    this.burst(unit, '#e8e3d3', 24, 130);
    sfx.death();
    this.addLog(`${unit.name} falls (${source}).`);
    if (unit.side === 'enemy') this.kills += 1;
    if (unit.side === 'hero' && !unit.captive) this.heroesDown += 1;
    for (const other of this.units) {
      if (!other.alive || other === unit) continue;
      if (other.side === unit.side) other.morale = Math.max(0, other.morale - 18);
      else other.morale = Math.min(100, other.morale + 7);
    }
    if (this.selected === unit) {
      const next = this.units.find((h) => h.side === 'hero' && h.alive && !h.escaped);
      if (next) this.selectUnit(next, true);
    }
    this.checkObjectives();
  }

  // ---------------------------------------------------------- movement anim
  moveUnitAlong(unit, path, onArrive) {
    if (!path.length) { if (onArrive) onArrive(); return; }
    unit.pathQueue = [...path];
    unit.animating = true;
    unit.onArrive = onArrive || null;
    unit.stepFrom = { x: unit.renderX, y: unit.renderY };
    unit.stepT = 0;
    const first = path[0];
    unit.facing = { x: Math.sign(first.x - unit.x) || unit.facing.x, y: 0 };
  }

  get animating() {
    return this.units.some((u) => u.animating) || this.timers.length > 0;
  }

  schedule(delay, fn) {
    this.timers.push({ at: this.time + delay, fn });
  }

  showBanner(title, detail, seconds = 2.2) {
    this.banner = { title, detail, until: this.time + seconds };
  }

  // ---------------------------------------------------------- turn flow
  endPlayerTurn() {
    if (this.phase !== 'player' || this.animating || this.screen !== 'battle') return;
    this.phase = 'enemy';
    this.forecast = null;
    this.forecastTarget = null;
    this.confirmTarget = null;
    this.undoSnapshot = null;
    this.moveTiles = null;
    this.attackTiles = null;
    this.aoeTiles = null;
    this.addLog('— Enemy turn —');
    sfx.turn();
    this.schedule(0.55, () => this.runEnemyPhase());
  }

  tickStatuses(side) {
    for (const u of this.units) {
      if (!u.alive || u.side !== side) continue;
      if (u.status.burning) {
        this.addLog(`${u.name} burns for 3.`);
        this.floater(u, 'BURN −3', '#ff9a3c', 16);
        this.applyDamage(u, 3, 'burning');
        u.status.burning -= 1;
        if (u.status.burning <= 0) delete u.status.burning;
      }
      for (const keyName of ['soaked', 'marked']) {
        if (u.status[keyName]) {
          u.status[keyName] -= 1;
          if (u.status[keyName] <= 0) delete u.status[keyName];
        }
      }
    }
  }

  runEnemyPhase() {
    if (this.screen !== 'battle') return;
    this.tickStatuses('enemy');
    const actors = this.units
      .filter((u) => u.side === 'enemy' && u.alive)
      .sort((a, b) => b.initiative - a.initiative);
    let delay = 0.25;
    for (const enemy of actors) {
      this.schedule(delay, () => this.enemyActivation(enemy));
      delay += 1.05;
    }
    this.schedule(delay + 0.3, () => this.startPlayerPhase());
  }

  enemyActivation(enemy) {
    if (this.screen !== 'battle' || !enemy.alive) return;
    this.actingUnit = enemy;
    if (enemy.status.stunned) {
      delete enemy.status.stunned;
      this.addLog(`${enemy.name} is stunned and loses its turn.`);
      this.floater(enemy, 'STUNNED', '#ffd166', 16);
      return;
    }
    // Morale collapse: flee instead of fighting.
    if (enemy.morale < 28 && this.rng() < 0.75) {
      enemy.panicked = true;
      this.addLog(`${enemy.name} panics and flees!`);
      this.floater(enemy, 'PANIC!', '#ff5c48', 18);
      sfx.panic();
      const plan = planPanicFlight(this, enemy);
      if (plan.path.length) this.moveUnitAlong(enemy, plan.path, null);
      return;
    }
    enemy.panicked = false;
    // The Rust Saint's bell tolls every third round.
    if (enemy.boss && this.round % 3 === 0) {
      this.bossBellToll(enemy);
      return;
    }
    const plan = planEnemyActivation(this, enemy);
    const strike = () => {
      if (!enemy.alive || this.screen !== 'battle') return;
      if (plan.target === 'beacon' && this.beacon && this.beacon.hp > 0) {
        const dmg = Math.max(1, Math.round(this.rollDamage(enemy.weaponDamage) / 2));
        this.beacon.hp = Math.max(0, this.beacon.hp - dmg);
        this.addLog(`${enemy.name} batters the beacon for ${dmg}!`);
        sfx.hit();
        this.updateObjectiveLine();
        this.checkObjectives();
        return;
      }
      const target = plan.target;
      if (target && target.alive) {
        const fc = forecastAttack(this, enemy, target, weaponOf(enemy));
        if (fc.canAttack) this.executeAttack(enemy, target, null, { free: true });
      }
    };
    if (plan.path.length) {
      this.moveUnitAlong(enemy, plan.path, strike);
    } else strike();
  }

  bossBellToll(boss) {
    const heroes = this.units.filter((u) => u.side === 'hero' && u.alive && !u.escaped);
    if (!heroes.length) return;
    let best = heroes[0], bestCount = -1;
    for (const h of heroes) {
      const count = heroes.filter((o) => manhattan(h.x, h.y, o.x, o.y) <= 1).length;
      if (count > bestCount) { bestCount = count; best = h; }
    }
    this.addLog('VESPER tolls the Bell of Ruin!');
    this.showBanner('THE BELL TOLLS', 'Ember rain falls on the Watch', 1.6);
    sfx.bell();
    const from = this.screenPointOf(boss);
    const to = this.screenPointOf(best);
    this.projectiles.push({ x1: from.x, y1: from.y, x2: to.x, y2: to.y, t: 0, dur: 0.5, arc: 110, color: '#ffb03c' });
    this.schedule(0.52, () => {
      const area = tilesInRadius(best.x, best.y, 1);
      for (const target of this.units) {
        if (!target.alive || target.side !== 'hero') continue;
        if (!area.some((a) => a.x === target.x && a.y === target.y)) continue;
        const dmg = Math.max(1, this.rollDamage([5, 8]) - target.armor);
        this.floater(target, '-' + dmg, '#ffb03c', 20);
        this.burst(target, '#ff9a3c', 18, 130);
        this.applyDamage(target, dmg, 'Bell of Ruin');
        if (target.alive) target.status.burning = 2;
      }
      this.checkObjectives();
    });
  }

  startPlayerPhase() {
    if (this.screen !== 'battle') return;
    this.round += 1;
    this.phase = 'player';
    this.actingUnit = null;
    // Objective clocks.
    const m = this.mission;
    if ((m.objective === 'hold' || m.objective === 'survive') && this.round > m.holdRounds) {
      return this.endBattle(true, m.objective === 'hold'
        ? 'Dawn breaks. The beacon still burns and the skiffs come home.'
        : 'The last ash wave breaks. The steps are yours.');
    }
    // Reinforcement waves.
    for (const wave of m.waves || []) {
      if (wave.round === this.round) {
        for (const [kindId, x, y] of wave.spawns) {
          if (!this.unitAt(x, y)) {
            const unit = this.spawnEnemy(kindId, x, y);
            this.burst(unit, '#ff9a7a', 14, 90);
          }
        }
        this.addLog('Reinforcements wade in from the east!');
        this.showBanner('REINFORCEMENTS', 'More raiders from the flooded streets', 1.8);
        sfx.bell();
      }
    }
    this.tickStatuses('hero');
    for (const u of this.units) {
      if (u.side !== 'hero' || !u.alive) continue;
      u.sprintBonus = 0;
      for (const keyName of Object.keys(u.cooldowns)) {
        if (u.cooldowns[keyName] > 0) u.cooldowns[keyName] -= 1;
      }
      if (u.captive) { u.ap = u.freed ? 2 : 0; continue; }
      if (u.status.stunned) {
        u.ap = 0;
        delete u.status.stunned;
        this.addLog(`${u.name} is stunned and cannot act.`);
      } else if (u.morale < 28 && this.rng() < 0.6) {
        u.panicked = true;
        u.ap = 1;
        this.addLog(`${u.name}'s morale breaks — panicked, 1 AP!`);
        this.floater(u, 'PANIC!', '#ff5c48', 18);
        sfx.panic();
      } else {
        u.panicked = false;
        u.ap = 2;
      }
      if (u.status.rooted) { delete u.status.rooted; }
      delete u.status.overwatch;
    }
    // The cleric's presence steadies everyone.
    if (this.units.some((u) => u.classId === 'waveCleric' && u.alive)) {
      for (const u of this.units) {
        if (u.side === 'hero' && u.alive) u.morale = Math.min(100, u.morale + 4);
      }
    }
    const first = this.units.find((u) => u.side === 'hero' && u.alive && u.ap > 0 && !u.captive) ||
                  this.units.find((u) => u.side === 'hero' && u.alive);
    if (first) this.selectUnit(first, true);
    this.addLog(`— Round ${this.round}: your turn —`);
    sfx.turn();
    this.refreshOverlays();
    this.updateObjectiveLine();
    this.checkObjectives();
  }

  // Overwatch fire interrupts enemy movement tile by tile.
  checkOverwatch(mover) {
    if (mover.side !== 'enemy' || !mover.alive) return;
    for (const hero of this.units) {
      if (!hero.alive || hero.side !== 'hero' || !hero.status.overwatch) continue;
      const fc = forecastAttack(this, hero, mover, weaponOf(hero));
      if (fc.canAttack) {
        delete hero.status.overwatch;
        this.addLog(`${hero.name}'s overwatch fires!`);
        const penalised = { ...fc, hit: Math.max(5, fc.hit - 10) };
        const from = this.screenPointOf(hero);
        const to = this.screenPointOf(mover);
        this.projectiles.push({ x1: from.x, y1: from.y, x2: to.x, y2: to.y, t: 0, dur: 0.26, arc: 18, color: '#ffe9a8' });
        sfx.shoot();
        this.schedule(0.28, () => {
          if (!mover.alive) return;
          if (this.rng() * 100 <= penalised.hit) {
            const dmg = this.rollDamage(penalised.damage);
            this.floater(mover, '-' + dmg, '#ffe9a8', 19);
            this.applyDamage(mover, dmg, 'overwatch');
            this.checkObjectives();
          } else {
            this.floater(mover, 'MISS', '#b9c4d4', 16);
            sfx.miss();
          }
        });
        break;
      }
    }
  }

  // ---------------------------------------------------------- buttons
  handleButton(id, data) {
    sfx.click();
    if (id === 'missionNode') { this.mapChoice = data; return; }
    if (id === 'deploy') { this.startMission(MISSIONS[this.mapChoice], this.mapChoice); return; }
    if (id === 'skirmish') {
      const mission = makeSkirmishMission(makeRng(this.skirmishSeed), 'seed ' + this.skirmishSeed);
      this.startMission(mission, null, this.skirmishSeed);
      return;
    }
    if (id === 'daily') {
      const mission = makeSkirmishMission(makeRng(this.dailyLabel), this.dailyLabel);
      this.startMission(mission, null, this.dailyLabel);
      return;
    }
    if (id === 'newSeed') {
      this.skirmishSeed = 'brass-' + Math.floor(1000 + Math.random() * 9000);
      return;
    }
    if (id === 'action') { this.armAction(data); return; }
    if (id === 'undo') { this.undoMove(); return; }
    if (id === 'endTurn') { this.endPlayerTurn(); return; }
    if (id === 'map' || id === 'campaignMap') { this.screen = 'map'; this.palette = BIOMES.nightCitadel; return; }
    if (id === 'retry') { this.startMission(this.mission, this.missionIndex, this.seedLabel); return; }
    if (id === 'nextMission' && this.nextMissionIndex !== null) {
      this.mapChoice = this.nextMissionIndex;
      this.startMission(MISSIONS[this.nextMissionIndex], this.nextMissionIndex);
    }
  }

  // ---------------------------------------------------------- per-frame
  update(dt, time) {
    this.time = time;
    if (this.shotMode) return;
    // Timers.
    const due = this.timers.filter((t) => time >= t.at);
    this.timers = this.timers.filter((t) => time < t.at);
    for (const t of due) t.fn();
    // Unit movement along paths.
    for (const u of this.units) {
      u.animPhase += dt * (u.animating ? 3.2 : 1);
      if (u.flash > 0) u.flash -= dt;
      if (!u.animating || !u.pathQueue.length) continue;
      u.stepT += dt / 0.17;
      const target = u.pathQueue[0];
      const from = u.stepFrom;
      const t = Math.min(1, u.stepT);
      u.renderX = from.x + (target.x - from.x) * t;
      u.renderY = from.y + (target.y - from.y) * t;
      if (t >= 1) {
        u.x = target.x;
        u.y = target.y;
        u.pathQueue.shift();
        u.stepFrom = { x: u.x, y: u.y };
        u.stepT = 0;
        const tile = tileAt(this.tiles, u.x, u.y);
        if (tile && tile.soaks) sfx.splash(); else sfx.step();
        this.checkOverwatch(u);
        if (u.pathQueue.length) {
          const next = u.pathQueue[0];
          u.facing = { x: Math.sign(next.x - u.x) || u.facing.x, y: 0 };
        } else {
          u.animating = false;
          const cb = u.onArrive;
          u.onArrive = null;
          if (cb) cb();
        }
      }
    }
    for (const p of this.projectiles) p.t += dt / p.dur;
    this.projectiles = this.projectiles.filter((p) => p.t < 1);
    for (const p of this.particles) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 190 * dt;
    }
    this.particles = this.particles.filter((p) => p.age < p.life);
    for (const f of this.floaters) f.age += dt;
    this.floaters = this.floaters.filter((f) => f.age < f.life);
  }
}

export { PARTY_ORDER };

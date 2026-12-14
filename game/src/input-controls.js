// Mouse and keyboard controls: click to select / move / attack (forecast

import { pickTile } from './render-board.js';
import { tileAt, BOARD_W, BOARD_H } from './board-terrain.js';
import { ensureAudio, sfx } from './procedural-audio.js';

export function bindInput(canvas, game) {
  const toGameCoords = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  canvas.addEventListener('pointermove', (event) => {
    const p = toGameCoords(event);
    game.mouse = p;
    if (game.screen === 'battle' && !game.shotMode) {
      game.setHover(pickTile(game, p.x, p.y));
    }
  });

  canvas.addEventListener('pointerdown', (event) => {
    ensureAudio();
    const p = toGameCoords(event);
    game.mouse = p;
    // HUD buttons first (they register during the last draw).
    for (let i = game.buttons.length - 1; i >= 0; i--) {
      const b = game.buttons[i];
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        game.handleButton(b.id, b.data);
        return;
      }
    }
    if (game.screen === 'battle' && !game.shotMode) {
      const tile = pickTile(game, p.x, p.y);
      if (tile) game.clickTile(tile);
    }
  });

  window.addEventListener('keydown', (event) => {
    ensureAudio();
    if (game.shotMode) return;
    const key = event.key;
    if (game.screen === 'map') {
      if (key === 'Enter') game.handleButton('deploy');
      if (key === 'ArrowRight' || key === 'd') {
        game.mapChoice = Math.min(game.progress.unlocked, game.mapChoice + 1);
      }
      if (key === 'ArrowLeft' || key === 'a') {
        game.mapChoice = Math.max(0, game.mapChoice - 1);
      }
      return;
    }
    if (game.screen !== 'battle') {
      if (key === 'Enter' && game.nextMissionIndex !== null && game.screen === 'victory') {
        game.handleButton('nextMission');
      }
      return;
    }
    if (key >= '1' && key <= '4') {
      const actions = game.availableActions();
      const action = actions[Number(key) - 1];
      if (action) game.armAction(action.id);
    } else if (key === 'Enter') {
      if (game.confirmTarget) {
        const target = game.confirmTarget;
        game.confirmTarget = null;
        game.executeAttack(game.selected, target, game.armedAbility());
      } else game.endPlayerTurn();
    } else if (key === 'Escape') {
      game.cancel();
    } else if (key === 'Tab') {
      event.preventDefault();
      game.cycleUnit();
    } else if (key === 'u' || key === 'U') {
      game.undoMove();
    } else if (key === ' ') {
      event.preventDefault();
      game.armAction('overwatch');
    } else {
      const moves = {
        ArrowUp: [0, -1], w: [0, -1], W: [0, -1],
        ArrowDown: [0, 1], s: [0, 1], S: [0, 1],
        ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0],
        ArrowRight: [1, 0], d: [1, 0], D: [1, 0],
      };
      if (moves[key]) {
        event.preventDefault();
        const cur = game.cursorTile || { x: 0, y: 0 };
        const nx = Math.max(0, Math.min(BOARD_W - 1, cur.x + moves[key][0]));
        const ny = Math.max(0, Math.min(BOARD_H - 1, cur.y + moves[key][1]));
        game.cursorTile = tileAt(game.tiles, nx, ny);
        game.setHover(game.cursorTile);
        sfx.click();
      }
    }
  });

  // Keyboard cursor activation with the F key mirrors a click.
  window.addEventListener('keydown', (event) => {
    if ((event.key === 'f' || event.key === 'F') && game.screen === 'battle' && game.cursorTile) {
      ensureAudio();
      game.clickTile(game.cursorTile);
    }
  });
}

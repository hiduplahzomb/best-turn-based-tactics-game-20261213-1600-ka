// TIDEBRASS boot: canvas sizing, the render loop, and the deterministic

import { TidebrassGame } from './game-engine.js';
import { drawBattlefield } from './render-board.js';
import { drawBattleHud, drawCampaignMap } from './render-hud.js';
import { bindInput } from './input-controls.js';
import { setupShot } from './screenshot-scenes.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const game = new TidebrassGame();
game.time = 0;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  canvas.style.width = Math.floor(1280 * scale) + 'px';
  canvas.style.height = Math.floor(720 * scale) + 'px';
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const params = new URLSearchParams(window.location.search);
const shot = Number(params.get('shot') || 0);
if (shot >= 1 && shot <= 4) {
  game.shotMode = true;
  setupShot(game, shot);
} else if (params.get('mission')) {
  const index = Math.max(0, Math.min(4, Number(params.get('mission')) - 1));
  game.progress.unlocked = 4;
  game.mapChoice = index;
  game.handleButton('deploy');
}

bindInput(canvas, game);

const SHOT_TIME = 12.34; // frozen clock: identical pixels on every capture
function frame(nowMs) {
  const time = game.shotMode ? SHOT_TIME : nowMs / 1000;
  const dt = Math.min(0.05, Math.max(0, time - (game.lastTime || time)));
  game.lastTime = time;
  game.update(dt, time);
  game.buttons = [];
  if (game.screen === 'map') {
    drawCampaignMap(ctx, game, time);
  } else {
    drawBattlefield(ctx, game, time);
    drawBattleHud(ctx, game, time);
  }
  window.requestAnimationFrame(frame);
}
window.requestAnimationFrame(frame);

// Exposed for automated smoke tests in headless browsers.
window.__tidebrass = game;

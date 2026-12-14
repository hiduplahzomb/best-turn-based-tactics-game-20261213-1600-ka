// Vector unit figures drawn entirely in code. Each of the six hero classes,

function poly(ctx, points, fill) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.strokeStyle = color;
  ctx.stroke();
}

function head(ctx, x, y, r, skin) {
  circle(ctx, x, y, r, skin);
  circle(ctx, x + r * 0.35, y - r * 0.1, r * 0.14, '#20242c');
}

// Shared humanoid body; `bulk` widens shoulders, `crouch` drops the hips.
function body(ctx, u, s, opts = {}) {
  const bulk = opts.bulk || 1;
  const hipY = opts.crouch ? -20 * s : -26 * s;
  const shoulderY = hipY - 20 * s;
  const stride = u.animating ? Math.sin(u.animPhase * 14) * 6 * s : 3 * s;
  limb(ctx, -3 * s, hipY, -5 * s - stride, 0, 5.5 * s, '#2c2f38');
  limb(ctx, 3 * s, hipY, 5 * s + stride, 0, 5.5 * s, '#23262f');
  poly(ctx, [
    [-9 * s * bulk, hipY + 4 * s], [-11 * s * bulk, shoulderY],
    [11 * s * bulk, shoulderY], [9 * s * bulk, hipY + 4 * s],
  ], u.coat);
  poly(ctx, [
    [-11 * s * bulk, shoulderY], [11 * s * bulk, shoulderY],
    [8 * s * bulk, shoulderY + 6 * s], [-8 * s * bulk, shoulderY + 6 * s],
  ], u.trim);
  // Belt and brass buckle.
  ctx.fillStyle = '#3a2c1c';
  ctx.fillRect(-9 * s * bulk, hipY - 2 * s, 18 * s * bulk, 4 * s);
  ctx.fillStyle = '#ffc46b';
  ctx.fillRect(-2.5 * s, hipY - 2 * s, 5 * s, 4 * s);
  return { hipY, shoulderY };
}

const SILHOUETTES = {
  warden(ctx, u, s) {
    const { shoulderY } = body(ctx, u, s, { bulk: 1.25 });
    head(ctx, 0, shoulderY - 9 * s, 7.5 * s, u.skin);
    // Crested helm.
    poly(ctx, [[-8 * s, shoulderY - 12 * s], [0, shoulderY - 24 * s], [8 * s, shoulderY - 12 * s]], '#8a6228');
    poly(ctx, [[-2 * s, shoulderY - 23 * s], [3 * s, shoulderY - 23 * s], [6 * s, shoulderY - 13 * s], [0, shoulderY - 15 * s]], '#e8a56b');
    // Tower shield with the lighthouse sigil.
    poly(ctx, [[8 * s, shoulderY - 4 * s], [22 * s, shoulderY - 1 * s], [20 * s, -2 * s], [9 * s, -2 * s]], '#6e4f1e');
    poly(ctx, [[10 * s, shoulderY - 1 * s], [20 * s, shoulderY + 1 * s], [18.5 * s, -5 * s], [10.5 * s, -5 * s]], '#b98a2f');
    circle(ctx, 15 * s, shoulderY + 9 * s, 3.4 * s, '#ffe9a8');
    // Lantern maul raised behind.
    limb(ctx, -10 * s, shoulderY + 2 * s, -17 * s, shoulderY - 16 * s, 4 * s, '#5d4a3a');
    const glow = ctx.createRadialGradient(-18 * s, shoulderY - 20 * s, 1, -18 * s, shoulderY - 20 * s, 16 * s);
    glow.addColorStop(0, 'rgba(255,220,140,0.95)');
    glow.addColorStop(1, 'rgba(255,220,140,0)');
    circle(ctx, -18 * s, shoulderY - 20 * s, 16 * s, glow);
    ctx.fillStyle = '#3a2c1c';
    ctx.fillRect(-21.5 * s, shoulderY - 26 * s, 7 * s, 11 * s);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillRect(-20 * s, shoulderY - 24 * s, 4 * s, 7 * s);
  },
  harpooner(ctx, u, s) {
    const { shoulderY } = body(ctx, u, s, { bulk: 0.92 });
    head(ctx, 0, shoulderY - 9 * s, 7 * s, u.skin);
    // Wide oilskin hat.
    poly(ctx, [[-13 * s, shoulderY - 13 * s], [13 * s, shoulderY - 13 * s], [7 * s, shoulderY - 19 * s], [-7 * s, shoulderY - 19 * s]], '#1e4a54');
    // Harpoon held level, rope coil at the hip.
    limb(ctx, -14 * s, shoulderY + 4 * s, 30 * s, shoulderY - 8 * s, 3.2 * s, '#d8cdb4');
    poly(ctx, [[30 * s, shoulderY - 8 * s], [24 * s, shoulderY - 13 * s], [25 * s, shoulderY - 4 * s]], '#cfd8e2');
    limb(ctx, 6 * s, shoulderY + 4 * s, 13 * s, shoulderY + 8 * s, 4.5 * s, u.coat);
    ctx.beginPath();
    ctx.arc(-8 * s, shoulderY + 16 * s, 5 * s, 0, Math.PI * 2);
    ctx.lineWidth = 2.6 * s; ctx.strokeStyle = '#c9a86a'; ctx.stroke();
  },
  brasswright(ctx, u, s) {
    const { shoulderY } = body(ctx, u, s, { bulk: 1.05 });
    // Back boiler with chimney and pressure gauge.
    ctx.fillStyle = '#8a6228';
    ctx.fillRect(-19 * s, shoulderY - 8 * s, 9 * s, 26 * s);
    ctx.fillStyle = '#6e4f1e';
    ctx.fillRect(-17 * s, shoulderY - 18 * s, 5 * s, 11 * s);
    circle(ctx, -14.5 * s, shoulderY + 2 * s, 3.4 * s, '#ffe9a8');
    circle(ctx, -14.5 * s, shoulderY + 2 * s, 1.4 * s, '#c94f38');
    head(ctx, 1 * s, shoulderY - 9 * s, 7.5 * s, u.skin);
    // Goggles pushed up, flat cap.
    poly(ctx, [[-7 * s, shoulderY - 15 * s], [9 * s, shoulderY - 15 * s], [7 * s, shoulderY - 20 * s], [-5 * s, shoulderY - 20 * s]], '#54432a');
    circle(ctx, -2 * s, shoulderY - 14 * s, 3 * s, '#9fd8ff');
    circle(ctx, 5 * s, shoulderY - 14 * s, 3 * s, '#9fd8ff');
    // Rivet driver.
    limb(ctx, 8 * s, shoulderY + 3 * s, 20 * s, shoulderY + 1 * s, 5 * s, '#4c4136');
    ctx.fillStyle = '#ffc46b';
    ctx.fillRect(18 * s, shoulderY - 2 * s, 6 * s, 5 * s);
  },
  tidecaller(ctx, u, s) {
    // Flowing robe, no visible legs; wave crest at the hem.
    poly(ctx, [[-13 * s, 0], [-7 * s, -44 * s], [7 * s, -44 * s], [13 * s, 0],
               [6 * s, -4 * s], [0, 0], [-6 * s, -4 * s]], u.coat);
    poly(ctx, [[-13 * s, 0], [13 * s, 0], [10 * s, -7 * s], [-10 * s, -7 * s]], '#9fd8ff');
    head(ctx, 0, -50 * s, 7 * s, u.skin);
    // Tall pointed hood.
    poly(ctx, [[-8 * s, -52 * s], [2 * s, -74 * s], [9 * s, -52 * s], [4 * s, -46 * s], [-4 * s, -46 * s]], '#1c3560');
    // Staff with a floating tide orb.
    limb(ctx, 12 * s, 0, 15 * s, -58 * s, 3.4 * s, '#5d4a3a');
    const bob = Math.sin(u.animPhase * 3) * 2 * s;
    const glow = ctx.createRadialGradient(15 * s, -64 * s + bob, 1, 15 * s, -64 * s + bob, 14 * s);
    glow.addColorStop(0, 'rgba(140,220,255,0.95)');
    glow.addColorStop(1, 'rgba(140,220,255,0)');
    circle(ctx, 15 * s, -64 * s + bob, 14 * s, glow);
    circle(ctx, 15 * s, -64 * s + bob, 5 * s, '#bdf3ff');
  },
  shade(ctx, u, s) {
    const { shoulderY } = body(ctx, u, s, { bulk: 0.85, crouch: true });
    head(ctx, 2 * s, shoulderY - 7 * s, 6.5 * s, u.skin);
    // Hood and trailing scarf.
    poly(ctx, [[-6 * s, shoulderY - 6 * s], [3 * s, shoulderY - 20 * s], [11 * s, shoulderY - 7 * s], [4 * s, shoulderY - 2 * s]], '#2c2740');
    const wave = Math.sin(u.animPhase * 5) * 3 * s;
    poly(ctx, [[-4 * s, shoulderY - 2 * s], [-24 * s, shoulderY + 2 * s + wave],
               [-22 * s, shoulderY + 8 * s + wave], [-3 * s, shoulderY + 5 * s]], '#7a5fb8');
    // Twin glass knives.
    limb(ctx, 9 * s, shoulderY + 4 * s, 19 * s, shoulderY + 10 * s, 3 * s, '#d8e6f2');
    limb(ctx, -8 * s, shoulderY + 5 * s, -16 * s, shoulderY + 13 * s, 3 * s, '#c9d8e8');
  },
  cleric(ctx, u, s) {
    poly(ctx, [[-12 * s, 0], [-8 * s, -42 * s], [8 * s, -42 * s], [12 * s, 0]], u.coat);
    poly(ctx, [[-8 * s, -42 * s], [8 * s, -42 * s], [5 * s, -30 * s], [-5 * s, -30 * s]], u.trim);
    head(ctx, 0, -49 * s, 7 * s, u.skin);
    // Halo ring and veil.
    ctx.beginPath();
    ctx.ellipse(0, -60 * s, 9 * s, 3.2 * s, 0, 0, Math.PI * 2);
    ctx.lineWidth = 2.4 * s; ctx.strokeStyle = '#ffd166'; ctx.stroke();
    poly(ctx, [[-8 * s, -54 * s], [-11 * s, -34 * s], [-5 * s, -36 * s], [-4 * s, -52 * s]], 'rgba(232,227,211,0.85)');
    // Bell staff.
    limb(ctx, 11 * s, 0, 13 * s, -56 * s, 3.2 * s, '#8a6228');
    poly(ctx, [[8 * s, -52 * s], [18 * s, -52 * s], [20 * s, -42 * s], [6 * s, -42 * s]], '#ffc46b');
    circle(ctx, 13 * s, -40 * s, 2.6 * s, '#b98a2f');
  },
  husk(ctx, u, s) {
    const { shoulderY } = body(ctx, u, s, { bulk: 1.0, crouch: true });
    head(ctx, 4 * s, shoulderY - 6 * s, 6.5 * s, '#a87a52');
    circle(ctx, 7 * s, shoulderY - 7 * s, 1.6 * s, '#ffb03c');
    // Rust patches and a corroded blade dragging low.
    circle(ctx, -4 * s, shoulderY + 8 * s, 4 * s, '#c96a2e');
    circle(ctx, 5 * s, shoulderY + 15 * s, 3 * s, '#a84a20');
    limb(ctx, 9 * s, shoulderY + 5 * s, 22 * s, shoulderY + 18 * s, 3.6 * s, '#9a8a76');
  },
  skitter(ctx, u, s) {
    // Quadruped ash beast, ember spine.
    const bob = u.animating ? Math.abs(Math.sin(u.animPhase * 12)) * 3 * s : 0;
    for (const [lx, ph] of [[-12, 0], [-5, 2], [6, 1], [13, 3]]) {
      const swing = u.animating ? Math.sin(u.animPhase * 12 + ph) * 5 * s : 2 * s;
      limb(ctx, lx * s, -12 * s - bob, (lx + swing / s) * s, 0, 3.6 * s, '#38302a');
    }
    poly(ctx, [[-17 * s, -14 * s - bob], [-8 * s, -24 * s - bob], [12 * s, -23 * s - bob],
               [19 * s, -15 * s - bob], [12 * s, -9 * s - bob], [-12 * s, -9 * s - bob]], u.coat);
    for (let i = 0; i < 4; i++) {
      poly(ctx, [[(-10 + i * 7) * s, -23 * s - bob], [(-6 + i * 7) * s, -31 * s - bob],
                 [(-3 + i * 7) * s, -23 * s - bob]], '#ff9a3c');
    }
    poly(ctx, [[15 * s, -20 * s - bob], [26 * s, -14 * s - bob], [17 * s, -9 * s - bob]], '#5d5044');
    circle(ctx, 20 * s, -16 * s - bob, 1.8 * s, '#ffb03c');
    limb(ctx, 22 * s, -11 * s - bob, 27 * s, -6 * s - bob, 2.4 * s, '#e8e0d0');
  },
  brute(ctx, u, s) {
    const { shoulderY } = body(ctx, u, s, { bulk: 1.55 });
    head(ctx, 0, shoulderY - 8 * s, 7 * s, '#8a5a3b');
    poly(ctx, [[-10 * s, shoulderY - 13 * s], [10 * s, shoulderY - 13 * s], [6 * s, shoulderY - 19 * s], [-6 * s, shoulderY - 19 * s]], '#3e2f2a');
    circle(ctx, -12 * s, shoulderY + 2 * s, 6 * s, '#4c3a34');
    circle(ctx, 13 * s, shoulderY + 2 * s, 6 * s, '#4c3a34');
    // Forge hammer over the shoulder, glowing head.
    limb(ctx, 12 * s, shoulderY + 4 * s, 24 * s, shoulderY - 18 * s, 4.4 * s, '#5d4a3a');
    ctx.fillStyle = '#3a3f4a';
    ctx.fillRect(16 * s, shoulderY - 30 * s, 17 * s, 12 * s);
    ctx.fillStyle = '#ff9a3c';
    ctx.fillRect(16 * s, shoulderY - 24 * s, 17 * s, 3 * s);
  },
  revenant(ctx, u, s) {
    const hover = -6 * s + Math.sin(u.animPhase * 2.4) * 2.5 * s;
    ctx.globalAlpha = 0.88;
    poly(ctx, [[-11 * s, hover], [-8 * s, -44 * s + hover], [8 * s, -44 * s + hover],
               [11 * s, hover], [5 * s, -6 * s + hover], [0, hover], [-5 * s, -6 * s + hover]], u.coat);
    head(ctx, 0, -50 * s + hover, 7 * s, '#e6efea');
    circle(ctx, 2.5 * s, -51 * s + hover, 1.7 * s, '#2e7d8c');
    circle(ctx, -2.5 * s, -51 * s + hover, 1.7 * s, '#2e7d8c');
    // Salt crystals on the shoulders.
    for (const cx of [-9, 9]) {
      poly(ctx, [[(cx - 3) * s, -42 * s + hover], [cx * s, -54 * s + hover], [(cx + 3) * s, -42 * s + hover]], '#bdf3ff');
    }
    limb(ctx, 8 * s, -36 * s + hover, 18 * s, -28 * s + hover, 4 * s, u.coat);
    ctx.globalAlpha = 1;
  },
  wraith(ctx, u, s) {
    poly(ctx, [[-12 * s, 0], [-8 * s, -46 * s], [8 * s, -46 * s], [12 * s, 0],
               [5 * s, -5 * s], [0, 0], [-5 * s, -5 * s]], u.coat);
    circle(ctx, 0, -52 * s, 7 * s, '#141a24');
    circle(ctx, 2.4 * s, -53 * s, 1.6 * s, '#9fd8ff');
    circle(ctx, -2.4 * s, -53 * s, 1.6 * s, '#9fd8ff');
    // Anchor chain arcing from the hand.
    ctx.beginPath();
    ctx.moveTo(9 * s, -34 * s);
    ctx.quadraticCurveTo(26 * s, -40 * s, 27 * s, -22 * s);
    ctx.lineWidth = 3 * s; ctx.strokeStyle = '#8a97a8'; ctx.stroke();
    poly(ctx, [[22 * s, -22 * s], [32 * s, -22 * s], [27 * s, -12 * s]], '#6e7a8a');
  },
  cultist(ctx, u, s) {
    poly(ctx, [[-11 * s, 0], [-7 * s, -42 * s], [7 * s, -42 * s], [11 * s, 0]], u.coat);
    head(ctx, 0, -48 * s, 6.5 * s, '#c98d64');
    poly(ctx, [[-8 * s, -50 * s], [0, -66 * s], [8 * s, -50 * s], [4 * s, -44 * s], [-4 * s, -44 * s]], '#4c1620');
    // Ashbrand torch.
    limb(ctx, 10 * s, -30 * s, 16 * s, -48 * s, 3.4 * s, '#5d4a3a');
    const flicker = 1 + Math.sin(u.animPhase * 11) * 0.18;
    poly(ctx, [[12 * s, -48 * s], [16 * s, -62 * s * flicker], [20 * s, -48 * s], [16 * s, -44 * s]], '#ff9a3c');
    poly(ctx, [[14 * s, -48 * s], [16 * s, -56 * s * flicker], [18 * s, -48 * s]], '#ffd166');
  },
  marksman(ctx, u, s) {
    const { shoulderY } = body(ctx, u, s, { bulk: 0.9 });
    head(ctx, 0, shoulderY - 9 * s, 7 * s, '#7d9a86');
    poly(ctx, [[-11 * s, shoulderY - 13 * s], [11 * s, shoulderY - 13 * s], [6 * s, shoulderY - 18 * s], [-6 * s, shoulderY - 18 * s]], '#24382c');
    // Long barnacled rifle.
    limb(ctx, -8 * s, shoulderY + 6 * s, 34 * s, shoulderY - 4 * s, 3.4 * s, '#4c4136');
    limb(ctx, 20 * s, shoulderY, 34 * s, shoulderY - 4 * s, 2.2 * s, '#8a97a8');
    circle(ctx, 12 * s, shoulderY + 2 * s, 2.4 * s, '#b8e6c8');
    circle(ctx, 4 * s, shoulderY + 4 * s, 2 * s, '#9fd8c1');
  },
  hullbreaker(ctx, u, s) {
    const { shoulderY } = body(ctx, u, s, { bulk: 1.35 });
    head(ctx, 0, shoulderY - 8 * s, 7 * s, '#a06a44');
    // Riveted hull-plate armour.
    ctx.fillStyle = '#6e7a8a';
    ctx.fillRect(-13 * s, shoulderY, 26 * s, 20 * s);
    ctx.fillStyle = '#59636f';
    ctx.fillRect(-13 * s, shoulderY + 9 * s, 26 * s, 3 * s);
    for (const rx of [-10, -3, 4, 10]) circle(ctx, rx * s, shoulderY + 4 * s, 1.5 * s, '#cfd8e2');
    poly(ctx, [[-8 * s, shoulderY - 12 * s], [8 * s, shoulderY - 12 * s], [5 * s, shoulderY - 18 * s], [-5 * s, shoulderY - 18 * s]], '#59636f');
    // Shipwright axe.
    limb(ctx, 12 * s, shoulderY + 4 * s, 24 * s, shoulderY - 14 * s, 4 * s, '#5d4a3a');
    poly(ctx, [[20 * s, shoulderY - 22 * s], [32 * s, shoulderY - 16 * s], [26 * s, shoulderY - 6 * s], [19 * s, shoulderY - 12 * s]], '#9fb4c7');
  },
  boss(ctx, u, s) {
    // VESPER, THE RUST SAINT: bell crown, gear halo, processional cape.
    poly(ctx, [[-20 * s, 0], [-13 * s, -52 * s], [13 * s, -52 * s], [20 * s, 0]], '#2c2133');
    poly(ctx, [[-20 * s, 0], [20 * s, 0], [15 * s, -9 * s], [-15 * s, -9 * s]], '#6e2430');
    const { shoulderY } = body(ctx, u, s, { bulk: 1.3 });
    head(ctx, 0, shoulderY - 10 * s, 8 * s, '#d9c8b8');
    circle(ctx, 3 * s, shoulderY - 11 * s, 1.8 * s, '#ffb03c');
    circle(ctx, -3 * s, shoulderY - 11 * s, 1.8 * s, '#ffb03c');
    // Gear halo turning slowly behind the head.
    ctx.save();
    ctx.translate(0, shoulderY - 16 * s);
    ctx.rotate(u.animPhase * 0.25);
    ctx.strokeStyle = '#b98a2f';
    ctx.lineWidth = 3.4 * s;
    ctx.beginPath(); ctx.arc(0, 0, 17 * s, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      limb(ctx, Math.cos(a) * 15 * s, Math.sin(a) * 15 * s, Math.cos(a) * 20 * s, Math.sin(a) * 20 * s, 3.4 * s, '#b98a2f');
    }
    ctx.restore();
    // Bell crown.
    poly(ctx, [[-8 * s, shoulderY - 16 * s], [-5 * s, shoulderY - 30 * s], [5 * s, shoulderY - 30 * s], [8 * s, shoulderY - 16 * s]], '#8a6228');
    circle(ctx, 0, shoulderY - 14 * s, 2.6 * s, '#ffc46b');
    // The Bell of Ruin in her hand.
    limb(ctx, 12 * s, shoulderY + 2 * s, 24 * s, shoulderY - 12 * s, 4 * s, '#5d4a3a');
    poly(ctx, [[17 * s, shoulderY - 12 * s], [31 * s, shoulderY - 12 * s], [34 * s, shoulderY + 4 * s], [14 * s, shoulderY + 4 * s]], '#a8742f');
    ctx.fillStyle = '#6e4f1e';
    ctx.fillRect(14 * s, shoulderY + 1 * s, 20 * s, 3.4 * s);
    circle(ctx, 24 * s, shoulderY + 8 * s, 3.4 * s, '#ffc46b');
  },
  captive(ctx, u, s) {
    const { shoulderY } = body(ctx, u, s, { bulk: 0.88 });
    head(ctx, 0, shoulderY - 9 * s, 7 * s, '#c98d64');
    poly(ctx, [[-7 * s, shoulderY - 13 * s], [7 * s, shoulderY - 13 * s], [5 * s, shoulderY - 17 * s], [-5 * s, shoulderY - 17 * s]], '#7a6a55');
    if (!u.freed) {
      // Rope binding the wrists.
      ctx.beginPath();
      ctx.arc(10 * s, shoulderY + 10 * s, 4.4 * s, 0, Math.PI * 2);
      ctx.lineWidth = 2.6 * s; ctx.strokeStyle = '#c9a86a'; ctx.stroke();
    }
  },
};

export function drawUnitFigure(ctx, unit, x, y, scale, time) {
  const s = scale * (unit.boss ? 1.78 : unit.silhouette === 'brute' ? 1.18 : 1);
  ctx.save();
  ctx.translate(x, y);
  // Ground shadow and team ring.
  ctx.beginPath();
  ctx.ellipse(0, 2 * s, 17 * s, 6 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(10,14,20,0.42)';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, 2 * s, 17 * s, 6 * s, 0, 0, Math.PI * 2);
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = unit.side === 'hero' ? 'rgba(64,224,208,0.9)' : 'rgba(255,92,72,0.9)';
  ctx.stroke();
  const facing = unit.facing && unit.facing.x < 0 ? -1 : 1;
  ctx.scale(facing, 1);
  const bob = unit.animating ? 0 : Math.sin(time * 2.2 + unit.id * 1.7) * 1.1;
  ctx.translate(0, bob);
  if (unit.flash > 0) {
    ctx.shadowColor = 'rgba(255,240,200,0.95)';
    ctx.shadowBlur = 18;
  }
  const draw = SILHOUETTES[unit.silhouette] || SILHOUETTES.husk;
  draw(ctx, unit, s);
  ctx.restore();
}

const STATUS_ICONS = [
  ['burning', 'B', '#ff7a2e'], ['soaked', 'S', '#35a3b8'], ['stunned', '✦', '#ffd166'],
  ['marked', '◎', '#ff5c48'], ['rooted', 'R', '#7ac74f'], ['overwatch', '◉', '#ffe9a8'],
];

export function drawUnitOverhead(ctx, unit, x, y, scale) {
  const w = unit.boss ? 78 : 40;
  const top = y - (unit.boss ? 128 : 82) * scale;
  // HP bar with shield overlay.
  ctx.fillStyle = 'rgba(10,14,20,0.78)';
  ctx.fillRect(x - w / 2 - 1, top - 1, w + 2, 9);
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = unit.side === 'hero' ? '#3fd68f' : '#ff5c48';
  if (frac < 0.3) ctx.fillStyle = '#ffb03c';
  ctx.fillRect(x - w / 2, top, w * frac, 7);
  if (unit.shield > 0) {
    ctx.fillStyle = 'rgba(159,216,255,0.95)';
    ctx.fillRect(x - w / 2, top - 4, Math.min(w, unit.shield * 3), 3);
  }
  // AP pips for heroes.
  if (unit.side === 'hero' && unit.ap !== undefined) {
    for (let i = 0; i < 2; i++) {
      circle(ctx, x - 6 + i * 12, top + 15, 3.6, i < unit.ap ? '#ffd166' : 'rgba(255,255,255,0.25)');
    }
  }
  // Status icons in a row above the bar.
  let ix = x - w / 2;
  ctx.font = 'bold 10px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [keyName, glyph, color] of STATUS_ICONS) {
    if (!unit.status[keyName]) continue;
    circle(ctx, ix + 7, top - 12, 7, 'rgba(10,14,20,0.85)');
    ctx.fillStyle = color;
    ctx.fillText(glyph, ix + 7, top - 11.5);
    ix += 16;
  }
  if (unit.panicked) {
    circle(ctx, ix + 7, top - 12, 7, 'rgba(10,14,20,0.85)');
    ctx.fillStyle = '#ff5c48';
    ctx.fillText('!', ix + 7, top - 11.5);
  }
}

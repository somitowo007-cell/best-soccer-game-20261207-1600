// Ball and player physics for Harbour Lights Soccer.
// One file, one job: move bodies, resolve kicks, tackles and goalmouths.

import { PITCH, TUNING, clamp } from './config.js';

export function createBall(x, y) {
  return { x, y, vx: 0, vy: 0, z: 0, vz: 0, spin: 0 };
}

export function createPlayer(team, index, x, y) {
  return {
    team, index, x, y, vx: 0, vy: 0,
    stamina: 100, facing: team === 'home' ? 0 : Math.PI,
    hasBall: false, kickCooldown: 0, tackleCooldown: 0,
    homeX: x, homeY: y,
  };
}

// A soft push so players never overlap: cheap circle separation.
export function separatePlayers(players) {
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = TUNING.playerRadius * 2;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
      }
    }
  }
}

// Move a player by a unit direction; sprinting drains stamina, walking restores it.
// `speedOverride` caps the speed (the keeper reacts slowly to a fast shot).
export function movePlayer(p, dx, dy, dt, sprinting, speedOverride) {
  const full = sprinting && p.stamina > 1 ? TUNING.sprintSpeed : TUNING.walkSpeed;
  const speed = speedOverride !== undefined ? Math.min(full, speedOverride) : full;
  p.vx = dx * speed;
  p.vy = dy * speed;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (dx !== 0 || dy !== 0) p.facing = Math.atan2(dy, dx);
  if (sprinting && (dx !== 0 || dy !== 0)) {
    p.stamina = Math.max(0, p.stamina - TUNING.sprintDrain * dt);
  } else {
    p.stamina = Math.min(100, p.stamina + TUNING.staminaRegen * dt);
  }
  p.x = clamp(p.x, PITCH.x + 14, PITCH.x + PITCH.w - 14);
  p.y = clamp(p.y, PITCH.y + 14, PITCH.y + PITCH.h - 14);
  if (p.kickCooldown > 0) p.kickCooldown -= dt;
  if (p.tackleCooldown > 0) p.tackleCooldown -= dt;
}

// Dribble: the ball sticks a step ahead of its owner, at the owner's pace.
export function dribbleBall(ball, owner) {
  const ox = Math.cos(owner.facing);
  const oy = Math.sin(owner.facing);
  ball.x = owner.x + ox * (TUNING.playerRadius + TUNING.ballRadius + 2);
  ball.y = owner.y + oy * (TUNING.playerRadius + TUNING.ballRadius + 2);
  ball.vx = owner.vx * 0.9;
  ball.vy = owner.vy * 0.9;
}

// Step the free ball: friction, bounce off the touchlines, goalmouths open.
// Returns 'home' | 'away' | null when the ball crosses a goal line inside the posts.
export function stepBall(ball, dt) {
  const damp = Math.exp(-TUNING.ballFriction * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.02;

  // A goalmouth is open: a ball inside the posts flies into the net (a goal
  // counts once its centre is past the line plus the goal depth). Anywhere
  // else the ball bounces off the touchlines.
  const inMouth = Math.abs(ball.y - (PITCH.y + PITCH.h / 2)) < PITCH.goalHalf;
  if (ball.x - TUNING.ballRadius < PITCH.x) {
    if (inMouth && ball.x < PITCH.x - PITCH.goalDepth) return 'away';
    if (!inMouth) { ball.x = PITCH.x + TUNING.ballRadius; ball.vx = Math.abs(ball.vx) * 0.55; }
  }
  if (ball.x + TUNING.ballRadius > PITCH.x + PITCH.w) {
    if (inMouth && ball.x > PITCH.x + PITCH.w + PITCH.goalDepth) return 'home';
    if (!inMouth) { ball.x = PITCH.x + PITCH.w - TUNING.ballRadius; ball.vx = -Math.abs(ball.vx) * 0.55; }
  }
  if (ball.y - TUNING.ballRadius < PITCH.y) { ball.y = PITCH.y + TUNING.ballRadius; ball.vy = Math.abs(ball.vy) * 0.55; }
  if (ball.y + TUNING.ballRadius > PITCH.y + PITCH.h) { ball.y = PITCH.y + PITCH.h - TUNING.ballRadius; ball.vy = -Math.abs(ball.vy) * 0.55; }
  return null;
}

// A loose ball is claimed by the nearest player inside the pickup radius.
// A fast ball (a shot) is nearly uncatchable: only a point-blank block stops it,
// so shots on goal beat a keeper who is standing on his line.
export function claimBall(ball, players) {
  const speed = Math.hypot(ball.vx, ball.vy);
  const reach = speed > 420 ? 12 : 26;
  let best = null;
  let bestD = reach;
  for (const p of players) {
    const d = Math.hypot(ball.x - p.x, ball.y - p.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

// Kick the ball from a player toward a point, with speed and a little lift.
export function kickBall(ball, from, tx, ty, speed) {
  const dx = tx - from.x;
  const dy = ty - from.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * speed;
  ball.vy = (dy / d) * speed;
  ball.vz = speed > 600 ? 130 : 40;
  from.hasBall = false;
  from.kickCooldown = 0.35;
}

// A defender's tackle: win the ball back when close and the cooldown is clear.
export function tryTackle(ball, defender, owner) {
  if (!owner || defender.kickCooldown > 0 || defender.tackleCooldown > 0) return false;
  const d = Math.hypot(ball.x - defender.x, ball.y - defender.y);
  if (d < TUNING.playerRadius + TUNING.ballRadius + 8) {
    owner.hasBall = false;
    defender.hasBall = true;
    defender.tackleCooldown = 0.8;
    dribbleBall(ball, defender);
    return true;
  }
  return false;
}

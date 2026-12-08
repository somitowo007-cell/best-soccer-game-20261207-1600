// Team AI for Harbour Lights Soccer: keepers, chasers, support runs.
// One file, one job: decide where every non-controlled player runs each frame.

import { PITCH, TUNING, clamp, dist } from './config.js';
import { movePlayer, dribbleBall } from './physics.js';

function steer(p, tx, ty, dt, sprint, speedOverride) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) { movePlayer(p, 0, 0, dt, false); return; }
  movePlayer(p, dx / d, dy / d, dt, sprint && d > 60, speedOverride);
}

// The keeper shuffles along his line, tracking the ball, and rushes out on loose balls.
// He reacts slowly to a struck shot: a ball flying at him gives him little time to
// get set, so a well-placed shot beats him.
export function keeperAI(p, ball, dt) {
  const goalX = p.team === 'home' ? PITCH.x + 16 : PITCH.x + PITCH.w - 16;
  const midY = PITCH.y + PITCH.h / 2;
  const ballSpeed = Math.hypot(ball.vx, ball.vy);
  const reactionCap = ballSpeed > 420 ? 120 : undefined;
  const ballNear = dist(ball.x, ball.y, goalX, midY) < 190 && Math.abs(ball.vx) < 260;
  const ty = clamp(ball.y, midY - 70, midY + 70);
  if (ballNear && !p.hasBall) steer(p, goalX + (p.team === 'home' ? 14 : -14), ball.y, dt, false, reactionCap);
  else steer(p, goalX, ty, dt, false, reactionCap);
}

// An outfield AI with the ball: dribble upfield, pass when pressed, shoot when close.
export function attackerAI(p, ball, mates, foes, dt, onKick) {
  const goalX = p.team === 'home' ? PITCH.x + PITCH.w : PITCH.x;
  const goalY = PITCH.y + PITCH.h / 2;
  const dGoal = dist(p.x, p.y, goalX, goalY);
  const presser = foes.reduce((best, f) => {
    const d = dist(f.x, f.y, p.x, p.y);
    return d < best.d ? { f, d } : best;
  }, { f: null, d: 999 });
  if (dGoal < 260 && p.kickCooldown <= 0) {
    onKick(p, goalX, goalY + (Math.random() - 0.5) * 70, TUNING.shootPower);
    return;
  }
  if (presser.d < 55 && p.kickCooldown <= 0) {
    // Pass to the mate furthest upfield who is not marked.
    let bestMate = null;
    let bestScore = -1;
    for (const m of mates) {
      if (m === p || m.index === 0) continue;
      const upfield = p.team === 'home' ? m.x : -m.x;
      const marked = foes.some((f) => dist(f.x, f.y, m.x, m.y) < 60);
      const score = upfield - (marked ? 400 : 0) - dist(m.x, m.y, p.x, p.y) * 0.3;
      if (score > bestScore) { bestScore = score; bestMate = m; }
    }
    if (bestMate) { onKick(p, bestMate.x, bestMate.y, TUNING.passSpeed); return; }
  }
  // Dribble toward goal, veering away from the nearest presser.
  let tx = goalX;
  let ty = goalY + Math.sin(p.index * 2.1) * 60;
  if (presser.f) {
    tx += (p.x - presser.f.x) * 0.4;
    ty += (p.y - presser.f.y) * 0.4;
  }
  steer(p, tx, ty, dt, false);
  dribbleBall(ball, p);
}

// An outfield AI without the ball: press it, or hold a support shape.
export function defenderAI(p, ball, owner, mates, dt) {
  const myGoalX = p.team === 'home' ? PITCH.x : PITCH.x + PITCH.w;
  const isClosest = mates.every((m) => m === p || m.index === 0 || dist(m.x, m.y, ball.x, ball.y) >= dist(p.x, p.y, ball.x, ball.y));
  if (owner && owner.team !== p.team && isClosest) {
    steer(p, ball.x, ball.y, dt, true);
    return;
  }
  if (!owner) {
    steer(p, ball.x, ball.y, dt, dist(p.x, p.y, ball.x, ball.y) > 120);
    return;
  }
  // Hold shape: halfway between home spot and the ball, goal-side.
  const hx = p.homeX + (ball.x - p.homeX) * 0.35;
  const hy = p.homeY + (ball.y - p.homeY) * 0.35;
  const gx = clamp(hx, Math.min(p.homeX, myGoalX + 40), Math.max(p.homeX, myGoalX - 40));
  steer(p, gx, hy, dt, false);
}

// Run every AI player for one frame. The human's controlled player is skipped.
export function runTeamAI(players, ball, owner, controlled, dt, onKick) {
  for (const p of players) {
    if (p === controlled) continue;
    const mates = players.filter((q) => q.team === p.team);
    const foes = players.filter((q) => q.team !== p.team);
    if (p.index === 0) { keeperAI(p, ball, dt); continue; }
    if (p.hasBall) attackerAI(p, ball, mates, foes, dt, onKick);
    else defenderAI(p, ball, owner, mates, dt);
  }
}

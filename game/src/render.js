// Canvas rendering for Harbour Lights Soccer: pitch, crowd, players, HUD.
// One file, one job: draw the whole match state, frame by frame.

import { PITCH, VIEW_W, VIEW_H, TEAMS, TUNING } from './config.js';
import { PHASE } from './match.js';

// A fixed crowd: seat dots around the pitch, each with a colour and a phase.
const CROWD = [];
for (let i = 0; i < 420; i++) {
  const side = i % 4;
  const t = (i * 0.6180339887) % 1;
  let x, y;
  if (side === 0) { x = 30 + t * 1220; y = 26 + ((i * 37) % 44); }
  else if (side === 1) { x = 30 + t * 1220; y = 660 + ((i * 53) % 34); }
  else if (side === 2) { x = 24 + ((i * 29) % 34); y = 90 + t * 540; }
  else { x = 1222 + ((i * 41) % 34); y = 90 + t * 540; }
  const palette = ['#e8d44d', '#e86a92', '#7ec8e3', '#f2f2f2', '#ff9d5c', '#9be15d'];
  CROWD.push({ x, y, color: palette[i % palette.length], phase: (i * 0.37) % (Math.PI * 2) });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPitch(ctx, time) {
  const { x, y, w, h } = PITCH;
  // Mowing stripes.
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e4f' : '#2a8f47';
    ctx.fillRect(x + (i * w) / 10, y, w / 10, h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty and six-yard boxes, both ends.
  for (const dir of [1, -1]) {
    const bx = dir === 1 ? x : x + w;
    const s = dir;
    ctx.strokeRect(dir === 1 ? x : x + w - 150, y + h / 2 - 130, 150, 260);
    ctx.strokeRect(dir === 1 ? x : x + w - 62, y + h / 2 - 70, 62, 140);
    ctx.beginPath();
    ctx.arc(bx + s * 108, y + h / 2, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner arcs.
  for (const [cx, cy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Goals: posts and net, drawn behind the line so the ball reads crossing it.
  for (const dir of [1, -1]) {
    const gx = dir === 1 ? x : x + w;
    const gy = y + h / 2;
    const d = PITCH.goalDepth;
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(dir === 1 ? gx - d : gx, gy - PITCH.goalHalf, d, PITCH.goalHalf * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(dir === 1 ? gx - (d * i) / 4 : gx + (d * i) / 4, gy - PITCH.goalHalf);
      ctx.lineTo(dir === 1 ? gx - (d * i) / 4 : gx + (d * i) / 4, gy + PITCH.goalHalf);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(gx, gy - PITCH.goalHalf); ctx.lineTo(gx, gy + PITCH.goalHalf);
    ctx.stroke();
  }
}

function drawCrowd(ctx, time, excite) {
  for (const c of CROWD) {
    const jump = excite * Math.abs(Math.sin(time * 6 + c.phase)) * 7;
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.arc(c.x, c.y - jump, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayer(ctx, p, isControlled, time) {
  const team = TEAMS[p.team];
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x + 3, p.y + 10, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled-player ring.
  if (isControlled) {
    ctx.strokeStyle = '#ffe14d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, TUNING.playerRadius + 6, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Body: shirt circle, head, number.
  ctx.fillStyle = team.shirt;
  ctx.beginPath();
  ctx.arc(p.x, p.y, TUNING.playerRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#f6c89f';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 4, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = team.number;
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.index + 1), p.x, p.y + 6);
  // Facing tick.
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + Math.cos(p.facing) * 17, p.y + Math.sin(p.facing) * 17);
  ctx.stroke();
  // Stamina bar under the controlled player.
  if (isControlled) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(p.x - 18, p.y + 20, 36, 5);
    ctx.fillStyle = p.stamina > 30 ? '#7CFC00' : '#ff5a3c';
    ctx.fillRect(p.x - 18, p.y + 20, 36 * (p.stamina / 100), 5);
  }
}

function drawBall(ctx, ball, time) {
  const lift = ball.z || 0;
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 2, ball.y + 7, 8, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = ball.y - lift * 0.12;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, by, TUNING.ballRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1c1c1c';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Classic pentagon patches, rotating with the spin.
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(ball.x, by, 3, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const a = ball.spin + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(a) * 5.5, by + Math.sin(a) * 5.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawScoreboard(ctx, match) {
  const s = match.state;
  const cx = VIEW_W / 2;
  ctx.fillStyle = 'rgba(8,20,14,0.88)';
  roundRect(ctx, cx - 210, 8, 420, 52, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`${TEAMS.home.short}  ${s.scoreHome} — ${s.scoreAway}  ${TEAMS.away.short}`, cx, 26);
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = '#ffe14d';
  const clock = s.phase === PHASE.FULLTIME ? 'FT 90:00' : match.matchClockText();
  ctx.fillText(clock, cx, 47);
  // Team colour chips.
  ctx.fillStyle = TEAMS.home.shirt;
  ctx.fillRect(cx - 200, 22, 12, 12);
  ctx.fillStyle = TEAMS.away.shirt;
  ctx.fillRect(cx + 188, 22, 12, 12);
  // Half label.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(s.phase === PHASE.FULLTIME ? 'FULL TIME' : s.clock < 60 ? '1ST HALF' : '2ND HALF', 16, 30);
  ctx.textAlign = 'right';
  ctx.fillText('CUP FINAL', VIEW_W - 16, 30);
}

function drawControlsHint(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  roundRect(ctx, 12, VIEW_H - 34, 560, 24, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('WASD / arrows move · SHIFT sprint · SPACE shoot · P or click pass · R restart', 22, VIEW_H - 22);
}

function banner(ctx, title, sub, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, VIEW_H / 2 - 78, VIEW_W, 156);
  ctx.fillStyle = color;
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, VIEW_W / 2, VIEW_H / 2 - 22);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(sub, VIEW_W / 2, VIEW_H / 2 + 38);
}

export function render(ctx, match, time) {
  const s = match.state;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#0c1f16';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Stands.
  ctx.fillStyle = '#17301f';
  ctx.fillRect(0, 0, VIEW_W, 92);
  ctx.fillRect(0, 628, VIEW_W, 92);
  ctx.fillRect(0, 0, 62, VIEW_H);
  ctx.fillRect(VIEW_W - 62, 0, 62, VIEW_H);
  drawCrowd(ctx, time, s.crowdExcite);
  drawPitch(ctx, time);

  const flash = s.goalFlash > 0 ? s.goalFlash * 0.12 : 0;
  if (flash > 0) {
    ctx.fillStyle = `rgba(255,225,77,${flash})`;
    ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  }

  for (const p of s.players) drawPlayer(ctx, p, p === s.controlled && s.phase === PHASE.PLAY, time);
  drawBall(ctx, s.ball, time);
  drawScoreboard(ctx, match);
  drawControlsHint(ctx);

  if (s.phase === PHASE.TITLE) {
    ctx.fillStyle = 'rgba(6,18,12,0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#ffe14d';
    ctx.font = 'bold 76px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HARBOUR LIGHTS', VIEW_W / 2, 250);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 76px sans-serif';
    ctx.fillText('SOCCER', VIEW_W / 2, 330);
    ctx.font = 'bold 26px sans-serif';
    ctx.fillStyle = '#7ee8d3';
    ctx.fillText('HARBOUR LIGHTS  vs  CANYON ROVERS — CUP FINAL', VIEW_W / 2, 400);
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px sans-serif';
    ctx.fillText('Press any key or click to kick off — 2 minutes, first to the final whistle wins', VIEW_W / 2, 452);
    ctx.font = '16px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillText('WASD / arrows move · SHIFT sprint (watch stamina) · SPACE shoot · P or click pass', VIEW_W / 2, 490);
  }

  if (s.phase === PHASE.GOAL) {
    banner(ctx, 'GOAL!', s.message, '#ffe14d');
  }

  if (s.phase === PHASE.FULLTIME) {
    ctx.fillStyle = 'rgba(6,18,12,0.78)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FULL TIME', VIEW_W / 2, 240);
    ctx.fillStyle = '#ffe14d';
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText(`${TEAMS.home.short} ${s.scoreHome} — ${s.scoreAway} ${TEAMS.away.short}`, VIEW_W / 2, 320);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(match.resultText(), VIEW_W / 2, 380);
    ctx.font = '20px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('Press R to play again', VIEW_W / 2, 436);
  }
}

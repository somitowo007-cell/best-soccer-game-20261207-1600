// Harbour Lights Soccer — bootstrap and game loop.
// One file, one job: wire canvas, input, audio, match and renderer together.

import { VIEW_W, VIEW_H } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createMatch } from './match.js';
import { render } from './render.js';
import { applyShot, shotFromUrl } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = VIEW_W * dpr;
  canvas.height = VIEW_H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

const input = createInput(canvas);
const audio = createAudio();
const match = createMatch(audio);

const shot = shotFromUrl();
if (shot) applyShot(match, shot);

let last = performance.now();
let time = 0;
let lastPhase = match.state.phase;

function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  time += dt;
  fitCanvas();
  const snap = input.poll();
  if (snap.any) audio.unlock();
  match.update(snap, dt);
  render(ctx, match, time);
  // Announce phase changes for screen readers.
  if (match.state.phase !== lastPhase) {
    lastPhase = match.state.phase;
    if (lastPhase === 'goal') status.textContent = match.state.message;
    if (lastPhase === 'fulltime') status.textContent = `Full time. Harbour Lights ${match.state.scoreHome}, Canyon Rovers ${match.state.scoreAway}. ${match.resultText()}`;
    if (lastPhase === 'play') status.textContent = 'Kick off.';
  }
  requestAnimationFrame(frame);
}

fitCanvas();
window.addEventListener('resize', fitCanvas);
requestAnimationFrame(frame);

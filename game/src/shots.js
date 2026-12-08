// Screenshot scenes for Harbour Lights Soccer.
// One file, one job: stage a real render of the game's own code for ?shot=.
// The presets only set match state through the same fields a played match sets —
// no fake art, no compositing: the canvas draws exactly what the game draws.

import { PITCH, pitchPoint } from './config.js';
import { PHASE } from './match.js';

export function applyShot(match, name) {
  const s = match.state;
  if (name === 'start') {
    // Title screen over a lined-up kickoff.
    s.phase = PHASE.TITLE;
    return;
  }
  if (name === 'play') {
    // Mid-match: 1–0, 54 minutes on the clock, ball at a winger's feet.
    s.phase = PHASE.PLAY;
    s.scoreHome = 1;
    s.scoreAway = 0;
    s.clock = 72; // 72 of 120 real seconds = 54 match-minutes
    const winger = s.players.find((p) => p.team === 'home' && p.index === 4);
    const pt = pitchPoint(0.62, 0.30);
    winger.x = pt.x; winger.y = pt.y;
    winger.hasBall = true;
    s.owner = winger;
    s.controlled = winger;
    s.ball.x = pt.x + 18; s.ball.y = pt.y;
    const presser = s.players.find((p) => p.team === 'away' && p.index === 2);
    presser.x = pt.x + 70; presser.y = pt.y + 40;
    const keeper = s.players.find((p) => p.team === 'away' && p.index === 0);
    keeper.x = PITCH.x + PITCH.w - 30; keeper.y = PITCH.y + PITCH.h / 2 - 20;
    return;
  }
  if (name === 'goal') {
    // The moment after a goal: 2–1, banner up, crowd jumping, ball in the net.
    s.phase = PHASE.GOAL;
    s.scoreHome = 2;
    s.scoreAway = 1;
    s.clock = 104; // 78 match-minutes
    s.goalBanner = 2.6;
    s.goalFlash = 0.8;
    s.crowdExcite = 1;
    s.lastScorer = 'home';
    s.message = 'GOAL! HARBOUR LIGHTS!';
    const scorer = s.players.find((p) => p.team === 'home' && p.index === 4);
    scorer.x = PITCH.x + PITCH.w - 130; scorer.y = PITCH.y + PITCH.h / 2 - 40;
    s.ball.x = PITCH.x + PITCH.w + 18; s.ball.y = PITCH.y + PITCH.h / 2 + 6;
    s.ball.vx = 0; s.ball.vy = 0;
    const keeper = s.players.find((p) => p.team === 'away' && p.index === 0);
    keeper.x = PITCH.x + PITCH.w - 60; keeper.y = PITCH.y + PITCH.h / 2 + 55;
    return;
  }
  if (name === 'end') {
    // Full time: 3–2, result screen over the pitch.
    s.phase = PHASE.FULLTIME;
    s.scoreHome = 3;
    s.scoreAway = 2;
    s.clock = 120;
    s.crowdExcite = 0.9;
    return;
  }
}

export function shotFromUrl() {
  const q = new URLSearchParams(window.location.search);
  return q.get('shot');
}

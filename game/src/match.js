// Match state for Harbour Lights Soccer: clock, score, phases, kickoffs.
// One file, one job: own the match lifecycle from title screen to full time.

import { PITCH, MATCH_SECONDS, TEAM_SIZE, TEAMS, FORMATIONS, pitchPoint, TUNING } from './config.js';
import { createBall, createPlayer, claimBall, stepBall, dribbleBall, kickBall, tryTackle, separatePlayers, movePlayer } from './physics.js';
import { runTeamAI } from './ai.js';

export const PHASE = {
  TITLE: 'title',
  PLAY: 'play',
  GOAL: 'goal',
  FULLTIME: 'fulltime',
};

export function createMatch(audio) {
  const state = {
    phase: PHASE.TITLE,
    clock: 0, // real seconds of play
    scoreHome: 0,
    scoreAway: 0,
    goalBanner: 0, // seconds left showing the GOAL banner
    lastScorer: null,
    goalFlash: 0,
    players: [],
    ball: createBall(0, 0),
    owner: null,
    ownerHold: 0, // seconds the current owner has held the ball
    controlled: null,
    crowdExcite: 0,
    message: '',
  };

  function lineUp(attackingHome) {
    state.players = [];
    for (const side of ['home', 'away']) {
      FORMATIONS[side].forEach(([fx, fy], i) => {
        const pt = pitchPoint(fx, fy);
        state.players.push(createPlayer(side, i, pt.x, pt.y));
      });
    }
    const cx = PITCH.x + PITCH.w / 2;
    const cy = PITCH.y + PITCH.h / 2;
    state.ball = createBall(cx, cy);
    // Kickoff taker stands on the ball; the other team's striker waits offside of the centre.
    const taker = state.players.find((p) => p.team === (attackingHome ? 'home' : 'away') && p.index === 4);
    taker.x = cx - (attackingHome ? 20 : -20);
    taker.y = cy;
    taker.hasBall = true;
    state.owner = taker;
    state.controlled = state.players.find((p) => p.team === 'home' && p.index === 3);
    state.controlled.hasBall = false;
  }

  function startMatch() {
    state.scoreHome = 0;
    state.scoreAway = 0;
    state.clock = 0;
    state.goalBanner = 0;
    state.lastScorer = null;
    state.crowdExcite = 0;
    lineUp(true);
    state.phase = PHASE.PLAY;
    audio.whistle(false);
  }

  function onGoal(scoringTeam) {
    if (scoringTeam === 'home') state.scoreHome++;
    else state.scoreAway++;
    state.lastScorer = scoringTeam;
    state.phase = PHASE.GOAL;
    state.goalBanner = 2.6;
    state.crowdExcite = 1;
    state.goalFlash = 1;
    state.message = scoringTeam === 'home' ? 'GOAL! HARBOUR LIGHTS!' : 'GOAL! CANYON ROVERS!';
    audio.goalCheer();
    audio.whistle(false);
  }

  function endMatch() {
    state.phase = PHASE.FULLTIME;
    state.crowdExcite = state.scoreHome > state.scoreAway ? 0.9 : 0.3;
    audio.whistle(true);
  }

  function kickoffAfterGoal() {
    lineUp(state.lastScorer !== 'home');
    state.phase = PHASE.PLAY;
  }

  // The human controls the home outfielder nearest the ball (auto-switch on turnovers).
  function pickControlled() {
    const outfield = state.players.filter((p) => p.team === 'home' && p.index !== 0);
    if (state.owner && state.owner.team === 'home' && state.owner.index !== 0) {
      state.controlled = state.owner;
      return;
    }
    let best = state.controlled;
    let bestD = Infinity;
    for (const p of outfield) {
      const d = Math.hypot(p.x - state.ball.x, p.y - state.ball.y);
      if (d < bestD) { bestD = d; best = p; }
    }
    state.controlled = best;
  }

  function humanAction(input, dt) {
    const p = state.controlled;
    if (!p) return;
    movePlayer(p, input.moveX, input.moveY, dt, input.sprint);
    if (p.hasBall) dribbleBall(state.ball, p);
    if (input.shoot && p.hasBall && p.kickCooldown <= 0) {
      const goalX = PITCH.x + PITCH.w;
      const goalY = PITCH.y + PITCH.h / 2;
      kickBall(state.ball, p, goalX, goalY + (Math.random() - 0.5) * 80, TUNING.shootPower);
      state.owner = null;
      audio.kick();
    }
    if ((input.pass || input.click) && p.hasBall && p.kickCooldown <= 0) {
      let tx;
      let ty;
      if (input.click) { tx = input.mouseX; ty = input.mouseY; }
      else {
        // Pass to the best-placed mate: furthest upfield, least marked.
        const mates = state.players.filter((q) => q.team === 'home' && q !== p && q.index !== 0);
        const foes = state.players.filter((q) => q.team === 'away');
        let bestMate = mates[0];
        let bestScore = -Infinity;
        for (const m of mates) {
          const marked = foes.some((f) => Math.hypot(f.x - m.x, f.y - m.y) < 70);
          const score = m.x - (marked ? 500 : 0) - Math.hypot(m.x - p.x, m.y - p.y) * 0.4;
          if (score > bestScore) { bestScore = score; bestMate = m; }
        }
        tx = bestMate.x; ty = bestMate.y;
      }
      kickBall(state.ball, p, tx, ty, TUNING.passSpeed);
      state.owner = null;
      audio.pass();
    }
  }

  function aiKick(p, tx, ty, speed) {
    kickBall(state.ball, p, tx, ty, speed);
    state.owner = null;
    audio.kick();
  }

  function update(input, dt) {
    if (state.phase === PHASE.TITLE) {
      if (input.any || input.restart) startMatch();
      return;
    }
    if (state.phase === PHASE.FULLTIME) {
      if (input.restart) startMatch();
      return;
    }
    if (state.phase === PHASE.GOAL) {
      state.goalBanner -= dt;
      state.goalFlash = Math.max(0, state.goalFlash - dt * 0.6);
      state.crowdExcite = Math.max(0.2, state.crowdExcite - dt * 0.25);
      if (state.goalBanner <= 0) kickoffAfterGoal();
      return;
    }

    // PLAY
    state.clock += dt;
    if (state.clock >= MATCH_SECONDS) { endMatch(); return; }
    state.crowdExcite = Math.max(0, state.crowdExcite - dt * 0.05);

    pickControlled();
    humanAction(input, dt);
    runTeamAI(state.players, state.ball, state.owner, state.controlled, dt, aiKick);

    // A keeper who catches the ball holds it briefly, then bowls it out to a
    // mate upfield — he never just stands on it.
    if (state.owner && state.owner.index === 0) {
      state.ownerHold += dt;
      if (state.ownerHold > 1.0) {
        const mates = state.players.filter((q) => q.team === state.owner.team && q.index !== 0);
        const upfield = mates.sort((a, b) => (state.owner.team === 'home' ? b.x - a.x : a.x - b.x))[0];
        kickBall(state.ball, state.owner, upfield.x, upfield.y, TUNING.passSpeed);
        state.owner = null;
        state.ownerHold = 0;
        audio.pass();
      }
    } else {
      state.ownerHold = 0;
    }

    // Defenders near the ball carrier win it back with a tackle.
    if (state.owner) {
      const foes = state.players.filter((q) => q.team !== state.owner.team);
      for (const f of foes) {
        if (tryTackle(state.ball, f, state.owner)) {
          state.owner = f;
          audio.bounce();
          break;
        }
      }
    }

    if (state.owner) {
      dribbleBall(state.ball, state.owner);
    } else {
      const scorer = stepBall(state.ball, dt);
      if (scorer) { onGoal(scorer); return; }
      const claimer = claimBall(state.ball, state.players);
      if (claimer) {
        claimer.hasBall = true;
        state.owner = claimer;
        if (claimer.team === 'home') pickControlled();
      }
    }
    separatePlayers(state.players);
  }

  function matchClockText() {
    const mins = Math.floor((state.clock / MATCH_SECONDS) * 90);
    const secs = Math.floor(((state.clock / MATCH_SECONDS) * 90 * 60) % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function resultText() {
    if (state.scoreHome > state.scoreAway) return 'HARBOUR LIGHTS WIN THE CUP!';
    if (state.scoreAway > state.scoreHome) return 'CANYON ROVERS TAKE IT. REMATCH?';
    return 'ALL SQUARE — A DRAW AT FULL TIME.';
  }

  lineUp(true);
  return {
    state, PHASE, update, startMatch, matchClockText, resultText,
    homeName: TEAMS.home.name, awayName: TEAMS.away.name,
  };
}

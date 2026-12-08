// Harbour Lights Soccer — pitch, teams and tuning constants.
// One file, one job: every number the rest of the game shares lives here.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// The pitch, in world units. The camera shows the whole pitch at once.
export const PITCH = {
  x: 90, y: 110, w: 1100, h: 500,
  goalDepth: 34, goalHalf: 62,
};

export const MATCH_SECONDS = 120; // real seconds of play = a full 90 match-minutes
export const TEAM_SIZE = 5; // 1 keeper + 4 outfield, each side

export const TEAMS = {
  home: {
    name: 'Harbour Lights',
    short: 'HAR',
    shirt: '#17b6a4', shorts: '#0d5c55', socks: '#e8f6f3',
    trim: '#ffffff', number: '#06231f',
  },
  away: {
    name: 'Canyon Rovers',
    short: 'CAN',
    shirt: '#f4762b', shorts: '#3a2a1c', socks: '#ffd9b8',
    trim: '#2b1608', number: '#2b1608',
  },
};

export const TUNING = {
  playerRadius: 13,
  ballRadius: 8,
  walkSpeed: 235,
  sprintSpeed: 330,
  sprintDrain: 34, // stamina per second while sprinting
  staminaRegen: 22, // stamina per second while not sprinting
  ballFriction: 0.62, // per second, exponential
  kickSpeed: 520,
  passSpeed: 430,
  shootPower: 780,
  aiReaction: 0.12,
  keeperReach: 46,
};

export const FORMATIONS = {
  // Kickoff spots, home attacks right, away attacks left. [x, y] in pitch units.
  home: [
    [0.06, 0.50], // keeper
    [0.24, 0.20], [0.24, 0.80], [0.36, 0.50], [0.44, 0.32],
  ],
  away: [
    [0.94, 0.50],
    [0.76, 0.20], [0.76, 0.80], [0.64, 0.50], [0.56, 0.68],
  ],
};

export function pitchPoint(fx, fy) {
  return { x: PITCH.x + fx * PITCH.w, y: PITCH.y + fy * PITCH.h };
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

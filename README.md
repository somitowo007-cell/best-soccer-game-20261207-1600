[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/somitowo007-cell/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/somitowo007-cell/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Harbour Lights Soccer

A complete 2D soccer game that runs in a desktop browser from static files, no network needed. Harbour Lights (teal) take on Canyon Rovers (orange) in a 2-minute cup final — 5-a-side, with keepers, stamina, passing, shooting, a crowd that erupts on every goal, and a full-time result screen.

## Play it

Serve `game/` with any static server and open `game/index.html`:

```sh
node serve.ts
# open http://localhost:8080
```

## Controls

- **WASD / arrow keys** — move the controlled player (yellow ring; auto-switches to the home outfielder nearest the ball)
- **Shift** — sprint (drains stamina, shown under your player; it refills when you walk)
- **Space** — shoot at the Rovers' goal
- **P or mouse click** — pass (P picks the best-placed teammate; a click passes toward that spot)
- **R** — restart after full time; any key kicks off from the title screen

## The match

- 2 real minutes = a full 90 match-minutes on the clock; the scoreboard shows score and time, and the match ends at the whistle with a result screen.
- Goals pause play for a celebration: a GOAL! banner, a jumping crowd and a cheer (synthesised WebAudio, no sound files).
- The away side plays its own game: keepers track the ball, defenders press and tackle, attackers dribble, pass when pressed and shoot when close.
- The ball bounces off the touchlines and goes in only through the goalmouth — cross the line inside the posts and it counts.

## Layout

- `main.ts` — the entry program (Node 22): copies `game/` and `screenshots/` to `/output` and writes `dossier.json` via `vendor/makefun-game.ts`
- `game/index.html` — the page; `game/src/` is the game, one file per job: `config.js` (pitch, teams, tuning), `input.js` (keyboard/mouse), `audio.js` (synthesised sounds), `physics.js` (ball, players, kicks, tackles), `ai.js` (keepers, chasers, support runs), `match.js` (clock, score, phases), `render.js` (pitch, crowd, players, scoreboard), `shots.js` (screenshot scenes via `?shot=`), `main.js` (loop)
- `screenshots/` — 4 real renders of the game's own code: kickoff, mid-match, goal, full time
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## Screenshots

The game stages its own screenshot scenes from the URL: `?shot=start`, `?shot=play`, `?shot=goal`, `?shot=end`. They set match state through the same fields a played match sets — no fake art.

<sub>Entered on [make.fun](https://make.fun/?ref=e1makj6j&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>

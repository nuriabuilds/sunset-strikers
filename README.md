# Sunset Strikers

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/nuriabuilds/sunset-strikers/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/nuriabuilds/sunset-strikers/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A complete, original 5-a-side soccer game that plays offline in a desktop
browser, built for make.fun's "Make the best soccer game" bounty
($100 in USDC).

Sunset Strikers (orange) take on Harbor Blues (blue) in a two-minute match
on a street pitch at golden hour: a marked pitch, two goals, a scoreboard
and a clock, and a match that ends at full time.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). No network request is made; all art is drawn in code and
all sounds are WebAudio.

- **WASD / arrows** — move the controlled player (white ring; switches to
  the teammate nearest the ball)
- **Space** — pass to the best teammate in your aim direction; in the final
  third, aiming at the goal shoots instead (the shot rises)
- **Click** — kick toward the click; clicking near the goal shoots
- **Shift** — sprint (drains stamina, shown under the controlled player
  and in the bottom bar)
- **M** — mute, **R** — restart

Passing, pressing, shooting and stamina reward shaping a move rather than
chasing the ball: teammates hold a shifted formation, the nearest two
opponents press, goalkeepers track the ball and rush a loose one, and a
sprinting defender can tackle the ball away. A goal brings confetti, a
crowd cheer and a GOAL! banner.

## Files

- `game/index.html` — page, scoreboard, dialogue bar and HUD
- `game/styles.css` — stage, top bar, banner, dialogue and HUD
- `game/pitch.js` — pitch geometry and painting (stripes, lines, goals,
  stands, floodlights, sunset sky)
- `game/ball.js` — ball physics, wall bounces, goal detection, lift
- `game/players.js` — teams, formations, control switching, stamina, AI
  (pressing, support, marking, goalkeepers) and trap/dribble/tackle
- `game/match.js` — clock, score, kickoff / goal / full-time phases
- `game/audio.js` — WebAudio kick, whistle and crowd cheer
- `game/shots.js` — deterministic screenshot states
  (`?shot=kickoff|attack|goal|fulltime`)
- `game/main.js` — bootstrap, input, game loop and HUD

Run the hand-in program: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`

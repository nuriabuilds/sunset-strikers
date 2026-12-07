// Deterministic screenshot states (?shot=...): the same setup every time,
// so the screenshots are real renders of the game's own code.
import { PITCH } from './pitch.js';
import { resetBall } from './ball.js';
import { resetPositions } from './players.js';

function place(teams, ball, setup) {
  resetPositions(teams);
  resetBall(ball);
  for (const p of teams.all) {
    const s = setup[p.team + ':' + p.num];
    if (s) { p.x = s[0]; p.y = s[1]; }
  }
  if (setup.ball) { ball.x = setup.ball[0]; ball.y = setup.ball[1]; }
}

export function applyShot(state, name) {
  const { teams, ball, match } = state;
  if (name === 'attack') {
    // Strikers on the break: winger driving at the Blues' box, support
    // arriving, keeper set. Scoreboard shows a 1-0 lead, clock 01:12.
    place(teams, ball, {
      'home:9': [880, 420], 'home:8': [760, 300], 'home:5': [640, 520],
      'home:4': [420, 280], 'home:1': [110, 400],
      'away:2': [980, 380], 'away:3': [1000, 520], 'away:7': [820, 470],
      'away:10': [700, 340], 'away:1': [1170, 400],
      ball: [905, 445],
    });
    match.scoreHome = 1; match.scoreAway = 0; match.clock = 72;
    match.phase = 'play';
    match.line = 'The Strikers break at speed — number 9 driving into the box, support arriving from the left.';
    teams.controlled = teams.home[4];
    return;
  }
  if (name === 'goal') {
    // The ball is inside the Blues' net, the scorer wheels away, the crowd
    // erupts. Scoreboard 2-0, clock 00:48.
    place(teams, ball, {
      'home:9': [1080, 380], 'home:8': [900, 300], 'home:5': [820, 520],
      'home:4': [500, 300], 'home:1': [110, 400],
      'away:2': [1010, 360], 'away:3': [1030, 520], 'away:7': [860, 470],
      'away:10': [720, 340], 'away:1': [1185, 430],
      ball: [1215, 400],
    });
    match.scoreHome = 2; match.scoreAway = 0; match.clock = 48;
    match.phase = 'goal'; match.phaseT = 0.6; match.scorer = 'home';
    match.line = 'GOAL! Sunset Strikers score — 2–0. The crowd is on its feet!';
    return;
  }
  if (name === 'fulltime') {
    // Full time: the cup decided 2-1, both teams walking off under the
    // floodlights.
    place(teams, ball, {
      'home:9': [700, 380], 'home:8': [620, 300], 'home:5': [560, 500],
      'home:4': [400, 320], 'home:1': [150, 400],
      'away:2': [760, 460], 'away:3': [820, 320], 'away:7': [660, 540],
      'away:10': [600, 420], 'away:1': [1130, 400],
      ball: [640, 400],
    });
    match.scoreHome = 2; match.scoreAway = 1; match.clock = 0;
    match.phase = 'over'; match.phaseT = 0;
    match.line = 'FULL TIME — Sunset Strikers win 2–1! The golden-hour cup is theirs. Press R to play again.';
    return;
  }
  // Default: kickoff.
  place(teams, ball, {});
  match.scoreHome = 0; match.scoreAway = 0; match.clock = 120;
  match.phase = 'kickoff'; match.phaseT = 0;
  match.line = 'Kickoff! Sunset Strikers in orange, Harbor Blues in blue. First to the final whistle wins the cup.';
  void PITCH;
}

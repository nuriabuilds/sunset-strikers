// The ball: friction, wall bounces, a little lift on shots, and goal detection.
import { PITCH } from './pitch.js';

export function createBall() {
  return { x: PITCH.cx, y: PITCH.cy, vx: 0, vy: 0, z: 0, vz: 0, r: 9, owner: null, lastTouch: null, heldBy: null, freeT: 0 };
}

export function resetBall(ball) {
  ball.x = PITCH.cx; ball.y = PITCH.cy;
  ball.vx = 0; ball.vy = 0; ball.z = 0; ball.vz = 0;
  ball.owner = null; ball.heldBy = null; ball.freeT = 0;
}

export function kick(ball, angle, power, lift = 0) {
  ball.vx = Math.cos(angle) * power;
  ball.vy = Math.sin(angle) * power;
  if (lift > 0) { ball.vz = lift; ball.z = Math.max(ball.z, 2); }
  ball.owner = null;
  ball.heldBy = null;
  ball.freeT = 0.35; // grace: the kicker cannot re-trap the ball at once
}

// Returns 'home' when the away goal is scored (home scores), 'away' when the
// home goal is scored, or null. Street rules: the ball stays in play off the
// top and bottom walls and off the goal line outside the mouth.
export function updateBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.freeT = Math.max(0, ball.freeT - dt);
  ball.vx *= Math.pow(0.35, dt);
  ball.vy *= Math.pow(0.35, dt);
  if (Math.abs(ball.vx) < 4) ball.vx = 0;
  if (Math.abs(ball.vy) < 4) ball.vy = 0;
  if (ball.z > 0 || ball.vz !== 0) {
    ball.z += ball.vz * dt;
    ball.vz -= 900 * dt;
    if (ball.z <= 0) { ball.z = 0; ball.vz = 0; }
  }
  const r = ball.r;
  if (ball.y < PITCH.y0 + r) { ball.y = PITCH.y0 + r; ball.vy = Math.abs(ball.vy) * 0.7; }
  if (ball.y > PITCH.y1 - r) { ball.y = PITCH.y1 - r; ball.vy = -Math.abs(ball.vy) * 0.7; }
  const inMouth = ball.y > PITCH.goalY0 + 2 && ball.y < PITCH.goalY1 - 2;
  if (ball.x < PITCH.x0 - PITCH.goalDepth + r) return 'away'; // into the home goal
  if (ball.x > PITCH.x1 + PITCH.goalDepth - r) return 'home'; // into the away goal
  if (ball.x < PITCH.x0 + r) {
    if (inMouth && ball.vx < 0) { /* travelling into the mouth: let it cross */ }
    else { ball.x = PITCH.x0 + r; ball.vx = Math.abs(ball.vx) * 0.7; }
  }
  if (ball.x > PITCH.x1 - r) {
    if (inMouth && ball.vx > 0) { /* travelling into the mouth: let it cross */ }
    else { ball.x = PITCH.x1 - r; ball.vx = -Math.abs(ball.vx) * 0.7; }
  }
  return null;
}

export function drawBall(ctx, ball) {
  const lift = ball.z;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 8, 10 - Math.min(4, lift * 0.06), 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ball: white with dark patches, so it reads at speed.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - lift, ball.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(ball.x - 3, ball.y - lift - 2, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ball.x + 4, ball.y - lift + 3, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ball.x + 1, ball.y - lift - 5, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(ball.x, ball.y - lift, ball.r, 0, Math.PI * 2); ctx.stroke();
}

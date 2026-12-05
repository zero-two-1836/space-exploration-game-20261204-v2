// How the survey ship looks: hull, cockpit glass, thruster glow and the
// engine trail it leaves behind. render.js calls these; nothing here moves.
import { SHIP } from './config.js';

/** The ship's silhouette: a swept survey dart with twin pods. `scale` enlarges it for title frames. */
export function drawShip(ctx, ship, time, scale) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (scale && scale !== 1) ctx.scale(scale, scale);
  const flicker = ship.thrusting ? 0.75 + Math.random() * 0.25 : 0;
  if (ship.thrusting) {
    const glow = ctx.createRadialGradient(-16, 0, 2, -16, 0, 30);
    glow.addColorStop(0, `rgba(255, 190, 80, ${0.85 * flicker})`);
    glow.addColorStop(0.5, `rgba(255, 110, 40, ${0.45 * flicker})`);
    glow.addColorStop(1, 'rgba(255, 110, 40, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(-16, 0, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255, 220, 140, ${0.95 * flicker})`;
    ctx.beginPath();
    ctx.moveTo(-14, -5);
    ctx.lineTo(-30 - Math.random() * 10, 0);
    ctx.lineTo(-14, 5);
    ctx.closePath();
    ctx.fill();
  }
  // Hull.
  const hull = ctx.createLinearGradient(0, -12, 0, 12);
  hull.addColorStop(0, '#dfe9f5');
  hull.addColorStop(0.5, '#8fa8c4');
  hull.addColorStop(1, '#4a6078');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(-6, -11);
  ctx.lineTo(-16, -16);
  ctx.lineTo(-13, -6);
  ctx.lineTo(-13, 6);
  ctx.lineTo(-16, 16);
  ctx.lineTo(-6, 11);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(10, 20, 40, 0.7)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Orange survey stripe.
  ctx.fillStyle = '#ff7a2a';
  ctx.fillRect(-4, -2.5, 14, 5);
  // Cockpit glass.
  const glass = ctx.createLinearGradient(8, -5, 16, 3);
  glass.addColorStop(0, '#bfe9ff');
  glass.addColorStop(1, '#2a7ab8');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(8, -5);
  ctx.lineTo(8, 5);
  ctx.closePath();
  ctx.fill();
  // Blinking beacon.
  const blink = (Math.sin(time * 4) + 1) / 2;
  ctx.fillStyle = `rgba(255, 80, 80, ${0.35 + blink * 0.65})`;
  ctx.beginPath();
  ctx.arc(-10, 0, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The fading engine trail behind the ship. */
export function drawTrail(ctx, ship) {
  for (const puff of ship.trail) {
    const alpha = Math.max(0, puff.life / puff.max) * 0.55;
    const size = 3 + (1 - puff.life / puff.max) * 9;
    const grad = ctx.createRadialGradient(puff.x, puff.y, 0, puff.x, puff.y, size);
    grad.addColorStop(0, `rgba(255, 170, 70, ${alpha})`);
    grad.addColorStop(1, 'rgba(255, 110, 40, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(puff.x, puff.y, size, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Impact sparks and pickup flashes. */
export function drawParticles(ctx, particles) {
  for (const p of particles) {
    const alpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = `rgba(255, 210, 110, ${alpha})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.5 * alpha + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A click-to-course marker: a small pulsing ring at the target. */
export function drawCourseTarget(ctx, target, time) {
  if (!target) return;
  const pulse = 8 + Math.sin(time * 5) * 2;
  ctx.strokeStyle = 'rgba(111, 211, 255, 0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(target.x, target.y, pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(target.x - 14, target.y);
  ctx.lineTo(target.x - 6, target.y);
  ctx.moveTo(target.x + 6, target.y);
  ctx.lineTo(target.x + 14, target.y);
  ctx.moveTo(target.x, target.y - 14);
  ctx.lineTo(target.x, target.y - 6);
  ctx.moveTo(target.x, target.y + 6);
  ctx.lineTo(target.x, target.y + 14);
  ctx.stroke();
}

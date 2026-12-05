// The in-play interface: the resource bar, the discovery log and the sector
// map. Log lines are wrapped to the panel, never cut mid-word.
import { INK, STATION, VIEW, WORLD } from './config.js';

const LOG_WIDTH = 430;
const LOG_X = 16;
const LOG_Y = 92;

/** Wrap `text` to lines that fit `maxWidth` at the current font. */
function wrapLines(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let current = '';
  for (const word of words) {
    const trial = current ? `${current} ${word}` : word;
    if (ctx.measureText(trial).width <= maxWidth || !current) current = trial;
    else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = INK.panel;
  ctx.strokeStyle = INK.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
}

function bar(ctx, x, y, w, h, fraction, fill, label) {
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 5);
  ctx.fill();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(6, w * Math.max(0, Math.min(1, fraction))), h, 5);
  ctx.fill();
  ctx.fillStyle = INK.bright;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 8, y + h - 6);
}

/** The top bar: big resource figures, readable at a glance. */
export function drawTopBar(ctx, state) {
  panel(ctx, 12, 12, VIEW.width - 24, 64);
  const fuelFrac = state.fuel / 100;
  const hullFrac = state.hull / state.maxHull;
  ctx.textAlign = 'left';
  ctx.fillStyle = INK.dim;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('FUEL', 30, 32);
  ctx.fillText('HULL', 250, 32);
  bar(ctx, 30, 38, 190, 22, fuelFrac, fuelFrac < 0.25 ? INK.bad : INK.warn, `${Math.ceil(state.fuel)}`);
  bar(ctx, 250, 38, 190, 22, hullFrac, hullFrac < 0.3 ? INK.bad : INK.good, `${Math.ceil(state.hull)} / ${state.maxHull}`);
  const figures = [
    ['MINERALS', `${state.minerals}`, INK.gold],
    ['DATA', `${state.data}`, INK.cyan],
    ['CREDITS', `${state.credits}`, INK.gold],
    ['WORLDS', `${state.surveyed} / 7`, INK.bright],
    ['RELICS', `${state.relics} / 3`, INK.gold],
  ];
  let x = 480;
  for (const [label, value, color] of figures) {
    ctx.fillStyle = INK.dim;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(label, x, 32);
    ctx.fillStyle = color;
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText(value, x, 60);
    x += label === 'MINERALS' ? 150 : label === 'DATA' ? 120 : label === 'CREDITS' ? 130 : 120;
  }
  const mins = Math.floor(state.time / 60);
  const secs = Math.floor(state.time % 60);
  ctx.fillStyle = INK.dim;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('MISSION CLOCK', VIEW.width - 30, 32);
  ctx.fillStyle = INK.bright;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`${mins}:${String(secs).padStart(2, '0')}`, VIEW.width - 30, 60);
  ctx.textAlign = 'left';
}

/** The discovery log: newest first, wrapped, never truncated. */
export function drawLog(ctx, state) {
  ctx.font = '15px system-ui, sans-serif';
  const toneColor = { info: '#cfe2f7', good: INK.good, warn: INK.warn, bad: INK.bad, gold: INK.gold };
  const rows = [];
  for (const entry of state.log.slice(0, 5)) {
    const lines = wrapLines(ctx, entry.text, LOG_WIDTH - 28);
    rows.push({ entry, lines });
  }
  const height = 34 + rows.reduce((sum, row) => sum + row.lines.length * 19, 0) + 8;
  panel(ctx, LOG_X, LOG_Y, LOG_WIDTH, height);
  ctx.fillStyle = INK.cyan;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('DISCOVERY LOG', LOG_X + 14, LOG_Y + 22);
  let y = LOG_Y + 44;
  for (const { entry, lines } of rows) {
    ctx.fillStyle = toneColor[entry.tone] || toneColor.info;
    ctx.font = '15px system-ui, sans-serif';
    for (const line of lines) {
      ctx.fillText(line, LOG_X + 14, y);
      y += 19;
    }
  }
}

/** The sector map: the whole system, the ship, and what is charted. */
export function drawMinimap(ctx, state) {
  const w = 220;
  const h = 150;
  const x = VIEW.width - w - 16;
  const y = VIEW.height - h - 16;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = INK.cyan;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SECTOR MAP', x + 12, y + 20);
  const sx = (wx) => x + 12 + (wx / WORLD.width) * (w - 24);
  const sy = (wy) => y + 28 + (wy / WORLD.height) * (h - 40);
  ctx.fillStyle = 'rgba(111, 211, 255, 0.9)';
  ctx.beginPath();
  ctx.arc(sx(STATION.x), sy(STATION.y), 4, 0, Math.PI * 2);
  ctx.fill();
  for (const planet of state.planets) {
    ctx.fillStyle = planet.surveyed ? INK.good : planet.base;
    ctx.beginPath();
    ctx.arc(sx(planet.x), sy(planet.y), planet.surveyed ? 5 : 4, 0, Math.PI * 2);
    ctx.fill();
    if (planet.relic && !planet.relicFound) {
      ctx.strokeStyle = INK.gold;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sx(planet.x), sy(planet.y), 8, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  for (const rock of state.asteroids) {
    ctx.fillRect(sx(rock.x) - 1, sy(rock.y) - 1, 2, 2);
  }
  const shipX = sx(state.ship.x);
  const shipY = sy(state.ship.y);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(shipX, shipY, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(shipX, shipY, 2.5, 0, Math.PI * 2);
  ctx.fill();
}

/** A short toast under the top bar, and the control hints at the bottom. */
export function drawHints(ctx, state) {
  if (state.message && state.messageTime > 0) {
    ctx.font = 'bold 17px system-ui, sans-serif';
    const w = ctx.measureText(state.message).width + 36;
    panel(ctx, (VIEW.width - w) / 2, 84, w, 36);
    ctx.fillStyle = INK.warn;
    ctx.textAlign = 'center';
    ctx.fillText(state.message, VIEW.width / 2, 108);
    ctx.textAlign = 'left';
  }
  if (state.screen === 'play') {
    ctx.fillStyle = 'rgba(234, 243, 255, 0.75)';
    ctx.font = '14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    const near = state.nearest || null;
    let hint = 'WASD / arrows to fly · click to set a course · E to scan';
    if (near && near.distance < 400) hint = `Near ${near.planet.name} — press E to scan · D near Station Halo to dock`;
    ctx.fillText(hint, 16, VIEW.height - 16);
  }
}

/** Draw every in-play HUD piece. */
export function drawHud(ctx, state) {
  drawTopBar(ctx, state);
  drawLog(ctx, state);
  drawMinimap(ctx, state);
  drawHints(ctx, state);
}

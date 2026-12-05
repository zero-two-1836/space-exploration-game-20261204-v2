// Everything the eye sees: deep space, nebulae, planets, the station, the
// ship and the scan effects, plus the title, docked, win and lose screens.
// The in-play HUD panels live in hud.js; this file paints the world.
//
// Coordinates: the sky and stars are painted in screen space; everything in
// the world (nebulae, planets, rocks, station, ship) is painted in world
// coordinates under one camera transform — translate to screen centre,
// scale by the camera zoom, translate by the camera's world centre — so a
// zoomed-out title or victory frame still fills the whole screen.
import { INK, NEBULAE, SKY, STATION, VIEW, WORLD } from './config.js';
import { drawCourseTarget, drawParticles, drawShip, drawTrail } from './ship.js';
import { SCREEN_DOCKED, SCREEN_LOSE, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './world.js';

const STAR_TILE = { width: 1600, height: 1200 };

/** Hex colour with an alpha channel, e.g. hexA('#7cc4ee', 0.16). */
function hexA(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Three star layers: far (tiny, dim), mid, near (bigger, brighter, coloured). */
function makeStarLayers(random) {
  return [0.15, 0.35, 0.6].map((parallax, layer) => {
    const count = 90 + layer * 50;
    const stars = [];
    for (let i = 0; i < count; i += 1) {
      stars.push({
        x: random.range(0, STAR_TILE.width),
        y: random.range(0, STAR_TILE.height),
        size: random.range(0.5, 0.9 + layer * 0.8),
        alpha: random.range(0.35, 0.95),
        color: random.pick(['#ffffff', '#ffffff', '#cfe4ff', '#ffe9c4', '#ffd9a0']),
      });
    }
    return { parallax, stars };
  });
}

/** Paint one planet's surface once to an offscreen canvas, per its kind. */
function paintPlanetSurface(def, random) {
  const pad = 26;
  const size = (def.radius + pad) * 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;
  const r = def.radius;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  const base = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r * 1.05);
  base.addColorStop(0, def.light);
  base.addColorStop(0.45, def.base);
  base.addColorStop(1, def.deep);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  if (def.kind === 'ocean') {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 7; i += 1) {
      const y = random.range(-r, r);
      ctx.beginPath();
      ctx.ellipse(cx + random.range(-40, 40), cy + y, random.range(50, 110), random.range(6, 13), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(6, 40, 70, 0.35)';
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.ellipse(cx + random.range(-70, 70), cy + random.range(-70, 70), random.range(30, 70), random.range(14, 30), random.range(0, 3), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (def.kind === 'desert') {
    ctx.strokeStyle = 'rgba(122, 68, 19, 0.5)';
    ctx.lineWidth = 7;
    for (let i = 0; i < 6; i += 1) {
      const y = cy - r + (i * 2 * r) / 6;
      ctx.beginPath();
      ctx.moveTo(cx - r, y);
      ctx.bezierCurveTo(cx - r * 0.3, y + 22, cx + r * 0.3, y - 22, cx + r, y);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 224, 174, 0.5)';
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.ellipse(cx + random.range(-80, 80), cy + random.range(-80, 80), random.range(20, 50), random.range(8, 16), random.range(0, 3), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (def.kind === 'ringed') {
    ctx.fillStyle = 'rgba(138, 106, 52, 0.55)';
    for (let i = 0; i < 9; i += 1) {
      const y = cy - r + (i * 2 * r) / 9;
      ctx.fillRect(cx - r, y, r * 2, random.range(5, 14));
    }
    ctx.fillStyle = 'rgba(255, 243, 207, 0.35)';
    ctx.beginPath();
    ctx.ellipse(cx + r * 0.3, cy - r * 0.25, r * 0.34, r * 0.2, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (def.kind === 'ice') {
    ctx.strokeStyle = 'rgba(93, 132, 168, 0.7)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 9; i += 1) {
      ctx.beginPath();
      let x = random.range(cx - r, cx + r);
      let y = random.range(cy - r, cy + r);
      ctx.moveTo(x, y);
      for (let j = 0; j < 4; j += 1) { x += random.range(-40, 40); y += random.range(-30, 30); ctx.lineTo(x, y); }
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.ellipse(cx, cy - r * 0.82, r * 0.55, r * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.85, r * 0.45, r * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (def.kind === 'lava') {
    ctx.strokeStyle = 'rgba(255, 122, 42, 0.95)';
    ctx.shadowColor = '#ff7a2a';
    ctx.shadowBlur = 12;
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i += 1) {
      ctx.beginPath();
      let x = random.range(cx - r, cx + r);
      let y = random.range(cy - r, cy + r);
      ctx.moveTo(x, y);
      for (let j = 0; j < 5; j += 1) { x += random.range(-36, 36); y += random.range(-28, 28); ctx.lineTo(x, y); }
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255, 210, 62, 0.8)';
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.arc(cx + random.range(-70, 70), cy + random.range(-70, 70), random.range(3, 8), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (def.kind === 'jungle') {
    ctx.fillStyle = 'rgba(18, 63, 28, 0.55)';
    for (let i = 0; i < 10; i += 1) {
      ctx.beginPath();
      ctx.ellipse(cx + random.range(-90, 90), cy + random.range(-90, 90), random.range(24, 60), random.range(16, 40), random.range(0, 3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(216, 242, 176, 0.4)';
    ctx.lineWidth = 5;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.arc(cx + random.range(-60, 60), cy + random.range(-60, 60), random.range(20, 55), random.range(0, 3), random.range(3, 6));
      ctx.stroke();
    }
  }
  if (def.kind === 'barren') {
    for (let i = 0; i < 14; i += 1) {
      const x = cx + random.range(-r * 0.8, r * 0.8);
      const y = cy + random.range(-r * 0.8, r * 0.8);
      const cr = random.range(5, 18);
      ctx.fillStyle = 'rgba(76, 70, 62, 0.8)';
      ctx.beginPath();
      ctx.arc(x, y, cr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(201, 192, 176, 0.5)';
      ctx.beginPath();
      ctx.arc(x - cr * 0.25, y - cr * 0.25, cr * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Night side: a soft shadow falling across one edge.
  const night = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  night.addColorStop(0, 'rgba(2, 6, 18, 0)');
  night.addColorStop(0.62, 'rgba(2, 6, 18, 0)');
  night.addColorStop(1, 'rgba(2, 6, 18, 0.5)');
  ctx.fillStyle = night;
  ctx.fillRect(0, 0, size, size);
  ctx.restore();
  return { canvas, pad };
}

export function createRenderer(canvas, random) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const starLayers = makeStarLayers(random);
  const planetArt = new Map();
  const state = { camera: { x: 0, y: 0, zoom: 1 } };

  function planetCanvas(def) {
    if (!planetArt.has(def.id)) planetArt.set(def.id, paintPlanetSurface(def, random));
    return planetArt.get(def.id);
  }

  function cameraFor(worldState) {
    if (worldState.camera) return worldState.camera;
    const ship = worldState.ship;
    return {
      x: Math.max(VIEW.width / 2, Math.min(WORLD.width - VIEW.width / 2, ship.x)),
      y: Math.max(VIEW.height / 2, Math.min(WORLD.height - VIEW.height / 2, ship.y)),
      zoom: 1,
    };
  }

  /** Screen-space sky: gradient plus the parallax starfield. */
  function drawSky(cam) {
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    grad.addColorStop(0, SKY.top);
    grad.addColorStop(1, SKY.bottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    for (const layer of starLayers) {
      const ox = (-cam.x * layer.parallax) % STAR_TILE.width;
      const oy = (-cam.y * layer.parallax) % STAR_TILE.height;
      for (const star of layer.stars) {
        let x = star.x + ox;
        let y = star.y + oy;
        if (x < -4) x += STAR_TILE.width;
        if (y < -4) y += STAR_TILE.height;
        if (x > VIEW.width + 4 || y > VIEW.height + 4) continue;
        ctx.globalAlpha = star.alpha;
        ctx.fillStyle = star.color;
        ctx.beginPath();
        ctx.arc(x, y, star.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  /** World-space nebula clouds. */
  function drawNebulae() {
    for (const nebula of NEBULAE) {
      const grad = ctx.createRadialGradient(nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.radius);
      grad.addColorStop(0, nebula.color);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(nebula.x, nebula.y, nebula.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /** One planet, in world coordinates: glow, rings, surface, label. */
  function drawPlanet(def, time) {
    const art = planetCanvas(def);
    const x = def.x;
    const y = def.y;
    const glow = ctx.createRadialGradient(x, y, def.radius * 0.7, x, y, def.radius * 1.35);
    glow.addColorStop(0, hexA(def.light, 0.16));
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, def.radius * 1.35, 0, Math.PI * 2);
    ctx.fill();
    if (def.kind === 'ringed') {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.32);
      ctx.strokeStyle = 'rgba(242, 221, 171, 0.75)';
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.ellipse(0, 0, def.radius * 1.65, def.radius * 0.42, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 243, 207, 0.5)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(0, 0, def.radius * 1.85, def.radius * 0.48, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.drawImage(art.canvas, x - def.radius - art.pad, y - def.radius - art.pad);
    if (def.kind === 'ringed') {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.32);
      ctx.strokeStyle = 'rgba(242, 221, 171, 0.8)';
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.ellipse(0, 0, def.radius * 1.65, def.radius * 0.42, 0, 0, Math.PI);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 243, 207, 0.55)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(0, 0, def.radius * 1.85, def.radius * 0.48, 0, 0, Math.PI);
      ctx.stroke();
      ctx.restore();
    }
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(234, 243, 255, 0.92)';
    ctx.fillText(def.name.toUpperCase(), x, y + def.radius + 24);
    if (def.surveyed) {
      ctx.fillStyle = INK.good;
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText('✓ CHARTED', x, y + def.radius + 42);
    } else if (def.relic && !def.relicFound) {
      const pulse = 0.55 + Math.sin(time * 3) * 0.35;
      ctx.fillStyle = `rgba(255, 210, 62, ${pulse})`;
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText('◆ RELIC SIGNAL', x, y + def.radius + 42);
    }
  }

  function drawAsteroids(worldState) {
    for (const rock of worldState.asteroids) {
      ctx.save();
      ctx.translate(rock.x, rock.y);
      ctx.rotate(rock.angle);
      ctx.fillStyle = '#6f6a5e';
      ctx.strokeStyle = '#3d382f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < rock.bumps.length; i += 1) {
        const a = (i / rock.bumps.length) * Math.PI * 2;
        const rr = rock.radius * rock.bumps[i];
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.arc(-rock.radius * 0.25, -rock.radius * 0.3, rock.radius * 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawShards(worldState, time) {
    for (const shard of worldState.shards) {
      if (shard.taken) continue;
      const bob = Math.sin(time * 2 + shard.phase) * 3;
      const pulse = 0.6 + Math.sin(time * 3 + shard.phase) * 0.3;
      ctx.save();
      ctx.translate(shard.x, shard.y + bob);
      ctx.rotate(shard.phase);
      ctx.fillStyle = `rgba(255, 210, 62, ${pulse})`;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(6, 0);
      ctx.lineTo(0, 8);
      ctx.lineTo(-6, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  function drawStation(time) {
    const x = STATION.x;
    const y = STATION.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = 'rgba(111, 211, 255, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, STATION.radius + 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#7d8ea3';
    for (let i = 0; i < 4; i += 1) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 2 + time * 0.05);
      ctx.fillRect(-6, -STATION.radius, 12, STATION.radius * 2);
      ctx.restore();
    }
    const hub = ctx.createRadialGradient(-10, -12, 4, 0, 0, STATION.radius * 0.7);
    hub.addColorStop(0, '#e8f1fa');
    hub.addColorStop(1, '#4a6078');
    ctx.fillStyle = hub;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#22344a';
    ctx.lineWidth = 2;
    ctx.stroke();
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2 + time * 0.05;
      const blink = 0.6 + Math.sin(time * 2 + i) * 0.4;
      ctx.fillStyle = `rgba(255, 200, 90, ${blink})`;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * (STATION.radius - 6), Math.sin(a) * (STATION.radius - 6), 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(234, 243, 255, 0.92)';
    ctx.fillText('STATION HALO', x, y + STATION.radius + 44);
    ctx.fillStyle = INK.cyan;
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('dock here — refuel · sell · upgrade', x, y + STATION.radius + 62);
  }

  function drawScan(worldState, time) {
    const scan = worldState.scan;
    if (!scan) return;
    const ship = worldState.ship;
    const planet = scan.planet;
    const beam = ctx.createLinearGradient(ship.x, ship.y, planet.x, planet.y);
    beam.addColorStop(0, 'rgba(111, 211, 255, 0.9)');
    beam.addColorStop(1, 'rgba(111, 211, 255, 0.15)');
    ctx.strokeStyle = beam;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(planet.x, planet.y);
    ctx.stroke();
    const ringR = planet.radius + 14 + Math.sin(time * 6) * 4 + scan.progress * 30;
    ctx.strokeStyle = `rgba(111, 211, 255, ${0.9 - scan.progress * 0.4})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, ringR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.radius + 34, -Math.PI / 2, -Math.PI / 2 + scan.progress * Math.PI * 2);
    ctx.stroke();
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#eaf3ff';
    ctx.fillText(`SCANNING ${planet.name.toUpperCase()} — ${Math.floor(scan.progress * 100)}%`, planet.x, planet.y - planet.radius - 44);
    if (planet.relic && !planet.relicFound) {
      const pulse = 0.6 + Math.sin(time * 5) * 0.4;
      ctx.fillStyle = `rgba(255, 210, 62, ${pulse})`;
      ctx.beginPath();
      ctx.arc(planet.x, planet.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(255, 210, 62, ${pulse})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(planet.x, planet.y, 18 + Math.sin(time * 5) * 4, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(5, 12, 26, 0.72)';
    ctx.strokeStyle = 'rgba(120, 180, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();
  }

  function drawTitle(worldState) {
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    grad.addColorStop(0, 'rgba(3, 6, 16, 0.08)');
    grad.addColorStop(0.55, 'rgba(3, 6, 16, 0.18)');
    grad.addColorStop(1, 'rgba(3, 6, 16, 0.55)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = INK.cyan;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('M E R I D I A N   S Y S T E M   ·   S U R V E Y   D I V I S I O N', VIEW.width / 2, 118);
    ctx.fillStyle = INK.title;
    ctx.font = 'bold 74px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(111, 211, 255, 0.8)';
    ctx.shadowBlur = 26;
    ctx.fillText('THE MERIDIAN', VIEW.width / 2, 196);
    ctx.fillText('SURVEY', VIEW.width / 2, 272);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#cfe2f7';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Chart seven worlds. Recover three relic signals. Come home.', VIEW.width / 2, 318);
    panel(VIEW.width / 2 - 330, 356, 660, 118);
    ctx.fillStyle = INK.title;
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText('WASD / ARROWS — thrust      CLICK — set a course', VIEW.width / 2, 388);
    ctx.fillText('E — scan a world      D — dock at Station Halo', VIEW.width / 2, 416);
    ctx.fillStyle = INK.dim;
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('Fuel is life. The belt is hungry. The relics are waiting.', VIEW.width / 2, 448);
    ctx.fillStyle = INK.gold;
    ctx.font = 'bold 22px system-ui, sans-serif';
    const blink = 0.65 + Math.sin(worldState.time * 3) * 0.35;
    ctx.globalAlpha = blink;
    ctx.fillText('— PRESS ENTER OR CLICK TO LAUNCH —', VIEW.width / 2, 540);
    ctx.globalAlpha = 1;
    if (worldState.bestTime > 0) {
      ctx.fillStyle = INK.dim;
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillText(`Best survey: ${Math.floor(worldState.bestTime / 60)}m ${Math.floor(worldState.bestTime % 60)}s`, VIEW.width / 2, 580);
    }
  }

  function drawDocked(worldState) {
    ctx.fillStyle = 'rgba(3, 6, 16, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    panel(VIEW.width / 2 - 320, 130, 640, 470);
    ctx.textAlign = 'center';
    ctx.fillStyle = INK.title;
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText('STATION HALO — DOCKED', VIEW.width / 2, 180);
    ctx.fillStyle = INK.dim;
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText('The crew refuels your ship while you trade.', VIEW.width / 2, 212);
    const rows = [
      ['1', 'Refuel +25', '25 credits', worldState.fuel >= 100 ? 'tanks full' : ''],
      ['2', `Sell survey data (${worldState.data})`, `${worldState.data * 3} credits`, worldState.data === 0 ? 'no data' : ''],
      ['3', `Sell minerals (${worldState.minerals})`, `${worldState.minerals * 2} credits`, worldState.minerals === 0 ? 'hold empty' : ''],
      ['4', 'Buy upgrade (engine / hull / scanner)', '60 credits', ''],
    ];
    ctx.textAlign = 'left';
    rows.forEach((row, i) => {
      const y = 268 + i * 62;
      ctx.fillStyle = 'rgba(120, 180, 255, 0.14)';
      ctx.fillRect(VIEW.width / 2 - 280, y - 26, 560, 48);
      ctx.fillStyle = INK.gold;
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.fillText(row[0], VIEW.width / 2 - 262, y + 6);
      ctx.fillStyle = INK.title;
      ctx.font = 'bold 19px system-ui, sans-serif';
      ctx.fillText(row[1], VIEW.width / 2 - 228, y + 6);
      ctx.fillStyle = INK.cyan;
      ctx.font = '17px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(row[2], VIEW.width / 2 + 210, y + 6);
      if (row[3]) {
        ctx.fillStyle = INK.dim;
        ctx.font = '15px system-ui, sans-serif';
        ctx.fillText(row[3], VIEW.width / 2 + 262, y + 6);
      }
      ctx.textAlign = 'left';
    });
    ctx.textAlign = 'center';
    ctx.fillStyle = INK.dim;
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Press 1–4 to trade · ESC or click outside to undock', VIEW.width / 2, 540);
    if (worldState.message && worldState.messageTime > 0) {
      ctx.fillStyle = INK.warn;
      ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.fillText(worldState.message, VIEW.width / 2, 574);
    }
  }

  function drawWin(worldState) {
    ctx.fillStyle = 'rgba(3, 6, 16, 0.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    panel(VIEW.width / 2 - 360, 120, 720, 480);
    ctx.textAlign = 'center';
    ctx.fillStyle = INK.gold;
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText('SURVEY COMPLETE', VIEW.width / 2, 184);
    ctx.fillStyle = INK.title;
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Every world charted. Every relic home. The Meridian is mapped.', VIEW.width / 2, 222);
    const mins = Math.floor(worldState.time / 60);
    const secs = Math.floor(worldState.time % 60);
    const rows = [
      ['Worlds charted', `${worldState.surveyed} / 7`],
      ['Relic signals recovered', `${worldState.relics} / 3`],
      ['Survey data banked', `${worldState.data}`],
      ['Minerals in hold', `${worldState.minerals}`],
      ['Credits earned', `${worldState.credits}`],
      ['Mission time', `${mins}m ${secs}s`],
      ['Hull remaining', `${Math.ceil(worldState.hull)}%`],
    ];
    ctx.textAlign = 'left';
    rows.forEach((row, i) => {
      const y = 272 + i * 40;
      ctx.fillStyle = INK.dim;
      ctx.font = '18px system-ui, sans-serif';
      ctx.fillText(row[0], VIEW.width / 2 - 300, y);
      ctx.fillStyle = INK.title;
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(row[1], VIEW.width / 2 + 300, y);
      ctx.textAlign = 'left';
    });
    ctx.textAlign = 'center';
    ctx.fillStyle = INK.good;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('— PRESS R TO FLY IT AGAIN —', VIEW.width / 2, 566);
  }

  function drawLose(worldState) {
    ctx.fillStyle = 'rgba(10, 3, 6, 0.66)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    panel(VIEW.width / 2 - 330, 200, 660, 300);
    ctx.textAlign = 'center';
    ctx.fillStyle = INK.bad;
    ctx.font = 'bold 42px system-ui, sans-serif';
    ctx.fillText('MISSION LOST', VIEW.width / 2, 268);
    ctx.fillStyle = INK.title;
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillText(worldState.lostReason, VIEW.width / 2, 312);
    ctx.fillStyle = INK.dim;
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText(`Worlds charted: ${worldState.surveyed} / 7 · Relics: ${worldState.relics} / 3`, VIEW.width / 2, 348);
    ctx.fillText(`Survey time: ${Math.floor(worldState.time / 60)}m ${Math.floor(worldState.time % 60)}s`, VIEW.width / 2, 376);
    ctx.fillStyle = INK.gold;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('— PRESS R TO TRY AGAIN —', VIEW.width / 2, 440);
  }

  function draw(worldState) {
    const cam = cameraFor(worldState);
    state.camera = cam;
    // Sky and stars: screen space.
    drawSky(cam);
    // The world: one camera transform, world coordinates inside.
    ctx.save();
    ctx.translate(VIEW.width / 2, VIEW.height / 2);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.x, -cam.y);
    drawNebulae();
    for (const planet of worldState.planets) drawPlanet(planet, worldState.time);
    drawAsteroids(worldState);
    drawShards(worldState, worldState.time);
    drawStation(worldState.time);
    drawTrail(ctx, worldState.ship);
    drawShip(ctx, worldState.ship, worldState.time, worldState.shipScale || 1);
    drawCourseTarget(ctx, worldState.target, worldState.time);
    drawScan(worldState, worldState.time);
    drawParticles(ctx, worldState.particles);
    ctx.restore();
    // Vignette for depth.
    const vig = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.45, VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.95);
    vig.addColorStop(0, 'rgba(2, 4, 12, 0)');
    vig.addColorStop(1, SKY.vignette);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    if (worldState.screen === SCREEN_TITLE) drawTitle(worldState);
    if (worldState.screen === SCREEN_DOCKED) drawDocked(worldState);
    if (worldState.screen === SCREEN_WIN) drawWin(worldState);
    if (worldState.screen === SCREEN_LOSE) drawLose(worldState);
  }

  return { draw, camera: () => state.camera };
}

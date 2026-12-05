// The Meridian system: what exists, what the ship can do to it, and what
// happens every tick. No drawing here — render.js paints this state.
import {
  BELT, ECONOMY, PLANETS, RELIC_WORLDS, SHARD_COUNT, SHIP, STATION, WORLD,
} from './config.js';

export const EVENT_SURVEYED = 1;
export const EVENT_RELIC = 2;
export const EVENT_HIT = 4;
export const EVENT_MINERAL = 8;
export const EVENT_DOCKED = 16;
export const EVENT_WON = 32;
export const EVENT_LOST = 64;
export const EVENT_SCAN_START = 128;
export const EVENT_SCAN_DONE = 256;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_DOCKED = 'docked';
export const SCREEN_WIN = 'win';
export const SCREEN_LOSE = 'lose';

/** A fresh log line: short on purpose, so it never needs truncating. */
function logLine(state, text, tone) {
  state.log.unshift({ text, tone: tone || 'info', time: state.time });
  if (state.log.length > 7) state.log.length = 7;
}

/** Build one asteroid: a tumbling rock on the belt ellipse. */
function makeAsteroid(random, index) {
  const angle = (index / BELT.count) * Math.PI * 2 + random.range(-0.12, 0.12);
  const wobble = random.range(0.75, 1.05);
  return {
    x: BELT.cx + Math.cos(angle) * BELT.rx * wobble,
    y: BELT.cy + Math.sin(angle) * BELT.ry * wobble,
    radius: random.range(12, 30),
    spin: random.range(-0.6, 0.6),
    angle: random.range(0, Math.PI * 2),
    seed: random.range(0, 1000),
    bumps: Array.from({ length: 7 }, () => random.range(0.72, 1.08)),
  };
}

/** Build the whole world from a seed. */
export function createWorld(random) {
  const state = {
    time: 0,
    screen: SCREEN_TITLE,
    ship: {
      x: STATION.x + 130, y: STATION.y + 40, vx: 0, vy: 0,
      angle: -0.4, thrusting: false, trail: [],
    },
    target: null,
    fuel: SHIP.fuel,
    hull: SHIP.hull,
    maxHull: SHIP.hull,
    minerals: 0,
    data: 0,
    credits: 20,
    surveyed: 0,
    relics: 0,
    engineLevel: 0,
    hullLevel: 0,
    scannerLevel: 0,
    scan: null,
    message: '',
    messageTime: 0,
    log: [],
    planets: PLANETS.map((def) => ({ ...def, surveyed: false, relic: RELIC_WORLDS.includes(def.id), relicFound: false })),
    asteroids: Array.from({ length: BELT.count }, (_, i) => makeAsteroid(random, i)),
    shards: Array.from({ length: SHARD_COUNT }, () => ({
      x: random.range(300, WORLD.width - 300),
      y: random.range(300, WORLD.height - 300),
      taken: false, phase: random.range(0, Math.PI * 2),
    })),
    particles: [],
    won: false,
    lost: false,
    lostReason: '',
    bestTime: 0,
  };
  logLine(state, 'Survey ship Meridian launched from Station Halo.', 'good');
  logLine(state, 'Chart 7 worlds and recover 3 relic signals.', 'info');
  logLine(state, 'Fly with WASD or arrows. Click to set a course.', 'info');
  return {
    state,
    reset() {
      const fresh = createWorld(random);
      Object.keys(state).forEach((key) => { state[key] = fresh.state[key]; });
    },
    step,
    startSurvey,
    dockAction,
    nearestPlanet,
  };

  function nearestPlanet(x, y) {
    let best = null;
    let bestDist = Infinity;
    for (const planet of state.planets) {
      const d = Math.hypot(planet.x - x, planet.y - y) - planet.radius;
      if (d < bestDist) { bestDist = d; best = planet; }
    }
    return { planet: best, distance: bestDist };
  }

  function startSurvey() {
    if (state.screen !== SCREEN_PLAY || state.scan) return 0;
    const { planet, distance } = nearestPlanet(state.ship.x, state.ship.y);
    const range = SHIP.scanRange + state.scannerLevel * 60;
    if (!planet || distance > range) {
      state.message = 'No world in scan range — fly closer.';
      state.messageTime = 2.2;
      return 0;
    }
    if (state.fuel < SHIP.scanCost) {
      state.message = 'Not enough fuel to run a scan.';
      state.messageTime = 2.2;
      return 0;
    }
    state.fuel -= SHIP.scanCost;
    state.scan = { planet, progress: 0, duration: planet.surveyed ? 1.2 : 2.4 };
    return EVENT_SCAN_START;
  }

  function dockAction(choice) {
    if (state.screen !== SCREEN_DOCKED) return 0;
    if (choice === 1) {
      const cost = ECONOMY.fuelPrice * ECONOMY.fuelBatch;
      const room = SHIP.fuel - state.fuel;
      if (room <= 0) { state.message = 'Fuel tanks already full.'; state.messageTime = 2; return 0; }
      if (state.credits < cost) { state.message = 'Not enough credits for fuel.'; state.messageTime = 2; return 0; }
      state.credits -= cost;
      state.fuel = Math.min(SHIP.fuel, state.fuel + ECONOMY.fuelBatch);
      logLine(state, `Refuelled +${ECONOMY.fuelBatch} fuel for ${cost} credits.`, 'good');
      return EVENT_DOCKED;
    }
    if (choice === 2) {
      if (state.data <= 0) { state.message = 'No survey data to sell.'; state.messageTime = 2; return 0; }
      const earned = state.data * ECONOMY.dataPrice;
      state.credits += earned;
      logLine(state, `Sold ${state.data} survey data for ${earned} credits.`, 'good');
      state.data = 0;
      return EVENT_DOCKED;
    }
    if (choice === 3) {
      if (state.minerals <= 0) { state.message = 'No minerals in the hold.'; state.messageTime = 2; return 0; }
      const earned = state.minerals * ECONOMY.mineralPrice;
      state.credits += earned;
      logLine(state, `Sold ${state.minerals} minerals for ${earned} credits.`, 'good');
      state.minerals = 0;
      return EVENT_DOCKED;
    }
    if (choice === 4) {
      if (state.credits < ECONOMY.upgradeCost) { state.message = 'Upgrades cost 60 credits.'; state.messageTime = 2; return 0; }
      state.credits -= ECONOMY.upgradeCost;
      const pick = state.engineLevel <= state.hullLevel && state.engineLevel <= state.scannerLevel
        ? 'engine' : state.hullLevel <= state.scannerLevel ? 'hull' : 'scanner';
      if (pick === 'engine') { state.engineLevel += 1; logLine(state, 'Engine tuned: stronger thrust.', 'good'); }
      if (pick === 'hull') { state.hullLevel += 1; state.maxHull += 40; state.hull = state.maxHull; logLine(state, 'Hull plating fitted: +40 max hull.', 'good'); }
      if (pick === 'scanner') { state.scannerLevel += 1; logLine(state, 'Scanner boosted: longer range.', 'good'); }
      return EVENT_DOCKED;
    }
    return 0;
  }

  function finishScan() {
    const scan = state.scan;
    state.scan = null;
    const planet = scan.planet;
    let events = EVENT_SCAN_DONE;
    if (!planet.surveyed) {
      planet.surveyed = true;
      state.surveyed += 1;
      state.data += ECONOMY.surveyData;
      logLine(state, `${planet.name} charted. +${ECONOMY.surveyData} survey data.`, 'good');
      events |= EVENT_SURVEYED;
    } else {
      logLine(state, `${planet.name} re-scanned. Charts already complete.`, 'info');
    }
    if (planet.relic && !planet.relicFound) {
      planet.relicFound = true;
      state.relics += 1;
      state.data += ECONOMY.relicData;
      state.credits += ECONOMY.relicCredits;
      logLine(state, `Relic signal recovered on ${planet.name}! +${ECONOMY.relicCredits} credits.`, 'gold');
      events |= EVENT_RELIC;
    }
    if (state.surveyed >= state.planets.length && state.relics >= RELIC_WORLDS.length) {
      state.won = true;
      state.screen = SCREEN_WIN;
      logLine(state, 'Survey complete. All worlds charted.', 'gold');
      events |= EVENT_WON;
    }
    return events;
  }

  function step(dt, input, autopilot) {
    if (state.screen !== SCREEN_PLAY) return 0;
    state.time += dt;
    if (state.messageTime > 0) state.messageTime -= dt;
    const ship = state.ship;
    let events = 0;

    // Steering: keys thrust directly; a clicked course steers by itself.
    let ax = 0;
    let ay = 0;
    if (input.left) ax -= 1;
    if (input.right) ax += 1;
    if (input.up) ay -= 1;
    if (input.down) ay += 1;
    if (state.target && ax === 0 && ay === 0) {
      const dx = state.target.x - ship.x;
      const dy = state.target.y - ship.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 26) {
        state.target = null;
      } else {
        const want = Math.min(1, dist / 220);
        ax = (dx / dist) * want;
        ay = (dy / dist) * want;
      }
    }
    const thrust = SHIP.thrust * (1 + state.engineLevel * 0.25);
    const mag = Math.hypot(ax, ay);
    ship.thrusting = false;
    if (mag > 0.01 && state.fuel > 0) {
      const nx = ax / Math.max(1, mag);
      const ny = ay / Math.max(1, mag);
      ship.vx += nx * thrust * dt;
      ship.vy += ny * thrust * dt;
      ship.angle = Math.atan2(ny, nx);
      ship.thrusting = true;
      state.fuel = Math.max(0, state.fuel - SHIP.fuelPerSecond * dt);
      if (state.fuel <= 0) {
        logLine(state, 'Fuel empty. Drifting — reach Station Halo.', 'warn');
      }
      ship.trail.push({ x: ship.x, y: ship.y, life: 0.5, max: 0.5 });
    }
    const drag = Math.exp(-SHIP.drag * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    const cap = SHIP.maxSpeed * (1 + state.engineLevel * 0.15);
    if (speed > cap) {
      ship.vx = (ship.vx / speed) * cap;
      ship.vy = (ship.vy / speed) * cap;
    }
    ship.x = Math.max(40, Math.min(WORLD.width - 40, ship.x + ship.vx * dt));
    ship.y = Math.max(40, Math.min(WORLD.height - 40, ship.y + ship.vy * dt));
    if ((ship.x === 40 || ship.x === WORLD.width - 40) && Math.abs(ship.vx) > 60) ship.vx *= -0.4;
    if ((ship.y === 40 || ship.y === WORLD.height - 40) && Math.abs(ship.vy) > 60) ship.vy *= -0.4;

    // Engine trail fades.
    for (const puff of ship.trail) puff.life -= dt;
    ship.trail = ship.trail.filter((puff) => puff.life > 0);

    // Scan in progress.
    if (state.scan) {
      state.scan.progress += dt / state.scan.duration;
      const planet = state.scan.planet;
      const dist = Math.hypot(planet.x - ship.x, planet.y - ship.y) - planet.radius;
      if (dist > SHIP.scanRange + state.scannerLevel * 60 + 120) {
        state.scan = null;
        state.message = 'Scan broken — flew out of range.';
        state.messageTime = 2.2;
      } else if (state.scan.progress >= 1) {
        events |= finishScan();
      }
    }

    // Asteroids tumble and hurt on impact.
    for (const rock of state.asteroids) {
      rock.angle += rock.spin * dt;
      const dx = ship.x - rock.x;
      const dy = ship.y - rock.y;
      const dist = Math.hypot(dx, dy);
      if (dist < rock.radius + SHIP.radius - 2) {
        const push = (rock.radius + SHIP.radius - dist) || 1;
        ship.x += (dx / (dist || 1)) * push;
        ship.y += (dy / (dist || 1)) * push;
        ship.vx = (dx / (dist || 1)) * 180;
        ship.vy = (dy / (dist || 1)) * 180;
        state.hull -= 12;
        events |= EVENT_HIT;
        logLine(state, 'Hull strike on an asteroid. -12 hull.', 'bad');
        spawnSparks(ship.x, ship.y, 10);
        if (state.hull <= 0) {
          state.hull = 0;
          state.lost = true;
          state.lostReason = 'Hull destroyed in the asteroid belt.';
          state.screen = SCREEN_LOSE;
          events |= EVENT_LOST;
          return events;
        }
      }
    }

    // Mineral shards are picked up by flying through them.
    for (const shard of state.shards) {
      if (shard.taken) continue;
      if (Math.hypot(ship.x - shard.x, ship.y - shard.y) < SHIP.radius + 16) {
        shard.taken = true;
        state.minerals += ECONOMY.mineralPerShard;
        events |= EVENT_MINERAL;
        spawnSparks(shard.x, shard.y, 6);
      }
    }

    // Docking: slow and close to Station Halo opens the dock menu.
    const stationDist = Math.hypot(ship.x - STATION.x, ship.y - STATION.y);
    if (stationDist < STATION.dockRange && speed < 90 && !autopilot) {
      state.screen = SCREEN_DOCKED;
      state.target = null;
      logLine(state, 'Docked at Station Halo. Welcome back, surveyor.', 'good');
      return events | EVENT_DOCKED;
    }

    // Stranded: no fuel and barely moving far from the station.
    if (state.fuel <= 0 && speed < 8 && stationDist > STATION.dockRange + 60) {
      state.lost = true;
      state.lostReason = 'Out of fuel, adrift far from Station Halo.';
      state.screen = SCREEN_LOSE;
      events |= EVENT_LOST;
    }

    // Particles fade.
    for (const p of state.particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    state.particles = state.particles.filter((p) => p.life > 0);
    return events;
  }

  function spawnSparks(x, y, count) {
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const s = 60 + Math.random() * 140;
      state.particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5, max: 0.5,
      });
    }
  }
}

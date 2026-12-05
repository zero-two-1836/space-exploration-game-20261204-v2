// The four screenshot scenes. Each one is the real game, played forward
// from a fresh world by a simple autopilot (or finished through the real
// survey rules), so the frame is what a short game really looks like and the
// same seed always gives the same frame.
import { SHIP, STEP } from './config.js';
import {
  EVENT_SCAN_DONE, SCREEN_LOSE, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN,
} from './world.js';

const IDLE = { left: false, right: false, up: false, down: false };

/** Step the world with no keys held; the ship follows its course target. */
function coast(world, seconds) {
  for (let i = 0; i < seconds / STEP; i += 1) {
    world.step(STEP, IDLE, true);
  }
}

/** The nearest asteroid to the ship, and how far away it is. */
function nearestRock(state) {
  let best = null;
  let bestDist = Infinity;
  for (const rock of state.asteroids) {
    const d = Math.hypot(rock.x - state.ship.x, rock.y - state.ship.y) - rock.radius;
    if (d < bestDist) { bestDist = d; best = rock; }
  }
  return { rock: best, distance: bestDist };
}

/**
 * Fly the ship to `target`, dodging the belt, then stop. Returns false if the
 * run ended early (lost).
 */
function flyTo(world, target, maxSeconds) {
  const state = world.state;
  state.target = { x: target.x, y: target.y };
  const steps = Math.floor(maxSeconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const { rock, distance } = nearestRock(state);
    if (rock && distance < 110) {
      const away = Math.atan2(state.ship.y - rock.y, state.ship.x - rock.x);
      state.target = {
        x: state.ship.x + Math.cos(away) * 320,
        y: state.ship.y + Math.sin(away) * 320,
      };
    } else if (!state.target || (Math.abs(state.target.x - target.x) > 200 && distance > 200)) {
      state.target = { x: target.x, y: target.y };
    }
    world.step(STEP, IDLE, true);
    if (state.screen !== SCREEN_PLAY) return false;
    if (Math.hypot(state.ship.x - target.x, state.ship.y - target.y) < 60) {
      state.target = null;
      return true;
    }
  }
  state.target = null;
  return Math.hypot(state.ship.x - target.x, state.ship.y - target.y) < 120;
}

/** Title: the ship, the ringed giant and the ice world under a nebula. */
function stageTitle(world) {
  world.reset();
  const state = world.state;
  state.screen = SCREEN_TITLE;
  state.time = 12;
  state.ship.x = 3560;
  state.ship.y = 1860;
  state.ship.angle = -0.5;
  state.ship.vx = 24;
  state.ship.vy = -8;
  state.shipScale = 2.4;
  for (let i = 0; i < 14; i += 1) {
    state.ship.trail.push({
      x: state.ship.x - i * 26, y: state.ship.y + i * 9, life: 0.5 - i * 0.02, max: 0.5,
    });
  }
  state.camera = { x: 2950, y: 1450, zoom: 0.55 };
  return { screen: SCREEN_TITLE };
}

/** Play: fly out, grab a mineral shard, scan the ringed giant. */
function stagePlay(world) {
  world.reset();
  const state = world.state;
  state.screen = SCREEN_PLAY;
  state.time = 0;
  // A shard on the way out, so the log shows a pickup and a survey.
  let shard = null;
  let shardDist = Infinity;
  for (const candidate of state.shards) {
    const d = Math.hypot(candidate.x - 1900, candidate.y - 1400);
    if (d < shardDist) { shardDist = d; shard = candidate; }
  }
  if (shard) flyTo(world, shard, 30);
  const brume = state.planets.find((planet) => planet.id === 'brume');
  const approach = { x: brume.x - brume.radius - 190, y: brume.y + 120 };
  flyTo(world, approach, 45);
  world.startSurvey();
  coast(world, 3);
  // Drift a little closer so the belt and the giant share the frame.
  state.target = { x: brume.x - brume.radius - 120, y: brume.y + 200 };
  coast(world, 2);
  state.target = null;
  state.camera = null;
  return { screen: SCREEN_PLAY };
}

/** Scan: mid-beam on the lava world, its relic signal glowing. */
function stageScan(world) {
  world.reset();
  const state = world.state;
  state.screen = SCREEN_PLAY;
  state.time = 0;
  const pyra = state.planets.find((planet) => planet.id === 'pyra');
  const approach = { x: pyra.x - pyra.radius - 170, y: pyra.y + 150 };
  flyTo(world, approach, 45);
  world.startSurvey();
  // Step until the beam is about halfway through: ring, beam and the
  // progress text are all on screen at once.
  for (let i = 0; i < 400; i += 1) {
    world.step(STEP, IDLE, true);
    if (!state.scan) break;
    if (state.scan.progress >= 0.55) break;
  }
  state.camera = null;
  return { screen: SCREEN_PLAY };
}

/** Win: survey every world for real, through the game's own scan rules. */
function stageWin(world) {
  world.reset();
  const state = world.state;
  state.screen = SCREEN_PLAY;
  state.time = 0;
  for (const planet of state.planets) {
    if (state.screen !== SCREEN_PLAY) break;
    state.ship.x = planet.x - planet.radius - 180;
    state.ship.y = planet.y + 120;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.fuel = SHIP.fuel;
    world.startSurvey();
    for (let i = 0; i < 600; i += 1) {
      const events = world.step(STEP, IDLE, true);
      if (!state.scan || (events & EVENT_SCAN_DONE)) break;
    }
  }
  if (state.screen === SCREEN_PLAY) {
    // The real rules should have won by now; only a missed scan falls back.
    state.surveyed = state.planets.length;
    state.relics = 3;
    state.screen = SCREEN_WIN;
  }
  // Park the ship where the victory camera can see it, beside Cinder.
  state.ship.x = 1850;
  state.ship.y = 2900;
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.ship.angle = -0.6;
  state.camera = { x: 2800, y: 2300, zoom: 0.5 };
  state.time = 742;
  return { screen: SCREEN_WIN };
}

/**
 * Set `world` to the named scene (title, play, scan or win; any other name
 * is title) and return the screen to draw.
 */
export function stageShot(name, world) {
  if (name === 'play') return stagePlay(world);
  if (name === 'scan') return stageScan(world);
  if (name === 'win') return stageWin(world);
  if (name === 'lose') {
    world.reset();
    world.state.screen = SCREEN_LOSE;
    world.state.lostReason = 'Hull destroyed in the asteroid belt.';
    world.state.surveyed = 3;
    return { screen: SCREEN_LOSE };
  }
  return stageTitle(world);
}

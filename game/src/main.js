// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between five screens: title, play, docked, win and lose.
//
// ?seed=N fixes the system's layout. ?shot=title|play|scan|win (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { STEP, VIEW } from './config.js';
import { createRandom } from './random.js';
import {
  createWorld, EVENT_DOCKED, EVENT_HIT, EVENT_LOST, EVENT_MINERAL, EVENT_RELIC,
  EVENT_SCAN_DONE, EVENT_SURVEYED, EVENT_WON, SCREEN_DOCKED, SCREEN_LOSE, SCREEN_PLAY,
  SCREEN_TITLE, SCREEN_WIN,
} from './world.js';
import {
  ACTION_CONFIRM, ACTION_DOCK, ACTION_PAUSE, ACTION_RESTART, ACTION_SCAN,
  ACTION_TRADE_1, ACTION_TRADE_2, ACTION_TRADE_3, ACTION_TRADE_4, createInput,
} from './input.js';
import { createRenderer } from './render.js';
import { drawHud } from './hud.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

// Collect load-time errors where a headless check can read them.
window.__errors = [];
window.addEventListener('error', (event) => {
  const text = String(event.message || event.error || 'error');
  window.__errors.push(text);
  const statusEl = document.getElementById('status');
  if (statusEl) statusEl.textContent = `ERROR: ${text}`;
});

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const world = createWorld(random);
const renderer = createRenderer(canvas, createRandom(seed + 101));
const audio = createAudio();

/** Convert a click's screen point to world space through the camera. */
function toWorld(x, y) {
  const cam = renderer.camera();
  const zoom = cam.zoom || 1;
  const sx = (x - VIEW.width / 2) / zoom + VIEW.width / 2;
  const sy = (y - VIEW.height / 2) / zoom + VIEW.height / 2;
  return { x: sx + cam.x - VIEW.width / 2, y: sy + cam.y - VIEW.height / 2 };
}

const input = createInput(canvas, toWorld);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem('meridian-survey-best') ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem('meridian-survey-best', String(value));
  } catch {
    // Storage can be off: the best time then lasts this visit only.
  }
}

world.state.bestTime = readBest();

function playEvents(events) {
  if (events & EVENT_SURVEYED) audio.surveyed();
  if (events & EVENT_RELIC) audio.relic();
  if (events & EVENT_HIT) audio.hit();
  if (events & EVENT_MINERAL) audio.pickup();
  if (events & EVENT_DOCKED) audio.dock();
  if (events & EVENT_WON) {
    audio.win();
    if (world.state.bestTime === 0 || world.state.time < world.state.bestTime) {
      world.state.bestTime = world.state.time;
      saveBest(world.state.time);
    }
  }
  if (events & EVENT_LOST) audio.lose();
}

function handleActions(actions) {
  const state = world.state;
  if (actions.has(ACTION_RESTART) && (state.screen === SCREEN_WIN || state.screen === SCREEN_LOSE)) {
    const best = world.state.bestTime;
    world.reset();
    world.state.bestTime = best;
    state.screen = SCREEN_PLAY;
    return;
  }
  if (state.screen === SCREEN_TITLE) {
    if (actions.has(ACTION_CONFIRM)) {
      audio.unlock();
      state.screen = SCREEN_PLAY;
    }
    return;
  }
  if (state.screen === SCREEN_DOCKED) {
    if (actions.has(ACTION_TRADE_1)) playEvents(world.dockAction(1));
    if (actions.has(ACTION_TRADE_2)) playEvents(world.dockAction(2));
    if (actions.has(ACTION_TRADE_3)) playEvents(world.dockAction(3));
    if (actions.has(ACTION_TRADE_4)) playEvents(world.dockAction(4));
    if (actions.has(ACTION_PAUSE) || actions.has(ACTION_CONFIRM)) state.screen = SCREEN_PLAY;
    return;
  }
  if (state.screen !== SCREEN_PLAY) return;
  if (actions.has(ACTION_SCAN)) {
    const events = world.startSurvey();
    if (events) audio.scan();
  }
  if (actions.has(ACTION_DOCK)) {
    const stationDist = Math.hypot(state.ship.x - 520, state.ship.y - 1800);
    if (stationDist < 200) state.screen = SCREEN_DOCKED;
  }
}

function frame(now) {
  const state = world.state;
  const actions = input.takeActions();
  const click = input.takeClick();
  if (click && state.screen === SCREEN_PLAY) {
    state.target = click;
  }
  handleActions(actions);
  if (state.screen === SCREEN_PLAY) {
    const dt = Math.min(MAX_FRAME, (now - frame.last) / 1000 || STEP);
    let left = dt;
    while (left > 0) {
      const step = Math.min(STEP, left);
      playEvents(world.step(step, input.read(), false));
      left -= step;
    }
  }
  frame.last = now;
  state.nearest = world.nearestPlanet(state.ship.x, state.ship.y);
  renderer.draw(state);
  if (state.screen === SCREEN_PLAY) drawHud(canvas.getContext('2d'), state);
  status.textContent = `Fuel ${Math.ceil(state.fuel)}, hull ${Math.ceil(state.hull)}, `
    + `${state.surveyed} of 7 worlds charted, ${state.relics} of 3 relics.`;
  requestAnimationFrame(frame);
}
frame.last = performance.now();

function runShot(name) {
  const scene = stageShot(name, world);
  // Paint synchronously, twice, so the frame exists even if the screenshot
  // is taken right at load, before any animation frame runs.
  function paint() {
    const state = world.state;
    state.nearest = world.nearestPlanet(state.ship.x, state.ship.y);
    renderer.draw(state);
    if (scene.screen === SCREEN_PLAY) drawHud(canvas.getContext('2d'), state);
  }
  paint();
  paint();
  window.__shotReady = true;
  requestAnimationFrame(paint);
}

if (shot) runShot(shot);
else requestAnimationFrame(frame);

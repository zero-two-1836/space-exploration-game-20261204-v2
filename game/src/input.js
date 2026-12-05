// Keyboard and mouse: held keys as a steering state, clicks as a course
// target in world space, and single-press actions the loop consumes.
export const ACTION_CONFIRM = 'confirm';
export const ACTION_SCAN = 'scan';
export const ACTION_DOCK = 'dock';
export const ACTION_PAUSE = 'pause';
export const ACTION_RESTART = 'restart';
export const ACTION_TRADE_1 = 'trade1';
export const ACTION_TRADE_2 = 'trade2';
export const ACTION_TRADE_3 = 'trade3';
export const ACTION_TRADE_4 = 'trade4';

export function createInput(canvas, toWorld) {
  const keys = new Set();
  const pressed = new Set();
  let click = null;

  const KEY_ACTIONS = {
    Enter: ACTION_CONFIRM,
    ' ': ACTION_CONFIRM,
    e: ACTION_SCAN,
    E: ACTION_SCAN,
    d: ACTION_DOCK,
    D: ACTION_DOCK,
    p: ACTION_PAUSE,
    P: ACTION_PAUSE,
    Escape: ACTION_PAUSE,
    r: ACTION_RESTART,
    R: ACTION_RESTART,
    1: ACTION_TRADE_1,
    2: ACTION_TRADE_2,
    3: ACTION_TRADE_3,
    4: ACTION_TRADE_4,
  };

  function onKeyDown(event) {
    if (event.repeat) return;
    keys.add(event.key);
    const action = KEY_ACTIONS[event.key];
    if (action) pressed.add(action);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
      event.preventDefault();
    }
  }
  function onKeyUp(event) {
    keys.delete(event.key);
  }
  function onClick(event) {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (canvas.width / rect.width);
    const y = (event.clientY - rect.top) * (canvas.height / rect.height);
    click = toWorld(x, y);
    pressed.add(ACTION_CONFIRM);
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('click', onClick);

  return {
    /** Steering held this frame: arrows and WASD. */
    read() {
      return {
        left: keys.has('ArrowLeft') || keys.has('a') || keys.has('A'),
        right: keys.has('ArrowRight') || keys.has('d') || keys.has('D'),
        up: keys.has('ArrowUp') || keys.has('w') || keys.has('W'),
        down: keys.has('ArrowDown') || keys.has('s') || keys.has('S'),
      };
    },
    /** One-shot actions pressed since the last call; clears them. */
    takeActions() {
      const actions = new Set(pressed);
      pressed.clear();
      return actions;
    },
    /** A click's world point since the last call, or null. */
    takeClick() {
      const point = click;
      click = null;
      return point;
    },
  };
}

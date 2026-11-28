// Keyboard and pointer input. Jumps are one-shot edges (a press between two frames is
// never lost and never counted twice); ducking is held. One-shot presses (start, restart,
// pause, mute) are queued as bit flags and taken once by the loop. Pointer taps on the
// canvas jump; the on-screen JUMP and DUCK buttons answer mouse and touch players.
import { BUTTON_DUCK, BUTTON_JUMP } from './render.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

const JUMP = new Set(['Space', 'ArrowUp', 'KeyW']);
const DUCK = new Set(['ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Space', 'Enter', 'KeyR']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);

function inside(point, rect) {
  return (
    point.x >= rect.x &&
    point.x <= rect.x + rect.width &&
    point.y >= rect.y &&
    point.y <= rect.y + rect.height
  );
}

export function createInput(canvas, toField) {
  let jumpQueued = false;
  let duckKey = false;
  let duckButton = false;
  let jumpButton = false;
  let actions = 0;

  function pressJump() {
    jumpQueued = true;
    actions |= ACTION_CONFIRM;
  }

  window.addEventListener('keydown', (event) => {
    if (JUMP.has(event.code)) {
      if (!event.repeat) pressJump();
    } else if (DUCK.has(event.code)) {
      duckKey = true;
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (DUCK.has(event.code)) duckKey = false;
  });
  // A key released while the tab is hidden never sends keyup: let go on blur.
  window.addEventListener('blur', () => {
    duckKey = false;
    duckButton = false;
    jumpButton = false;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const point = toField(event.clientX, event.clientY);
    if (inside(point, BUTTON_JUMP)) {
      jumpButton = true;
      pressJump();
    } else if (inside(point, BUTTON_DUCK)) {
      duckButton = true;
    } else {
      pressJump();
    }
    event.preventDefault();
  });
  canvas.addEventListener('pointerup', () => {
    duckButton = false;
    jumpButton = false;
  });
  canvas.addEventListener('pointercancel', () => {
    duckButton = false;
    jumpButton = false;
  });
  canvas.addEventListener('pointerleave', () => {
    duckButton = false;
    jumpButton = false;
  });

  return {
    /** One jump edge since the last call; consumed here. */
    takeJump() {
      const taken = jumpQueued;
      jumpQueued = false;
      return taken;
    },
    /** True while a duck key or the DUCK button is held. */
    duckHeld() {
      return duckKey || duckButton;
    },
    /** Which on-screen button is pressed now, for the renderer to highlight. */
    pressedButton() {
      if (jumpButton) return 'jump';
      if (duckButton) return 'duck';
      return null;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}

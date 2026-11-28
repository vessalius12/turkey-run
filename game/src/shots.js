// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh world for a fixed number of steps, steered by a simple autopilot (jump the
// ground obstacles and low knives in time, duck the high knives), so the frame is what a
// short game really looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import {
  EVENT_OVER,
  KIND_FENCE,
  KIND_HAY,
  KIND_KNIFE_HIGH,
  KIND_KNIFE_LOW,
  KIND_OVEN,
  KIND_PUMPKIN,
} from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const END_LIMIT_SECONDS = 600;
/** How far ahead, in pixels, the play autopilot reacts to a threat. */
const DUCK_RANGE = 330;
/** The end scene's pilot reacts far too late and never ducks, so it is caught. */
const END_JUMP_RANGE = 70;
const SAMPLE_STEPS = 1;

const GROUND = new Set([KIND_HAY, KIND_FENCE, KIND_PUMPKIN, KIND_OVEN]);

/**
 * The play autopilot, looking at every threat at once: a ground obstacle or a low
 * knife inside jump range is jumped — a jump also carries the turkey over a high
 * knife a little farther out — and a high knife inside duck range is ducked under,
 * unless a jump is already due and the knife is not right on top of the turkey.
 */
function autopilot(state) {
  const front = state.player.x + state.player.width;
  const jumpRange = Math.max(60, 0.25 * state.speed);
  let jumpGap = Infinity;
  let knifeGap = Infinity;
  for (let index = 0; index < state.items.length; index += 1) {
    const item = state.items[index];
    if (!item.active) continue;
    if (item.x + item.width < state.player.x - 10) continue;
    const gap = item.x - front;
    if (item.kind === KIND_KNIFE_HIGH) {
      if (gap < knifeGap) knifeGap = gap;
    } else if (GROUND.has(item.kind) || item.kind === KIND_KNIFE_LOW) {
      if (gap < jumpGap) jumpGap = gap;
    }
  }
  if (!state.player.onGround) return { jump: false, duck: false };
  if (jumpGap < jumpRange && (knifeGap === Infinity || knifeGap > 40)) {
    return { jump: true, duck: false };
  }
  if (knifeGap < DUCK_RANGE) return { jump: false, duck: true };
  return { jump: false, duck: false };
}

/** The end scene's pilot: a hurried player who jumps too late and never ducks. */
function endAutopilot(state) {
  const front = state.player.x + state.player.width;
  let jumpGap = Infinity;
  for (let index = 0; index < state.items.length; index += 1) {
    const item = state.items[index];
    if (!item.active) continue;
    if (item.kind === KIND_KNIFE_HIGH) continue;
    if (!GROUND.has(item.kind) && item.kind !== KIND_KNIFE_LOW) continue;
    if (item.x + item.width < state.player.x - 10) continue;
    const gap = item.x - front;
    if (gap < jumpGap) jumpGap = gap;
  }
  if (jumpGap < END_JUMP_RANGE && state.player.onGround) return { jump: true, duck: false };
  return { jump: false, duck: false };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, { jump: false, duck: false }, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const pilot = name === 'end' ? endAutopilot : autopilot;
  for (let index = 0; index < limit / STEP; index += SAMPLE_STEPS) {
    if (world.step(STEP, pilot(world.state), false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0 || world.state.escaped;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(world.state.score) };
}

// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, paused and game over (caught
// or escaped). Sounds answer the world's events.
//
// ?seed=N fixes the obstacle pattern. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for a
// screenshot. window.__turkeyState() reports the live state for play-testing.
import { BEST_KEY, LIVES, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  EVENT_CORN,
  EVENT_ESCAPED,
  EVENT_FEATHER,
  EVENT_HEART,
  EVENT_HIT,
  EVENT_JUMP,
  EVENT_OVER,
  EVENT_STAGE,
  createWorld,
} from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import {
  isMuted,
  setMuted,
  soundCaught,
  soundClick,
  soundCorn,
  soundEscaped,
  soundFeather,
  soundHeart,
  soundHit,
  soundJump,
  soundStage,
  unlockSound,
} from './sound.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
let screen = SCREEN_TITLE;

// The live state, for play-testing: screen, score, distance, lives and the rest.
window.__turkeyState = function turkeyState() {
  return {
    screen,
    score: Math.floor(world.state.score),
    distance: Math.floor(world.state.distance),
    lives: world.state.lives,
    stage: world.state.stage,
    speed: Math.round(world.state.speed),
    farmerGap: Math.round(world.state.farmerGap),
    over: world.state.over,
    escaped: world.state.escaped,
    muted: isMuted(),
    obstacles: world.state.items
      .filter((item) => item.active)
      .map((item) => ({ kind: item.kind, x: Math.round(item.x), y: Math.round(item.y), w: item.width, h: item.height })),
  };
};

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  screen = scene.screen;
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, null);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, renderer.clientToField);
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and hits.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`Playing. ${LIVES} lives. Reach 1500 metres to escape.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = Math.floor(world.state.score);
      saveBest(best);
    }
    if (world.state.escaped) {
      announce(`Escaped! Score ${Math.floor(world.state.score)}. Best ${best}.`);
    } else {
      announce(`Caught. Score ${Math.floor(world.state.score)}. Best ${best}.`);
    }
  }

  function handleEvents(events) {
    if (events & EVENT_JUMP) soundJump();
    if (events & EVENT_CORN) soundCorn();
    if (events & EVENT_FEATHER) soundFeather();
    if (events & EVENT_HEART) soundHeart();
    if (events & EVENT_HIT) {
      soundHit();
      announce(
        world.state.lives === 1
          ? 'Hit. 1 life left. The farmer is closing in.'
          : `Hit. ${world.state.lives} lives left.`,
      );
    }
    if (events & EVENT_STAGE) {
      soundStage();
      announce(`Now in the ${world.state.stage}.`);
    }
    if (events & EVENT_ESCAPED) {
      soundEscaped();
      endGame();
    } else if (events & EVENT_OVER) {
      soundCaught();
      endGame();
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      setMuted(!isMuted());
      announce(isMuted() ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      unlockSound();
      soundClick();
      startGame();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { jump: false, duck: false }, true);
      return;
    }
    const events = world.step(
      STEP,
      { jump: input.takeJump(), duck: input.duckHeld() },
      false,
    );
    handleEvents(events);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, input.pressedButton());
  }

  // Leaving the tab pauses a running game rather than letting the farmer catch the turkey unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Turkey Run. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

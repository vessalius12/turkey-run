// The game's rules and state, with no drawing and no browser in it: the running turkey, the
// farmer closing in behind, the obstacles and treats scrolling past, spawning, collisions,
// score, distance, lives and stages. step() advances one fixed step and returns what happened
// as bit flags, so the caller can react without the world knowing about screens or sound.
// Nothing here allocates after createWorld returns.
import {
  ESCAPE_DISTANCE,
  FARMER,
  FIELD,
  LIVES,
  PLAYER,
  POINTS,
  PX_PER_METRE,
  SPAWN,
  SPEED,
  STAGES,
} from './config.js';

export const KIND_HAY = 0;
export const KIND_FENCE = 1;
export const KIND_PUMPKIN = 2;
export const KIND_OVEN = 3;
export const KIND_KNIFE_HIGH = 4;
export const KIND_KNIFE_LOW = 5;
export const KIND_CORN = 6;
export const KIND_FEATHER = 7;
export const KIND_HEART = 8;

export const EVENT_JUMP = 1;
export const EVENT_HIT = 2;
export const EVENT_CORN = 4;
export const EVENT_FEATHER = 8;
export const EVENT_HEART = 16;
export const EVENT_OVER = 32;
export const EVENT_ESCAPED = 64;
export const EVENT_STAGE = 128;

/** Sizes of everything that scrolls past, in field pixels. */
const SIZES = {
  [KIND_HAY]: { width: 72, height: 56 },
  [KIND_FENCE]: { width: 56, height: 74 },
  [KIND_PUMPKIN]: { width: 54, height: 46 },
  [KIND_OVEN]: { width: 100, height: 96 },
  [KIND_KNIFE_HIGH]: { width: 92, height: 26 },
  [KIND_KNIFE_LOW]: { width: 92, height: 26 },
  [KIND_CORN]: { width: 30, height: 30 },
  [KIND_FEATHER]: { width: 34, height: 34 },
  [KIND_HEART]: { width: 32, height: 32 },
};

/** The turkey's hit box is a little smaller than its drawing, so near misses feel fair. */
const HIT_SHRINK_X = 10;
const HIT_SHRINK_TOP = 8;

function overlaps(a, b) {
  const ax = a.x + HIT_SHRINK_X;
  const aw = a.width - HIT_SHRINK_X * 2;
  const ay = a.y + HIT_SHRINK_TOP;
  const ah = a.height - HIT_SHRINK_TOP;
  return ax < b.x + b.width && ax + aw > b.x && ay < b.y + b.height && ay + ah > b.y;
}

export function createWorld(random) {
  const player = {
    x: PLAYER.x,
    y: FIELD.groundY - PLAYER.height,
    vy: 0,
    width: PLAYER.width,
    height: PLAYER.height,
    ducking: false,
    onGround: true,
    invulnerable: 0,
    runPhase: 0,
    stumble: 0,
  };
  const items = [];
  for (let index = 0; index < 48; index += 1) {
    items.push({ active: false, kind: KIND_HAY, x: 0, y: 0, width: 0, height: 0 });
  }
  const state = {
    player,
    items,
    score: 0,
    distance: 0,
    lives: LIVES,
    stageIndex: 0,
    stage: STAGES[0].name,
    elapsed: 0,
    speed: SPEED.start,
    scroll: 0,
    farmerGap: FARMER.gapStart,
    banner: 0,
    bannerText: '',
    over: false,
    escaped: false,
  };

  function reset() {
    player.x = PLAYER.x;
    player.y = FIELD.groundY - PLAYER.height;
    player.vy = 0;
    player.width = PLAYER.width;
    player.height = PLAYER.height;
    player.ducking = false;
    player.onGround = true;
    player.invulnerable = 0;
    player.runPhase = 0;
    player.stumble = 0;
    for (const item of items) item.active = false;
    state.score = 0;
    state.distance = 0;
    state.lives = LIVES;
    state.stageIndex = 0;
    state.stage = STAGES[0].name;
    state.elapsed = 0;
    state.speed = SPEED.start;
    state.scroll = 0;
    state.farmerGap = FARMER.gapStart;
    state.banner = 0;
    state.bannerText = '';
    state.over = false;
    state.escaped = false;
    state.lastKnife = false;
    state.spawnIn = SPAWN.first;
  }

  function freeItem() {
    for (let index = 0; index < items.length; index += 1) {
      if (!items[index].active) return items[index];
    }
    return null;
  }

  function place(kind, x, y) {
    const item = freeItem();
    if (item === null) return;
    const size = SIZES[kind];
    item.active = true;
    item.kind = kind;
    item.x = x;
    item.y = y;
    item.width = size.width;
    item.height = size.height;
  }

  function groundY(kind) {
    return FIELD.groundY - SIZES[kind].height;
  }

  function spawnPattern() {
    const stage = STAGES[state.stageIndex];
    const roll = random();
    const at = FIELD.width + 60;
    // Never stack two knife patterns: a knife that arrives on the heels of another
    // knife (or of a knife-high trailing a ground obstacle) cannot be dodged.
    const knifeAllowed = !state.lastKnife;
    let hadKnife = false;
    if (roll < 0.5) {
      // A ground obstacle to jump: hay, fence or pumpkin; the oven joins from the barnyard.
      const choices = [KIND_HAY, KIND_FENCE, KIND_PUMPKIN];
      if (stage.oven && random() < 0.35) choices.push(KIND_OVEN);
      const kind = choices[Math.floor(random() * choices.length)];
      place(kind, at, groundY(kind));
    } else if (roll < 0.5 + stage.knifeChance && knifeAllowed) {
      // A carving knife: high ones you duck under, low ones you jump over.
      const kind = random() < 0.5 ? KIND_KNIFE_HIGH : KIND_KNIFE_LOW;
      const y = kind === KIND_KNIFE_HIGH ? FIELD.groundY - 80 : FIELD.groundY - 30;
      place(kind, at, y);
      hadKnife = true;
    } else if (roll < 0.86) {
      // A corn arc over a hay bale: jump through it and collect the lot.
      place(KIND_HAY, at, groundY(KIND_HAY));
      const count = 3 + Math.floor(random() * 3);
      for (let i = 0; i < count; i += 1) {
        const lift = 70 + Math.sin((i / (count - 1)) * Math.PI) * 90;
        place(KIND_CORN, at + 10 + i * 34, FIELD.groundY - lift);
      }
    } else if (roll < 0.93) {
      // A golden feather, high up: worth a well-timed jump.
      place(KIND_FEATHER, at, FIELD.groundY - 220);
    } else if (state.lives < LIVES) {
      // A heart, only when the turkey is hurt: one life back.
      place(KIND_HEART, at, FIELD.groundY - 120);
    } else {
      place(KIND_CORN, at, FIELD.groundY - 110);
      place(KIND_CORN, at + 44, FIELD.groundY - 110);
    }
    state.lastKnife = hadKnife;
  }

  /**
   * One fixed step. `controls` is { jump, duck }: jump is an edge (pressed this step),
   * duck is held. With `harmless` set (the title screen's backdrop) things scroll but
   * nothing touches the player and nothing scores.
   */
  function step(dt, controls, harmless) {
    let events = 0;
    state.elapsed += dt;
    if (state.banner > 0) state.banner = Math.max(0, state.banner - dt);

    // The stage follows the distance; a new stage is announced with a banner.
    let stageIndex = 0;
    for (let i = 0; i < STAGES.length; i += 1) {
      if (state.distance >= STAGES[i].from) stageIndex = i;
    }
    if (stageIndex !== state.stageIndex) {
      state.stageIndex = stageIndex;
      state.stage = STAGES[stageIndex].name;
      state.banner = 2.2;
      state.bannerText = state.stage;
      events |= EVENT_STAGE;
    }

    state.speed = Math.min(SPEED.max, SPEED.start + state.distance * SPEED.perMetre);
    const speed = player.stumble > 0 ? state.speed * 0.55 : state.speed;
    if (player.stumble > 0) player.stumble = Math.max(0, player.stumble - dt);
    state.scroll += speed * dt;

    if (!harmless) {
      state.distance += (speed * dt) / PX_PER_METRE;
      state.score += ((speed * dt) / PX_PER_METRE) * POINTS.metre;
      state.farmerGap = Math.min(
        FARMER.gapStart,
        state.farmerGap + (speed * dt) / PX_PER_METRE * 0.1,
      );
      if (state.distance >= ESCAPE_DISTANCE) {
        state.escaped = true;
        state.over = true;
        return events | EVENT_ESCAPED;
      }
    }

    // The turkey's jump and duck.
    if (controls.jump && player.onGround && !harmless) {
      player.vy = PLAYER.jumpVelocity;
      player.onGround = false;
      events |= EVENT_JUMP;
    }
    const wantDuck = controls.duck && player.onGround;
    player.ducking = wantDuck;
    player.height = wantDuck ? PLAYER.duckHeight : PLAYER.height;
    if (player.onGround) player.y = FIELD.groundY - player.height;
    else {
      player.vy += PLAYER.gravity * dt;
      player.y += player.vy * dt;
      if (player.y >= FIELD.groundY - player.height) {
        player.y = FIELD.groundY - player.height;
        player.vy = 0;
        player.onGround = true;
      }
    }
    if (player.onGround) player.runPhase += dt * (speed / 36);
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);

    // Spawning and scrolling.
    state.spawnIn -= speed * dt;
    if (state.spawnIn <= 0) {
      spawnPattern();
      state.spawnIn = SPAWN.min + random() * (SPAWN.max - SPAWN.min);
    }
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item.active) continue;
      item.x -= speed * dt;
      if (item.x + item.width < -90) {
        item.active = false;
        continue;
      }
      if (harmless || !overlaps(item, player)) continue;
      if (item.kind === KIND_CORN) {
        item.active = false;
        state.score += POINTS.corn;
        events |= EVENT_CORN;
      } else if (item.kind === KIND_FEATHER) {
        item.active = false;
        state.score += POINTS.feather;
        events |= EVENT_FEATHER;
      } else if (item.kind === KIND_HEART) {
        item.active = false;
        state.lives = Math.min(LIVES, state.lives + 1);
        events |= EVENT_HEART;
      } else if (player.invulnerable === 0) {
        item.active = false;
        state.lives -= 1;
        state.farmerGap = Math.max(0, state.farmerGap - FARMER.gapOnHit);
        player.invulnerable = PLAYER.invulnerable;
        player.stumble = 0.35;
        events |= EVENT_HIT;
        if (state.lives === 0) {
          state.over = true;
          events |= EVENT_OVER;
          break;
        }
      }
    }
    return events;
  }

  state.spawnIn = SPAWN.first;
  reset();
  return { state, reset, step };
}

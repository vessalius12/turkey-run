// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Flat autumn shapes (a turkey, the farmer, ovens, carving knives, hay, fences,
// pumpkins, corn), canvas text for the HUD and the panels. Text that holds a number is
// rebuilt only when the number changes, so a frame allocates nothing.
import {
  FIELD,
  FONT,
  LIVES,
  PALETTE,
} from './config.js';
import {
  KIND_CORN,
  KIND_FEATHER,
  KIND_FENCE,
  KIND_HAY,
  KIND_HEART,
  KIND_KNIFE_HIGH,
  KIND_KNIFE_LOW,
  KIND_OVEN,
  KIND_PUMPKIN,
} from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** On-screen buttons, in field pixels: bottom corners, for mouse and touch players. */
export const BUTTON_JUMP = { x: 24, y: FIELD.height - 96, width: 150, height: 72, label: 'JUMP' };
export const BUTTON_DUCK = {
  x: FIELD.width - 174,
  y: FIELD.height - 96,
  width: 150,
  height: 72,
  label: 'DUCK',
};

const PANEL = { width: 640, top: 150, line: 34, bottom: 72 };
const LIFE_SIZE = 22;
const LIFE_GAP = 8;

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('SCORE ');
  const distanceLabel = cachedLabel('');
  const finalLabel = cachedLabel('Score ');
  const bestLabel = cachedLabel('Best ');
  const distLabel = cachedLabel('');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  /** Convert a pointer's client coordinates to playfield coordinates. */
  function clientToField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - view.x) / view.scale,
      y: (clientY - rect.top - view.y) / view.scale,
    };
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function heart(cx, cy, size, filled) {
    context.fillStyle = filled ? PALETTE.heart : 'rgba(253, 246, 227, 0.25)';
    context.beginPath();
    context.moveTo(cx, cy + size * 0.55);
    context.bezierCurveTo(cx - size, cy - size * 0.1, cx - size * 0.55, cy - size * 0.7, cx, cy - size * 0.15);
    context.bezierCurveTo(cx + size * 0.55, cy - size * 0.7, cx + size, cy - size * 0.1, cx, cy + size * 0.55);
    context.closePath();
    context.fill();
  }

  /** The turkey, facing right: tail fan, body, wing, head, beak, wattle and running legs. */
  function drawTurkey(player) {
    const cx = player.x + player.width / 2;
    const base = player.y + player.height;
    const swing = Math.sin(player.runPhase * 6);
    const jumping = !player.onGround;
    if (player.invulnerable > 0 && Math.floor(player.invulnerable * 10) % 2 === 0) return; // blink
    // Tail fan, behind the body.
    for (let index = 0; index < 3; index += 1) {
      context.fillStyle = PALETTE.tail[index];
      context.beginPath();
      context.arc(cx - player.width * 0.3, base - 14, player.width * (0.58 - index * 0.1), Math.PI * 0.9, Math.PI * 2.05);
      context.fill();
    }
    // Body.
    context.fillStyle = PALETTE.player;
    context.beginPath();
    context.ellipse(cx, base - player.height * 0.42, player.width * 0.36, player.height * 0.42, 0, 0, Math.PI * 2);
    context.fill();
    // Wing, flapping with the run (or raised in a jump).
    context.fillStyle = PALETTE.playerDark;
    context.beginPath();
    context.ellipse(
      cx - 4,
      base - player.height * (jumping ? 0.62 : 0.45),
      player.width * 0.2,
      player.height * (jumping ? 0.34 : 0.22),
      jumping ? -0.7 : -0.2 + swing * 0.08,
      0,
      Math.PI * 2,
    );
    context.fill();
    // Head, beak, wattle, eye.
    const hx = cx + player.width * 0.3;
    const hy = base - player.height * (player.ducking ? 0.72 : 0.95);
    context.fillStyle = PALETTE.head;
    context.beginPath();
    context.arc(hx, hy, 13, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.beak;
    context.beginPath();
    context.moveTo(hx + 10, hy - 2);
    context.lineTo(hx + 26, hy + 3);
    context.lineTo(hx + 10, hy + 7);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.wattle;
    context.beginPath();
    context.ellipse(hx + 4, hy + 12, 4, 8, 0.2, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#2b1d33';
    context.beginPath();
    context.arc(hx + 4, hy - 3, 2.5, 0, Math.PI * 2);
    context.fill();
    // Legs: alternating strides on the ground, tucked in a jump.
    context.strokeStyle = PALETTE.beak;
    context.lineWidth = 4;
    context.lineCap = 'round';
    if (jumping) {
      context.beginPath();
      context.moveTo(cx - 8, base - 6);
      context.lineTo(cx - 2, base + 8);
      context.moveTo(cx + 8, base - 6);
      context.lineTo(cx + 14, base + 8);
      context.stroke();
    } else {
      const step = swing * 12;
      context.beginPath();
      context.moveTo(cx - 10, base - 4);
      context.lineTo(cx - 10 + step, base + 12);
      context.moveTo(cx + 10, base - 4);
      context.lineTo(cx + 10 - step, base + 12);
      context.stroke();
    }
  }

  /** The farmer, chasing from behind with a straw hat and a very determined face. */
  function drawFarmer(x, runPhase) {
    const base = FIELD.groundY;
    const swing = Math.sin(runPhase * 6);
    const cx = x + 35;
    // Legs.
    context.strokeStyle = PALETTE.farmerDenim;
    context.lineWidth = 7;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(cx - 8, base - 34);
    context.lineTo(cx - 8 + swing * 14, base);
    context.moveTo(cx + 8, base - 34);
    context.lineTo(cx + 8 - swing * 14, base);
    context.stroke();
    // Overalls + shirt.
    context.fillStyle = PALETTE.farmerShirt;
    context.fillRect(cx - 18, base - 78, 36, 34);
    context.fillStyle = PALETTE.farmerDenim;
    context.fillRect(cx - 16, base - 52, 32, 22);
    // Arms pumping.
    context.strokeStyle = PALETTE.farmerShirt;
    context.lineWidth = 6;
    context.beginPath();
    context.moveTo(cx - 16, base - 70);
    context.lineTo(cx - 30, base - 52 + swing * 8);
    context.moveTo(cx + 16, base - 70);
    context.lineTo(cx + 30, base - 52 - swing * 8);
    context.stroke();
    // Head + straw hat.
    context.fillStyle = PALETTE.farmerSkin;
    context.beginPath();
    context.arc(cx, base - 88, 13, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.farmerHat;
    context.beginPath();
    context.ellipse(cx, base - 96, 24, 6, 0, 0, Math.PI * 2);
    context.fill();
    context.fillRect(cx - 12, base - 110, 24, 14);
    // Angry eyebrows.
    context.strokeStyle = '#2b1d33';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(cx - 8, base - 92);
    context.lineTo(cx - 2, base - 89);
    context.moveTo(cx + 8, base - 92);
    context.lineTo(cx + 2, base - 89);
    context.stroke();
  }

  function drawOven(item, elapsed) {
    context.fillStyle = PALETTE.oven;
    context.fillRect(item.x, item.y, item.width, item.height);
    context.fillStyle = PALETTE.ovenDoor;
    context.beginPath();
    context.arc(item.x + item.width / 2, item.y + item.height - 34, 30, Math.PI, 0);
    context.fill();
    context.fillRect(item.x + item.width / 2 - 30, item.y + item.height - 34, 60, 34);
    // Fire glow in the door.
    const flicker = 0.7 + Math.sin(elapsed * 9 + item.x) * 0.3;
    context.fillStyle = `rgba(255, 122, 42, ${flicker})`;
    context.beginPath();
    context.arc(item.x + item.width / 2, item.y + item.height - 12, 16, Math.PI, 0);
    context.fill();
    // Chimney with drifting smoke.
    context.fillRect(item.x + item.width - 30, item.y - 26, 18, 26);
    context.fillStyle = 'rgba(220, 215, 205, 0.5)';
    for (let i = 0; i < 3; i += 1) {
      const t = ((elapsed * 0.4 + i / 3) % 1);
      context.beginPath();
      context.arc(item.x + item.width - 21 + t * 18, item.y - 30 - t * 44, 5 + t * 7, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawKnife(item) {
    const wobble = Math.sin(item.x * 0.02) * 3;
    context.save();
    context.translate(item.x + item.width / 2, item.y + item.height / 2 + wobble);
    context.fillStyle = 'rgba(253, 246, 227, 0.35)';
    context.fillRect(-item.width / 2 - 34, -2, 30, 3);
    context.fillRect(-item.width / 2 - 22, -2, 18, 3);
    // Blade pointing left, handle on the right.
    context.fillStyle = PALETTE.knife;
    context.beginPath();
    context.moveTo(-item.width / 2 + 22, -item.height / 2);
    context.lineTo(-item.width / 2 + 22, item.height / 2);
    context.lineTo(-item.width / 2, 0);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.knifeEdge;
    context.fillRect(-item.width / 2 + 22, -item.height / 2, 4, item.height);
    context.fillStyle = PALETTE.handle;
    context.fillRect(item.width / 2 - 24, -item.height / 2 + 3, 24, item.height - 6);
    context.restore();
  }

  function drawHay(item) {
    context.fillStyle = PALETTE.hay;
    context.beginPath();
    context.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 2, item.height / 2, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.hayDark;
    context.lineWidth = 3;
    context.beginPath();
    context.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 3, item.height / 3, 0, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 6, item.height / 6, 0, 0, Math.PI * 2);
    context.stroke();
  }

  function drawFence(item) {
    context.fillStyle = PALETTE.fence;
    context.fillRect(item.x + 4, item.y, 10, item.height);
    context.fillRect(item.x + item.width - 14, item.y, 10, item.height);
    context.fillRect(item.x, item.y + 14, item.width, 8);
    context.fillRect(item.x, item.y + 40, item.width, 8);
  }

  function drawPumpkin(item) {
    context.fillStyle = PALETTE.pumpkin;
    context.beginPath();
    context.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 2, item.height / 2, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.pumpkinDark;
    context.lineWidth = 3;
    for (const dx of [-14, 0, 14]) {
      context.beginPath();
      context.ellipse(item.x + item.width / 2 + dx, item.y + item.height / 2, 7, item.height / 2 - 3, 0, 0, Math.PI * 2);
      context.stroke();
    }
    context.fillStyle = PALETTE.treeDark;
    context.fillRect(item.x + item.width / 2 - 3, item.y - 8, 7, 12);
    // Grumpy face.
    context.fillStyle = '#2b1d33';
    context.beginPath();
    context.moveTo(item.x + 12, item.y + 18);
    context.lineTo(item.x + 22, item.y + 12);
    context.lineTo(item.x + 22, item.y + 20);
    context.closePath();
    context.fill();
    context.beginPath();
    context.moveTo(item.x + item.width - 12, item.y + 18);
    context.lineTo(item.x + item.width - 22, item.y + 12);
    context.lineTo(item.x + item.width - 22, item.y + 20);
    context.closePath();
    context.fill();
  }

  function drawCorn(item) {
    context.fillStyle = PALETTE.cornHusk;
    context.beginPath();
    context.moveTo(item.x + 4, item.y + item.height);
    context.lineTo(item.x - 4, item.y + item.height + 10);
    context.lineTo(item.x + 12, item.y + item.height);
    context.closePath();
    context.fill();
    context.beginPath();
    context.moveTo(item.x + item.width - 4, item.y + item.height);
    context.lineTo(item.x + item.width + 4, item.y + item.height + 10);
    context.lineTo(item.x + item.width - 12, item.y + item.height);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.corn;
    context.beginPath();
    context.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 3, item.height / 2, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(160, 110, 20, 0.6)';
    for (let i = 0; i < 3; i += 1) {
      context.fillRect(item.x + item.width / 2 - 1, item.y + 6 + i * 8, 2, 4);
    }
  }

  function drawFeather(item) {
    context.save();
    context.translate(item.x + item.width / 2, item.y + item.height / 2);
    context.rotate(-0.5 + Math.sin(item.x * 0.01) * 0.15);
    context.fillStyle = PALETTE.feather;
    context.beginPath();
    context.ellipse(0, 0, 8, 16, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#c98a2a';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(0, -18);
    context.lineTo(0, 18);
    context.stroke();
    context.restore();
  }

  function drawHeartItem(item) {
    heart(item.x + item.width / 2, item.y + item.height / 2 + 4, 15, true);
  }

  function drawScenery(state) {
    const scroll = state.scroll;
    // Sky gradient.
    const sky = context.createLinearGradient(0, 0, 0, FIELD.groundY);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.55, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyLow);
    context.fillStyle = sky;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Low sun.
    context.fillStyle = PALETTE.sun;
    context.beginPath();
    context.arc(1050, 150, 46, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(255, 217, 138, 0.25)';
    context.beginPath();
    context.arc(1050, 150, 70, 0, Math.PI * 2);
    context.fill();
    // Drifting clouds.
    context.fillStyle = PALETTE.cloud;
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 340 - scroll * 0.12) % (FIELD.width + 240) + FIELD.width + 240) % (FIELD.width + 240) - 120;
      const cy = 70 + i * 42;
      context.beginPath();
      context.ellipse(cx, cy, 70, 18, 0, 0, Math.PI * 2);
      context.ellipse(cx + 40, cy + 6, 46, 14, 0, 0, Math.PI * 2);
      context.fill();
    }
    // Distant barn and trees, slow parallax.
    const far = (scroll * 0.3) % 1280;
    context.fillStyle = PALETTE.barn;
    context.fillRect(180 - far, 430, 150, 170);
    context.fillStyle = PALETTE.barnRoof;
    context.beginPath();
    context.moveTo(165 - far, 430);
    context.lineTo(255 - far, 350);
    context.lineTo(345 - far, 430);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.tree;
    for (let i = 0; i < 5; i += 1) {
      const tx = ((i * 260 + 520 - far) % (FIELD.width + 200) + FIELD.width + 200) % (FIELD.width + 200) - 100;
      // A pine: three stacked triangles over a trunk.
      context.beginPath();
      context.moveTo(tx + 34, 440);
      context.lineTo(tx, 520);
      context.lineTo(tx + 68, 520);
      context.closePath();
      context.moveTo(tx + 34, 490);
      context.lineTo(tx + 2, 565);
      context.lineTo(tx + 66, 565);
      context.closePath();
      context.moveTo(tx + 34, 535);
      context.lineTo(tx + 6, 600);
      context.lineTo(tx + 62, 600);
      context.closePath();
      context.fill();
      context.fillStyle = PALETTE.fence;
      context.fillRect(tx + 29, 596, 10, 10);
      context.fillStyle = PALETTE.tree;
    }
    // Fence line, medium parallax.
    const mid = (scroll * 0.6) % 96;
    context.fillStyle = PALETTE.fence;
    for (let x = -mid; x < FIELD.width; x += 96) {
      context.fillRect(x, 556, 8, 44);
      context.fillRect(x + 8, 566, 88, 6);
      context.fillRect(x + 8, 584, 88, 6);
    }
    // Ground.
    context.fillStyle = PALETTE.grass;
    context.fillRect(0, FIELD.groundY, FIELD.width, 16);
    context.fillStyle = PALETTE.dirt;
    context.fillRect(0, FIELD.groundY + 16, FIELD.width, FIELD.height - FIELD.groundY - 16);
    context.fillStyle = PALETTE.dirtDark;
    const near = scroll % 72;
    for (let x = -near; x < FIELD.width; x += 72) {
      context.fillRect(x, FIELD.groundY + 40, 26, 5);
      context.fillRect(x + 36, FIELD.groundY + 68, 20, 5);
    }
  }

  function drawField(state) {
    drawScenery(state);
    for (let index = 0; index < state.items.length; index += 1) {
      const item = state.items[index];
      if (!item.active) continue;
      if (item.kind === KIND_CORN) drawCorn(item);
      else if (item.kind === KIND_FEATHER) drawFeather(item);
      else if (item.kind === KIND_HEART) drawHeartItem(item);
      else if (item.kind === KIND_HAY) drawHay(item);
      else if (item.kind === KIND_FENCE) drawFence(item);
      else if (item.kind === KIND_PUMPKIN) drawPumpkin(item);
      else if (item.kind === KIND_OVEN) drawOven(item, state.elapsed);
      else drawKnife(item);
    }
    // The farmer, behind the turkey by the current gap.
    const farmerX = state.player.x - state.farmerGap - 70;
    drawFarmer(farmerX, state.player.runPhase);
    drawTurkey(state.player);
  }

  function drawHud(state) {
    context.textBaseline = 'top';
    text(scoreLabel(Math.floor(state.score)), 24, 20, 28, PALETTE.text, 'left');
    text(
      `${distanceLabel(Math.floor(state.distance))} m · ${state.stage}`,
      FIELD.width / 2,
      20,
      28,
      PALETTE.text,
      'center',
    );
    const firstLife = FIELD.width - 24 - LIVES * (LIFE_SIZE + LIFE_GAP) + LIFE_GAP;
    text('Lives', firstLife - 12, 20, 28, PALETTE.text, 'right');
    for (let life = 0; life < LIVES; life += 1) {
      heart(firstLife + life * (LIFE_SIZE + LIFE_GAP) + LIFE_SIZE / 2, 34, 11, life < state.lives);
    }
  }

  function drawButton(button, pressed) {
    context.fillStyle = pressed ? 'rgba(232, 163, 61, 0.75)' : PALETTE.button;
    context.beginPath();
    context.roundRect(button.x, button.y, button.width, button.height, 14);
    context.fill();
    context.strokeStyle = PALETTE.buttonEdge;
    context.lineWidth = 2;
    context.beginPath();
    context.roundRect(button.x, button.y, button.width, button.height, 14);
    context.stroke();
    text(button.label, button.x + button.width / 2, button.y + button.height / 2 - 13, 26, PALETTE.text, 'center');
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.beginPath();
    context.roundRect(x, y, PANEL.width, height, 18);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    context.beginPath();
    context.roundRect(x, y, PANEL.width, height, 18);
    context.stroke();
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 78, 48, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 22, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 38, 24, PALETTE.corn, 'center');
  }

  const TITLE_LINES = [
    'Thanksgiving is coming — and you are the dinner.',
    'Outrun the farmer, jump the fences and ovens,',
    'duck the carving knives, grab the corn.',
    'Reach 1500 m and you are free.',
    'Space / click: jump · ↓ / S: duck · P: pause · M: sound',
    '',
  ];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best, pressed) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[5] = bestLabel(best);
      drawPanel('TURKEY RUN', TITLE_LINES, 'Press Space or click to start');
      return;
    }
    drawHud(state);
    if (state.farmerGap < 55 && screen === SCREEN_PLAY) {
      const blink = Math.floor(state.elapsed * 4) % 2 === 0;
      if (blink) text('THE FARMER IS CLOSING IN!', FIELD.width / 2, 64, 26, PALETTE.danger, 'center');
    }
    if (state.banner > 0 && screen === SCREEN_PLAY) {
      context.globalAlpha = Math.min(1, state.banner);
      text(state.bannerText, FIELD.width / 2, 130, 44, PALETTE.text, 'center');
      context.globalAlpha = 1;
    }
    if (screen === SCREEN_PLAY) {
      drawButton(BUTTON_JUMP, pressed === 'jump');
      drawButton(BUTTON_DUCK, pressed === 'duck');
    }
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The farmer waits for no turkey.'], 'Press P to keep running');
    } else if (screen === SCREEN_OVER) {
      if (state.escaped) {
        const lines = [
          'You made it to the woods — free at last!',
          `Distance ${distLabel(Math.floor(state.distance))} m`,
          finalLabel(Math.floor(state.score)),
          bestLabel(best),
        ];
        drawPanel('ESCAPED!', lines, 'Press Space or click to run again');
      } else {
        const lines = [
          'The farmer caught you — dinner is served.',
          `Distance ${distLabel(Math.floor(state.distance))} m`,
          finalLabel(Math.floor(state.score)),
          bestLabel(best),
        ];
        drawPanel('CAUGHT!', lines, 'Press Space or click to run again');
      }
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, clientToField };
}

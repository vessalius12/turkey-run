// Turkey Run — The Great Thanksgiving Escape.
// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 600 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Pixels the turkey covers per metre of distance. */
export const PX_PER_METRE = 48;

/** Distance, in metres, the turkey must cover to escape the farm for good. */
export const ESCAPE_DISTANCE = 1500;

export const PLAYER = {
  x: 230,
  width: 76,
  height: 64,
  duckHeight: 38,
  gravity: 2800,
  jumpVelocity: -1150,
  invulnerable: 1.5,
};

export const LIVES = 3;

/** World speed in pixels per second, and how it grows with distance. */
export const SPEED = { start: 340, perMetre: 0.24, max: 700 };

/** The farmer starts this many pixels behind the turkey and closes in on every hit. */
export const FARMER = { gapStart: 150, gapOnHit: 42, gapRecoverPerMetre: 0.06, warnGap: 55 };

/** How far ahead, in pixels, the next obstacle or treat may spawn after the last one. */
export const SPAWN = { min: 420, max: 680, first: 700 };

export const POINTS = { metre: 1, corn: 10, feather: 25 };

/** The three stages of the escape: farmyard, barnyard, then the kitchen. */
export const STAGES = [
  { name: 'Farmyard', from: 0, oven: false, knifeChance: 0.1 },
  { name: 'Barnyard', from: 500, oven: true, knifeChance: 0.3 },
  { name: 'Kitchen', from: 1000, oven: true, knifeChance: 0.5 },
];

export const PALETTE = {
  backdrop: '#2b1d33',
  skyTop: '#5d2f4e',
  skyMid: '#c96f4a',
  skyLow: '#f7c873',
  sun: '#ffd98a',
  cloud: 'rgba(255, 236, 200, 0.75)',
  barn: '#7a3b2e',
  barnRoof: '#5d2b22',
  tree: '#5d6b2f',
  treeDark: '#4a5524',
  fence: '#8a6b42',
  grass: '#7d9b3f',
  dirt: '#8a5a30',
  dirtDark: '#6e4522',
  player: '#8a5230',
  playerDark: '#6e3f22',
  tail: ['#a0522d', '#d2691e', '#e8a33c'],
  head: '#d9c9a8',
  beak: '#e8a33c',
  wattle: '#e5534b',
  farmerShirt: '#c94f43',
  farmerDenim: '#3f5a8a',
  farmerHat: '#e8c96a',
  farmerSkin: '#e8b98a',
  oven: '#4a4a52',
  ovenDoor: '#2b2b31',
  ovenGlow: '#ff7a2a',
  knife: '#d7dce4',
  knifeEdge: '#f4f6fa',
  handle: '#7a4a26',
  hay: '#e8c96a',
  hayDark: '#c9a94e',
  pumpkin: '#e07830',
  pumpkinDark: '#b85a1e',
  corn: '#f2c94c',
  cornHusk: '#5d8a3f',
  feather: '#f2c94c',
  heart: '#e5534b',
  panel: 'rgba(43, 29, 51, 0.92)',
  panelEdge: '#e8a33c',
  text: '#fdf6e3',
  muted: '#d9c9a8',
  danger: '#ff5a4a',
  button: 'rgba(43, 29, 51, 0.55)',
  buttonEdge: 'rgba(253, 246, 227, 0.8)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'turkey-run.best';

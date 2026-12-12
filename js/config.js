/*
  config.js
  Global namespace and game-wide constants.
  Every other script adds its module to the shared "Game" object.

  This file must be loaded first (see index.html): it creates window.Game.

  Public API:
    Game.config           - all tuning numbers of the game (read-only by convention)
    Game.config.VERSION   - release number taken from the ?v=N link of this script

  Units: distances in game pixels (the canvas is 960 x 540, one block is 48 px),
  speeds in px/s, accelerations in px/s², times in seconds.
  Other modules read the values as C = Game.config (e.g. C.TILE, C.GRAVITY).
  Changing a value here changes the whole game; no other file needs to change.
*/

// One global object holds every module of the game (no build tools needed).
window.Game = window.Game || {};

Game.config = {
  // Internal drawing size of the canvas (16:9). CSS scales it to the window.
  // All game coordinates use this size, whatever the real screen size is.
  // Width of the game picture (game pixels).
  WIDTH: 960,
  // Height of the game picture (game pixels).
  HEIGHT: 540,

  // Share of the window the game uses (0.8 = 20% smaller than full size).
  // Less upscaling keeps the picture sharper on normal monitors.
  DISPLAY_SCALE: 0.8,

  // Retro pixel font (supports Cyrillic). Falls back to monospace if offline.
  // CSS font-family string used for every canvas text (see draw.js).
  FONT_FAMILY: '"Press Start 2P", monospace',
  TEXT_STRETCH_Y: 1.05,      // letters are drawn 5% taller (easier to read small text), see draw.js

  // Longest time step allowed per frame (seconds). Avoids huge jumps after a lag.
  // 1/20 s: below 20 frames per second the game slows down instead of skipping.
  MAX_DT: 1 / 20,

  // ---- World and physics ----
  TILE: 48,              // size of one level block in pixels
  GRAVITY: 1800,         // downward acceleration (px/s²)
  MAX_FALL_SPEED: 900,   // fastest falling speed (px/s)

  // ---- Player ----
  PLAYER_W: 44,          // collision box width (smaller than the picture)
  PLAYER_H: 60,          // collision box height
  PLAYER_DRAW: 96,       // size the hero picture is drawn at
  RUN_SPEED_BASE: 200,   // run speed = base + stat * per-point (stat 1..4)
  // extra run speed for every point of the pup's speed stat (px/s)
  RUN_SPEED_PER_POINT: 40,
  JUMP_SPEED_BASE: 560,  // jump speed = base + stat * per-point (stat 1..4)
  // extra jump speed for every point of the pup's jump stat (px/s)
  JUMP_SPEED_PER_POINT: 50,
  ACCELERATION: 2200,    // how fast the hero speeds up (px/s²)
  FRICTION: 2600,        // how fast the hero slows down on the ground (px/s²)
  JUMP_CUT: 0.45,        // releasing jump early keeps this share of the upward speed
  COYOTE_TIME: 0.1,      // jump still allowed this long after leaving a ledge (s)
  JUMP_BUFFER: 0.1,      // a jump pressed this early before landing still counts (s)
  GLIDE_FALL_SPEED: 90,  // Skye's max falling speed while gliding (px/s)
  LAVA_COOL_TIME: 6,     // seconds cooled lava stays solid stone
  WRECK_CHARGE_TIME: 0.6, // Rubble: seconds to hold X for a full charge
  WRECK_ROLL_SPEED: 620,  // Rubble: speed of the rolling wrecking ball (px/s)
  WRECK_ROLL_TIME: 0.7,   // Rubble: how long the ball rolls (s)

  // ---- Rules ----
  START_LIVES: 3,        // lives at the start of the game
  LEVEL_TIME: 300,       // seconds per level
  COINS_FOR_LIFE: 100,   // paw coins needed for an extra life
  // Points: coin and egg when picked up, baby when a baby-level is done,
  // boss when a boss level is done, timeBonus for every second left on the clock.
  SCORE: { coin: 10, egg: 50, baby: 500, boss: 1000, timeBonus: 5 }, // timeBonus = points per second left
  BADGE_SAFE_TIME: 1.5,  // seconds of safety after the badge saves you
  RADIO_TIME: 4.5,       // seconds Ryder's radio message stays on screen

  // ---- Dangers and helpers (Phase 4) ----
  ROCK_SHAKE_TIME: 0.7,  // a falling rock shakes this long before it drops
  ROCK_RESPAWN_TIME: 3,  // seconds until a fallen rock hangs again
  HINT_DISTANCE: 160,    // Glachka talks when the hero is this close (px)
  SCENE_TIME: 3.5,       // length of the Humdinger scene (seconds)

  // ---- Volcano and the Spinosaurus (Phase 5) ----
  FIRE_OFF_TIME: 1.6,    // fire jet: seconds off
  FIRE_WARN_TIME: 0.7,   // fire jet: seconds of smoke before the flame
  FIRE_ON_TIME: 1.2,     // fire jet: seconds of flame
  FIRE_DOUSED_TIME: 4,   // seconds a fire jet stays out after Marshall's water
  BOSS_CALM_MAX: 3,      // hearts to calm the Spinosaurus
  BOSS_SAFE_TIME: 1.0,   // seconds after a calming hit when the next one does not count
  BOSS_END_TIME: 5,      // seconds of Timi's talk after she calms down (a level can set endTime)

  // ---- Level 5 and Humdinger (Phase 6) ----
  CHASE_NEAR: 240,           // the chase: Humdinger runs on when the pup is this close (px)
  CHASE_SPEED: 380,          // his running speed (px/s)
  CHASE_LAUGH_TIME: 1.4,     // seconds he laughs before running on
  CHASE_DROP_AFTER: 2,       // an egg falls out of his bag this many blocks after he leaves a stop
  CHASE_OOPS_TIME: 0.7,      // seconds he stops and says "ОПА!" when an egg falls out
  HUMDINGER_HITS: 5,         // catches needed to win
  HUMDINGER_THROWS: 2,       // mud balls he throws from every perch
  HUMDINGER_HOP_TIME: 0.8,   // seconds of one hop between platforms
  HUMDINGER_REST_EVERY: 2,   // every 2nd hop he goes down to the ground to rest
  HUMDINGER_TIRED_TIME: 3,   // seconds he rests on the ground (jump on him!)
  HUMDINGER_DIZZY_TIME: 2.5, // seconds he stays dizzy after a net, water or dino call
  MUD_GRAVITY: 900,          // gravity of his mud balls (px/s²)
  MUD_LOB_SPEED: 480,        // upward speed of a mud ball when he throws it (px/s)

  // Length of the fade between screens (seconds).
  // The new screen starts black and fades in over this time (see main.js).
  FADE_TIME: 0.3,

  // Key used to remember data in the browser (sessionStorage, see js/save.js).
  // Changing it forgets all saved progress.
  STORAGE_KEY: 'pawPatrolDinoGame',

  // Main colors of the user interface (CSS color strings).
  COLORS: {
    // titles, labels and highlights (HUD labels, speaker names, selected items)
    yellow: '#ffd23f',
    // dark brown outline drawn around texts (default in draw.js)
    outline: '#3a1f04',
    // normal text color
    white: '#ffffff',
    // dark blue for backgrounds and text on light panels
    dark: '#1d2b53',
    // light cream fill of panels
    panel: '#f4f1e6',
    // dark blue border of panels
    panelBorder: '#2c3e70'
  }
};

/**
 * Game version, read from this script's own link in index.html (js/config.js?v=N).
 * Used for image links (fresh pictures after an update) and for saved progress
 * (progress from an older version is thrown away).
 */
Game.config.VERSION = (function () {
  const script = document.currentScript;
  const match = script && /[?&]v=([^&]+)/.exec(script.src);
  return match ? match[1] : 'dev';
})();

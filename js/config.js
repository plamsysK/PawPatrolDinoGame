/*
  config.js
  Global namespace and game-wide constants.
  Every other script adds its module to the shared "Game" object.
*/

// One global object holds every module of the game (no build tools needed).
window.Game = window.Game || {};

Game.config = {
  // Internal drawing size of the canvas (16:9). CSS scales it to the window.
  WIDTH: 960,
  HEIGHT: 540,

  // Share of the window the game uses (0.8 = 20% smaller than full size).
  // Less upscaling keeps the picture sharper on normal monitors.
  DISPLAY_SCALE: 0.8,

  // Retro pixel font (supports Cyrillic). Falls back to monospace if offline.
  FONT_FAMILY: '"Press Start 2P", monospace',

  // Longest time step allowed per frame (seconds). Avoids huge jumps after a lag.
  MAX_DT: 1 / 20,

  // Length of the fade between screens (seconds).
  FADE_TIME: 0.3,

  // Key used to remember data in the browser (localStorage).
  STORAGE_KEY: 'pawPatrolDinoGame',

  // Main colors of the user interface.
  COLORS: {
    yellow: '#ffd23f',
    outline: '#3a1f04',
    white: '#ffffff',
    dark: '#1d2b53',
    panel: '#f4f1e6',
    panelBorder: '#2c3e70'
  }
};

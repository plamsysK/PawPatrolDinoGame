/*
  input.js
  Keyboard, mouse and touch input (the on-screen touch buttons are in js/touch.js).
  Keys are turned into game "actions" (left, right, jump, confirm, back...),
  so screens never deal with raw key codes.

  Usage:
    Game.input.isDown('left')        -> true while the key is held
    Game.input.wasPressed('confirm') -> true only in the frame the key went down
    Game.input.pointer               -> { x, y, moved, clicked } in canvas pixels
    Game.input.pointerIn(x, y, w, h) -> true while the pointer is over a button rectangle
    Game.input.clickedIn(x, y, w, h) -> true in the frame of a click/tap on that rectangle
    Game.input.press / release(action) -> used by js/touch.js to act like a key

  Actions: left, right, up, down, jump, ability, confirm, back, pause, help
  (see KEY_MAP below for the keys of each action).

  Frame rule: wasPressed() and pointer.clicked last for one frame only.
  main.js calls endFrame() after every update + draw to clear them,
  and init(canvas) once at start. Coordinates are game pixels (960 x 540),
  whatever the real size of the canvas on the screen is.
*/

Game.input = (function () {
  // Which keyboard keys trigger which action.
  const KEY_MAP = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    Space: 'jump',
    KeyX: 'ability', KeyK: 'ability',
    Enter: 'confirm', NumpadEnter: 'confirm',
    Escape: 'back', Backspace: 'back',
    KeyP: 'pause',
    KeyH: 'help'
  };

  const down = new Set();     // actions held right now
  const pressed = new Set();  // actions that went down this frame

  // Pointer (mouse or touch) state, in canvas coordinates.
  const pointer = { x: -1, y: -1, moved: false, clicked: false };

  // The game canvas (set by init).
  let canvas = null;

  /** Converts a browser event position into canvas pixel coordinates. */
  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (Game.config.WIDTH / rect.width),
      y: (event.clientY - rect.top) * (Game.config.HEIGHT / rect.height)
    };
  }

  /** Handles a key going down. */
  function onKeyDown(event) {
    const action = KEY_MAP[event.code];
    if (!action) return;
    event.preventDefault(); // stop arrows/space from scrolling the page
    if (!event.repeat && !down.has(action)) pressed.add(action);
    down.add(action);
  }

  /** Handles a key going up. */
  function onKeyUp(event) {
    const action = KEY_MAP[event.code];
    if (action) down.delete(action);
  }

  /** Tracks the pointer position for hover effects. */
  function onPointerMove(event) {
    const p = toCanvas(event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.moved = true;
  }

  /** Registers a click or tap. A finger on the game turns on the touch buttons (js/touch.js). */
  function onPointerDown(event) {
    const p = toCanvas(event);
    if (event.pointerType !== 'mouse' && Game.touch) Game.touch.noticeTouch();
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.clicked = true;
  }

  return {
    pointer,

    /** Connects the listeners. Called once from main.js. */
    init(targetCanvas) {
      canvas = targetCanvas;
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      canvas.addEventListener('pointermove', onPointerMove);
      canvas.addEventListener('pointerdown', onPointerDown);
      // Release all keys and touch buttons when the window loses focus (avoids "stuck" keys).
      window.addEventListener('blur', () => {
        if (Game.touch) Game.touch.releaseAll();
        down.clear();
      });
    },

    /** Presses an action like a key going down (used by the touch buttons). */
    press(action) {
      if (!down.has(action)) pressed.add(action);
      down.add(action);
    },

    /** Releases an action like a key going up (used by the touch buttons). */
    release(action) {
      down.delete(action);
    },

    /** True while the action's key is held down. */
    isDown(action) {
      return down.has(action);
    },

    /** True only in the frame when the action's key was pressed. */
    wasPressed(action) {
      return pressed.has(action);
    },

    /** True if the pointer is inside the given rectangle. */
    pointerIn(x, y, w, h) {
      return pointer.x >= x && pointer.x <= x + w && pointer.y >= y && pointer.y <= y + h;
    },

    /** True if there was a click/tap inside the given rectangle this frame. */
    clickedIn(x, y, w, h) {
      return pointer.clicked && this.pointerIn(x, y, w, h);
    },

    /** Clears one-frame events. Called by main.js at the end of every frame. */
    endFrame() {
      pressed.clear();
      pointer.clicked = false;
      pointer.moved = false;
    }
  };
})();

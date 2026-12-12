/*
  input.js
  Keyboard, mouse and touch input (the on-screen touch buttons are in js/touch.js).
  Keys are turned into game "actions" (left, right, jump, confirm, back...),
  so screens never deal with raw key codes.

  Usage:
    Game.input.isDown('left')        -> true while the key is held
    Game.input.wasPressed('confirm') -> true only in the frame the key went down
    Game.input.pointer               -> { x, y, moved, clicked } in canvas pixels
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

  /** Registers a click or tap. A finger on a touch button (js/touch.js) presses it instead. */
  function onPointerDown(event) {
    const p = toCanvas(event);
    if (event.pointerType !== 'mouse' && Game.touch && Game.touch.down(event.pointerId, p.x, p.y)) {
      event.preventDefault();
      return;
    }
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.clicked = true;
  }

  /** A finger moved: it can slide between the arrow buttons. */
  function onTouchMove(event) {
    if (event.pointerType === 'mouse' || !Game.touch) return;
    const p = toCanvas(event);
    Game.touch.move(event.pointerId, p.x, p.y);
  }

  /** A finger was lifted (or the browser cancelled it): release its button. */
  function onPointerUp(event) {
    if (Game.touch) Game.touch.up(event.pointerId);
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
      canvas.addEventListener('pointermove', onTouchMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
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

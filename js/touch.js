/*
  touch.js
  Big on-screen buttons for phones and tablets (touch screens).

  The buttons work like keys: they press and release the same actions as the keyboard
  (see Game.input.press / release), so holding СКОК jumps higher and holding УМЕНИЕ
  charges Rubble's wrecking ball, exactly like holding the key.

    Game.touch.enabled          - true on a touch device (also turns on at the first finger tap)
    Game.touch.down(id, x, y)   - a finger touched the screen (game coordinates);
                                  returns true if it hit a button (then it is not a click)
    Game.touch.move(id, x, y)   - a finger moved (it can slide from ◀ to ▶)
    Game.touch.up(id)           - a finger was lifted
    Game.touch.draw(ctx)        - draws the buttons (called by main.js after the screen)

  Layout (960x540 game coordinates), all texts in capital letters for small children:
    top-left ESC + ПАУЗА, top-right ENTER, bottom row ◀ ▶ ... УМЕНИЕ СКОК.
  The bottom row and ПАУЗА are shown only inside a level (the 'game' screen).
*/

Game.touch = (function () {
  // gameOnly: the button exists only on the game screen
  const BUTTONS = [
    { id: 'esc',     action: 'back',    label: 'ESC',    x: 10,  y: 80,  w: 100, h: 64 },
    { id: 'pause',   action: 'pause',   label: 'ПАУЗА',  x: 116, y: 80,  w: 104, h: 64, gameOnly: true },
    { id: 'enter',   action: 'confirm', label: 'ENTER',  x: 850, y: 80,  w: 100, h: 64 },
    { id: 'left',    action: 'left',    arrow: -1,       x: 10,  y: 420, w: 115, h: 110, gameOnly: true },
    { id: 'right',   action: 'right',   arrow: 1,        x: 132, y: 420, w: 115, h: 110, gameOnly: true },
    { id: 'ability', action: 'ability', label: 'УМЕНИЕ', x: 712, y: 420, w: 115, h: 110, gameOnly: true },
    { id: 'jump',    action: 'jump',    label: 'СКОК',   x: 835, y: 420, w: 115, h: 110, gameOnly: true }
  ];

  const fingers = new Map();   // pointerId -> button held by that finger

  /** Is this a touch device? Coarse pointer (finger) or any touch points. */
  function detect() {
    const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    return !!coarse || (navigator.maxTouchPoints || 0) > 0;
  }

  /** Buttons that can be used on the current screen. */
  function visibleButtons() {
    const inGame = Game.currentScreenName === 'game';
    return BUTTONS.filter((b) => inGame || !b.gameOnly);
  }

  /** The visible button under a point, or null. */
  function buttonAt(x, y) {
    return visibleButtons().find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) || null;
  }

  /** True if some finger holds this button now (to light it up). */
  function isHeld(button) {
    for (const b of fingers.values()) if (b === button) return true;
    return false;
  }

  /** Lets go of the button held by one finger (if no other finger holds the same action). */
  function releaseFinger(id) {
    const b = fingers.get(id);
    fingers.delete(id);
    if (b && !isHeld(b)) Game.input.release(b.action);
  }

  /** Triangle arrow for ◀ / ▶ (the pixel font has no arrow symbols). */
  function drawArrow(ctx, cx, cy, dir, size, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx + dir * size, cy);
    ctx.lineTo(cx - dir * size * 0.7, cy - size);
    ctx.lineTo(cx - dir * size * 0.7, cy + size);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#1d2b53';
    ctx.stroke();
  }

  return {
    enabled: false,

    /** Checks the device once at start (main.js). */
    init() {
      this.enabled = detect();
    },

    down(id, x, y) {
      if (!this.enabled) {
        // a finger was used: show the buttons from now on and use the whole screen
        this.enabled = true;
        window.dispatchEvent(new Event('resize'));
      }
      const b = buttonAt(x, y);
      if (!b) return false;
      fingers.set(id, b);
      Game.input.press(b.action);
      return true;
    },

    move(id, x, y) {
      if (!fingers.has(id)) return;
      const b = buttonAt(x, y);
      // only the arrows follow a sliding finger (◀ to ▶ and back); other buttons stay pressed
      const old = fingers.get(id);
      if (b && b !== old && old.arrow && b.arrow) {
        releaseFinger(id);
        fingers.set(id, b);
        Game.input.press(b.action);
      }
    },

    up(id) {
      if (fingers.has(id)) releaseFinger(id);
    },

    /** Lifts all fingers (window lost focus). */
    releaseAll() {
      [...fingers.keys()].forEach(releaseFinger);
    },

    /** Draws the buttons on top of the screen (only on touch devices). */
    draw(ctx) {
      if (!this.enabled) return;
      const C = Game.config;
      const hero = Game.session && Game.session.hero;
      visibleButtons().forEach((b) => {
        const held = isHeld(b);
        ctx.save();
        ctx.globalAlpha = held ? 0.95 : 0.6;
        Game.draw.panel(ctx, b.x, b.y, b.w, b.h, held ? '#2c5aa0' : 'rgba(29,43,83,0.85)',
          held ? C.COLORS.yellow : '#ffffff', held ? 5 : 3, 16);
        ctx.globalAlpha = held ? 1 : 0.85;
        const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
        if (b.arrow) {
          drawArrow(ctx, cx, cy, b.arrow, 30, held ? C.COLORS.yellow : '#ffffff');
        } else if (b.id === 'ability' && hero) {
          // УМЕНИЕ + the hero's ability name in small letters
          Game.draw.text(ctx, b.label, cx, cy - 10, { size: 14, align: 'center', baseline: 'middle', outlineWidth: 2,
            color: held ? C.COLORS.yellow : '#ffffff' });
          Game.draw.text(ctx, hero.ability.name.toUpperCase(), cx, cy + 20,
            { size: 8, align: 'center', baseline: 'middle', color: C.COLORS.yellow });
        } else {
          Game.draw.text(ctx, b.label, cx, cy + 1, { size: 16, align: 'center', baseline: 'middle',
            outlineWidth: 2, color: held ? C.COLORS.yellow : '#ffffff' });
        }
        ctx.restore();
      });
    }
  };
})();

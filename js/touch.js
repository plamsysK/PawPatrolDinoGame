/*
  touch.js
  Big on-screen buttons for phones and tablets (touch screens).

  The buttons sit OUTSIDE the game picture, in two columns on the left and right side
  (phones are wider than 16:9, so there is room; on narrower screens the game is made
  a little smaller to make room - see Game.touch.sideWidth and main.js resize()).

    left column:  ESC (top)             ◀ above ▶ (two big buttons)
    right column: ENTER (top)           УМЕНИЕ, СКОК (bottom)

  The buttons are HTML <button>s and work like keys: they press and release the same
  actions as the keyboard (Game.input.press / release), so holding СКОК jumps higher and
  holding УМЕНИЕ charges Rubble's wrecking ball. Several fingers work at once, and a
  finger can slide from ◀ to ▶ without lifting. All texts are in capital letters.

    Game.touch.enabled        - true on a touch device (also turns on at the first finger tap)
    Game.touch.init()         - checks the device and builds the buttons (main.js, once)
    Game.touch.noticeTouch()  - a finger touched the game picture (input.js): turn the buttons on
    Game.touch.sideWidth(w,h) - width of one button column for a window size (0 without touch)
    Game.touch.layout(side)   - sets the column width (main.js resize())
    Game.touch.update()       - shows/hides in-level buttons, fills in the pup's skill (every frame)
    Game.touch.releaseAll()   - lets go of all buttons (window lost focus)

  CSS hooks (css/style.css):
    body.touch       - a touch device (marker class; no CSS rule needs it at the moment)
    body.touch-side  - the columns are visible (landscape, side width > 0)
    body.in-game     - a level is running: the gameOnly buttons are shown
    --side           - CSS variable with the width of one column in px
    .tb / .tb-big / .tb-arrow / .held / .tb-skill - the buttons and their states
*/

Game.touch = (function () {
  // Buttons of each column, from top to bottom. gameOnly: shown only inside a level.
  // big: a large button at the bottom (movement, jump, skill).
  const LEFT = [
    { action: 'back', label: 'ESC' },
    // ◀ above ▶: two tall buttons, easy to find with a thumb (ESC opens the pause menu, so no ПАУЗА button)
    { action: 'left', arrow: 'left', gameOnly: true, big: true },
    { action: 'right', arrow: 'right', gameOnly: true, big: true }
  ];
  const RIGHT = [
    { action: 'confirm', label: 'ENTER' },
    { action: 'ability', label: 'УМЕНИЕ', gameOnly: true, big: true, skill: true },
    { action: 'jump', label: 'СКОК', gameOnly: true, big: true }
  ];

  const fingers = new Map();   // pointerId -> <button> held by that finger
  let panels = [];             // the two column elements
  let skillLabel = null;       // small text under УМЕНИЕ with the pup's skill name
  let shownSkill = null;       // skill name shown now (changed only when the pup changes)

  /** Is this a touch device? Coarse pointer (finger) or any touch points. */
  function detect() {
    const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    return !!coarse || (navigator.maxTouchPoints || 0) > 0;
  }

  /** SVG triangle for ◀ / ▶ (the pixel font has no arrow symbols). */
  function arrowSvg(dir) {
    const points = dir === 'left' ? '30,4 30,56 4,30' : '4,4 4,56 30,30';
    return '<svg viewBox="0 0 34 60" aria-hidden="true"><polygon points="' + points + '"/></svg>';
  }

  /** Builds one <button> for a button description. */
  function makeButton(b) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'tb' + (b.big ? ' tb-big' : '') + (b.gameOnly ? ' game-only' : '');
    el.dataset.action = b.action;
    if (b.arrow) {
      el.classList.add('tb-arrow');
      el.dataset.arrow = b.arrow;
      el.innerHTML = arrowSvg(b.arrow);
      el.setAttribute('aria-label', b.arrow === 'left' ? 'НАЛЯВО' : 'НАДЯСНО');
    } else {
      el.textContent = b.label;
    }
    if (b.skill) {
      skillLabel = document.createElement('span');
      skillLabel.className = 'tb-skill';
      el.appendChild(skillLabel);
    }
    return el;
  }

  /** Builds a column (left or right) with its buttons. */
  function makePanel(side, list) {
    const panel = document.createElement('div');
    panel.className = 'touch-panel touch-' + side;
    list.forEach((b) => {
      if (b.row) {
        const row = document.createElement('div');
        row.className = 'tb-row';
        b.row.forEach((r) => row.appendChild(makeButton(r)));
        panel.appendChild(row);
      } else {
        panel.appendChild(makeButton(b));
      }
    });
    return panel;
  }

  /** True if some finger holds this button. */
  function isHeld(el) {
    for (const b of fingers.values()) if (b === el) return true;
    return false;
  }

  /** A finger presses a button. */
  function hold(id, el) {
    fingers.set(id, el);
    el.classList.add('held');
    Game.input.press(el.dataset.action);
  }

  /** Lets go of the button held by one finger (unless another finger holds it too). */
  function releaseFinger(id) {
    const el = fingers.get(id);
    fingers.delete(id);
    if (el && !isHeld(el)) {
      el.classList.remove('held');
      Game.input.release(el.dataset.action);
    }
  }

  /**
   * A finger (or pen/mouse) goes down on a column: press the button under it.
   * @param {PointerEvent} event
   */
  function onDown(event) {
    const el = event.target.closest('.tb');
    if (!el) return;
    event.preventDefault();
    // the finger keeps sending its events to us even when it leaves the button
    if (el.setPointerCapture) {
      try { el.setPointerCapture(event.pointerId); } catch (e) { /* not supported */ }
    }
    hold(event.pointerId, el);
  }

  /**
   * A held finger moves: if it slides from one arrow onto the other, switch the action.
   * @param {PointerEvent} event
   */
  function onMove(event) {
    const old = fingers.get(event.pointerId);
    if (!old || !old.dataset.arrow) return;
    // only the arrows follow a sliding finger (◀ to ▶ and back)
    const under = document.elementFromPoint(event.clientX, event.clientY);
    const el = under && under.closest('.tb');
    if (el && el !== old && el.dataset.arrow) {
      releaseFinger(event.pointerId);
      hold(event.pointerId, el);
    }
  }

  /**
   * A finger is lifted, cancelled or lost: release its button.
   * @param {PointerEvent} event
   */
  function onUp(event) {
    if (fingers.has(event.pointerId)) releaseFinger(event.pointerId);
  }

  /** Builds the two columns and connects the finger events (once). */
  function build() {
    if (panels.length) return;
    panels = [makePanel('left', LEFT), makePanel('right', RIGHT)];
    panels.forEach((p) => {
      document.body.appendChild(p);
      p.addEventListener('pointerdown', onDown);
      p.addEventListener('pointermove', onMove);
      p.addEventListener('pointerup', onUp);
      p.addEventListener('pointercancel', onUp);
      p.addEventListener('lostpointercapture', onUp);
      p.addEventListener('contextmenu', (e) => e.preventDefault());   // no long-press menu
    });
  }

  return {
    // True when the touch buttons are in use (touch device, or a finger was seen).
    enabled: false,

    /** Checks the device and builds the buttons on touch devices. Called once by main.js. */
    init() {
      this.enabled = detect();
      if (this.enabled) build();
      document.body.classList.toggle('touch', this.enabled);
    },

    /**
     * A finger touched the game picture (called by input.js): turn the buttons on
     * if detect() missed this device, and resize to make room for them.
     */
    noticeTouch() {
      if (this.enabled) return;
      this.enabled = true;
      build();
      document.body.classList.add('touch');
      window.dispatchEvent(new Event('resize'));   // make room for the columns
    },

    /**
     * Width of one button column for a window size (0 without touch or when the
     * phone is held upright). At least 27% of the height (at most 16% of the width,
     * for tablets), so the buttons are big
     * enough for small fingers; wider screens give the columns all the extra room.
     * @param {number} winW - window width in CSS pixels
     * @param {number} winH - window height in CSS pixels
     * @returns {number} width of one column in CSS pixels
     */
    sideWidth(winW, winH) {
      if (!this.enabled || winW < winH) return 0;
      const C = Game.config;
      const min = Math.max(96, Math.min(winH * 0.27, winW * 0.16));
      const gameW = Math.min(winW - 2 * min, winH * C.WIDTH / C.HEIGHT);
      return Math.floor((winW - gameW) / 2);
    },

    /**
     * Sets the width of the columns (CSS variable --side) and shows or hides them.
     * Called by main.js resize().
     * @param {number} side - width of one column in CSS pixels (0 = no columns)
     */
    layout(side) {
      document.body.style.setProperty('--side', side + 'px');
      document.body.classList.toggle('touch-side', side > 0);
    },

    /**
     * Called every frame by main.js: shows the in-level buttons only on the game screen
     * and writes the chosen pup's skill name under УМЕНИЕ.
     */
    update() {
      if (!this.enabled) return;
      document.body.classList.toggle('in-game', Game.currentScreenName === 'game');
      const hero = Game.session && Game.session.hero;
      const skill = hero ? hero.ability.name.toUpperCase() : '';
      if (skillLabel && skill !== shownSkill) {
        skillLabel.textContent = skill;
        shownSkill = skill;
      }
    },

    /** Lets go of every held button (the window lost focus; called by input.js). */
    releaseAll() {
      [...fingers.keys()].forEach(releaseFinger);
    }
  };
})();

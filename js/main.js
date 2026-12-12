/*
  main.js
  Starts the game:
   1. sets up the canvas at full screen resolution and fits it to the window,
   2. waits for the pixel font and all images (shows a loading bar),
   3. runs the game loop (update + draw ~60 times per second),
   4. switches between screens with a short fade.

  Every screen is an object with three functions:
    enter(data)  - called once when the screen opens
    update(dt)   - game logic, dt = seconds since the last frame
    draw(ctx)    - draws the screen on the canvas
  and optionally:
    onBlur()     - the window lost focus (the game screen opens its pause menu)

  Screens (js/screens/*.js, registered in Game.screens by name):
    menu -> select -> game (training 'test') -> mission -> game -> mission (next level) ... -> win
    A pup with more levels unlocked goes select -> levels (level select) -> mission -> game.
    The "How to play" page ('help') opens from the menu; the win screen leads back
    to the menu or the level select. Esc goes one step back (see Game.backFromLevel).

  Public API (used by the screens and other modules):
    Game.changeScreen(name, data) - opens a screen; data goes to its enter(data)
    Game.backFromLevel()          - Esc from a level: back to the level select or hero select
    Game.newSession(hero)         - starts a new game (lives, coins, score) with a hero
    Game.setCursor(cursor)        - mouse cursor over the canvas ('default' / 'pointer')
    Game.currentScreenName        - name of the open screen (read by js/touch.js)
    Game.session                  - { hero, lives, coins, score } of the running game

  Safety net: update and draw run inside try/catch. An error is logged once,
  shown in a small red bar at the bottom, and the loop keeps running (Esc still works).

  Must be loaded last (index.html): it uses every other module and starts at once.
*/

(function () {
  const C = Game.config;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  let currentScreen = null;   // the active screen object
  let fade = 0;               // 1 = fully black, 0 = no fade
  let loading = true;         // true until font + images are ready
  let lastTime = 0;           // timestamp of the previous frame (ms)

  /**
   * Sizes the canvas to fit the window (16:9) and keeps it sharp.
   *
   * The canvas gets as many real pixels as it covers on the screen
   * (including Windows display scaling, devicePixelRatio). All drawing code
   * still uses 960x540 coordinates: a transform scales them up, so text and
   * images are drawn at full resolution instead of being stretched (blurry).
   */
  function resize() {
    // Largest scale that fits the window, then reduced by DISPLAY_SCALE (0.8 = 20% smaller).
    // On phones and tablets the game uses the whole height, and the touch buttons get
    // two columns left and right of the game (js/touch.js), so they never cover it.
    const side = Game.touch.sideWidth(window.innerWidth, window.innerHeight);
    Game.touch.layout(side);
    const fit = Math.min((window.innerWidth - 2 * side) / C.WIDTH, window.innerHeight / C.HEIGHT);
    const scale = fit * (Game.touch.enabled ? 1 : C.DISPLAY_SCALE);
    const cssWidth = Math.floor(C.WIDTH * scale);
    const cssHeight = Math.floor(C.HEIGHT * scale);
    canvas.style.width = cssWidth + 'px';
    canvas.style.height = cssHeight + 'px';

    // Real pixel size of the canvas (setting it also clears the drawing state).
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(cssWidth * dpr);
    canvas.height = Math.round(cssHeight * dpr);

    // Map the 960x540 game coordinates onto the real pixels.
    ctx.setTransform(canvas.width / C.WIDTH, 0, 0, canvas.height / C.HEIGHT, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Changing the canvas size clears it: redraw at once to avoid a black flash.
    render();
  }

  /**
   * Opens another screen by name (see Game.screens) and passes it data.
   * A quick fade-in hides the switch.
   * @param {string} name - key in Game.screens, e.g. 'menu', 'mission', 'game'
   * @param {object} [data] - passed to the screen's enter(data), e.g. { level: 'level2' }
   */
  Game.changeScreen = function (name, data) {
    const screen = Game.screens[name];
    if (!screen) {
      console.error('Unknown screen:', name);
      return;
    }
    currentScreen = screen;
    Game.currentScreenName = name;   // the touch buttons depend on the screen (js/touch.js)
    fade = 1;
    Game.setCursor('default');
    screen.enter(data);
  };

  /**
   * Esc from a level, the training or Ryder's mission: one step back to where
   * the player chose it - the level select, or (for a new player who has not
   * seen the level select yet) the hero selection.
   */
  Game.backFromLevel = function () {
    Game.changeScreen(Game.save.unlockedCount() > 1 ? 'levels' : 'select');
  };

  /**
   * Starts a new game with the chosen hero.
   * Game.session keeps what carries over between levels: lives, coins, score.
   * @param {object} hero - one entry of Game.characters
   */
  Game.newSession = function (hero) {
    Game.session = { hero, lives: C.START_LIVES, coins: 0, score: 0 };
  };

  /** Changes the mouse cursor over the canvas ('default' or 'pointer'). */
  Game.setCursor = function (cursor) {
    if (canvas.style.cursor !== cursor) canvas.style.cursor = cursor;
  };

  /** Draws the loading bar while the font and images are loading. */
  function drawLoading() {
    ctx.fillStyle = '#1d2b53';
    ctx.fillRect(0, 0, C.WIDTH, C.HEIGHT);
    const barW = 400;
    const barX = (C.WIDTH - barW) / 2;
    const barY = C.HEIGHT / 2;
    ctx.fillStyle = '#000';
    ctx.fillRect(barX, barY, barW, 20);
    ctx.fillStyle = C.COLORS.yellow;
    ctx.fillRect(barX, barY, barW * Game.assets.progress, 20);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(barX, barY, barW, 20);
    Game.draw.text(ctx, Game.texts.loading, C.WIDTH / 2, barY - 30,
      { size: 16, align: 'center' });
  }

  /** Draws the current state (loading bar or screen + fade). No game logic here. */
  function render() {
    if (loading) {
      drawLoading();
    } else if (currentScreen) {
      currentScreen.draw(ctx);
      // Fade-in after a screen change
      if (fade > 0) {
        ctx.fillStyle = 'rgba(0,0,0,' + fade + ')';
        ctx.fillRect(0, 0, C.WIDTH, C.HEIGHT);
      }
      Game.touch.update();   // touch buttons beside the game: in-level buttons, pup skill name
      drawRotateHint();
    }
  }

  /** Phone held upright: the game is wide (16:9), so ask to turn the phone. */
  function drawRotateHint() {
    if (!Game.touch.enabled || window.innerWidth >= window.innerHeight) return;
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillRect(0, 0, C.WIDTH, C.HEIGHT);
    Game.draw.text(ctx, Game.texts.rotatePhone, C.WIDTH / 2, C.HEIGHT / 2,
      { size: 32, align: 'center', baseline: 'middle', color: C.COLORS.yellow, outlineWidth: 3 });
  }

  let lastError = null;        // text of the last error (shown at the bottom of the screen)

  /**
   * Remembers an error so the game loop keeps running instead of freezing.
   * It is written to the browser console once and shown at the bottom of the screen.
   * @param {*} error - the caught error (or any thrown value)
   */
  function reportError(error) {
    const text = (error && error.message) || String(error);
    if (text !== lastError) console.error(error);
    lastError = text;
  }

  /** Small red bar with the last error, so the player can report it. */
  function drawError() {
    if (!lastError) return;
    ctx.fillStyle = 'rgba(120,0,0,0.85)';
    ctx.fillRect(0, C.HEIGHT - 14, C.WIDTH, 14);
    ctx.fillStyle = '#ffffff';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('ГРЕШКА: ' + lastError + '  (ESC - НАЗАД)', 6, C.HEIGHT - 7);
  }

  /**
   * One frame of the game loop: update the screen, draw it, clear the one-frame key presses.
   * @param {number} now - timestamp from requestAnimationFrame (ms)
   */
  function frame(now) {
    // Time since the last frame, limited so a lag spike does not break physics.
    const dt = Math.min((now - lastTime) / 1000, C.MAX_DT);
    lastTime = now;

    // An error must never stop the loop (the game would freeze and keys would do nothing).
    try {
      if (!loading && currentScreen) {
        currentScreen.update(dt);
        fade = Math.max(0, fade - dt / C.FADE_TIME);
      }
    } catch (error) {
      reportError(error);
      // Esc still works: go one step back out of the broken screen.
      if (Game.input.wasPressed('back') && Game.session) Game.backFromLevel();
    }
    try {
      render();
      drawError();
    } catch (error) {
      reportError(error);
    }

    Game.input.endFrame();
    requestAnimationFrame(frame);
  }

  /** Waits for the pixel font. Gives up after 3 seconds (e.g. offline). */
  function loadFont() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    const fontLoad = document.fonts.load('16px "Press Start 2P"', 'АБВ');
    const timeout = new Promise((resolve) => setTimeout(resolve, 3000));
    return Promise.race([fontLoad, timeout]).catch(() => {});
  }

  /**
   * Entry point: sets up touch, canvas size and input, starts the loop,
   * then opens the main menu when the font and images are loaded.
   */
  function start() {
    Game.touch.init();   // before resize(): touch devices use the whole screen
    resize();
    window.addEventListener('resize', resize);
    Game.input.init(canvas);
    // The player left the window (another tab or app): screens can pause (see game.js onBlur).
    window.addEventListener('blur', () => {
      if (currentScreen && currentScreen.onBlur) currentScreen.onBlur();
    });

    // Start the loop right away so the loading bar is visible.
    lastTime = performance.now();
    requestAnimationFrame(frame);

    Promise.all([loadFont(), Game.assets.loadAll()]).then(() => {
      loading = false;
      Game.changeScreen('menu');
    });
  }

  start();
})();

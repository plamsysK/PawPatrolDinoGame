/*
  screens/menu.js
  Main menu. Shows the main screen image (images/backgrounds/menu.jpg).
  The "СТАРТ" button painted in the image is made clickable and glows.
  Enter / Space / click on the button opens the hero selection screen.
  H (or the small button in the top-right corner) opens „Как се играе“ (js/screens/help.js).

  Screen flow: menu -> select (hero) -> training or level select -> mission -> game ... -> win
  (see the header of js/main.js for the full flow).
  This is the first screen after loading (main.js) and the end point of the win screen.

  Inputs: confirm (Enter) or jump (Space) or a click on START_BUTTON -> 'select';
          help (H) or a click on HELP_BUTTON -> 'help'. Hovering a button shows a hand cursor.
  Button rectangles: START_BUTTON and HELP_BUTTON below, in game pixels { x, y, w, h }.
  Public API: Game.screens.menu = { enter, update, draw } (called by main.js).
*/

// Shared table of all screens (each screen file adds one entry).
Game.screens = Game.screens || {};

Game.screens.menu = (function () {
  // Position of the "СТАРТ" button inside the menu image, in canvas pixels.
  // (The image is 1344x756 and is drawn scaled to 960x540.)
  const START_BUTTON = { x: 405, y: 425, w: 150, h: 68 };
  // Small "How to play" button in the top-right corner (key H works too).
  const HELP_BUTTON = { x: 748, y: 14, w: 198, h: 30 };

  let time = 0; // seconds since the screen opened, used for the glow animation

  /** Opens the hero selection screen. */
  function start() {
    Game.changeScreen('select');
  }

  /** Draws a simple title + button if the menu image is missing. */
  function drawFallback(ctx) {
    const C = Game.config;
    ctx.fillStyle = '#5bb8e8';
    ctx.fillRect(0, 0, C.WIDTH, C.HEIGHT);
    Game.draw.text(ctx, 'ПЕС ПАТРУЛ:', C.WIDTH / 2, 120,
      { size: 32, align: 'center', color: C.COLORS.yellow, outlineWidth: 3 });
    Game.draw.text(ctx, 'ДИНО ФИЛМЪТ - ИГРАТА', C.WIDTH / 2, 180,
      { size: 24, align: 'center', color: C.COLORS.yellow, outlineWidth: 3 });
    const b = START_BUTTON;
    Game.draw.panel(ctx, b.x, b.y, b.w, b.h, '#e53935', '#7a0d0d', 4, 12);
    Game.draw.text(ctx, 'СТАРТ', b.x + b.w / 2, b.y + b.h / 2,
      { size: 16, align: 'center', baseline: 'middle', outlineWidth: 2 });
  }

  return {
    /** Called when the screen opens (no data needed). Restarts the glow animation. */
    enter() {
      time = 0;
    },

    /**
     * Reads input and reacts to it.
     * @param {number} dt - seconds since the last frame
     */
    update(dt) {
      time += dt;
      const input = Game.input;
      const b = START_BUTTON;

      const h = HELP_BUTTON;

      // Hand cursor when hovering a button.
      const over = input.pointerIn(b.x, b.y, b.w, b.h) || input.pointerIn(h.x, h.y, h.w, h.h);
      Game.setCursor(over ? 'pointer' : 'default');

      if (input.wasPressed('help') || input.clickedIn(h.x, h.y, h.w, h.h)) {
        Game.changeScreen('help');
      } else if (input.wasPressed('confirm') || input.wasPressed('jump') ||
          input.clickedIn(b.x, b.y, b.w, b.h)) {
        start();
      }
    },

    /**
     * Draws the menu: the menu image (or a fallback), the glowing START frame
     * and the "How to play" button.
     * @param {CanvasRenderingContext2D} ctx
     */
    draw(ctx) {
      const C = Game.config;
      const bg = Game.assets.get('menu');
      if (bg) {
        ctx.drawImage(bg, 0, 0, C.WIDTH, C.HEIGHT);
      } else {
        drawFallback(ctx);
      }

      // Pulsing glow around the START button (0..1).
      const pulse = (Math.sin(time * 4) + 1) / 2;
      const b = START_BUTTON;
      ctx.save();
      ctx.globalAlpha = 0.15 + pulse * 0.2;
      Game.draw.panel(ctx, b.x, b.y, b.w, b.h, '#ffffff', null, 0, 14);
      ctx.globalAlpha = 0.5 + pulse * 0.5;
      ctx.lineWidth = 4;
      ctx.strokeStyle = C.COLORS.yellow;
      Game.draw.roundRectPath(ctx, b.x - 4, b.y - 4, b.w + 8, b.h + 8, 16);
      ctx.stroke();
      ctx.restore();

      // "How to play" button
      const h = HELP_BUTTON;
      const hover = Game.input.pointerIn(h.x, h.y, h.w, h.h);
      Game.draw.panel(ctx, h.x, h.y, h.w, h.h, hover ? 'rgba(44,90,160,0.95)' : 'rgba(29,43,83,0.85)', '#ffffff', 2, 8);
      Game.draw.text(ctx, Game.texts.menuHelp, h.x + h.w / 2, h.y + h.h / 2 + 1,
        { size: 8, align: 'center', baseline: 'middle', color: C.COLORS.yellow });
    }
  };
})();

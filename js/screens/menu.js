/*
  screens/menu.js
  Main menu. Shows the main screen image (images/backgrounds/menu.jpg).
  The "СТАРТ" button painted in the image is made clickable and glows.
  Enter / Space / click on the button opens the hero selection screen.
*/

Game.screens = Game.screens || {};

Game.screens.menu = (function () {
  // Position of the "СТАРТ" button inside the menu image, in canvas pixels.
  // (The image is 1344x756 and is drawn scaled to 960x540.)
  const START_BUTTON = { x: 405, y: 425, w: 150, h: 68 };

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
    /** Called when the screen opens. */
    enter() {
      time = 0;
    },

    /** Reads input and reacts to it. */
    update(dt) {
      time += dt;
      const input = Game.input;
      const b = START_BUTTON;

      // Hand cursor when hovering the button.
      Game.setCursor(input.pointerIn(b.x, b.y, b.w, b.h) ? 'pointer' : 'default');

      if (input.wasPressed('confirm') || input.wasPressed('jump') ||
          input.clickedIn(b.x, b.y, b.w, b.h)) {
        start();
      }
    },

    /** Draws the menu. */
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
    }
  };
})();

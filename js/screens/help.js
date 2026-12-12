/*
  screens/help.js
  „Как се играе“ – the "How to play" page: controls, the mission, the 5 pups and
  their special abilities, and the dangers.

    Game.help.draw(ctx)  - draws the page (used by this screen and by the pause menu in game.js)
    Game.screens.help    - the page as its own screen, opened from the main menu (key H or the button);
                           Esc, Enter or a click goes back to the main menu.

  All texts are in js/texts.js (help...), the abilities come from js/characters.js.

  Screen flow: menu -> help -> menu. (In a level, the pause menu shows the same page
  with Game.help.draw, without leaving the game screen.)
  Inputs: back (Esc), confirm (Enter), help (H) or a click/tap anywhere -> back to the menu.
  There are no button rectangles: the whole screen is one big "back" button.

  Page layout (game pixels): panel x 30..930, y 16..524; left column at x 58
  (controls, mission, dangers), right column at x 500 (one row of 70 px per pup).
*/

Game.help = (function () {
  /**
   * Section title in yellow.
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} text
   * @param {number} x - left edge (game pixels)
   * @param {number} y - top (game pixels)
   */
  function title(ctx, text, x, y) {
    Game.draw.text(ctx, text, x, y, { size: 8, color: Game.config.COLORS.yellow, outlineWidth: 1 });
  }

  return {
    /** Draws the whole "How to play" page on top of whatever is behind it. */
    draw(ctx) {
      const C = Game.config;
      const T = Game.texts;
      const white = { size: 8, color: C.COLORS.white };

      Game.draw.panel(ctx, 30, 16, 900, 508, 'rgba(16,26,60,0.96)', '#7fb2ff', 4, 14);
      Game.draw.text(ctx, T.helpTitle, C.WIDTH / 2, 44,
        { size: 24, align: 'center', baseline: 'middle', color: C.COLORS.yellow, outlineWidth: 3 });

      // ---- Left column: controls, mission, dangers ----
      const lx = 58;
      title(ctx, T.helpControls, lx, 78);
      T.helpKeys.forEach(([keys, what], i) => {
        const y = 98 + i * 18;
        Game.draw.text(ctx, keys, lx, y, { size: 8, color: '#7fd3ff' });
        Game.draw.text(ctx, what, lx + 150, y, white);
      });

      title(ctx, T.helpMissionTitle, lx, 222);
      let y = 242;
      T.helpMission.forEach((line) => {
        y += Game.draw.wrapText(ctx, '- ' + line, lx, y, 400, 15, white) * 15 + 3;
      });

      title(ctx, T.helpDangersTitle, lx, y + 10);
      Game.draw.wrapText(ctx, T.helpDangers, lx, y + 30, 400, 15, white);

      // ---- Right column: the pups and their abilities ----
      const rx = 500;
      title(ctx, T.helpPupsTitle, rx, 78);
      Game.characters.forEach((hero, i) => {
        const py = 92 + i * 70;
        Game.assets.drawImage(ctx, hero.image, rx, py, 52, 52);
        Game.draw.text(ctx, hero.name + ' - ' + hero.ability.name, rx + 66, py + 6, { size: 8, color: hero.colorLight || C.COLORS.yellow });
        Game.draw.wrapText(ctx, hero.ability.description, rx + 66, py + 24, 340, 14, white);
      });
    }
  };
})();

// Shared table of all screens (each screen file adds one entry).
Game.screens = Game.screens || {};

Game.screens.help = (function () {
  // Seconds since the screen opened (blinking "back" hint).
  let time = 0;

  return {
    /** Called when the screen opens (no data needed). */
    enter() {
      time = 0;
    },

    /**
     * Any of Esc / Enter / H / a click goes back to the main menu.
     * @param {number} dt - seconds since the last frame
     */
    update(dt) {
      time += dt;
      const input = Game.input;
      if (input.wasPressed('back') || input.wasPressed('confirm') || input.wasPressed('help') ||
          input.pointer.clicked) {
        Game.changeScreen('menu');
      }
    },

    /**
     * Draws the darkened menu picture, the help page and the blinking "back" hint.
     * @param {CanvasRenderingContext2D} ctx
     */
    draw(ctx) {
      const C = Game.config;
      // the main menu picture, darkened, behind the page
      const bg = Game.assets.get('menu');
      if (bg) ctx.drawImage(bg, 0, 0, C.WIDTH, C.HEIGHT);
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(0, 0, C.WIDTH, C.HEIGHT);
      Game.help.draw(ctx);
      if (Math.floor(time * 2) % 2 === 0) {
        Game.draw.text(ctx, Game.texts.helpBack, C.WIDTH / 2, 506,
          { size: 8, align: 'center', color: C.COLORS.yellow, outlineWidth: 1 });
      }
    }
  };
})();

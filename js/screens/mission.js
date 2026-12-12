/*
  screens/mission.js
  Ryder gives the mission before a level starts.
  Shows Ryder, the level number and name, the mission text and the chosen pup.
  Enter (or a click) starts the level, Esc goes one step back (Game.backFromLevel:
  the level select, or the hero selection for a new player).

  Opened with: Game.changeScreen('mission', { level: 'level1' })
  The chosen hero is read from Game.session (set on the selection screen).

  Screen flow: levels (a level card) or game (after a finished level, the next one)
               -> mission -> game { level }.
  The training level ('test') has no mission screen: it starts the game screen directly.

  Inputs: confirm (Enter), jump (Space) or a click/tap anywhere -> start the level;
          back (Esc) -> Game.backFromLevel(). There are no button rectangles here.
  Level fields read: number, name, mission, babyName (and the map, to count the eggs).
  Public API: Game.screens.mission = { enter, update, draw }.
*/

// Shared table of all screens (each screen file adds one entry).
Game.screens = Game.screens || {};

Game.screens.mission = (function () {
  // Id of the level to start (key in Game.levels).
  let levelId = 'level1';
  // Its definition (js/levels/*.js).
  let def = null;
  // Seconds since the screen opened (blinking start hint).
  let time = 0;

  /**
   * Fills in {hero}, {eggs} and {baby} (the level's lost baby) in a level text.
   * The egg count is read by building the level map once (Game.Level counts the eggs).
   * @param {string} text - a level text, e.g. def.mission
   * @returns {string}
   */
  function fillText(text) {
    const eggs = new Game.Level(def).totalEggs;
    return text.replace('{hero}', Game.session.hero.name).replace(/\{eggs\}/g, eggs)
      .replace(/\{baby\}/g, def.babyName || 'бебето');
  }

  /** Starts the level. */
  function start() {
    Game.changeScreen('game', { level: levelId });
  }

  return {
    /**
     * Called when the screen opens.
     * @param {{level: string}} data - data.level = id of the level in Game.levels
     */
    enter(data) {
      levelId = (data && data.level) || 'level1';
      def = Game.levels[levelId];
      time = 0;
    },

    /**
     * Starts the level on Enter / Space / click, or goes back on Esc.
     * @param {number} dt - seconds since the last frame
     */
    update(dt) {
      time += dt;
      const input = Game.input;
      if (input.wasPressed('confirm') || input.wasPressed('jump') || input.pointer.clicked) { start(); return; }
      if (input.wasPressed('back')) Game.backFromLevel();  // one step back
    },

    /**
     * Draws Ryder, the mission panel (title, level, mission text, motto),
     * the chosen pup and the blinking start hint.
     * @param {CanvasRenderingContext2D} ctx
     */
    draw(ctx) {
      const C = Game.config;
      const hero = Game.session.hero;

      // Background: night-blue gradient with faint paw prints
      const grad = ctx.createLinearGradient(0, 0, 0, C.HEIGHT);
      grad.addColorStop(0, '#1d2b53');
      grad.addColorStop(1, '#2b6cb0');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, C.WIDTH, C.HEIGHT);
      for (let i = 0; i < 12; i++) {
        Game.draw.pawPrint(ctx, 60 + (i % 6) * 170, 90 + Math.floor(i / 6) * 330, 30, 'rgba(255,255,255,0.05)');
      }

      // Ryder on the left
      Game.assets.drawImage(ctx, 'ryder', 20, 160, 300, 300);

      // Mission panel (like a big radio screen)
      const px = 300, py = 40, pw = 630, ph = 400;
      Game.draw.panel(ctx, px, py, pw, ph, 'rgba(10,20,50,0.88)', '#7fb2ff', 4, 14);
      Game.draw.text(ctx, Game.texts.missionTitle, px + pw / 2, py + 34,
        { size: 24, align: 'center', baseline: 'middle', color: C.COLORS.yellow, outlineWidth: 3 });
      Game.draw.text(ctx, Game.texts.missionLevel + ' ' + def.number + ': ' + def.name, px + pw / 2, py + 76,
        { size: 16, align: 'center', baseline: 'middle', outlineWidth: 2 });
      Game.draw.text(ctx, Game.texts.ryderName, px + 30, py + 112, { size: 8, color: '#7fb2ff' });
      Game.draw.wrapText(ctx, fillText(def.mission), px + 30, py + 134, pw - 200, 28, { size: 16, color: C.COLORS.white });

      // The chosen pup, ready to go
      Game.assets.drawImage(ctx, hero.image, px + pw - 160, py + 170, 140, 140);

      Game.draw.wrapText(ctx, Game.texts.missionMotto, px + 30, py + ph - 60, pw - 60, 16,
        { size: 8, color: C.COLORS.yellow });

      // Blinking "start" hint
      if (Math.floor(time * 2) % 2 === 0) {
        Game.draw.text(ctx, Game.texts.missionStart, C.WIDTH / 2 + 140, C.HEIGHT - 50,
          { size: 16, align: 'center', color: C.COLORS.yellow, outlineWidth: 2 });
      }
    }
  };
})();

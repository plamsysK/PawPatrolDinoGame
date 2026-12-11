/*
  screens/placeholder.js
  Temporary screen shown after a hero is chosen (Phase 1 only).
  It will be replaced by Ryder's mission screen and the real gameplay
  in the next phases.
*/

Game.screens = Game.screens || {};

Game.screens.placeholder = (function () {
  let hero = null; // the chosen hero (from Game.characters)
  let time = 0;

  return {
    /** data.hero = the chosen hero. */
    enter(data) {
      hero = (data && data.hero) || Game.characters[0];
      time = 0;
      Game.setCursor('default');
    },

    /** Esc or a click returns to the hero selection. */
    update(dt) {
      time += dt;
      if (Game.input.wasPressed('back') || Game.input.pointer.clicked) {
        Game.changeScreen('select');
      }
    },

    /** Draws the chosen hero and a "coming soon" message. */
    draw(ctx) {
      const C = Game.config;
      ctx.fillStyle = '#1d2b53';
      ctx.fillRect(0, 0, C.WIDTH, C.HEIGHT);

      Game.draw.text(ctx, Game.texts.comingSoonTitle, C.WIDTH / 2, 80,
        { size: 24, align: 'center', color: C.COLORS.yellow, outlineWidth: 3 });

      // The hero bounces like it is running in place.
      const bounce = Math.abs(Math.sin(time * 6)) * -16;
      Game.assets.drawImage(ctx, hero.image, C.WIDTH / 2 - 112, 150 + bounce, 224, 224);

      const ready = hero.female ? Game.texts.comingSoonReadyFemale : Game.texts.comingSoonReady;
      Game.draw.text(ctx, hero.name + ' ' + ready, C.WIDTH / 2, 410,
        { size: 16, align: 'center', outlineWidth: 2 });

      // Blinking hint
      if (Math.floor(time * 2) % 2 === 0) {
        Game.draw.text(ctx, Game.texts.comingSoonHint, C.WIDTH / 2, 470,
          { size: 8, align: 'center' });
      }
    }
  };
})();

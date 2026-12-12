/*
  screens/win.js
  The win screen after level 5: Humdinger is caught and the eggs are back home.
  Shows Ryder saying „Браво, кученца!“, all 5 pups, Timi, the final score and falling confetti.
  Keys: Enter (or a click) goes to the main menu, Esc goes to the level select.

  Opened with: Game.changeScreen('win')
*/

Game.screens = Game.screens || {};

Game.screens.win = (function () {
  const CONFETTI_COLORS = ['#ffd23f', '#d8402f', '#2f6fd0', '#7ad957', '#ff8fb0', '#ffffff'];
  let time = 0;
  let confetti = [];   // { x, y, vy, size, color, spin }

  /** Makes one piece of confetti somewhere above the screen. */
  function newPiece(anywhere) {
    const C = Game.config;
    return {
      x: Math.random() * C.WIDTH,
      y: anywhere ? Math.random() * C.HEIGHT : -10 - Math.random() * 40,
      vy: 60 + Math.random() * 80,
      size: 5 + Math.random() * 5,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      spin: Math.random() * 6
    };
  }

  return {
    enter() {
      time = 0;
      confetti = [];
      for (let i = 0; i < 80; i++) confetti.push(newPiece(true));
    },

    update(dt) {
      time += dt;
      const C = Game.config;
      // confetti falls and starts again at the top
      confetti.forEach((c, i) => {
        c.y += c.vy * dt;
        c.spin += dt * 4;
        if (c.y > C.HEIGHT + 10) confetti[i] = newPiece(false);
      });
      const input = Game.input;
      if (input.wasPressed('confirm') || input.wasPressed('jump') || input.pointer.clicked) {
        Game.changeScreen('menu');
      } else if (input.wasPressed('back')) {
        Game.changeScreen('levels');
      }
    },

    draw(ctx) {
      const C = Game.config;

      // Background: sunset sky
      const sky = ctx.createLinearGradient(0, 0, 0, C.HEIGHT);
      sky.addColorStop(0, '#5b3e9e');
      sky.addColorStop(0.6, '#f08a5d');
      sky.addColorStop(1, '#ffd38a');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, C.WIDTH, C.HEIGHT);

      // Title
      const pulse = 1 + Math.sin(time * 4) * 0.04;
      ctx.save();
      ctx.translate(C.WIDTH / 2, 56);
      ctx.scale(pulse, pulse);
      Game.draw.text(ctx, Game.texts.winTitle, 0, 0,
        { size: 32, align: 'center', baseline: 'middle', color: C.COLORS.yellow, outlineWidth: 4 });
      ctx.restore();

      // Ryder on the left, Timi on the right
      Game.assets.drawImage(ctx, 'ryder', 10, 150, 260, 260);
      Game.assets.drawImage(ctx, 'timi', C.WIDTH - 230, 180, 230, 230, true);

      // Ryder's words
      Game.draw.panel(ctx, 250, 100, 460, 72, 'rgba(29,43,83,0.9)', '#7fb2ff', 3, 10);
      Game.draw.text(ctx, Game.texts.ryderName, 266, 114, { size: 8, color: C.COLORS.yellow });
      Game.draw.wrapText(ctx, Game.texts.winText, 266, 134, 428, 16, { size: 8, color: C.COLORS.white });

      // All 5 pups in a row, hopping one after the other
      const heroes = Game.characters;
      heroes.forEach((hero, i) => {
        const x = 262 + i * 92;
        const hop = -Math.abs(Math.sin(time * 5 + i * 0.7)) * 16;
        Game.assets.drawImage(ctx, hero.image, x, 240 + hop, 96, 96);
      });

      // Final score
      Game.draw.text(ctx, Game.texts.winScore + ' ' + Game.session.score, C.WIDTH / 2, 380,
        { size: 16, align: 'center', baseline: 'middle', color: C.COLORS.white, outlineWidth: 2 });
      Game.draw.text(ctx, Game.texts.missionMotto, C.WIDTH / 2, 420,
        { size: 8, align: 'center', baseline: 'middle', color: C.COLORS.yellow, outlineWidth: 2 });

      // Blinking hint
      if (Math.floor(time * 2) % 2 === 0) {
        Game.draw.text(ctx, Game.texts.winHint, C.WIDTH / 2, C.HEIGHT - 40,
          { size: 8, align: 'center', outlineWidth: 2 });
      }

      // Confetti on top of everything
      confetti.forEach((c) => {
        ctx.fillStyle = c.color;
        ctx.fillRect(c.x, c.y, c.size * Math.abs(Math.cos(c.spin)) + 1, c.size);
      });
    }
  };
})();

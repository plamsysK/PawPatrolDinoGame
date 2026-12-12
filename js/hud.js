/*
  hud.js
  The bar at the top of the game screen (like classic 8-bit games):
    left   - hero picture, name, lives, paw coins, eggs, badge
    middle - level number and time left
    right  - special ability and its charge/recharge bar
  Plus the radio box with short messages (Ryder, or Timi in the boss fight)
  and the boss bar (hearts for the Spinosaurus in level 4, badges for Humdinger in level 5).

  Public API:
    Game.hud.draw(ctx, state) - draws everything above; called by js/screens/game.js
                                at the end of its draw(), after the level and the entities.
  The HUD only draws: it never changes the game state. All numbers come in "state".

  Layout (game pixels, screen 960 x 540):
    hero panel    x 12..342,  y 10..70
    level / time  around x 410 and 500, y 18..52
    ability panel x 698..948, y 10..70
    radio box     x 230..730, y 80..144
    boss bar      330 px wide, centered, 82 px above the bottom
    key hint line 20 px above the bottom (computers only)
*/

Game.hud = (function () {
  /**
   * Number with leading zeros, e.g. pad(7, 3) -> "007".
   * @param {number} n - the number (rounded down, never below 0)
   * @param {number} len - minimum number of digits
   * @returns {string}
   */
  function pad(n, len) {
    return String(Math.max(0, Math.floor(n))).padStart(len, '0');
  }

  /** Left panel: hero, lives, coins, eggs and badge. */
  function drawHeroPanel(ctx, s) {
    const C = Game.config;
    const hero = s.player.hero;
    Game.draw.panel(ctx, 12, 10, 330, 60, 'rgba(0,0,0,0.45)', hero.color, 3, 8);
    Game.assets.drawImage(ctx, hero.image, 16, 13, 54, 54);
    Game.draw.text(ctx, hero.name, 78, 18, { size: 16, outlineWidth: 2 });

    const y = 52;
    Game.items.drawIcon(ctx, 'heart', 86, y, 16);
    Game.draw.text(ctx, 'x' + s.lives, 98, y, { size: 8, baseline: 'middle', outlineWidth: 1 });
    Game.items.drawIcon(ctx, 'coin', 142, y, 16);
    Game.draw.text(ctx, pad(s.coins, 3), 154, y, { size: 8, baseline: 'middle', outlineWidth: 1 });
    // eggs (not shown in levels without eggs, like the training)
    if (s.totalEggs > 0) {
      Game.items.drawIcon(ctx, 'egg', 206, y, 16);
      const eggColor = s.eggs >= s.totalEggs ? '#7ad957' : C.COLORS.white;
      Game.draw.text(ctx, s.eggs + '/' + s.totalEggs, 218, y, { size: 8, baseline: 'middle', color: eggColor, outlineWidth: 1 });
    }
    if (s.hasBadge) Game.items.drawIcon(ctx, 'badge', 312, y - 2, 22);
  }

  /**
   * Middle: level number and time (time turns red when it is running out).
   * In the training level there is no timer: it shows „ТРЕНИРОВКА“ instead.
   */
  function drawLevelAndTime(ctx, s) {
    const C = Game.config;
    if (s.training) {
      Game.draw.text(ctx, Game.texts.trainingName, 455, 30, { size: 16, align: 'center', color: C.COLORS.yellow, outlineWidth: 2 });
      return;
    }
    Game.draw.text(ctx, Game.texts.hudLevel, 410, 18, { size: 8, color: C.COLORS.yellow, outlineWidth: 2 });
    Game.draw.text(ctx, String(s.levelNumber), 410, 36, { size: 16, outlineWidth: 2 });
    Game.draw.text(ctx, Game.texts.hudTime, 500, 18, { size: 8, color: C.COLORS.yellow, outlineWidth: 2 });
    const low = s.timeLeft <= 30;
    Game.draw.text(ctx, pad(Math.ceil(s.timeLeft), 3), 500, 36,
      { size: 16, color: low ? '#ff5a4f' : C.COLORS.white, outlineWidth: 2 });
  }

  /** Right panel: ability name and a bar (charge level or recharge time). */
  function drawAbility(ctx, s) {
    const C = Game.config;
    const p = s.player;
    const bx = C.WIDTH - 262;
    Game.draw.panel(ctx, bx, 10, 250, 60, 'rgba(0,0,0,0.45)', p.hero.color, 3, 8);
    Game.draw.text(ctx, 'X: ' + p.hero.ability.name, bx + 12, 20, { size: 8, color: C.COLORS.yellow });
    const bar = p.abilityBar();
    ctx.fillStyle = '#222';
    ctx.fillRect(bx + 12, 40, 226, 14);
    ctx.fillStyle = bar.charging ? (bar.value >= 1 ? '#ffd23f' : '#ff9b3d') : (bar.value >= 1 ? '#7ad957' : '#ffb300');
    ctx.fillRect(bx + 12, 40, 226 * bar.value, 14);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx + 12, 40, 226, 14);
  }

  /**
   * Boss bar: the boss name and one icon per hit (filled = done).
   * boss = { calm, max, name, icon }: hearts calm the Spinosaurus, badges catch Humdinger.
   * Shown at the bottom of the screen, so it never hides the boss or the radio box.
   */
  function drawBossBar(ctx, boss, y) {
    const C = Game.config;
    const w = 330, h = 44, x = (C.WIDTH - w) / 2;
    Game.draw.panel(ctx, x, y, w, h, 'rgba(0,0,0,0.55)', '#ff7b1c', 3, 8);
    Game.draw.text(ctx, boss.name, x + 14, y + h / 2, { size: 8, baseline: 'middle', color: C.COLORS.yellow });
    for (let i = 0; i < boss.max; i++) {
      const hx = x + 160 + i * 34;
      ctx.save();
      if (i >= boss.calm) ctx.globalAlpha = 0.25;   // empty icon = still to do
      Game.items.drawIcon(ctx, boss.icon || 'heart', hx, y + h / 2, 22);
      ctx.restore();
    }
  }

  /**
   * Ryder's radio box (below the top bar) with a short message.
   * @param {string} text - the message (wrapped to fit the box)
   * @param {string} [speaker] - 'timi' for Timi; anything else shows Ryder
   */
  function drawRadio(ctx, text, speaker) {
    const C = Game.config;
    const x = 230, y = 80, w = 500, h = 64;
    Game.draw.panel(ctx, x, y, w, h, 'rgba(29,43,83,0.92)', '#7fb2ff', 3, 10);
    // little radio screen with Ryder's face
    Game.draw.panel(ctx, x + 8, y + 8, 48, 48, '#bfe9ff', '#2c3e70', 2, 6);
    if (speaker === 'timi') {
      // Timi speaks (boss level): his whole picture in the little screen
      Game.assets.drawImage(ctx, 'timi', x + 10, y + 10, 44, 44);
      Game.draw.text(ctx, Game.texts.timiName, x + 66, y + 10, { size: 8, color: C.COLORS.yellow });
      Game.draw.wrapText(ctx, text, x + 66, y + 28, w - 80, 14, { size: 8, color: C.COLORS.white });
      return;
    }
    const ryder = Game.assets.get('ryder');
    if (ryder) {
      // only the head: the top part of the 256x256 picture
      ctx.drawImage(ryder, 70, 22, 116, 116, x + 10, y + 10, 44, 44);
    }
    Game.draw.text(ctx, Game.texts.ryderName, x + 66, y + 10, { size: 8, color: C.COLORS.yellow });
    Game.draw.wrapText(ctx, text, x + 66, y + 28, w - 80, 14, { size: 8, color: C.COLORS.white });
  }

  return {
    /**
     * Draws the whole HUD.
     * s = { player, lives, coins, eggs, totalEggs, hasBadge, levelNumber, timeLeft, training,
     *       radio, radioSpeaker ('timi' or Ryder by default),
     *       boss ({ calm, max, name, icon } in a boss fight) }
     */
    draw(ctx, s) {
      drawHeroPanel(ctx, s);
      drawLevelAndTime(ctx, s);
      drawAbility(ctx, s);
      if (s.radio) drawRadio(ctx, s.radio, s.radioSpeaker);
      if (s.boss) drawBossBar(ctx, s.boss, Game.config.HEIGHT - 82);   // above the key hints
      // keyboard hints only on a computer (phones and tablets get buttons, see js/touch.js)
      if (!(Game.touch && Game.touch.enabled)) Game.draw.text(ctx, Game.texts.gameHint, Game.config.WIDTH / 2, Game.config.HEIGHT - 20,
        { size: 8, align: 'center', outlineWidth: 2 });
    }
  };
})();

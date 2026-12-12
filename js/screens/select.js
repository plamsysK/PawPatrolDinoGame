/*
  screens/select.js
  Hero selection screen: "ИЗБЕРИ СВОЯ ГЕРОЙ!"
  Shows 5 cards (picture, name, stats as bones, ability).
  ← → or mouse hover changes the choice. Enter or a click on the chosen card confirms.
  Esc or the "НАЗАД" button returns to the main menu.
  The last chosen hero is remembered while the tab is open (js/save.js).

  Screen flow: menu -> select -> (new pup) game with the training level 'test'
                              -> (pup with more levels unlocked) levels (level select).
  Confirming starts a new session (Game.newSession), so lives, coins and score reset.

  Inputs:
    left / right        - previous / next pup (wraps around)
    confirm or jump     - choose the selected pup
    back (Esc)          - back to the menu
    mouse hover a card  - selects it; click on the selected card confirms it
    click BACK_BUTTON   - back to the menu
  Button rectangles (game pixels): cardRect(i) for the 5 cards, BACK_BUTTON.

  Public API: Game.screens.select = { enter, update, draw, drawBackground }.
  drawBackground(ctx) is also used by the level select screen (js/screens/levels.js).
*/

// Shared table of all screens (each screen file adds one entry).
Game.screens = Game.screens || {};

Game.screens.select = (function () {
  // Card layout (canvas pixels).
  const CARD_W = 164;
  const CARD_H = 262;
  const CARD_GAP = 14;
  const CARD_Y = 88;
  const CARDS_X = (960 - (CARD_W * 5 + CARD_GAP * 4)) / 2;

  // "НАЗАД" button in the top-left corner.
  const BACK_BUTTON = { x: 24, y: 20, w: 120, h: 30 };

  let selected = 0; // index into Game.characters
  let time = 0;     // seconds since the screen opened (moving border)

  /**
   * Returns the rectangle of card number i.
   * @param {number} i - card index (0..4, same order as Game.characters)
   * @returns {{x:number, y:number, w:number, h:number}} in game pixels
   */
  function cardRect(i) {
    return { x: CARDS_X + i * (CARD_W + CARD_GAP), y: CARD_Y, w: CARD_W, h: CARD_H };
  }

  /** Index of the last chosen hero (see js/save.js), or the first hero. */
  function loadSelection() {
    const index = Game.characters.findIndex((c) => c.id === Game.save.lastHero());
    return index >= 0 ? index : 0;
  }

  /** Remembers the chosen hero (only while the tab is open, see js/save.js). */
  function saveSelection(heroId) {
    Game.save.setLastHero(heroId);
  }

  /** Confirms the current hero and moves on. */
  function confirm() {
    const hero = Game.characters[selected];
    saveSelection(hero.id);
    // Start a new game. A new player goes to the training (it leads to level 1);
    // when more levels are unlocked, the level select opens instead.
    Game.newSession(hero);
    if (Game.save.unlockedCount() > 1) Game.changeScreen('levels');
    else Game.changeScreen('game', { level: 'test' });
  }

  /** Draws the jungle-style frame and blue background. */
  function drawBackground(ctx) {
    const W = Game.config.WIDTH;
    const H = Game.config.HEIGHT;

    // Blue gradient background
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#2b6cb0');
    grad.addColorStop(1, '#1a4373');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Faint paw prints in the background
    for (let row = 0; row < 6; row++) {
      for (let col = 0; col < 10; col++) {
        const x = 50 + col * 96 + (row % 2) * 48;
        const y = 60 + row * 90;
        Game.draw.pawPrint(ctx, x, y, 18, 'rgba(255,255,255,0.05)');
      }
    }

    // Brown wooden frame with paw prints
    const border = 12;
    ctx.fillStyle = '#8b5a2b';
    ctx.fillRect(0, 0, W, border);
    ctx.fillRect(0, H - border, W, border);
    ctx.fillRect(0, 0, border, H);
    ctx.fillRect(W - border, 0, border, H);
    ctx.strokeStyle = '#4e3012';
    ctx.lineWidth = 3;
    ctx.strokeRect(border, border, W - border * 2, H - border * 2);

    // Green vines in the corners
    ctx.strokeStyle = '#3e8e3e';
    ctx.lineWidth = 4;
    [[0, 0, 1], [W, 0, -1]].forEach(([x, y, dir]) => {
      ctx.beginPath();
      ctx.moveTo(x, y + 10);
      ctx.quadraticCurveTo(x + dir * 60, y + 40, x + dir * 20, y + 120);
      ctx.quadraticCurveTo(x - dir * 5, y + 170, x + dir * 30, y + 220);
      ctx.stroke();
      // a few leaves
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = '#5cb85c';
        ctx.beginPath();
        ctx.ellipse(x + dir * (25 + (i % 2) * 15), y + 40 + i * 45, 10, 5, dir * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  /**
   * Draws one hero card: name header, picture, stat bones, ability name,
   * and for the selected card a moving dashed border and the „ИЗБРАН“ tag.
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} hero - one entry of Game.characters
   * @param {number} i - card index
   * @param {boolean} isSelected
   */
  function drawCard(ctx, hero, i, isSelected) {
    const r = cardRect(i);
    const C = Game.config.COLORS;
    // Cards stay still; the selected one is shown by its border and tag.
    const x = r.x;
    const y = r.y;

    // Card body
    Game.draw.panel(ctx, x, y, r.w, r.h, hero.colorLight, hero.color, 4, 10);

    // Colored header with the name
    ctx.save();
    Game.draw.roundRectPath(ctx, x, y, r.w, 34, 10);
    ctx.fillStyle = hero.color;
    ctx.fill();
    ctx.restore();
    Game.draw.text(ctx, hero.name, x + r.w / 2, y + 18,
      { size: 16, align: 'center', baseline: 'middle', outlineWidth: 2 });

    // Hero picture (still, no bouncing)
    Game.assets.drawImage(ctx, hero.image, x + (r.w - 128) / 2, y + 38, 128, 128);

    // Stats panel (darker band)
    const statsY = y + 172;
    ctx.fillStyle = hero.color;
    ctx.fillRect(x + 4, statsY, r.w - 8, 62);
    const rows = [
      [Game.texts.statSpeed, hero.stats.speed],
      [Game.texts.statJump, hero.stats.jump],
      [Game.texts.statSkill, hero.stats.skill]
    ];
    rows.forEach(([label, value], row) => {
      const rowY = statsY + 8 + row * 18;
      Game.draw.text(ctx, label, x + 10, rowY, { size: 8, outlineWidth: 1 });
      for (let b = 0; b < 4; b++) {
        Game.draw.bone(ctx, x + 84 + b * 18, rowY, b < value);
      }
    });

    // Ability name at the bottom of the card
    Game.draw.text(ctx, hero.ability.name, x + r.w / 2, y + r.h - 16,
      { size: 8, align: 'center', baseline: 'middle', color: C.outline });

    // Highlight for the selected card: moving dashed yellow border + tag
    if (isSelected) {
      ctx.save();
      ctx.strokeStyle = C.yellow;
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 8]);
      ctx.lineDashOffset = -time * 30; // the dashes run around the card
      Game.draw.roundRectPath(ctx, x - 7, y - 7, r.w + 14, r.h + 14, 14);
      ctx.stroke();
      ctx.restore();

      const tagW = 100;
      Game.draw.panel(ctx, x + (r.w - tagW) / 2, y + r.h + 2, tagW, 22, C.yellow, C.outline, 2, 6);
      Game.draw.text(ctx, Game.texts.selected, x + r.w / 2, y + r.h + 14,
        { size: 8, align: 'center', baseline: 'middle', color: C.outline });
    }
  }

  /** Draws Ryder with his speech bubble (bottom-left). */
  function drawRyder(ctx) {
    const C = Game.config.COLORS;
    Game.assets.drawImage(ctx, 'ryder', 24, 384, 144, 144);

    // Speech bubble with a small tail pointing at Ryder
    const bx = 160, by = 400, bw = 330, bh = 82;
    Game.draw.panel(ctx, bx, by, bw, bh, C.panel, C.panelBorder, 3, 10);
    ctx.save();
    ctx.fillStyle = C.panel;
    ctx.strokeStyle = C.panelBorder;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx + 2, by + 34);
    ctx.lineTo(bx - 14, by + 44);
    ctx.lineTo(bx + 2, by + 50);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    Game.draw.text(ctx, Game.texts.ryderName, bx + 14, by + 12, { size: 8, color: C.panelBorder });
    Game.draw.wrapText(ctx, Game.texts.ryderSelect, bx + 14, by + 32, bw - 28, 16,
      { size: 8, color: '#222' });
  }

  /** Draws the ability panel of the selected hero (bottom-right). */
  function drawAbilityPanel(ctx, hero) {
    const C = Game.config.COLORS;
    const px = 510, py = 400, pw = 426, ph = 82;
    Game.draw.panel(ctx, px, py, pw, ph, 'rgba(0,0,0,0.35)', hero.color, 3, 10);
    Game.draw.text(ctx, Game.texts.abilityLabel + ' ' + hero.ability.name, px + 14, py + 12,
      { size: 8, color: C.yellow });
    Game.draw.wrapText(ctx, hero.ability.description, px + 14, py + 32, pw - 28, 16,
      { size: 8, color: C.white });
  }

  /** Draws the "НАЗАД" button. */
  function drawBackButton(ctx) {
    const b = BACK_BUTTON;
    const hover = Game.input.pointerIn(b.x, b.y, b.w, b.h);
    Game.draw.panel(ctx, b.x, b.y, b.w, b.h, hover ? '#a8723c' : '#8b5a2b', '#4e3012', 3, 6);
    Game.draw.text(ctx, Game.texts.back, b.x + b.w / 2, b.y + b.h / 2 + 1,
      { size: 8, align: 'center', baseline: 'middle' });
  }

  return {
    /** Background shared with the level select screen. */
    drawBackground,

    /** Called when the screen opens (no data needed). Selects the last chosen pup. */
    enter() {
      selected = loadSelection();
      time = 0;
    },

    /**
     * Handles keyboard and mouse.
     * @param {number} dt - seconds since the last frame
     */
    update(dt) {
      time += dt;
      const input = Game.input;
      const count = Game.characters.length;

      // Keyboard: move left/right (wraps around), confirm, back.
      if (input.wasPressed('left')) selected = (selected - 1 + count) % count;
      if (input.wasPressed('right')) selected = (selected + 1) % count;
      if (input.wasPressed('confirm') || input.wasPressed('jump')) { confirm(); return; }
      if (input.wasPressed('back')) { Game.changeScreen('menu'); return; }

      // Mouse: hover selects, click on the selected card confirms.
      let overSomething = false;
      for (let i = 0; i < count; i++) {
        const r = cardRect(i);
        if (input.pointerIn(r.x, r.y, r.w, r.h)) {
          overSomething = true;
          if (input.pointer.moved) selected = i;
          if (input.pointer.clicked) {
            if (selected === i) { confirm(); return; }
            selected = i;
          }
        }
      }
      const b = BACK_BUTTON;
      if (input.pointerIn(b.x, b.y, b.w, b.h)) {
        overSomething = true;
        if (input.pointer.clicked) { Game.changeScreen('menu'); return; }
      }
      Game.setCursor(overSomething ? 'pointer' : 'default');
    },

    /**
     * Draws the whole screen.
     * @param {CanvasRenderingContext2D} ctx
     */
    draw(ctx) {
      const C = Game.config;
      drawBackground(ctx);

      // Title
      Game.draw.text(ctx, Game.texts.selectTitle, C.WIDTH / 2, 50,
        { size: 32, align: 'center', baseline: 'middle', color: C.COLORS.yellow, outlineWidth: 3 });

      drawBackButton(ctx);

      // Cards (selected one drawn last so its highlight is on top)
      Game.characters.forEach((hero, i) => { if (i !== selected) drawCard(ctx, hero, i, false); });
      drawCard(ctx, Game.characters[selected], selected, true);

      drawRyder(ctx);
      drawAbilityPanel(ctx, Game.characters[selected]);

      // Controls hint at the bottom
      Game.draw.text(ctx, Game.texts.selectHint, C.WIDTH / 2, C.HEIGHT - 32,
        { size: 8, align: 'center', color: C.COLORS.white, outlineWidth: 1 });
    }
  };
})();

/*
  screens/levels.js
  Level select: the training and the 5 levels as cards.
   - Unlocked levels can be played; locked ones show a lock.
   - Levels that are not made yet show „СКОРО“.
   - Every card shows the best score (record) of that level.
  Keys: < > choose, Enter play, Esc back to the hero selection. The mouse works too.

  Opened after choosing a pup, when more than one level is unlocked
  (a new player goes straight to the training instead).
*/

Game.screens = Game.screens || {};

Game.screens.levels = (function () {
  const CARD_W = 136;
  const CARD_H = 210;
  const GAP = 12;
  const CARD_Y = 120;
  const BACK_BUTTON = { x: 24, y: 20, w: 120, h: 30 };

  /** The cards: training first, then the real levels. */
  const CARDS = ['test'].concat(Game.save.ORDER);

  let selected = 0;
  let time = 0;

  /** Rectangle of card i (all cards centered in one row). */
  function cardRect(i) {
    const total = CARDS.length * CARD_W + (CARDS.length - 1) * GAP;
    const x0 = (Game.config.WIDTH - total) / 2;
    return { x: x0 + i * (CARD_W + GAP), y: CARD_Y, w: CARD_W, h: CARD_H };
  }

  /** 'play' | 'locked' | 'soon' for card i. */
  function cardState(i) {
    const id = CARDS[i];
    if (!Game.levels[id]) return 'soon';
    if (id === 'test' || Game.save.isUnlocked(id)) return 'play';
    return 'locked';
  }

  /** Starts the chosen level (the training starts right away, levels with Ryder's mission). */
  function play(i) {
    if (cardState(i) !== 'play') return;
    const id = CARDS[i];
    Game.newSession(Game.session.hero);
    if (id === 'test') Game.changeScreen('game', { level: 'test' });
    else Game.changeScreen('mission', { level: id });
  }

  /** Draws a small padlock. */
  function drawLock(ctx, x, y) {
    ctx.strokeStyle = '#c9ced6';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x, y - 8, 12, Math.PI, 0);
    ctx.stroke();
    Game.draw.panel(ctx, x - 18, y - 8, 36, 30, '#c9ced6', '#5a5f68', 2, 4);
    ctx.fillStyle = '#5a5f68';
    ctx.fillRect(x - 3, y + 2, 6, 10);
  }

  /** Draws card i. */
  function drawCard(ctx, i) {
    const C = Game.config.COLORS;
    const r = cardRect(i);
    const state = cardState(i);
    const id = CARDS[i];
    const def = Game.levels[id];
    const isSel = i === selected;
    const open = state === 'play';

    Game.draw.panel(ctx, r.x, r.y, r.w, r.h, open ? '#2c5aa0' : '#3a4256', open ? '#ffffff' : '#6b7280', 3, 10);

    // big number (or "Т" for the training)
    const label = id === 'test' ? 'Т' : String(Game.save.ORDER.indexOf(id) + 1);
    Game.draw.text(ctx, label, r.x + r.w / 2, r.y + 50,
      { size: 32, align: 'center', baseline: 'middle', color: open ? C.yellow : '#9aa1ad', outlineWidth: 3 });

    if (state === 'play') {
      Game.draw.wrapText(ctx, def.name, r.x + r.w / 2, r.y + 94, r.w - 20, 14,
        { size: 8, color: C.white, align: 'center' });
      if (id !== 'test') {
        Game.draw.text(ctx, Game.texts.levelsBest, r.x + r.w / 2, r.y + 150,
          { size: 8, align: 'center', color: '#7fb2ff' });
        const best = Game.save.best(id);
        Game.draw.text(ctx, best ? String(best) : '-', r.x + r.w / 2, r.y + 170,
          { size: 8, align: 'center', color: C.white });
      }
    } else {
      drawLock(ctx, r.x + r.w / 2, r.y + 120);
      Game.draw.text(ctx, state === 'soon' ? Game.texts.levelsSoon : Game.texts.levelsLocked,
        r.x + r.w / 2, r.y + 175, { size: 8, align: 'center', color: '#9aa1ad' });
    }

    // the selected card has a running dashed yellow border
    if (isSel) {
      ctx.save();
      ctx.strokeStyle = C.yellow;
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 8]);
      ctx.lineDashOffset = -time * 30;
      Game.draw.roundRectPath(ctx, r.x - 6, r.y - 6, r.w + 12, r.h + 12, 14);
      ctx.stroke();
      ctx.restore();
    }
  }

  return {
    enter() {
      // start on the highest unlocked level
      selected = Math.min(Game.save.unlockedCount(), CARDS.length - 1);
      while (selected > 0 && cardState(selected) !== 'play') selected -= 1;
      time = 0;
    },

    update(dt) {
      time += dt;
      const input = Game.input;
      if (input.wasPressed('left')) selected = (selected - 1 + CARDS.length) % CARDS.length;
      if (input.wasPressed('right')) selected = (selected + 1) % CARDS.length;
      if (input.wasPressed('confirm') || input.wasPressed('jump')) { play(selected); return; }
      if (input.wasPressed('back')) { Game.changeScreen('select'); return; }

      // Mouse: hover selects, click plays.
      let over = false;
      for (let i = 0; i < CARDS.length; i++) {
        const r = cardRect(i);
        if (input.pointerIn(r.x, r.y, r.w, r.h)) {
          over = cardState(i) === 'play';
          if (input.pointer.moved) selected = i;
          if (input.pointer.clicked) { play(i); return; }
        }
      }
      const b = BACK_BUTTON;
      if (input.pointerIn(b.x, b.y, b.w, b.h)) {
        over = true;
        if (input.pointer.clicked) { Game.changeScreen('select'); return; }
      }
      Game.setCursor(over ? 'pointer' : 'default');
    },

    draw(ctx) {
      const C = Game.config;
      Game.screens.select.drawBackground(ctx);
      Game.draw.text(ctx, Game.texts.levelsTitle, C.WIDTH / 2, 70,
        { size: 24, align: 'center', baseline: 'middle', color: C.COLORS.yellow, outlineWidth: 3 });

      for (let i = 0; i < CARDS.length; i++) drawCard(ctx, i);

      // the chosen pup
      Game.assets.drawImage(ctx, Game.session.hero.image, C.WIDTH / 2 - 60, 345, 110, 110);
      Game.draw.text(ctx, Game.texts.levelsHint, C.WIDTH / 2, C.HEIGHT - 36,
        { size: 8, align: 'center', outlineWidth: 2 });

      // back button
      const b = BACK_BUTTON;
      const hover = Game.input.pointerIn(b.x, b.y, b.w, b.h);
      Game.draw.panel(ctx, b.x, b.y, b.w, b.h, hover ? '#a8723c' : '#8b5a2b', '#4e3012', 3, 6);
      Game.draw.text(ctx, Game.texts.back, b.x + b.w / 2, b.y + b.h / 2 + 1,
        { size: 8, align: 'center', baseline: 'middle' });
    }
  };
})();

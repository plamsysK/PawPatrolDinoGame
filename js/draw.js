/*
  draw.js
  Small drawing helpers shared by all screens:
  outlined pixel text, word wrapping, rounded panels, bones and paw prints.

  Public API (Game.draw):
    text(ctx, str, x, y, options)                       one line of outlined pixel text
    wrapText(ctx, str, x, y, maxWidth, lineHeight, opt) word-wrapped text, returns line count
    roundRectPath(ctx, x, y, w, h, r)                   rounded rectangle path only
    panel(ctx, x, y, w, h, fill, border, bw, radius)    filled rounded box with a border
    bone(ctx, x, y, filled)                             small bone icon (stat points)
    pawPrint(ctx, x, y, size, color)                    paw print shape

  How it is used:
    Every screen, the HUD, effects (FloatText) and tiles.js (paw blocks) call
    these helpers. All text in the game goes through text(), so the font and
    the vertical stretch are the same everywhere.

  Config constants read: FONT_FAMILY, TEXT_STRETCH_Y, COLORS.white, COLORS.outline.
  All functions save and restore the canvas state (roundRectPath only builds a path).
*/

Game.draw = {
  /**
   * Draws text with a dark outline (retro style).
   * options: size (px, best in multiples of 8), color, outline, align, baseline, outlineWidth
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} str   text to draw
   * @param {number} x, y  anchor point (meaning depends on align / baseline)
   * @param {object} [options]  defaults: size 16, white, dark outline, outlineWidth 0
   *                            (no outline), align 'left', baseline 'top'
   * Returns nothing.
   */
  text(ctx, str, x, y, options) {
    const o = Object.assign({
      size: 16,
      color: Game.config.COLORS.white,
      outline: Game.config.COLORS.outline,
      outlineWidth: 0,
      align: 'left',
      baseline: 'top'
    }, options);

    ctx.save();
    ctx.font = o.size + 'px ' + Game.config.FONT_FAMILY;
    ctx.textAlign = o.align;
    ctx.textBaseline = o.baseline;
    // Stretch the letters up and down (config TEXT_STRETCH_Y) around the text's own
    // anchor point, so the text stays where it was placed and only gets taller.
    ctx.translate(x, y);
    ctx.scale(1, Game.config.TEXT_STRETCH_Y || 1);
    if (o.outlineWidth > 0) {
      // A stroke is centered on the letter edge, so half of it is hidden
      // under the fill. Doubling the width gives an outline of outlineWidth px.
      ctx.lineJoin = 'round';
      ctx.lineWidth = o.outlineWidth * 2;
      ctx.strokeStyle = o.outline;
      ctx.strokeText(str, 0, 0);
    }
    ctx.fillStyle = o.color;
    ctx.fillText(str, 0, 0);
    ctx.restore();
  },

  /**
   * Splits text into lines that fit maxWidth and draws them.
   * Returns the number of lines drawn.
   * Words are split at spaces; a single word longer than maxWidth gets its own line.
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} str         text to draw
   * @param {number} x, y        anchor of the first line
   * @param {number} maxWidth    widest line in pixels
   * @param {number} lineHeight  distance between lines in pixels
   * @param {object} [options]   same as text(); size is also used to measure (default 8)
   * @returns {number} lines drawn (useful to size a panel)
   */
  wrapText(ctx, str, x, y, maxWidth, lineHeight, options) {
    const size = (options && options.size) || 8;
    ctx.save();
    ctx.font = size + 'px ' + Game.config.FONT_FAMILY;
    const words = str.split(' ');
    const lines = [];
    let line = '';
    words.forEach((word) => {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else {
        line = test;
      }
    });
    if (line) lines.push(line);
    ctx.restore();

    lines.forEach((l, i) => this.text(ctx, l, x, y + i * lineHeight, options));
    return lines.length;
  },

  /**
   * Adds a rounded rectangle path (fill/stroke it afterwards).
   * Each corner is a quadratic curve with its control point at the sharp corner.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x, y, w, h  the box
   * @param {number} r           corner radius in pixels
   * Side effects: starts a new path on ctx. Returns nothing.
   */
  roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  },

  /**
   * Draws a filled rounded panel with a border.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x, y, w, h        the box
   * @param {string} fill              fill color
   * @param {string} [border]          border color (no border if empty)
   * @param {number} [borderWidth=3]   border width in pixels
   * @param {number} [radius=8]        corner radius in pixels
   * Returns nothing.
   */
  panel(ctx, x, y, w, h, fill, border, borderWidth, radius) {
    ctx.save();
    this.roundRectPath(ctx, x, y, w, h, radius === undefined ? 8 : radius);
    ctx.fillStyle = fill;
    ctx.fill();
    if (border) {
      ctx.lineWidth = borderWidth || 3;
      ctx.strokeStyle = border;
      ctx.stroke();
    }
    ctx.restore();
  },

  /**
   * Draws a small bone icon (used for stats). filled = bright, otherwise dim.
   * The icon is about 15 x 10 px; (x, y) is near its top-left corner.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x, y      position in pixels
   * @param {boolean} filled   true = a stat point the hero has
   * Returns nothing.
   */
  bone(ctx, x, y, filled) {
    ctx.save();
    ctx.fillStyle = filled ? '#fff6dc' : 'rgba(0,0,0,0.25)';
    ctx.strokeStyle = filled ? '#5a3b12' : 'rgba(0,0,0,0.15)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    // two round knobs on each end + a bar in the middle
    ctx.arc(x + 2, y + 2, 2.5, 0, Math.PI * 2);
    ctx.arc(x + 2, y + 7, 2.5, 0, Math.PI * 2);
    ctx.moveTo(x + 14, y + 2);
    ctx.arc(x + 12, y + 2, 2.5, 0, Math.PI * 2);
    ctx.moveTo(x + 14, y + 7);
    ctx.arc(x + 12, y + 7, 2.5, 0, Math.PI * 2);
    ctx.rect(x + 2, y + 2.5, 10, 4);
    ctx.fill();
    ctx.restore();
  },

  /**
   * Draws a paw print (one pad + four toes).
   * All sizes are shares of "size", so the shape scales cleanly.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x, y    center of the print in pixels
   * @param {number} size    about the full height of the print in pixels
   * @param {string} color   fill color
   * Returns nothing.
   */
  pawPrint(ctx, x, y, size, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y + size * 0.25, size * 0.32, size * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    // Toe centers as shares of size: outer toes lower, inner toes higher (an arc).
    const toes = [[-0.38, -0.12], [-0.14, -0.36], [0.14, -0.36], [0.38, -0.12]];
    toes.forEach(([dx, dy]) => {
      ctx.beginPath();
      ctx.arc(x + dx * size, y + dy * size, size * 0.12, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }
};

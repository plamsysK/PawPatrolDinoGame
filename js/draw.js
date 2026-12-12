/*
  draw.js
  Small drawing helpers shared by all screens:
  outlined pixel text, word wrapping, rounded panels, bones and paw prints.
*/

Game.draw = {
  /**
   * Draws text with a dark outline (retro style).
   * options: size (px, best in multiples of 8), color, outline, align, baseline, outlineWidth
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

  /** Adds a rounded rectangle path (fill/stroke it afterwards). */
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

  /** Draws a filled rounded panel with a border. */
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

  /** Draws a small bone icon (used for stats). filled = bright, otherwise dim. */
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

  /** Draws a paw print (one pad + four toes). */
  pawPrint(ctx, x, y, size, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y + size * 0.25, size * 0.32, size * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    const toes = [[-0.38, -0.12], [-0.14, -0.36], [0.14, -0.36], [0.38, -0.12]];
    toes.forEach(([dx, dy]) => {
      ctx.beginPath();
      ctx.arc(x + dx * size, y + dy * size, size * 0.12, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }
};

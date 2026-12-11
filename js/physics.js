/*
  physics.js
  Gravity and collisions between moving bodies and the level blocks.
  A "body" is any object with: x, y (top-left), w, h, vx, vy (pixels, px/s).
  Movement is done one axis at a time (first X, then Y), which keeps
  collisions simple and stable for a tile-based game.
*/

Game.physics = {
  /** Adds gravity to the body's vertical speed, up to the max falling speed. */
  applyGravity(body, dt) {
    const C = Game.config;
    body.vy = Math.min(body.vy + C.GRAVITY * dt, C.MAX_FALL_SPEED);
  },

  /**
   * Moves the body by its speed and stops it at solid blocks.
   * Sets body.onGround (standing on something), body.hitWall (bumped a side)
   * and body.bumped = { col, row } of a block hit from below with the head (or null).
   */
  moveAndCollide(body, level, dt) {
    const T = Game.config.TILE;
    body.hitWall = false;
    body.onGround = false;
    body.bumped = null;

    // ---- Horizontal move ----
    body.x += body.vx * dt;
    let top = Math.floor(body.y / T);
    let bottom = Math.floor((body.y + body.h - 1) / T);
    if (body.vx > 0) {
      const col = Math.floor((body.x + body.w - 1) / T);
      for (let row = top; row <= bottom; row++) {
        if (level.isSolid(col, row)) {
          body.x = col * T - body.w;   // stop at the left side of the block
          body.vx = 0;
          body.hitWall = true;
          break;
        }
      }
    } else if (body.vx < 0) {
      const col = Math.floor(body.x / T);
      for (let row = top; row <= bottom; row++) {
        if (level.isSolid(col, row)) {
          body.x = (col + 1) * T;      // stop at the right side of the block
          body.vx = 0;
          body.hitWall = true;
          break;
        }
      }
    }

    // ---- Vertical move ----
    body.y += body.vy * dt;
    const left = Math.floor(body.x / T);
    const right = Math.floor((body.x + body.w - 1) / T);
    if (body.vy > 0) {
      const row = Math.floor((body.y + body.h - 1) / T);
      for (let col = left; col <= right; col++) {
        if (level.isSolid(col, row)) {
          body.y = row * T - body.h;   // land on top of the block
          body.vy = 0;
          body.onGround = true;
          break;
        }
      }
    } else if (body.vy < 0) {
      const row = Math.floor(body.y / T);
      // Check the block above the middle of the head first, then the others.
      const mid = Math.floor((body.x + body.w / 2) / T);
      const cols = [mid];
      for (let col = left; col <= right; col++) if (col !== mid) cols.push(col);
      for (const col of cols) {
        if (level.isSolid(col, row)) {
          body.y = (row + 1) * T;      // bump the head under the block
          body.bumped = { col, row };
          body.vy = 0;
          break;
        }
      }
    }

    // Standing on the ground: gravity moves the body less than a pixel per frame,
    // so it may not reach the block below yet. Check 1 pixel below and snap
    // onto it, so onGround does not flicker between frames.
    if (!body.onGround && body.vy >= 0) {
      const row = Math.floor((body.y + body.h + 1) / T);
      for (let col = left; col <= right; col++) {
        if (level.isSolid(col, row)) {
          body.y = row * T - body.h;
          body.vy = 0;
          body.onGround = true;
          break;
        }
      }
    }
  },

  /**
   * Returns the danger the body touches: lava (L) or sea water (W), else null.
   * Only the lower part of the block counts, so the very top of the wave is safe.
   */
  touchesHazard(body, level) {
    const T = Game.config.TILE;
    const c0 = Math.floor(body.x / T);
    const c1 = Math.floor((body.x + body.w - 1) / T);
    const r0 = Math.floor(body.y / T);
    const r1 = Math.floor((body.y + body.h - 1) / T);
    for (let row = r0; row <= r1; row++) {
      for (let col = c0; col <= c1; col++) {
        const ch = level.get(col, row);
        if ((ch === 'L' || ch === 'W') && body.y + body.h > row * T + 16) return ch;
      }
    }
    return null;
  },

  /** True if two rectangles overlap. */
  overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }
};

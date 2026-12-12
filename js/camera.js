/*
  camera.js
  Side-scrolling camera. It follows the hero smoothly, looks a bit ahead
  in the running direction and never shows anything outside the level.

  Public API (Game.Camera):
    new Game.Camera()                          camera at (0, 0)
    camera.x, camera.y                         top-left corner of the view in world pixels
    camera.follow(target, level, dt, snap)     moves the view toward a target body

  How it is used:
    js/screens/game.js creates one camera per level. Every frame it calls
    follow() with the hero (or a fake target in the middle of a boss arena).
    All draw(ctx, camera) functions subtract camera.x / camera.y from world
    positions to get screen positions.

  Config constants read: WIDTH, HEIGHT (size of the view).
*/

Game.Camera = (function () {
  /**
   * Creates a camera at the top-left corner of the level.
   * @constructor
   */
  function Camera() {
    this.x = 0;
    this.y = 0;
  }

  /**
   * Moves the camera toward the hero.
   * snap = true jumps there at once (used at level start and after a respawn).
   * @param {object} player  target with x, y, w, h and facing (1, -1 or 0 for no look-ahead)
   * @param {Game.Level} level  used for its width/height, so the view stays inside the map
   * @param {number} dt      seconds since the last frame
   * @param {boolean} snap   true = jump to the target at once, no smoothing
   * Side effects: changes this.x and this.y. Returns nothing.
   */
  Camera.prototype.follow = function (player, level, dt, snap) {
    const C = Game.config;
    const lookAhead = player.facing * 80; // see more of the way ahead

    // Wanted position: hero a little left of center, a bit above the middle.
    let targetX = player.x + player.w / 2 - C.WIDTH / 2 + lookAhead;
    let targetY = player.y + player.h / 2 - C.HEIGHT * 0.55;

    // Keep inside the level.
    targetX = Math.max(0, Math.min(targetX, level.width - C.WIDTH));
    targetY = Math.max(0, Math.min(targetY, level.height - C.HEIGHT));

    if (snap) {
      this.x = targetX;
      this.y = targetY;
    } else {
      // Smooth follow: close a part of the distance every frame.
      // k = dt * 6 closes about 10% of the gap per frame at 60 fps (an easing
      // that does not depend much on the frame rate); capped at 1 so a long
      // frame never overshoots the target.
      const k = Math.min(1, dt * 6);
      this.x += (targetX - this.x) * k;
      this.y += (targetY - this.y) * k;
    }
  };

  return Camera;
})();

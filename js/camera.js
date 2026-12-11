/*
  camera.js
  Side-scrolling camera. It follows the hero smoothly, looks a bit ahead
  in the running direction and never shows anything outside the level.
*/

Game.Camera = (function () {
  /** Creates a camera at the top-left corner. */
  function Camera() {
    this.x = 0;
    this.y = 0;
  }

  /**
   * Moves the camera toward the hero.
   * snap = true jumps there at once (used at level start and after a respawn).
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
      const k = Math.min(1, dt * 6);
      this.x += (targetX - this.x) * k;
      this.y += (targetY - this.y) * k;
    }
  };

  return Camera;
})();

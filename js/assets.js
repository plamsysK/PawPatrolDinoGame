/*
  assets.js
  Loads all images before the game starts.
  Image links get the game version (?v=N, see index.html) so browsers load new pictures.
  If an image is missing or fails to load, the game keeps working:
  drawImage() draws a simple colored placeholder instead.
*/

Game.assets = (function () {
  /**
   * Game version from this script's own link in index.html (js/assets.js?v=N).
   * It is added to every image link, so a new release never shows old cached pictures.
   */
  const VERSION = (function () {
    const script = document.currentScript;
    const match = script && /[?&]v=([^&]+)/.exec(script.src);
    return match ? match[1] : '';
  })();

  // Name -> file path. Add new images here.
  const MANIFEST = {
    // Playable heroes
    marshall: 'images/characters/marshall.png',
    chase: 'images/characters/chase.png',
    rubble: 'images/characters/rubble.png',
    skye: 'images/characters/skye.png',
    rex: 'images/characters/rex.png',

    // Helpers
    ryder: 'images/helpers/ryder.png',
    timi: 'images/helpers/timi.png',
    glachka: 'images/helpers/glachka.png',
    babyTrex: 'images/helpers/baby-trex.png',
    babyCompy: 'images/helpers/baby-compy.png',   // level 2: baby compsognathus
    babyStego: 'images/helpers/baby-stego.png',   // level 3: baby stegosaurus
    triceratops: 'images/helpers/triceratops.png',
    humdinger: 'images/enemies/humdinger.png',

    // Backgrounds
    menu: 'images/backgrounds/menu.jpg'
  };

  const images = {};   // loaded images by name (null if missing)

  /** Loads one image. Always resolves: a failed image is stored as null. */
  function loadOne(name, src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => { images[name] = img; resolve(); };
      img.onerror = () => {
        console.warn('Missing image:', src);
        images[name] = null;
        resolve();
      };
      img.src = VERSION ? src + '?v=' + VERSION : src;
    });
  }

  /** Draws a simple box with the first letter, used when an image is missing. */
  function drawPlaceholder(ctx, name, x, y, w, h) {
    ctx.save();
    ctx.fillStyle = '#8a8a8a';
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#fff';
    ctx.font = Math.floor(Math.min(w, h) / 3) + 'px ' + Game.config.FONT_FAMILY;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(name.charAt(0).toUpperCase(), x + w / 2, y + h / 2);
    ctx.restore();
  }

  return {
    /** Share of images loaded so far (0..1), for the loading screen. */
    progress: 0,

    /** Loads every image in the manifest. Returns a Promise. */
    loadAll() {
      const names = Object.keys(MANIFEST);
      let done = 0;
      return Promise.all(names.map((name) =>
        loadOne(name, MANIFEST[name]).then(() => {
          done += 1;
          this.progress = done / names.length;
        })
      ));
    },

    /** Returns the loaded image or null. */
    get(name) {
      return images[name] || null;
    },

    /**
     * Draws an image by name. Uses a placeholder if the image is missing.
     * flip = true mirrors the image horizontally (to face left).
     */
    drawImage(ctx, name, x, y, w, h, flip) {
      const img = images[name];
      if (!img) {
        drawPlaceholder(ctx, name, x, y, w, h);
        return;
      }
      if (flip) {
        ctx.save();
        ctx.translate(x + w, y);
        ctx.scale(-1, 1);
        ctx.drawImage(img, 0, 0, w, h);
        ctx.restore();
      } else {
        ctx.drawImage(img, x, y, w, h);
      }
    }
  };
})();

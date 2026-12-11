/*
  save.js
  Remembers progress in the browser (localStorage), so it stays after the game is closed:
    - which levels are unlocked,
    - the best score (record) of every level.
  It shares one saved object with the hero selection (which keeps the last hero).

  Saved object: { hero, unlocked: 1, best: { level1: 2720, ... } }
  If localStorage is blocked (private mode), the game still works, it just forgets.
*/

Game.save = (function () {
  /** All real levels in order. Levels that are not made yet are simply missing in Game.levels. */
  const ORDER = ['level1', 'level2', 'level3', 'level4', 'level5'];

  /** Reads the saved object (or an empty one). */
  function load() {
    try {
      return JSON.parse(localStorage.getItem(Game.config.STORAGE_KEY) || '{}');
    } catch (e) {
      return {};
    }
  }

  /** Writes the saved object. */
  function store(data) {
    try {
      localStorage.setItem(Game.config.STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      // localStorage blocked: ignore
    }
  }

  return {
    ORDER,

    /** Number of unlocked levels (at least 1). */
    unlockedCount() {
      return Math.max(1, load().unlocked || 1);
    },

    /** True if the level (e.g. 'level2') can be played. */
    isUnlocked(levelId) {
      return ORDER.indexOf(levelId) < this.unlockedCount();
    },

    /** Unlocks the level (and all levels before it). */
    unlock(levelId) {
      const n = ORDER.indexOf(levelId) + 1;
      const data = load();
      if (n > (data.unlocked || 1)) {
        data.unlocked = n;
        store(data);
      }
    },

    /** Best score of a level (0 if never finished). */
    best(levelId) {
      return (load().best || {})[levelId] || 0;
    },

    /** Saves a score if it is a new record. Returns true when it was a record. */
    setBest(levelId, score) {
      const data = load();
      data.best = data.best || {};
      if (score <= (data.best[levelId] || 0)) return false;
      data.best[levelId] = score;
      store(data);
      return true;
    }
  };
})();

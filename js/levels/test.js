/*
  levels/test.js
  Small training level (Phase 2) to try running, jumping and the abilities.
  See js/tiles.js for the meaning of every map character.

  What is in it, from left to right:
   - a gap to jump over,
   - low and high stone platforms,
   - a 4-block lava pool (jump over it, or cool it with Marshall's water),
   - a cracked rock tower (jump over it, or break it with Rubble / Rex),
   - a 6-block lava pool with one stepping stone (Skye can glide over it),
   - cracked rocks in the air (for Rex's dino call),
   - the end sign „КРАЙ“.
*/

Game.levels = Game.levels || {};

Game.levels.test = {
  name: Game.texts.testLevelName,
  map: [
    '................................................................',
    '................................................................',
    '................................................................',
    '................................................................',
    '................................................................',
    '.................................SSS............................',
    '.................................................CCC............',
    '.......SSSS......SSS............................................',
    '...............................C................................',
    '...@...........................C............S................E..',
    '############...#######LLLL##########...###LLLLLL######...#######',
    '############...#######LLLL##########...###LLLLLL######...#######'
  ]
};

/*
  levels/test.js
  Training level – played every time a pup is chosen, before level 1.
  Here the player learns to run, jump and use the special ability (X).
  No timer and no lives are lost: falling or touching lava just puts you
  back at the start. Reaching the end sign „КРАЙ“ opens level 1.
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
  number: 0,
  name: Game.texts.trainingName,
  theme: 'jungle',
  training: true,      // no timer, no lives lost, ends at the sign
  next: 'level1',      // opened after the training
  radio: 'Тренировка, {hero}! Скачай със SPACE и опитай умението с X. Стигни до знака КРАЙ!',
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

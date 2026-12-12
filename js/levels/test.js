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

  Definition fields used here (read by js/screens/game.js and js/tiles.js):
    number   - level number shown in the HUD (0 = training)
    name     - title shown on the level cards and the mission screen
    theme    - background and ground look: 'jungle' | 'beach' | 'cave' | 'volcano' | 'sunset'
    training - true: no timer, no lives lost, the level ends at the end sign (E)
    next     - key in Game.levels of the level that is unlocked and played next
    radio    - Ryder's radio message at the start ({hero} = the pup's name)
    map      - the level, one text row per line of blocks (48 px each, top row first)

  Map legend (short; the full list is in js/tiles.js):
    . air   # ground   S stone   C cracked rock   L lava   @ hero start   E end sign
*/

// Every level file adds itself to the shared Game.levels table (created by the first file loaded).
Game.levels = Game.levels || {};

/** The training level definition (key 'test'). */
Game.levels.test = {
  number: 0,
  name: Game.texts.trainingName,
  theme: 'jungle',
  training: true,      // no timer, no lives lost, ends at the sign
  next: 'level1',      // opened after the training
  radio: 'Тренировка, {hero}! Скачай със SPACE и опитай умението с X. Стигни до знака КРАЙ!',
  // 12 rows x 64 columns. The two bottom rows are the ground; gaps in them are pits.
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

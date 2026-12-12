/*
  levels/level4.js
  Level 4 – „Вулканът“ (the volcano). Red sky, lava and fire.
  See js/tiles.js for the map characters.

  Mission: gather all 12 eggs – they open the gate (D) to the arena –
  then calm down the grumpy Spinosaurus (Z). She is angry because someone took her eggs.
  New here:
    - fire jets (J): smoke first (a warning), then a flame; Marshall's water puts them out,
    - a big lava lake with a moving stone platform,
    - the egg gate and the boss fight (see js/entities/boss.js),
    - a coin nook behind a cracked rock (Rubble and Rex open it from the right side).
  Glachka (G) gives hints. The triceratops (T) is the checkpoint.
  Timi (F) watches the fight from behind the low wall and explains at the end.
  Every egg can be reached by every pup (the weakest jump is about 2.5 blocks).

  Definition fields used here (read by js/screens/game.js and js/tiles.js):
    number  - level number shown in the HUD and on the mission screen
    name    - title shown on the level cards and the mission screen
    theme   - background and ground look ('volcano' = red sky)
    boss    - which boss lives in the arena: 'spinosaurus' (js/entities/boss.js);
              a boss level ends when the boss is calm, not at Timi
    arena   - the boss arena in map columns: { from, to } (see below)
    next    - key in Game.levels of the level that is unlocked and played next
    mission - text on the mission screen before the level
    radio   - Ryder's radio message when the level starts
    hints   - Glachka's hints, one entry per G on the map, left to right;
              an entry is one text or a list of texts (bubbles shown one after the other)
    movers  - moving platforms (see below and js/entities/hazards.js)
    map     - the level, one text row per line of blocks (48 px each, top row first)
  No babyName here, so {baby} in shared texts falls back to „бебето“.

  Map legend (short; the full list is in js/tiles.js):
    . air   # ground   S stone   C cracked rock   L lava   J fire jet   D boss gate
    P/Y/B paw blocks (coin/egg/badge)   @ hero start   o coin   e egg   T checkpoint
    G Glachka   Z the Spinosaurus   F Timi (watches the fight)
*/

// Every level file adds itself to the shared Game.levels table.
Game.levels = Game.levels || {};

/** Level 4 definition (key 'level4'). */
Game.levels.level4 = {
  number: 4,
  name: 'ВУЛКАНЪТ',
  theme: 'volcano',
  boss: 'spinosaurus',
  // Arena: the Spinosaurus walks between columns from and to. The fight starts (and the
  // gate D closes behind the hero) when the hero is 1.5 blocks inside; the camera then
  // stays fixed so the whole arena is on screen.
  arena: { from: 119, to: 134 },   // free columns of the boss arena (between the gate and the low wall)
  next: 'level5',
  mission: '{hero}, вулканът се събуди! Събери всички {eggs} яйца - те отварят портата. ' +
           'Зад нея чака една много ядосана майка Спинозавър. Успокой я!',
  radio: 'Събери {eggs} яйца - те отварят портата към Спинозавъра!',
  // One entry per Glachka (2 G on the map), left to right; each one has two bubbles.
  hints: [
    // the first Glachka, at the start: fire and lava
    [
      'Огънят излиза след дима. Изчакай да спре и тичай!',
      'Водата на Маршал гаси огъня и изстудява лавата!'
    ],
    // the second Glachka, just before the gate: how to calm the Spinosaurus
    [
      'Когато Спинозавърът се блъсне в стената, се замайва. Скочи на гърба ѝ!',
      'Тропне ли, по земята тича вълна. Прескочи я!'
    ]
  ],
  // the stone platform over the lava lake
  // (col/row = start block, w = width in blocks, dx = 4 blocks to the right and back,
  //  speed = pixels per second; see js/entities/hazards.js)
  movers: [
    { col: 50, row: 9, w: 2, dx: 4, speed: 80 }
  ],
  // 12 rows x 140 columns. The two bottom rows are the ground; L is lava, J are fire jets.
  // On the right: the tall S wall with the gate D in it (column 118), the arena
  // (columns 119-134), the low wall (column 135), Timi (F) and the end wall (column 139).
  map: [
    '......................................................................................................................S....................S',
    '......................................................................................................................S....................S',
    '......................................................................................................................S....................S',
    '......................................................................................................................S....................S',
    '......................................................................................................................S....................S',
    '............................................................................................e.........................S....................S',
    '.............PYP.................e..................oooo........PYP.......................SSSS........................S....................S',
    '..........................ooo...SSS...................e.......................................................SSSS....D....................S',
    '.......................................................................................SS.....................S..C....D................S...S',
    '...@..G...e...............e...S...........e..................T..................e.....SSS..............e....eSSooC.eG.D............Z...S.F.S',
    '##################LL###J############LLL##J#J######LLLLLLLL############J##LL##J##################LLL##J######################################',
    '##################LL################LLL###########LLLLLLLL###############LL#####################LLL#########################################'
  ]
};

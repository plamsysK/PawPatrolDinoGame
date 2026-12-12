/*
  levels/level3.js
  Level 3 – „Пещерите“ (the caves). Dark, with a rock ceiling.
  See js/tiles.js for the map characters.

  Mission: gather all 15 eggs and bring the lost baby stegosaurus to Timi.
  New here:
    - falling rocks (K): they shake before they fall – keep running!
    - darker look: the light is around the pup,
    - hidden eggs: 5 are inside paw blocks, one is high up on stone steps,
    - a low tunnel, small lava pools,
    - a nook full of coins behind a cracked rock (Rubble and Rex can open it;
      the other pups just walk over it).
  Glachka (G) gives 2 hints. The triceratops (T) is the checkpoint.
  Every egg can be reached by every pup.

  Definition fields used here (read by js/screens/game.js and js/tiles.js):
    number    - level number shown in the HUD and on the mission screen
    name      - title shown on the level cards and the mission screen
    theme     - background and ground look ('cave' also draws the darkness around the pup)
    babyImage - picture name in js/assets.js for the lost baby (default 'babyTrex')
    babyName  - Bulgarian name of the lost baby, used for {baby} in the texts
    next      - key in Game.levels of the level that is unlocked and played next
    mission   - text on the mission screen before the level
    radio     - Ryder's radio message when the level starts
    hints     - Glachka's hints, one entry per G on the map, left to right
    map       - the level, one text row per line of blocks (48 px each, top row first)

  Map legend (short; the full list is in js/tiles.js):
    . air   # rock/ground   S stone   C cracked rock   L lava   K falling rock
    P/Y/B paw blocks (coin/egg/badge)   @ hero start   o coin   e egg   T checkpoint
    G Glachka   b baby dino   F Timi (finish)
*/

// Every level file adds itself to the shared Game.levels table.
Game.levels = Game.levels || {};

/** Level 3 definition (key 'level3'). */
Game.levels.level3 = {
  number: 3,
  name: 'ПЕЩЕРИТЕ',
  theme: 'cave',
  babyImage: 'babyStego',   // the lost baby here is a little stegosaurus
  babyName: 'бебето стегозавър',  // used for {baby} in the texts
  next: 'level4',   // level 4 is added in Phase 5
  mission: '{hero}, в тъмните пещери има скрити яйца! ' +
           'Събери всички {eggs} яйца и заведи {baby} при Тими. Внимавай с падащите камъни!',
  radio: 'Търси {eggs} скрити яйца и намери {baby}!',
  // One hint per Glachka (2 G on the map), left to right.
  hints: [
    'Камъните отгоре треперят, преди да паднат. Тичай!',
    'Ръбъл и Рекс чупят напуканите скали. Зад тази има монети!'
  ],
  // 12 rows x 160 columns. The top three # rows are the cave ceiling (K rocks hang under it).
  // The two bottom rows are the ground; gaps in them are pits, L is lava.
  // The C...S box with coins at columns 51-55 is the hidden coin nook.
  map: [
    '################################################################################################################################################################',
    '################################################################################################################################################################',
    '################################################################################################################################################################',
    '..................K.........K..K..................................K...................###############.............................K..K..........................',
    '.......................................e..............................................###############.........e.................................................',
    '......................................SSS.............................................###############........SS.................................................',
    '............PYP....................e......B............................PYP............###############.............PYP..........Y................................',
    '.................................SSSS..............SSSSS...ooo...............................K............SS....................................................',
    '.................ooo...............................CoooS........................................................................................................',
    '...@..G..e.....................S.............T..GS.CoooS........e.................e.......e.ooo.e.......S..................e.......e.....C...b..........e...F...',
    '######################LL###################################...###############LLL#######################################LL###########################LL##########',
    '######################LL###################################...###############LLL#######################################LL###########################LL##########'
  ]
};

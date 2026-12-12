/*
  levels/level5.js
  Level 5 – „Долината“ (the valley at sunset). The final level.
  See js/tiles.js for the map characters.

  Mission: chase Mayor Humdinger, gather all 10 eggs, then catch him.
    1. The chase: Humdinger (H) runs away with a bag of stolen eggs.
       He waits at every stop in chase.stops until the hero comes close, laughs and runs on.
       On each of the first chase.drops runs, an egg falls out of his bag right after he starts
       running, close to the pup (they count as level eggs).
    2. The eggs open the gate (D). Behind it is the arena (see js/entities/humdinger.js):
       Humdinger (Z) hops between the platforms in arena.perches and throws mud balls.
       Jump on him when he is tired (sitting on the ground) or dizzy (Chase's net,
       Marshall's water, Rex's dino call). Rubble's wrecking ball catches him any time.
       5 catches and he gives up.
    3. The ending: mama Spinosaurus comes for her eggs, then the win screen.
  Glachka (G) gives hints. The triceratops (T) is the checkpoint. Timi (F) watches the fight.
  Every egg can be reached by every pup (the weakest jump is about 2.5 blocks).
*/

Game.levels = Game.levels || {};

Game.levels.level5 = {
  number: 5,
  name: 'ДОЛИНАТА',
  theme: 'sunset',
  boss: 'humdinger',
  final: true,               // the last level: the win screen comes after it
  bossIcon: 'badge',         // icons of the catch bar in the HUD
  endTime: 8,                // seconds of the ending (mama Spinosaurus gets her eggs)
  // free columns of the arena (between the gate and the low wall)
  arena: {
    from: 85,
    to: 100,
    groundRow: 10,                                            // Humdinger sits here when he is tired
    // the 2 small platforms he hops between (col x.5 = the middle of a 2-block platform); he starts on the right one
    perches: [{ col: 95.5, row: 7 }, { col: 89.5, row: 7 }],
    ground: [91, 94]                                          // ground spots (between the platforms)
  },
  // the chase: where Humdinger waits (map columns) and how many eggs fall out of his bag
  chase: {
    stops: [30, 44, 57, 76, 88],   // the last stop is inside the arena: there he becomes the boss
    drops: 4                       // eggs land at columns 14, 32, 46 and 59 (2 blocks after a stop)
  },
  movers: [
    { col: 49, row: 10, w: 2, dx: 4, speed: 90 }   // over the big gap
  ],
  mission: '{hero}, Кмета Хъмдингър бяга с торба яйца на мама Спинозавър! ' +
           'Гони го, събери всички {eggs} яйца и го хвани!',
  radio: 'Гони Хъмдингър! Докато бяга, той изпуска яйца!',
  // texts that replace the Spinosaurus texts of level 4 (see Game.texts)
  texts: {
    bossName: 'ХЪМДИНГЪР',
    gateOpen: 'Всички яйца са събрани! Портата е отворена - хвани Хъмдингър!',
    bossStart: 'Хъмдингър хвърля кал! Когато се умори или замае, скочи върху него!',
    bossCalm: 'Браво, кученца! Хъмдингър е хванат. Яйцата се връщат при мама Спинозавър!',
    calmPlus: 'ХВАНИ ГО!',
    completeBoss: 'ХВАНАТ ХЪМДИНГЪР'
  },
  hints: [
    [
      'Хъмдингър бяга с торба яйца. Гони го!',
      'Всеки път, когато бяга, изпуска по едно яйце!'
    ],
    [
      'Хъмдингър хвърля кал. Тя пада през платформите - тичай!',
      'Когато се умори и седне долу, скочи върху него!',
      'Мрежата, водата и дино зовът го замайват!'
    ]
  ],
  map: [
    '....................................................................................S....................S',
    '....................................................................................S....................S',
    '....................................................................................S....................S',
    '....................................................................................S....................S',
    '....................................................................................S....................S',
    '....................................................................................S....................S',
    '.........PYP................B..............e........................................S..........Z.........S',
    '..............ooo.........................SSS..............................ooo......D....SS....SS........S',
    '..................................................oooo..............................D................S...S',
    '...@..G.....H....X.e...........e........S.................T.e.XX.............e.G....D..S..........S..S.F.S',
    '########################LL#########J#############......###########LL###J##################################',
    '########################LL#######################......###########LL######################################'
  ]
};

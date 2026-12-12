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
*/

Game.levels = Game.levels || {};

Game.levels.level4 = {
  number: 4,
  name: 'ВУЛКАНЪТ',
  theme: 'volcano',
  boss: 'spinosaurus',
  arena: { from: 119, to: 134 },   // free columns of the boss arena (between the gate and the low wall)
  next: 'level5',   // level 5 is added in Phase 6
  mission: '{hero}, вулканът се събуди! Събери всички {eggs} яйца - те отварят портата. ' +
           'Зад нея чака една много ядосана майка Спинозавър. Успокой я!',
  radio: 'Събери {eggs} яйца - те отварят портата към Спинозавъра!',
  hints: [
    [
      'Огънят излиза след дима. Изчакай да спре и тичай!',
      'Водата на Маршал гаси огъня и изстудява лавата!'
    ],
    [
      'Когато Спинозавърът се блъсне в стената, се замайва. Скочи на гърба ѝ!',
      'Тропне ли, по земята тича вълна. Прескочи я!'
    ]
  ],
  // the stone platform over the lava lake
  movers: [
    { col: 50, row: 9, w: 2, dx: 4, speed: 80 }
  ],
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

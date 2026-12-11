/*
  characters.js
  Data for the 5 playable heroes: name, image, card color, stats and ability.
  Stats go from 1 to 4 and are shown as bones on the selection screen.
  Later phases read speed/jump from here to set the real movement values.
*/

Game.characters = [
  {
    id: 'marshall',
    name: 'МАРШАЛ',
    image: 'marshall',
    female: false,
    color: '#d8402f',        // card color (red)
    colorLight: '#f6c3b9',
    stats: { speed: 3, jump: 3, skill: 3 },
    ability: {
      name: 'ВОДНА СТРУЯ',
      description: 'Охлажда лавата и я превръща в камък за малко. Гаси огън.'
    }
  },
  {
    id: 'chase',
    name: 'ЧЕЙС',
    image: 'chase',
    female: false,
    color: '#2f6fd0',        // blue
    colorLight: '#bcd4f6',
    stats: { speed: 4, jump: 3, skill: 3 },
    ability: {
      name: 'МРЕЖА',
      description: 'Хвърля мрежа, която забавя босовете и хваща далечни яйца.'
    }
  },
  {
    id: 'rubble',
    name: 'РЪБЪЛ',
    image: 'rubble',
    female: false,
    color: '#e0a400',        // yellow
    colorLight: '#f8e7a6',
    stats: { speed: 2, jump: 2, skill: 4 },
    ability: {
      name: 'ЛОПАТА',
      description: 'Чупи скали и изкопава скрити яйца.'
    }
  },
  {
    id: 'skye',
    name: 'СКАЙ',
    image: 'skye',
    female: true,
    color: '#e06aa8',        // pink
    colorLight: '#f8cde3',
    stats: { speed: 3, jump: 4, skill: 3 },
    ability: {
      name: 'ПОЛЕТ',
      description: 'Двоен скок и бавно плъзгане във въздуха над лавата.'
    }
  },
  {
    id: 'glachka',
    name: 'ГЛЪЧКА',
    image: 'glachka',
    female: true,
    color: '#3f9e4a',        // green (her eyes), so she differs from Marshall's red
    colorLight: '#c4e8c2',
    stats: { speed: 2, jump: 3, skill: 4 },
    ability: {
      name: 'РЕВ',
      description: 'Силен рев, който чупи напукани скали и зашеметява босовете.'
    }
  }
];

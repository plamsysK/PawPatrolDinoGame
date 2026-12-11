# Пес Патрул: Дино филмът – Играта

A simple retro 2D platformer, inspired by classic 8‑bit games, based on *PAW Patrol: The Dino Movie*.
The whole game is in **Bulgarian**. It runs in the browser and is hosted on **GitHub Pages**.

> Fan project for personal, non‑commercial use. PAW Patrol is a trademark of Spin Master.

---

## Story / История

A big storm throws the PAW Patrol ship onto an unknown tropical island full of dinosaurs.
Mayor Humdinger starts digging on the island and wakes up the old volcano.
The ground shakes, and the baby dinosaurs get lost all over the island.
The angry **Spinosaurus** blames everyone and starts chasing the little dinos.

**Райдър** calls the pups on his radio: *"Нито една мисия не е твърде голяма, нито едно кученце не е твърде малко!"*
One brave pup sets off to find the lost baby dinos.
**Рекс**, the dino expert, and **Тими**, the big orange T. rex, help along the way.
At the end, the pup must face the Spinosaurus and bring peace back to the island.

## Gameplay / Как се играе

- 1 player. Choose one of 5 heroes.
- Run to the right, jump over gaps, collect paw coins and avoid obstacles.
- In levels 1–4, find the **lost baby dino** and bring it to **Рекс** at the end of the level.
- Level 5 is a boss fight against the **Spinosaurus**.
- You have **3 lives**. Collect 100 paw coins for an extra life.
- Each level has a timer. When time runs out, you lose a life.

### Controls / Управление

| Action | Keys |
|--------|------|
| Move | ← → or A D |
| Jump | Space, ↑ or W |
| Special ability | X or K |
| Confirm (menus) | Enter |
| Back / Pause | Esc |

## Characters / Герои

### Playable / Играеми

| Hero | Speed | Jump | Special ability (X) |
|------|-------|------|---------------------|
| **Маршал** | ●●●○ | ●●●○ | **Водна струя** – puts out fires and makes dinos fall asleep |
| **Чейс** | ●●●● | ●●●○ | **Мрежа** – throws a net that stops a dino |
| **Ръбъл** | ●●○○ | ●●○○ | **Лопата** – breaks stone blocks and finds hidden bonuses |
| **Скай** | ●●●○ | ●●●● | **Полет** – double jump and slow gliding |
| **Глъчка** | ●●○○ | ●●●○ | **Рев** – a loud roar that pushes back all nearby dinos |

### Helpers / Помощници

- **Райдър** – gives the mission at the start of every level through his radio.
- **Тими** – the big orange T. rex. He stands at checkpoints and gives hints.
- **Рекс** – the dino expert in a wheelchair. He waits at the end of each level and shares a dino fact.

### Dinos / Динозаври

- **Бебе T‑рекс** – the lost baby dino you must rescue in levels 1–4.
- **Трицератопс** – walks back and forth. Jump on it to make it fall asleep for a while.
- **Птеродактил** – flies in waves (from level 2).
- **Спинозавър** – the final boss in level 5.

> The game is child‑friendly: no one gets hurt. Dinos only fall asleep or run away.

## Levels / Нива

| # | Name | What's new |
|---|------|-----------|
| 1 | **Плажът** | Easy start. Learn to run, jump and collect coins. |
| 2 | **Джунглата** | Moving platforms and flying pterodactyls. |
| 3 | **Пещерите** | Dark caves, stone blocks and hidden paths. |
| 4 | **Вулканът** | Lava, fire and falling rocks. |
| 5 | **Битка със Спинозавъра** | Boss fight. Jump on its head or use your ability 5 times. |

## Features / Функции

- Retro pixel‑art look and retro font.
- Main menu, hero selection, mission screen, pause, win and game‑over screens.
- HUD: hero, lives, coins, level, timer (like an 8‑bit game).
- Paw blocks – hit them from below to get a coin, an egg or a badge.
- **PAW Patrol badge** – a shield that saves you from one hit.
- Checkpoints at Тими.
- Progress is saved in the browser (localStorage).
- No sound for now (planned for later).

## How to run / Стартиране

- **Online:** open the GitHub Pages link of the repository.
- **Locally:** open `index.html` in a browser. No install or build is needed.

## Project structure

```
index.html            Game page
css/style.css         Page styles
js/                   Game code (plain JavaScript, no build tools)
images/               Game images (see images/README.md)
docs/DEVELOPMENT_PLAN.md  Development plan and progress
```

## Documentation

- [Development plan](docs/DEVELOPMENT_PLAN.md)
- [Images guide](images/README.md)

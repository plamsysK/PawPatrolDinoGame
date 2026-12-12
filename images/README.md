# Images / Изображения

The game loads images from the subfolders below.
If an image is missing, the game draws a simple placeholder instead.

## Rules for new images
- Format: **PNG** with transparent background (backgrounds may be JPG/PNG).
- Sprites: **256×256 px**, side view, **facing right**.
- Pups: trimmed to the same height (232 px) with the paws touching the bottom edge, so they stand on the ground in the game.
- Backgrounds: **1344×756 px**, empty landscape (no platforms, no characters).
- File names: lowercase Latin letters, no spaces.
- Prompt tip: *"pixel art, transparent background, side view, same style as the others"*.

## Ready ✔

| File | Character / use |
|------|-----------------|
| characters/marshall.png | Маршал |
| characters/chase.png | Чейс |
| characters/rubble.png | Ръбъл |
| characters/skye.png | Скай |
| characters/rex.png | Рекс |
| helpers/ryder.png | Райдър |
| helpers/timi.png | Тими – level finish, boss help |
| helpers/glachka.png | Глъчка (Rhubarb) – hints |
| helpers/baby-trex.png | Lost baby T. rex (rescue target, level 1) |
| helpers/baby-compy.png | Lost baby compsognathus (level 2) |
| helpers/baby-stego.png | Lost baby stegosaurus (level 3) |
| helpers/triceratops.png | Triceratops – friendly checkpoint |
| enemies/humdinger.png | Кмета Хъмдингър – final boss (as tall as Тими) |
| enemies/spinosaurus.png | Grumpy Spinosaurus – boss of level 4 (512×512, faces right; drawn 250 px in the game) |
| backgrounds/menu.jpg | Main menu (Main_screen.jpeg with Rex replaced by the original Рекс.png, mirrored, because the menu Rex had a missing paw) |

The files in this folder (Cyrillic names) are the **originals**.
Note: Хъмдингър.png is really a WebP file (saved from the web); it was converted for the game.
spinosaurus.png (1238×800, facing left) is the original of the Spinosaurus; the game copy is flipped to face right.
бебе_компсогнатус.png, бебе_стегозавър.png and spinosaurus.png were smooth 3D pictures: the game copies were
turned into simple pixel art (fewer colors, dark outline) so they match the other sprites.
The game uses the 256 px copies in the subfolders.

## Still needed ✘

| File | Size | Description |
|------|------|-------------|
| backgrounds/level1.png | 1344×756 | Плажът – beach |
| backgrounds/level2.png | 1344×756 | Джунглата – jungle |
| backgrounds/level3.png | 1344×756 | Пещерите – caves |
| backgrounds/level4.png | 1344×756 | Вулканът – volcano |
| backgrounds/level5.png | 1344×756 | Humdinger arena (volcano top / his camp) |

## Optional (drawn in code if missing)

| File | Size | Description |
|------|------|-------------|
| tiles/ground.png | 64×64 | Grass ground |
| tiles/stone.png | 64×64 | Stone block |
| tiles/cracked-rock.png | 64×64 | Cracked rock (breakable) |
| tiles/lava.png | 64×64 | Lava pool |
| tiles/paw-block.png | 64×64 | Paw bonus block |
| items/coin.png | 64×64 | Paw coin |
| items/egg.png | 64×64 | Dino egg |
| items/badge.png | 64×64 | PAW Patrol badge (shield) |

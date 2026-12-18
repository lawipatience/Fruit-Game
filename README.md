# Apple Hunt

[Play Apple Hunt](https://lawipatience.github.io/Fruit-Game/)

Help Nia fill the kitchens of the valley in time for the harvest fair. The six story chapters lead from Grandma’s first pie to a lantern feast. Pip the raccoon and the orchard bees get in the way. You can also play the original five-round fruit game by selecting **Play Classic instead** before choosing a difficulty.

## Story controls

- Tap or click a destination, apple, or marked home. Nia walks around obstacles automatically. You can also steer with WASD or the arrow keys.
- Pick up apples by walking over them. Follow the arrow to deliver a full basket. Delivered fruit stays safe.
- Use **Dash** or Space for a short burst of speed and protection. Dash through Pip to send him away. Every three consecutive picks less than 3.5 seconds apart shorten the recharge by four seconds.
- Golden apples add five seconds and refill Dash. If Pip takes an apple, look for it on the grass.
- Pause with the pause button, P or Escape. Choose a numbered chapter on the story screen to revisit an unlocked level.

Easy gives five hearts, Normal gives three, and Hard gives one. Difficulty also changes enemy speed, timed levels and Dash recharge. Finish a chapter to earn a star, keep all your hearts for another, and beat the target time for the third. Your best stars and unlocked chapters are saved per difficulty in this browser when local storage is available.

## Development

The site uses static HTML, CSS, native JavaScript modules, Canvas and Web Audio. No package installation or build is required. From the repository root, run `python3 -m http.server 3000 --bind 127.0.0.1` and open the root page through that server. ES modules require HTTP in most browsers.

Run `node --test tests/game.test.mjs` with Node 24 to check level reachability, full runs on each difficulty in portrait and landscape, and game mechanics.

- `levels.js` defines the maps, chapter text and difficulty settings.
- `game.js` handles navigation and simulation. `view.js` renders the orchard.
- `main.js` handles input, audio, progress and dialogs. `garden.js` animates the menu. `classic.js` runs the original fruit game.
- `art/` contains the pre-rendered sprites. To regenerate them with Blender 4.3 and ImageMagick, run the commands below from the project root. The intermediate renders use /tmp.

```sh
blender -b -t 4 -P tools/orchard.py
WALK=1 blender -b -t 4 -P tools/orchard.py
sh tools/export.sh
```

Lilita One is bundled under the [SIL Open Font License](font-license.txt).

# 🐧 Pingu's Adventure 2046

A 2D platformer game that runs in the browser, built with plain **HTML, CSS and JavaScript** (no libraries, no images, no audio files). Help Pingu collect all the coins in each level and reach the door.

---

## Features

- 5 levels, each harder than the previous one
- Moving platforms and moving obstacles
- Fire spinner and fire ring in the last level
- Day ☀️ / Night 🌙 theme (the choice is remembered)
- Sound effects and background music with an ON / OFF button (the choice is remembered)
- Home page with a Play button
- Works on desktop (keyboard) and on mobile (on-screen buttons)
- Responsive: the game scales to the screen size

---

## How to run

1. Put all the files in **one folder**.
2. Double-click **`start.html`** (home page), or **`pingu.html`** to play directly.

No server and no installation are needed.

> Tip: after changing any file, refresh with **Ctrl + Shift + R** so the browser doesn't use an old cached version.

---

## How to play

- Collect all **4 coins** 🪙 in the level.
- Then touch the **door** 🚪 to finish the level.
- Avoid the obstacles (🔥 ❄️ ☃️ 🌵), the fire spinner and the fire ring.
- Don't fall off the platforms.

| Action | Keyboard | Mobile |
|---|---|---|
| Move left | ⬅️ or **A** | ⬅️ button |
| Move right | ➡️ or **D** | ➡️ button |
| Jump | **Space**, ⬆️ or **W** | ⬆️ JUMP button |

### Score

- +10 for each coin
- +50 for completing a level

### Retry

**🔄 Retry Level** restarts the **current** level. The score goes back to what it was at the start of that level. After finishing all 5 levels, the button starts the game again from level 1.

---

## Levels

| Level | Difficulty | What moves |
|---|---|---|
| 1 | Easy | Nothing moves |
| 2 | Medium | 2 things: 1 platform + 1 obstacle |
| 3 | Hard | 4 things: 2 platforms + 2 obstacles |
| 4 | Expert | 6 things: 2 platforms + 4 obstacles (one obstacle is on a platform) |
| 5 | Insane | 8 things + a rotating fire spinner + a fire ring you must walk through |

**Fire ring (level 5):** walk through the middle of the ring. Jumping while crossing it touches the burning top and you lose.

---

## Project files

```
start.html     Home page (links to pingu.html)
pingu.html     The whole game in ONE file (HTML + CSS + JS)
index.html     The game page, multi-file version
style.css      Styles, used by index.html
script.js      Game logic, used by index.html
README.md      This file
```

There are two ways to run the game. Use **one** of them:

- **`pingu.html`**: single file, the easiest.
- **`index.html` + `style.css` + `script.js`**: the same game split into 3 files.

If you edit the game, edit the version you use (or both, to keep them equal).

---

## Customizing the game

### Game settings (`script.js`)

```js
const SPEED = 3.2;           // Pingu's walking speed
const GRAVITY = 0.55;        // gravity
const JUMP_POWER = -14.5;    // jump strength (more negative = higher)

const OBSTACLE_SPEEDS = [0.5, 0.7, 0.9, 1.1, 1.4];  // obstacle speed per level
const PLATFORM_SPEEDS = [0, 0.4, 0.6, 0.8, 1.0];    // platform speed per level
const SPINNER_SPEED = 0.03;                         // fire spinner rotation
```

### Level data (`levels` array)

Each level is an object:

```js
{
    platforms: [[x, y, width, moveRange]],
    coins:     [[x, y]],
    obstacles: [[x, y, "emoji", moves]],
    spinners:  [[pivotX, pivotY, numberOfFireballs]],   // optional
    rings:     [[centerX, groundY, height]]             // optional
}
```

| Item | Notes |
|---|---|
| `platforms` | `moveRange` is optional. If set (e.g. `35`), the platform moves 35px left and right. Coins on it move with it. |
| `coins` | Put a coin at `y = platformY - 40` to place it on a platform. Every level needs exactly **4** coins. |
| `obstacles` | On the ground use `y = 368`. On a platform use `y = platformY - 42`. Add `, 1` at the end to make it move. |
| `spinners` | A rotating bar of fireballs around a pivot point. |
| `rings` | A fire ring standing on the ground. Pingu walks through the middle. |

The game world is **900 x 450** pixels. Pingu starts at `x = 50` and the door is at `x = 850`.

### Tips for designing levels

The game physics give these approximate limits:

- Maximum jump height: about **184px**
- Maximum jump distance on flat ground: about **165px**
- Keep gaps between platforms under about **100px**, and rises under about **120px**, so the level stays possible
- Keep moving obstacles away from the start (`x = 50`) and from the door (`x = 850`)

---

## How it works (short technical notes)

- **Game loop:** `requestAnimationFrame` with a fixed timestep of 60 updates per second, so the speed is the same on every screen.
- **Collisions:** simple rectangle (AABB) tests. Platforms only stop Pingu when he lands on top of them.
- **Responsive:** the world is 900x450 and is scaled with CSS `transform: scale()` to fit the screen.
- **Sound:** generated with the Web Audio API (oscillators), so there are no audio files. Browsers only allow sound after the first click or key press.
- **Saved settings:** the theme and sound choices are stored with `localStorage` (`pinguTheme`, `pinguSound`).

---

## Troubleshooting

| Problem | Solution |
|---|---|
| `Missing HTML element: ...` in the console | An element ID is missing or duplicated in the HTML. Every ID (`score`, `coins`, `level`, `message`, `nextLevel`...) must exist **once**. |
| Changes don't appear | Refresh with **Ctrl + Shift + R**. |
| No sound | Click or press a key once, and check that the button says **Sound: ON**. |
| Page is blank or unstyled | Check that all files are in the same folder and have the exact names. |
| A level feels too hard or too easy | Change the speeds in `script.js` or the positions in the `levels` array. |

---

## Credits

Made with HTML, CSS and JavaScript. All graphics are emojis and all sounds are generated by the browser.

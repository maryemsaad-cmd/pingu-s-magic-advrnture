"use strict";

// ================================
// 1. GET HTML ELEMENTS
// ================================

const player = document.getElementById("player");
const world = document.getElementById("world");
const game = document.getElementById("game");

const scoreDisplay = document.getElementById("score");
const coinsDisplay = document.getElementById("coins");
const levelDisplay = document.getElementById("level");
const message = document.getElementById("message");

const leftButton = document.getElementById("left");
const rightButton = document.getElementById("right");
const jumpButton = document.getElementById("jump");
const restartButton = document.getElementById("restart");
const nextButton = document.getElementById("nextLevel");

const requiredElements = {
    player, world, game,
    scoreDisplay, coinsDisplay, levelDisplay,
    message, leftButton, rightButton,
    jumpButton, restartButton, nextButton
};

for (const [name, element] of Object.entries(requiredElements)) {
    if (!element) {
        console.error("Missing HTML element:", name);
    }
}

if (Object.values(requiredElements).some(element => !element)) {
    throw new Error("Game stopped: check the HTML element IDs.");
}

console.log("🐧 Pingu's Adventure 2046 loaded successfully!");

// ================================
// 2. GAME SETTINGS
// ================================

const WORLD_WIDTH = 900;
const WORLD_HEIGHT = 450;

const PLAYER_WIDTH = 44;
const PLAYER_HEIGHT = 52;

const SPEED = 3.2;
const GRAVITY = 0.55;
const JUMP_POWER = -14.5;

const STEP = 1000 / 60; // fixed timestep (60 updates per second)

// Obstacle patrol speed for each level (pixels per frame)
const OBSTACLE_SPEEDS = [0.5, 0.7, 0.9, 1.1, 1.4];

// Moving platform speed for each level (0 = platforms don't move)
const PLATFORM_SPEEDS = [0, 0.4, 0.6, 0.8, 1.0];

// Rotation speed of fire spinners (radians per frame)
const SPINNER_SPEED = 0.03;

let x = 50;
let y = 358;
let velocityY = 0;

let onGround = false;
let finished = false;

let score = 0;
let collected = 0;
let level = 1;
let levelStartScore = 0;
let gameComplete = false;

let platforms = [];
let coins = [];
let obstacles = [];
let door = null;
let movers = [];
let spinners = [];
let rings = [];
let skyRings = [];
let standingOn = null;

// Bonus points for jumping through a flying fire ring
const SKY_RING_BONUS = 25;

// ---------- SIZE POWER-UPS ----------
// 🐟 fish = Pingu gets BIG, 🧪 potion = Pingu gets small
// size: -1 = small, 0 = normal, 1 = big
const SIZES = { "-1": 0.6, "0": 1, "1": 1.5 };
let size = 0;
let pw = PLAYER_WIDTH;   // current player width
let ph = PLAYER_HEIGHT;  // current player height
let invincible = 0;      // frames of safety after losing the big size
let powerups = [];

// ---------- REAL HTML ELEMENTS AS GAME PARTS ----------
// walls = <textarea> walls, switches = <input type="checkbox"> that open them
let walls = [];
let switches = [];
let pressedButton = null;

// Put the path of the official KPS Pingu picture here (e.g. "pingu.png")
// and it replaces the 🐧 emoji. Leave "" to keep the emoji.
const PINGU_IMAGE = "";

// ---------- SNOWBALLS, DOUBLE JUMP, EFFECTS ----------
const SNOWBALLS_PER_LEVEL = 3;
const SNOWBALL_SPEED = 7;
const DOUBLE_JUMP_POWER = -11.5;
const ENEMY_BONUS = 15;
let ammo = SNOWBALLS_PER_LEVEL;
let snowball = null;      // only one snowball flies at a time
let facing = 1;           // 1 = right, -1 = left
let canDoubleJump = true;
const fireButton = document.getElementById("fireBtn");

// ---------- CODE BOXES ----------
// <kbd> boxes: Pingu jumps into them from below and a language pops out
const BOX_SIZE = 34;
const BOX_BONUS = 5;
const LANGUAGES = [
    { name: "JavaScript", bg: "#f7df1e", fg: "#222" },
    { name: "HTML",       bg: "#e34f26", fg: "#fff" },
    { name: "CSS",        bg: "#2965f1", fg: "#fff" },
    { name: "C++",        bg: "#00599c", fg: "#fff" },
    { name: "Python",     bg: "#3776ab", fg: "#ffd43b" },
    { name: "Java",       bg: "#f89820", fg: "#fff" },
    { name: "PHP",        bg: "#777bb4", fg: "#fff" },
    { name: "C",          bg: "#a8b9cc", fg: "#1d2a3a" },
    { name: "SQL",        bg: "#e38c00", fg: "#fff" },
    { name: "TypeScript", bg: "#3178c6", fg: "#fff" },
    { name: "C#",         bg: "#9b4f96", fg: "#fff" },
    { name: "Go",         bg: "#00add8", fg: "#fff" },
    { name: "Kotlin",     bg: "#7f52ff", fg: "#fff" },
    { name: "Swift",      bg: "#f05138", fg: "#fff" },
    { name: "Ruby",       bg: "#cc342d", fg: "#fff" }
];
let languageIndex = 0;
let boxes = [];

// ---------- BOMBS (level 3) ----------
const BOMB_SIZE = 30;
const BOMB_FUSE = 90;      // 1.5 seconds after landing
const MAX_BOMBS = 3;
let bombs = [];
let bombTimer = 0;
let bombCount = 0;

const sizeMeter = document.getElementById("sizeMeter");
const freezeBar = document.getElementById("freezeBar");

// ---------- FREEZE (stop the moving things) ----------
const FREEZE_FRAMES = 240; // 4 seconds
let freezeLeft = 0;        // frames left while things are frozen
let freezeUsed = false;    // one freeze per level
const freezeButton = document.getElementById("freezeBtn");

const keys = {
    left: false,
    right: false
};

// ================================
// 3. LEVELS
// ================================

const levels = [
    // LEVEL 1: easy (wide platforms, 2 obstacles)
    {
        platforms: [[150, 330, 150], [360, 260, 140], [580, 320, 140], [700, 200, 120]],
        coins: [[200, 290], [405, 220], [630, 280], [745, 160]],
        tip: "⌨️ Jump into the ? keys! 🔘 Platforms are <button>s · ❄️ X = snowball",
        obstacles: [[500, 368, "❄️"], [760, 368, "☃️"]],
        powerups: [[300, 378, "grow"], [460, 226, "shrink"]],
        boxes: [[60, 260], [310, 240]]
    },

    // LEVEL 2: narrower platforms, 3 obstacles
    {
        platforms: [[110, 320, 110], [280, 250, 100, 30], [440, 190, 90], [600, 260, 90]],
        coins: [[150, 280], [315, 210], [470, 150], [630, 220]],
        tip: "🎚️ Moving platforms are sliders (<input type=range>): drag them!",
        obstacles: [[250, 368, "🔥"], [520, 368, "❄️"], [740, 368, "☃️", 1]],
        powerups: [[170, 378, "grow"], [505, 156, "shrink"]],
        boxes: [[40, 250], [650, 140]]
    },

    // LEVEL 3: higher jumps, 4 obstacles
    {
        platforms: [[100, 310, 100], [265, 230, 80, 35], [410, 150, 80], [550, 240, 80, 35]],
        coins: [[135, 270], [290, 190], [425, 110], [575, 200]],
        tip: "💣 Watch out for bombs! Touch the ☑️ checkbox to open the <textarea> wall",
        // a bomb every 120 frames (2 s): above Pingu, then on one of these spots
        bombs: { every: 120, spots: [180, 610, 330, 760] },
        obstacles: [[230, 368, "🔥"], [420, 368, "❄️"], [695, 368, "🌵", 1], [795, 368, "☃️", 1]],
        // wall: [x, width]   switch: [x, y, wall number]
        walls: [[494, 18]],
        switches: [[462, 124, 0]],
        powerups: [[330, 378, "grow"], [168, 276, "shrink"]],
        boxes: [[30, 250], [700, 280]]
    },

    // LEVEL 4: small platforms, obstacle on a platform, double obstacle at the end
    {
        platforms: [[90, 330, 80], [255, 250, 70, 20], [410, 170, 70, 20], [560, 250, 110]],
        coins: [[115, 290], [275, 210], [430, 130], [575, 210]],
        tip: "🎚️ Drag the slider platforms to help Pingu!",
        obstacles: [
            [220, 368, "🔥"], [500, 368, "❄️", 1], [630, 208, "🌵", 1],
            [735, 368, "☃️", 1], [795, 368, "🔥", 1]
        ],
        powerups: [[330, 378, "grow"], [142, 296, "shrink"]],
        boxes: [[20, 250], [720, 150]]
    },

    // LEVEL 5: tiny platforms, big gaps, obstacle on a platform, triple obstacle before the door
    {
        platforms: [[36, 320, 70], [240, 230, 60, 20], [390, 140, 60, 20], [530, 240, 140]],
        coins: [[56, 280], [255, 190], [405, 100], [540, 200]],
        tip: "🔥 Last level! Jump through the flying fire ring!",
        obstacles: [
            [180, 368, "🌵", 1], [330, 368, "❄️", 1], [625, 198, "🔥", 1],
            [750, 368, "🔥", 1], [775, 368, "❄️", 1], [805, 368, "☃️", 1]
        ],
        spinners: [[340, 110, 3]],
        rings: [[705, 410, 110]],
        // flying fire ring high in the sky: jump through its middle!
        skyRings: [[185, 14, 156]],
        powerups: [[470, 378, "grow"], [640, 378, "shrink"]],
        boxes: [[460, 290]]
    }
];

// ================================
// 4. RESPONSIVE GAME WORLD
// ================================

function resizeWorld() {
    const scale = game.clientWidth / WORLD_WIDTH;
    world.style.transform = `scale(${scale})`;
}

window.addEventListener("resize", resizeWorld);

// ================================
// 5. CREATE GAME ELEMENTS
// ================================

function createElement(tag, className, left, top, width, emoji) {
    const element = document.createElement(tag);

    element.className = className;
    element.style.left = left + "px";
    element.style.top = top + "px";

    if (width !== null) {
        element.style.width = width + "px";
    }

    if (emoji) {
        element.textContent = emoji;
    }

    world.appendChild(element);

    return element;
}

// ================================
// 6. LOAD LEVEL
// ================================

function loadLevel() {
    levelStartScore = score;
    finished = false;
    collected = 0;

    x = 50;
    y = 358;
    velocityY = 0;
    onGround = false;

    keys.left = false;
    keys.right = false;

    // new snowballs and double jump for every level
    ammo = SNOWBALLS_PER_LEVEL;
    snowball = null;
    facing = 1;
    canDoubleJump = true;
    player.style.transform = "";
    updateFireButton();

    // a new freeze for every level
    freezeLeft = 0;
    freezeUsed = false;
    updateFreezeButton();

    // every level starts with a normal-size Pingu
    size = 0;
    invincible = 0;
    player.classList.remove("blink");
    applySize();

    coinsDisplay.textContent = "0";
    levelDisplay.textContent = level;
    message.textContent = levels[level - 1].tip || "🐧 Collect all coins and reach the door!";

    nextButton.hidden = true;

    // Remove old confetti
    game.querySelectorAll(".confetti").forEach(c => c.remove());

    game.className = "level" + level;

    world.replaceChildren(player);

    platforms = [];
    coins = [];
    obstacles = [];
    movers = [];
    spinners = [];
    rings = [];
    skyRings = [];
    powerups = [];
    walls = [];
    switches = [];
    boxes = [];
    bombs = [];
    bombCount = 0;
    bombTimer = levels[level - 1].bombs ? levels[level - 1].bombs.every : 0;
    pressedButton = null;
    standingOn = null;
    door = null;

    // Ground = an <hr> (horizontal rule)
    platforms.push({
        el: createElement("hr", "platform ground", 0, 410, 900),
        x: 0, y: 410, w: 900
    });

    const data = levels[level - 1];

    data.platforms.forEach(p => {
        // 4th value = how far the platform moves left/right
        if (p[3] && PLATFORM_SPEEDS[level - 1] > 0) {
            platforms.push(createSliderPlatform(p));
        } else {
            // normal platform = a real <button>
            const el = createElement("button", "platform", p[0], p[1], p[2]);
            el.type = "button";
            el.tabIndex = -1;
            el.setAttribute("aria-label", "platform");
            platforms.push({ el: el, x: p[0], y: p[1], w: p[2] });
        }
    });

    // <kbd> code boxes: stand on them, or hit them from below
    (data.boxes || []).forEach(b => {
        const el = createElement("kbd", "code-box", b[0], b[1], null, "?");
        el.setAttribute("aria-label", "code box");
        platforms.push({ el: el, x: b[0], y: b[1], w: BOX_SIZE });
        boxes.push({ el: el, x: b[0], y: b[1], hit: false });
    });

    // <textarea> walls: a column of 🧱 text that blocks Pingu
    (data.walls || []).forEach(w => {
        const el = createElement("textarea", "wall", w[0], -300, w[1]);
        el.readOnly = true;
        el.tabIndex = -1;
        el.setAttribute("aria-label", "wall");
        el.value = "🧱\n".repeat(40);
        walls.push({ el: el, open: false, box: { x: w[0], y: -300, width: w[1], height: 710 } });
    });

    // <input type="checkbox"> switches: Pingu touches one to open its wall
    (data.switches || []).forEach(s => {
        const el = createElement("input", "switch", s[0], s[1], null);
        el.type = "checkbox";
        el.tabIndex = -1;
        el.setAttribute("aria-label", "switch");
        switches.push({ el: el, wall: walls[s[2]], box: { x: s[0], y: s[1], width: 26, height: 26 } });
    });

    data.coins.forEach(c => {
        coins.push(
            createElement("span", "coin", c[0], c[1], null, "🪙")
        );
    });

    data.obstacles.forEach((o, i) => {
        const onGround = o[1] === 368;
        let min = o[0] - (onGround ? 30 + level * 10 : 25);
        let max = o[0] + (onGround ? 30 + level * 10 : 25);

        if (onGround) {
            // stay away from Pingu's start and from the door
            min = Math.max(100, min);
            max = Math.min(810, max);

            // obstacles after a fire ring never enter it
            (data.rings || []).forEach(r => {
                if (o[0] > r[0]) min = Math.max(min, r[0] + 45);
            });
        } else {
            // obstacle on a platform: never leave that platform
            const p = data.platforms.find(p =>
                o[1] === p[1] - 42 && o[0] >= p[0] && o[0] <= p[0] + p[2]
            );
            if (p) {
                min = Math.max(p[0], min);
                max = Math.min(p[0] + p[2] - 38, max);
            }
        }

        obstacles.push({
            el: createElement("div", "obstacle", o[0], o[1], null, o[2]),
            x: o[0],
            speed: o[3] ? OBSTACLE_SPEEDS[level - 1] : 0,
            dir: i % 2 === 0 ? 1 : -1,
            min: min,
            max: max
        });
    });

    // Coins sitting on a moving platform travel with it
    movers.forEach(m => {
        m.carry = coins.filter(c =>
            c.offsetTop === m.y - 40 &&
            c.offsetLeft >= m.x && c.offsetLeft <= m.x + m.w
        );
    });

    // Fire spinners: [pivotX, pivotY, number of fireballs]
    (data.spinners || []).forEach(s => {
        const balls = [];
        for (let i = 0; i < s[2]; i++) {
            balls.push({
                el: createElement("div", "fireball", 0, 0, null, "🔥"),
                dist: i * 28, x: 0, y: 0
            });
        }
        spinners.push({ cx: s[0], cy: s[1], angle: 0, balls: balls });
    });
    rotateSpinners(0);

    // Fire rings: [centerX, groundY, height]
    // Walk through the middle, don't touch the burning top
    (data.rings || []).forEach(r => {
        const top = r[1] - r[2];
        const el = createElement("div", "fire-ring", r[0] - 20, top, null, "");
        el.style.height = r[2] + "px";

        rings.push({
            el: el,
            box: { x: r[0] - 14, y: top, width: 28, height: 36 }
        });
    });

    // Flying fire rings: [centerX, top, height]
    // Fire burns at the top and the bottom, the middle is safe
    (data.skyRings || []).forEach(r => {
        const el = createElement("div", "fire-ring sky-ring", r[0] - 20, r[1], null, "");
        el.style.height = r[2] + "px";

        skyRings.push({
            el: el,
            cx: r[0],
            passed: false,
            top: { x: r[0] - 4, y: r[1], width: 8, height: 10 },
            bottom: { x: r[0] - 4, y: r[1] + r[2] - 10, width: 8, height: 10 },
            openTop: r[1] + 10,
            openBottom: r[1] + r[2] - 10
        });
    });

    // Size power-ups: [x, y, "grow" or "shrink"]
    (data.powerups || []).forEach(p => {
        const el = createElement("span", "powerup " + p[2], p[0], p[1], null,
            p[2] === "grow" ? "🐟" : "🧪");
        powerups.push({ el: el, type: p[2] });
    });

    // Door
    // Door = a real link <a>
    door = createElement("a", "", 850, 355, null, "🚪");
    door.id = "door";
    door.href = "#";
    door.tabIndex = -1;
    door.setAttribute("aria-label", "exit door");
    door.addEventListener("click", e => e.preventDefault());

    player.style.left = x + "px";
    player.style.top = y + "px";

    resizeWorld();
}

// ================================
// 7. COLLISION DETECTION
// ================================

function collision(a, b) {
    return (
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
    );
}

function getPlayerBox() {
    const s = SIZES[size];
    return {
        x: x + 5 * s,
        y: y + 5 * s,
        width: pw - 10 * s,
        height: ph - 10 * s
    };
}

// ================================
// 7b. SIZE (big / normal / small)
// ================================

// Resize Pingu but keep his feet on the same spot
function setSize(newSize) {
    const bottom = y + ph;
    const middle = x + pw / 2;

    size = newSize;
    applySize();

    x = Math.max(0, Math.min(WORLD_WIDTH - pw, middle - pw / 2));
    y = bottom - ph;
    player.style.left = x + "px";
    player.style.top = y + "px";
}

function applySize() {
    const s = SIZES[size];
    pw = PLAYER_WIDTH * s;
    ph = PLAYER_HEIGHT * s;

    player.style.width = pw + "px";
    player.style.height = ph + "px";
    player.style.fontSize = (42 * s) + "px";
    player.style.lineHeight = ph + "px";

    if (sizeMeter) sizeMeter.value = size + 1;
}

function collectPowerups(playerBox) {
    powerups = powerups.filter(p => {
        if (!collision(playerBox, getElementBox(p.el))) return true;

        p.el.remove();

        if (p.type === "grow") {
            if (size < 1) {
                setSize(size + 1);
                sounds.grow();
                message.textContent = size === 1
                    ? "🐟 Yum! Pingu is BIG! He can survive one hit 💪"
                    : "🐟 Yum! Pingu is back to normal size!";
            } else {
                message.textContent = "🐟 Pingu is already BIG!";
            }
        } else {
            if (size > -1) {
                setSize(size - 1);
                sounds.shrink();
                message.textContent = size === -1
                    ? "🧪 Pingu is tiny! Easier to dodge things 🐧"
                    : "🧪 Pingu is back to normal size!";
            } else {
                message.textContent = "🧪 Pingu is already tiny!";
            }
        }

        score += 5;
        scoreDisplay.textContent = score;
        return false;
    });
}

// Pingu got hit: a BIG Pingu only loses his size, otherwise game over
function hurt(text) {
    if (invincible > 0) return false;

    shake();

    if (size === 1) {
        setSize(0);
        invincible = 90; // 1.5 seconds of safety
        player.classList.add("blink");
        sounds.shrink();
        message.textContent = "💪 Phew! Big Pingu got hit and is normal size again!";
        return false;
    }

    finished = true;
    keys.left = false;
    keys.right = false;
    sounds.lose();
    message.textContent = text;
    return true;
}

function getElementBox(element) {
    return {
        x: element.offsetLeft,
        y: element.offsetTop,
        width: element.offsetWidth,
        height: element.offsetHeight
    };
}

// ================================
// 8. JUMP
// ================================

function jump() {
    if (finished) return;

    if (onGround) {
        velocityY = JUMP_POWER;
        onGround = false;
        sounds.jump();
    } else if (canDoubleJump) {
        // second jump in the air
        canDoubleJump = false;
        velocityY = DOUBLE_JUMP_POWER;
        sounds.doubleJump();
        burst(x + pw / 2, y + ph, "💨", 3);
    }
}

// ================================
// 8c. SNOWBALLS
// ================================

function fire() {
    if (finished || ammo <= 0 || snowball) return;

    ammo--;
    updateFireButton();
    sounds.throw();

    const el = createElement("span", "snowball", 0, 0, null, "❄️");
    snowball = {
        el: el,
        dir: facing,
        x: facing > 0 ? x + pw - 6 : x - 14,
        y: y + ph * 0.3,
        travelled: 0
    };
    placeSnowball();
}

function placeSnowball() {
    snowball.el.style.left = snowball.x + "px";
    snowball.el.style.top = snowball.y + "px";
}

function removeSnowball() {
    if (!snowball) return;
    snowball.el.remove();
    snowball = null;
}

function moveSnowball() {
    if (!snowball) return;

    snowball.x += SNOWBALL_SPEED * snowball.dir;
    snowball.travelled += SNOWBALL_SPEED;
    placeSnowball();

    const box = { x: snowball.x, y: snowball.y, width: 20, height: 20 };

    // hit an enemy: it disappears!
    for (let i = 0; i < obstacles.length; i++) {
        const o = obstacles[i];
        if (collision(box, getElementBox(o.el))) {
            const ex = o.x + 19, ey = o.el.offsetTop + 21;
            const wasFire = o.el.textContent === "🔥";

            o.el.remove();
            obstacles.splice(i, 1);
            removeSnowball();

            score += ENEMY_BONUS;
            scoreDisplay.textContent = score;
            burst(ex, ey, wasFire ? "💧" : "❄️", 7);
            popText(ex, ey - 20, "+" + ENEMY_BONUS);
            sounds.pop();
            message.textContent = wasFire
                ? "💧 Splash! The snowball put out the fire!"
                : "❄️ POW! Enemy destroyed! +" + ENEMY_BONUS;
            return;
        }
    }

    // hit a bomb: defused!
    for (let i = 0; i < bombs.length; i++) {
        const bomb = bombs[i];
        if (bomb.state !== "boom" && collision(box, bombBox(bomb))) {
            bomb.el.remove();
            bombs.splice(i, 1);
            removeSnowball();

            score += 10;
            scoreDisplay.textContent = score;
            burst(bomb.x + 15, bomb.y + 15, "💨", 6);
            popText(bomb.x + 15, bomb.y - 15, "+10");
            sounds.pop();
            message.textContent = "💨 Bomb defused! +10";
            return;
        }
    }

    // a closed wall stops the snowball
    if (walls.some(w => !w.open && collision(box, w.box))) {
        burst(snowball.x + 10, snowball.y + 10, "❄️", 4);
        removeSnowball();
        return;
    }

    if (snowball.x < -30 || snowball.x > WORLD_WIDTH + 10 || snowball.travelled > 520) {
        removeSnowball();
    }
}

function updateFireButton() {
    if (!fireButton) return;
    fireButton.textContent = "❄️ x" + ammo;
    fireButton.disabled = ammo <= 0;
}

// ================================
// 8d. EFFECTS (particles, +points, shake)
// ================================

function burst(cx, cy, emoji, count) {
    for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.6;
        const dist = 25 + Math.random() * 25;
        const p = createElement("span", "particle", cx - 8, cy - 8, null, emoji);
        p.style.setProperty("--dx", Math.cos(angle) * dist + "px");
        p.style.setProperty("--dy", Math.sin(angle) * dist + "px");
        p.addEventListener("animationend", () => p.remove());
    }
}

function popText(cx, cy, text) {
    const p = createElement("span", "pop-text", cx - 20, cy, null, text);
    p.addEventListener("animationend", () => p.remove());
}

function shake() {
    game.classList.remove("shake");
    void game.offsetWidth; // restart the animation
    game.classList.add("shake");
}

// ================================
// 8b. FREEZE
// ================================

function freeze() {
    if (finished || freezeUsed) return;

    freezeUsed = true;
    freezeLeft = FREEZE_FRAMES;
    game.classList.add("frozen");
    sounds.freeze();
    message.textContent = "🧊 STOP! Everything is frozen for 4 seconds!";
    updateFreezeButton();
}

function updateFreezeButton() {
    if (!freezeButton) return;

    if (freezeLeft > 0) {
        freezeButton.textContent = "🧊 " + Math.ceil(freezeLeft / 60) + "s";
    } else {
        freezeButton.textContent = freezeUsed ? "🧊 Used" : "🧊 STOP";
    }
    freezeButton.disabled = freezeUsed && freezeLeft === 0;
    if (freezeBar) freezeBar.value = freezeUsed ? freezeLeft : FREEZE_FRAMES;
}

// ================================
// 9. KEYBOARD CONTROLS
// ================================

document.addEventListener("keydown", function (e) {
    if (["ArrowRight", "ArrowLeft", "ArrowUp", "Space"].includes(e.code)) {
        e.preventDefault();
    }

    if (e.code === "ArrowRight" || e.code === "KeyD") {
        keys.right = true;
    }

    if (e.code === "ArrowLeft" || e.code === "KeyA") {
        keys.left = true;
    }

    if ((e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") && !e.repeat) {
        jump();
    }

    if ((e.code === "KeyX" || e.code === "KeyK") && !e.repeat) {
        fire();
    }

    if (e.code === "KeyF" && !e.repeat) {
        freeze();
    }
});

document.addEventListener("keyup", function (e) {
    // Stop Space from "clicking" a focused button
    if (e.code === "Space") {
        e.preventDefault();
    }

    if (e.code === "ArrowRight" || e.code === "KeyD") {
        keys.right = false;
    }

    if (e.code === "ArrowLeft" || e.code === "KeyA") {
        keys.left = false;
    }
});

window.addEventListener("blur", function () {
    keys.left = false;
    keys.right = false;
});

// ================================
// 10. BUTTON CONTROLS
// ================================

function holdButton(button, direction) {
    button.addEventListener("pointerdown", function (e) {
        e.preventDefault();
        keys[direction] = true;
    });

    button.addEventListener("pointerup", function () {
        keys[direction] = false;
    });

    button.addEventListener("pointerleave", function () {
        keys[direction] = false;
    });

    button.addEventListener("pointercancel", function () {
        keys[direction] = false;
    });
}

holdButton(leftButton, "left");
holdButton(rightButton, "right");

jumpButton.addEventListener("pointerdown", function (e) {
    e.preventDefault();
    jump();
});

if (fireButton) {
    fireButton.addEventListener("pointerdown", function (e) {
        e.preventDefault();
        fire();
    });
}

if (freezeButton) {
    freezeButton.addEventListener("pointerdown", function (e) {
        e.preventDefault();
        freeze();
    });
}

// ================================
// 11. COLLECT COINS
// ================================

function collectCoins(playerBox) {
    coins = coins.filter(coin => {
        const coinBox = getElementBox(coin);

        if (collision(playerBox, coinBox)) {
            coin.remove();
            burst(coinBox.x + 15, coinBox.y + 15, "✨", 6);
            popText(coinBox.x + 15, coinBox.y - 10, "+10");

            collected++;
            score += 10;
            sounds.coin();

            scoreDisplay.textContent = score;
            coinsDisplay.textContent = collected;

            message.textContent =
                "⭐ Great! " + collected + " / 4 coins collected!";

            return false;
        }

        return true;
    });
}

// ================================
// 12. CHECK OBSTACLES
// ================================

function checkObstacles(playerBox) {
    for (const obstacle of obstacles) {
        if (collision(playerBox, getElementBox(obstacle.el))) {
            return hurt("💥 Oh no! Press Retry!");
        }
    }

    return false;
}

// ================================
// 13. CELEBRATION
// ================================

function celebrate() {
    game.classList.add("celebrate");

    const colors = [
        "red", "blue", "yellow", "green",
        "purple", "orange", "pink", "cyan"
    ];

    for (let i = 0; i < 80; i++) {
        const piece = document.createElement("span");

        piece.className = "confetti";
        piece.style.left = Math.random() * 100 + "%";
        piece.style.backgroundColor =
            colors[Math.floor(Math.random() * colors.length)];
        piece.style.animationDelay = Math.random() * 1.5 + "s";

        game.appendChild(piece);
    }
}

// ================================
// 14. WIN LEVEL
// ================================

function winLevel() {
    if (finished) return;

    finished = true;

    keys.left = false;
    keys.right = false;

    score += 50;
    scoreDisplay.textContent = score;

    celebrate();
    sounds.win();

    if (level < 5) {
        message.textContent = "🎉 LEVEL " + level + " COMPLETED!";
        nextButton.hidden = false;
    } else {
        gameComplete = true;
        message.textContent = "🏆 YOU COMPLETED ALL 5 LEVELS! 🐧🎉";
    }
}

// ================================
// 15. GAME UPDATE
// ================================

function checkRings(playerBox) {
    for (const r of rings) {
        if (collision(playerBox, r.box)) {
            return hurt("🔥 Pingu touched the fire ring! Press Retry!");
        }
    }

    return false;
}

function checkSkyRings() {
    // smaller box for the rings, so only a real touch of the fire burns
    const box = { x: x + pw * 0.23, y: y + ph * 0.21, width: pw * 0.55, height: ph * 0.58 };

    for (const r of skyRings) {
        if (collision(box, r.top) || collision(box, r.bottom)) {
            if (hurt("🔥 Pingu hit the flames! Jump through the middle! Press Retry!")) return true;
            continue;
        }

        // Pingu's middle crossed the ring's middle, inside the opening
        const middle = box.x + box.width / 2;
        if (!r.passed && Math.abs(middle - r.cx) <= 4 &&
            box.y >= r.openTop && box.y + box.height <= r.openBottom) {
            r.passed = true;
            r.el.classList.add("passed");
            score += SKY_RING_BONUS;
            scoreDisplay.textContent = score;
            sounds.ring();
            message.textContent = "🔥🐧 WOW! Through the fire ring! +" + SKY_RING_BONUS;
        }
    }

    return false;
}

// ---------- SLIDER PLATFORMS ----------
// A moving platform is an <input type="range">: its thumb IS the platform.
// It moves by itself, and the player can grab and drag it.
const SLIDER_STEPS = 1000;

function createSliderPlatform(p) {
    const min = p[0] - p[3];
    const max = p[0] + p[3];

    const el = createElement("input", "platform slider", min, p[1], max - min + p[2]);
    el.type = "range";
    el.min = 0;
    el.max = SLIDER_STEPS;
    el.step = 1;
    el.style.setProperty("--thumb", p[2] + "px");
    el.setAttribute("aria-label", "moving platform");

    const plat = { el: el, x: p[0], y: p[1], w: p[2] };
    const m = {
        el: el, plat: plat, x: p[0], y: p[1], w: p[2], carry: [],
        dir: movers.length % 2 === 0 ? 1 : -1,
        min: min, max: max, held: false
    };
    el.value = (p[0] - min) / (max - min) * SLIDER_STEPS;

    el.addEventListener("pointerdown", () => { m.held = true; });
    el.addEventListener("input", () => {
        setMoverX(m, min + el.value / SLIDER_STEPS * (max - min));
    });

    movers.push(m);
    return plat;
}

function setMoverX(m, newX) {
    const dx = newX - m.x;
    m.x = newX;
    m.plat.x = newX;

    for (const coin of m.carry) {
        coin.style.left = (parseFloat(coin.style.left) + dx) + "px";
    }

    // Carry Pingu if he is standing on this platform
    if (standingOn === m.plat) {
        x = Math.max(0, Math.min(WORLD_WIDTH - pw, x + dx));
        player.style.left = x + "px";
    }
}

// let go of a slider anywhere on the page
["pointerup", "pointercancel"].forEach(name => {
    window.addEventListener(name, () => {
        for (const m of movers) {
            if (m.held) { m.held = false; m.el.blur(); }
        }
    });
});

function movePlatforms() {
    for (const m of movers) {
        if (m.held) continue; // the player is dragging it

        let nx = m.x + PLATFORM_SPEEDS[level - 1] * m.dir;
        if (nx >= m.max) { nx = m.max; m.dir = -1; }
        if (nx <= m.min) { nx = m.min; m.dir = 1; }

        setMoverX(m, nx);
        m.el.value = (nx - m.min) / (m.max - m.min) * SLIDER_STEPS;
    }
}

// ---------- CHECKBOX SWITCHES + TEXTAREA WALLS ----------
function checkSwitches(playerBox) {
    for (const s of switches) {
        if (!s.el.checked && collision(playerBox, s.box)) {
            s.el.checked = true;
            if (s.wall) {
                s.wall.open = true;
                s.wall.el.classList.add("open");
            }
            sounds.grow();
            message.textContent = "☑️ Switch ON! The wall is open!";
        }
    }
}

function hitBox(b) {
    const lang = LANGUAGES[languageIndex % LANGUAGES.length];
    languageIndex++;

    // the box jumps a little
    b.el.classList.remove("bump");
    void b.el.offsetWidth;
    b.el.classList.add("bump");
    b.el.addEventListener("animationend", () => b.el.classList.remove("bump"), { once: true });

    // the language name comes out of the box, written in a <code> tag
    const label = createElement("code", "lang-pop", b.x + BOX_SIZE / 2, b.y - 30, null, lang.name);
    label.style.background = lang.bg;
    label.style.color = lang.fg;
    label.addEventListener("animationend", () => label.remove());

    sounds.box();
    message.textContent = "💻 " + lang.name + "!";

    if (!b.hit) {
        b.hit = true;
        score += BOX_BONUS;
        scoreDisplay.textContent = score;
        popText(b.x + BOX_SIZE / 2, b.y - 50, "+" + BOX_BONUS);
    }
}

// ---------- BOMBS ----------
function spawnBomb() {
    const cfg = levels[level - 1].bombs;

    // one bomb above Pingu, the next one on a fixed spot
    let bx = bombCount % 2 === 0
        ? x + pw / 2 - BOMB_SIZE / 2
        : cfg.spots[Math.floor(bombCount / 2) % cfg.spots.length];
    bombCount++;

    bx = Math.max(10, Math.min(790, bx));

    // never drop a bomb into a closed wall
    for (const w of walls) {
        if (!w.open && bx + BOMB_SIZE > w.box.x - 10 && bx < w.box.x + w.box.width + 10) {
            bx = w.box.x - BOMB_SIZE - 14;
        }
    }

    const el = createElement("span", "bomb", bx, -40, null, "💣");
    const timer = document.createElement("time");
    timer.textContent = "3";
    el.appendChild(timer);

    bombs.push({ el: el, timer: timer, x: bx, y: -40, vy: 0, landed: false, fuse: BOMB_FUSE, state: "live" });
    sounds.bombDrop();
}

function bombBox(b) {
    return { x: b.x + 4, y: b.y + 4, width: BOMB_SIZE - 8, height: BOMB_SIZE - 8 };
}

// returns true when Pingu lost because of an explosion
function updateBombs() {
    const cfg = levels[level - 1].bombs;
    if (!cfg) return false;

    bombTimer--;
    if (bombTimer <= 0) {
        bombTimer = cfg.every;
        if (bombs.filter(b => b.state !== "boom").length < MAX_BOMBS) spawnBomb();
    }

    for (const b of bombs.slice()) {
        if (b.state === "boom") {
            b.life--;
            if (b.life <= 0) {
                b.el.remove();
                bombs.splice(bombs.indexOf(b), 1);
            }
            continue;
        }

        // fall and land on platforms, boxes or the ground
        const prevBottom = b.y + BOMB_SIZE;
        b.vy = Math.min(b.vy + 0.35, 9);
        b.y += b.vy;

        for (const p of platforms) {
            if (b.x + BOMB_SIZE > p.x + 4 && b.x < p.x + p.w - 4 &&
                prevBottom <= p.y + 1 && b.y + BOMB_SIZE >= p.y) {
                if (!b.landed) burst(b.x + 15, p.y - 2, "💨", 2);
                b.y = p.y - BOMB_SIZE;
                b.vy = 0;
                b.landed = true;
            }
        }

        b.el.style.left = b.x + "px";
        b.el.style.top = b.y + "px";

        if (b.y > WORLD_HEIGHT) {
            b.el.remove();
            bombs.splice(bombs.indexOf(b), 1);
            continue;
        }

        // countdown 3, 2, 1 ... BOOM
        if (b.landed) {
            b.fuse--;
            b.timer.textContent = Math.ceil(b.fuse / 30);
            if (b.fuse < 45) b.el.classList.add("blink");
            if (b.fuse % 15 === 0) sounds.tick();
            if (b.fuse <= 0 && explode(b)) return true;
        }
    }

    return false;
}

// returns true when the blast got Pingu
function explode(b) {
    const cx = b.x + BOMB_SIZE / 2;
    const cy = b.y + BOMB_SIZE / 2;

    b.state = "boom";
    b.life = 36;
    b.el.classList.remove("blink");
    b.el.classList.add("boom");
    b.el.textContent = "💥";

    sounds.boom();
    shake();
    burst(cx, cy, "🔥", 8);

    const blast = { x: cx - 55, y: cy - 50, width: 110, height: 90 };

    // the blast also destroys enemies
    obstacles = obstacles.filter(o => {
        if (collision(blast, getElementBox(o.el))) {
            burst(o.x + 19, o.el.offsetTop + 21, "💨", 4);
            o.el.remove();
            return false;
        }
        return true;
    });

    if (collision(getPlayerBox(), blast)) {
        return hurt("💣 BOOM! Pingu got blown up! Press Retry!");
    }
    return false;
}

// touching a bomb makes it explode right away
function checkBombs(playerBox) {
    for (const b of bombs) {
        if (b.state !== "boom" && collision(playerBox, bombBox(b))) {
            if (explode(b)) return true;
        }
    }
    return false;
}

function blockedByWall() {
    const box = getPlayerBox();
    return walls.some(w => !w.open && collision(box, w.box));
}

// <button> platforms look pressed while Pingu stands on them
function pressButtons() {
    const now = standingOn && standingOn.el.tagName === "BUTTON" ? standingOn.el : null;
    if (now === pressedButton) return;

    if (pressedButton) pressedButton.classList.remove("pressed");
    if (now) {
        now.classList.add("pressed");
        tone(1400, 0.03, "square", 0.03);
    }
    pressedButton = now;
}

function rotateSpinners(step) {
    for (const s of spinners) {
        s.angle += step;

        for (const b of s.balls) {
            b.x = s.cx + Math.cos(s.angle) * b.dist;
            b.y = s.cy + Math.sin(s.angle) * b.dist;
            b.el.style.left = (b.x - 13) + "px";
            b.el.style.top = (b.y - 13) + "px";
        }
    }
}

function checkSpinners(playerBox) {
    for (const s of spinners) {
        for (const b of s.balls) {
            const ballBox = { x: b.x - 9, y: b.y - 9, width: 18, height: 18 };

            if (collision(playerBox, ballBox)) {
                return hurt("🔥 Pingu got burned! Press Retry!");
            }
        }
    }

    return false;
}

function moveObstacles() {
    for (const o of obstacles) {
        o.x += o.speed * o.dir;

        if (o.x >= o.max) { o.x = o.max; o.dir = -1; }
        if (o.x <= o.min) { o.x = o.min; o.dir = 1; }

        o.el.style.left = o.x + "px";
    }
}

function update() {
    if (finished) return;

    if (freezeLeft > 0) {
        // frozen: obstacles, platforms and fireballs stay where they are
        freezeLeft--;
        if (freezeBar) freezeBar.value = freezeLeft;
        if (freezeLeft % 60 === 0) updateFreezeButton();

        if (freezeLeft === 0) {
            game.classList.remove("frozen");
            message.textContent = "▶️ Everything is moving again!";
        }
    } else {
        moveObstacles();
        movePlatforms();
        rotateSpinners(SPINNER_SPEED);
        if (updateBombs()) return;
    }

    if (invincible > 0) {
        invincible--;
        if (invincible === 0) player.classList.remove("blink");
    }

    // Horizontal movement (walls push Pingu back)
    const oldX = x;
    if (keys.right) x += SPEED;
    if (keys.left) x -= SPEED;

    // Pingu looks where he walks
    const newFacing = keys.right && !keys.left ? 1 : keys.left && !keys.right ? -1 : facing;
    if (newFacing !== facing) {
        facing = newFacing;
        player.style.transform = facing < 0 ? "scaleX(-1)" : "";
    }

    x = Math.max(0, Math.min(WORLD_WIDTH - pw, x));
    if (blockedByWall()) x = oldX;

    const previousBottom = y + ph;
    const wasOnGround = onGround;
    const fallSpeed = velocityY;

    // Gravity
    const previousTop = y;
    velocityY += GRAVITY;
    y += velocityY;

    // Head bump: jumping into a code box from below
    if (velocityY < 0) {
        for (const b of boxes) {
            const boxBottom = b.y + BOX_SIZE;
            if (x + pw > b.x + 6 && x < b.x + BOX_SIZE - 6 &&
                previousTop >= boxBottom - 1 && y < boxBottom) {
                y = boxBottom;
                velocityY = 0;
                hitBox(b);
                break;
            }
        }
    }

    onGround = false;
    standingOn = null;

    // Platform landing
    for (const platform of platforms) {
        const px = platform.x;
        const py = platform.y;
        const platformWidth = platform.w;

        const horizontalOverlap =
            x + pw > px + 5 &&
            x < px + platformWidth - 5;

        const landing =
            velocityY >= 0 &&
            previousBottom <= py + 5 &&
            y + ph >= py;

        if (horizontalOverlap && landing) {
            y = py - ph;
            velocityY = 0;
            onGround = true;
            standingOn = platform;
        }
    }

    if (onGround) {
        canDoubleJump = true;
        // dust when Pingu lands hard
        if (!wasOnGround && fallSpeed > 9) burst(x + pw / 2, y + ph - 4, "💨", 3);
    }

    moveSnowball();

    player.style.left = x + "px";
    player.style.top = y + "px";

    const playerBox = getPlayerBox();

    pressButtons();
    collectCoins(playerBox);
    collectPowerups(playerBox);
    checkSwitches(playerBox);

    if (checkObstacles(playerBox) || checkSpinners(playerBox) ||
        checkRings(playerBox) || checkSkyRings() || checkBombs(playerBox)) return;

    // Falling
    if (y > WORLD_HEIGHT) {
        shake();
        finished = true;
        sounds.lose();
        message.textContent = "🐧 Pingu fell! Press Retry!";
        return;
    }

    // Reach door after collecting all coins
    if (
        collected === 4 &&
        door &&
        collision(playerBox, getElementBox(door))
    ) {
        winLevel();
    }
}

// ================================
// 16. GAME LOOP (fixed timestep)
// ================================

let lastTime = 0;
let accumulator = 0;

function gameLoop(time) {
    if (!lastTime) lastTime = time;

    // Cap delta so the game doesn't "jump" after switching tabs
    accumulator += Math.min(time - lastTime, 100);
    lastTime = time;

    while (accumulator >= STEP) {
        update();
        accumulator -= STEP;
    }

    requestAnimationFrame(gameLoop);
}

// ================================
// 17. NEXT LEVEL BUTTON
// ================================

nextButton.addEventListener("click", function () {
    if (level < 5 && finished) {
        level++;
        loadLevel();
    }
    nextButton.blur();
});

// ================================
// 18. RESTART BUTTON
// ================================

restartButton.addEventListener("click", function () {
    if (gameComplete) {
        // finished the whole game: start again from level 1
        level = 1;
        score = 0;
        gameComplete = false;
    } else {
        // same level again, keep the points from the earlier levels
        score = levelStartScore;
    }

    scoreDisplay.textContent = score;

    loadLevel();
    restartButton.blur();
});

// ================================
// 19. START GAME
// ================================

if (PINGU_IMAGE) {
    const img = document.createElement("img");
    img.src = PINGU_IMAGE;
    img.alt = "Pingu";
    player.replaceChildren(img);
}

scoreDisplay.textContent = "0";

loadLevel();
requestAnimationFrame(gameLoop);

// ================================
// 20. THEME (day / night)
// ================================

const dayButton = document.getElementById("dayBtn");
const nightButton = document.getElementById("nightBtn");

function setTheme(theme) {
    document.body.classList.toggle("day", theme === "day");
    dayButton.classList.toggle("active", theme === "day");
    nightButton.classList.toggle("active", theme !== "day");

    try {
        localStorage.setItem("pinguTheme", theme);
    } catch (e) {
        // storage not available: the theme just won't be remembered
    }
}

if (dayButton && nightButton) {
    dayButton.addEventListener("click", function () {
        setTheme("day");
        dayButton.blur();
    });

    nightButton.addEventListener("click", function () {
        setTheme("night");
        nightButton.blur();
    });

    let savedTheme = "night";
    try {
        savedTheme = localStorage.getItem("pinguTheme") || "night";
    } catch (e) {}

    setTheme(savedTheme);
}

// ================================
// 21. SOUND (effects + music)
// ================================

const soundButton = document.getElementById("soundBtn");

let soundOn = true;
try {
    soundOn = localStorage.getItem("pinguSound") !== "off";
} catch (e) {}

let audioCtx = null;

function getAudio() {
    if (!audioCtx) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return null;
        audioCtx = new AudioContextClass();
    }

    if (audioCtx.state === "suspended") audioCtx.resume();

    return audioCtx;
}

function tone(freq, duration, type, volume, delay, slideTo) {
    if (!soundOn) return;

    const ctx = getAudio();
    if (!ctx) return;

    const t = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type || "square";
    osc.frequency.setValueAtTime(freq, t);

    if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, t + duration);
    }

    gain.gain.setValueAtTime(volume || 0.06, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duration);
}

const sounds = {
    jump: () => tone(300, 0.18, "square", 0.05, 0, 700),
    coin: () => {
        tone(988, 0.08, "square", 0.06, 0);
        tone(1319, 0.18, "square", 0.06, 0.08);
    },
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, "triangle", 0.1, i * 0.12)),
    lose: () => tone(400, 0.5, "sawtooth", 0.07, 0, 80),
    ring: () => [660, 880, 1175].forEach((f, i) => tone(f, 0.12, "square", 0.06, i * 0.07)),
    grow: () => [392, 523, 659, 784].forEach((f, i) => tone(f, 0.1, "square", 0.06, i * 0.06)),
    shrink: () => [784, 659, 523, 392].forEach((f, i) => tone(f, 0.1, "square", 0.06, i * 0.06)),
    doubleJump: () => tone(500, 0.16, "square", 0.05, 0, 1100),
    bombDrop: () => tone(1400, 0.5, "sine", 0.03, 0, 400),
    tick: () => tone(1800, 0.03, "square", 0.03),
    boom: () => { tone(110, 0.6, "sawtooth", 0.12, 0, 35); tone(70, 0.7, "square", 0.08, 0.02, 30); },
    box: () => { tone(523, 0.07, "square", 0.06, 0); tone(784, 0.07, "square", 0.06, 0.06); tone(1047, 0.12, "square", 0.06, 0.12); },
    throw: () => tone(900, 0.12, "triangle", 0.06, 0, 300),
    pop: () => { tone(200, 0.15, "sawtooth", 0.06, 0, 60); tone(1200, 0.1, "square", 0.04, 0.05); },
    freeze: () => [1568, 1319, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.09, "triangle", 0.07, i * 0.05))
};

// Soft background music (simple repeating melody)
const melody = [262, 330, 392, 330, 294, 349, 440, 349, 262, 330, 392, 523, 392, 330, 294, 196];
let noteIndex = 0;
let musicTimer = null;

function startMusic() {
    if (musicTimer) return;

    musicTimer = setInterval(function () {
        if (!soundOn || document.hidden) return;

        tone(melody[noteIndex % melody.length], 0.35, "triangle", 0.03);
        noteIndex++;
    }, 350);
}

// Browsers only allow sound after the first click / key press
function unlockAudio() {
    getAudio();
    startMusic();
}

["pointerdown", "keydown"].forEach(function (eventName) {
    document.addEventListener(eventName, unlockAudio, { once: true });
});

function updateSoundButton() {
    soundButton.textContent = soundOn ? "🔊 Sound: ON" : "🔇 Sound: OFF";
    soundButton.classList.toggle("active", soundOn);
}

if (soundButton) {
    soundButton.addEventListener("click", function () {
        soundOn = !soundOn;

        try {
            localStorage.setItem("pinguSound", soundOn ? "on" : "off");
        } catch (e) {}

        updateSoundButton();

        if (soundOn) {
            unlockAudio();
            sounds.coin();
        }

        soundButton.blur();
    });

    updateSoundButton();
}

// ================================
// 22. COMPUTER SCIENCE BACKGROUND (floating code)
// ================================

(function () {
    const tokens = [
        "<div>", "</>", "<button>", "<input>", "{ }", "01", "1010", "0110",
        "</html>", "if ()", "=>", "&&", "#id", ".class", "CSS", "JS",
        "<hr>", "for (;;)", "true", "null", "[ ]", "<a>", "while", "🐧"
    ];
    const layer = document.createElement("div");
    layer.id = "techBg";
    layer.setAttribute("aria-hidden", "true");

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    for (let i = 0; i < 26; i++) {
        const s = document.createElement("span");
        const duration = 18 + Math.random() * 22;

        s.textContent = tokens[i % tokens.length];
        s.style.left = Math.random() * 96 + "%";
        s.style.fontSize = (12 + Math.random() * 14) + "px";
        s.style.opacity = (0.12 + Math.random() * 0.25).toFixed(2);

        if (reduce) {
            s.style.top = Math.random() * 95 + "%";
        } else {
            s.style.animationDuration = duration + "s";
            s.style.animationDelay = (-Math.random() * duration) + "s";
        }
        layer.appendChild(s);
    }

    document.body.prepend(layer);
})();

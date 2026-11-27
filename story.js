// Pokemon-style story: Roosevelt Island at sunset -> apartment -> cherry blossom garden.
// Usage: Story.start({ to: "izzy", from: "Tevin", scene: 1, onEnd(answerIndex) {} })
(function () {
"use strict";

const T = 16;
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

// Edit these to change how the two characters look.
const LOOKS = {
  tevin: { o: "#1b1a2b", H: "#1e1512", S: "#9a6142", E: "#1b1a2b", T: "#2f3b59", B: "#33333d", K: "#1a1a20" },
  izzy:  { o: "#1b1a2b", H: "#2a1a14", S: "#a06844", E: "#1b1a2b", T: "#ff8fb1", B: "#6d5a9e", K: "#c95a7a" },
};

const SPRITES = {
  tevin: {
    down: [
      "................",
      ".....oooooo.....",
      "....oHHHHHHo....",
      "...oHHHHHHHHo...",
      "...oHHHHHHHHo...",
      "...oHSSSSSSHo...",
      "...oSESSSSESo...",
      "...oSSSSSSSSo...",
      "....oSSSSSSo....",
      "...oTTTTTTTTo...",
      "..oSTTTTTTTTSo..",
      "..oSTTTTTTTTSo..",
      "...oBBBBBBBBo...",
      "...oBBBooBBBo...",
      "...oBBBooBBBo...",
      "...oKKo..oKKo...",
    ],
    up: [
      "................",
      ".....oooooo.....",
      "....oHHHHHHo....",
      "...oHHHHHHHHo...",
      "...oHHHHHHHHo...",
      "...oHHHHHHHHo...",
      "...oHHHHHHHHo...",
      "...oHHHHHHHHo...",
      "....oHHHHHHo....",
      "...oTTTTTTTTo...",
      "..oSTTTTTTTTSo..",
      "..oSTTTTTTTTSo..",
      "...oBBBBBBBBo...",
      "...oBBBooBBBo...",
      "...oBBBooBBBo...",
      "...oKKo..oKKo...",
    ],
    left: [
      "................",
      ".....oooooo.....",
      "....oHHHHHHo....",
      "...oHHHHHHHHo...",
      "...oHHHHHHHHo...",
      "...oSSSSHHHHo...",
      "...oSESSSHHHo...",
      "...oSSSSSSHHo...",
      "....oSSSSSSo....",
      "....oTTTTTTo....",
      "....oTTSTTTo....",
      "....oTTSTTTo....",
      "....oBBBBBBo....",
      "....oBBBBBBo....",
      "....oBBooBBo....",
      "....oKKooKKo....",
    ],
    downLegs: ["...oBBBooBBBo...", "...oKKKo.oBBo...", "....ooo..oKKo..."],
    sideLegs: ["...oBBBooBBBo...", "..oBBo....oBBo..", "..oKKo....oKKo.."],
  },
  izzy: {
    down: [
      "................",
      ".....oooooo.....",
      "....oHHHHHHo....",
      "...oHHHHHHHHo...",
      "...oHHHHHHHHo...",
      "...oHSSSSSSHo...",
      "...oHESSSSEHo...",
      "...oHSSSSSSHo...",
      "..oHHoSSSSoHHo..",
      "..oHTTTTTTTTHo..",
      "..oHSTTTTTTSHo..",
      "...oSTTTTTTSo...",
      "..oBBBBBBBBBBo..",
      "....oSSooSSo....",
      "....oSSooSSo....",
      "....oKKooKKo....",
    ],
    up: [
      "................",
      ".....oooooo.....",
      "....oHHHHHHo....",
      "...oHHHHHHHHo...",
      "...oHHHHHHHHo...",
      "...oHHHHHHHHo...",
      "...oHHHHHHHHo...",
      "...oHHHHHHHHo...",
      "..oHHHHHHHHHHo..",
      "..oHHHHHHHHHHo..",
      "..oHHHTTTTHHHo..",
      "...oSTTTTTTSo...",
      "..oBBBBBBBBBBo..",
      "....oSSooSSo....",
      "....oSSooSSo....",
      "....oKKooKKo....",
    ],
    left: [
      "................",
      ".....oooooo.....",
      "....oHHHHHHo....",
      "...oHHHHHHHHo...",
      "...oHHHHHHHHo...",
      "...oSSSSHHHHo...",
      "...oSESSSHHHo...",
      "...oSSSSSSHHo...",
      "....oSSSSoHHo...",
      "....oTTTTTHHo...",
      "....oTTSTTHHo...",
      "....oTTSTTTo....",
      "...oBBBBBBBBo...",
      "....oSSooSSo....",
      "....oSSooSSo....",
      "....oKKooKKo....",
    ],
    downLegs: ["....oSSooSSo....", "....oKKooSSo....", ".....oo..oKKo..."],
    sideLegs: ["...oSSo..oSSo...", "...oSSo..oSSo...", "...oKKo..oKKo..."],
  },
};

function hash(a, b) {
  let n = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const smooth = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);

function spriteCanvas(rows, pal, mirror) {
  const c = document.createElement("canvas");
  c.width = 16; c.height = 16;
  const g = c.getContext("2d");
  rows.forEach((row, y) => {
    for (let x = 0; x < 16; x++) {
      const ch = row[mirror ? 15 - x : x];
      if (ch === ".") continue;
      g.fillStyle = pal[ch];
      g.fillRect(x, y, 1, 1);
    }
  });
  return c;
}

function buildFrames(def, pal) {
  const mk = (rows, m = false) => spriteCanvas(rows, pal, m);
  const legs = (base, l) => base.slice(0, 13).concat(l);
  const downWalk = legs(def.down, def.downLegs);
  const upWalk = legs(def.up, def.downLegs);
  const sideWalk = legs(def.left, def.sideLegs);
  return {
    down: [mk(def.down), mk(downWalk), mk(downWalk, true)],
    up: [mk(def.up), mk(upWalk), mk(upWalk, true)],
    left: [mk(def.left), mk(sideWalk), mk(sideWalk)],
    right: [mk(def.left, true), mk(sideWalk, true), mk(sideWalk, true)],
  };
}

// ------------------------------------------------------------------ state

let opts, root, canvas, c2, W, H, scale, padH = 0;
let scene = null, ents = [], player = null, control = false, held = null;
let cam = { x: 0, y: 0 }, camFollow = null;
let time = 0, last = 0, running = false;
let waiters = [], tweens = [], hearts = [], petals = [];
let onAdvance = null, chooser = null;
let FRAMES, GLOW;
let els = {};
let marker = null, fw = null;

const TOUCH = /[?&]touch=1/.test(location.search) ||
  matchMedia("(pointer: coarse)").matches ||
  (navigator.maxTouchPoints > 0 && matchMedia("(hover: none)").matches);
const MOVE_HINT = TOUCH ? "(Use the arrow buttons to walk. Tap A to talk.)" : "(Use the arrow keys to walk. Space to talk.)";
const FW_COLORS = ["#ff87af", "#ffd36b", "#ffffff", "#ff4f8b", "#9fd8ff", "#c7a0ff", "#ffb37a"];

function R(c, x, y, w, h) { c2.fillStyle = c; c2.fillRect(x, y, w, h); }
function disc(cx, cy, r, c) {
  c2.fillStyle = c;
  for (let dy = -r; dy <= r; dy++) {
    const w = Math.round(Math.sqrt(r * r - dy * dy));
    c2.fillRect(cx - w, cy + dy, w * 2, 1);
  }
}
function shadow(cx, cy, rx, ry, a = 0.22) {
  c2.fillStyle = `rgba(0,0,0,${a})`;
  for (let dy = -ry; dy <= ry; dy++) {
    const w = Math.round(rx * Math.sqrt(1 - (dy / (ry + 0.5)) ** 2));
    c2.fillRect(cx - w, cy + dy, w * 2, 1);
  }
}

// ------------------------------------------------------------------ tiles

const SOLID = new Set(["#", "W", "L", "F", "C", "x", "w", "."]);

function drawTile(ch, tx, ty, x, y) {
  const pal = scene.pal;
  const h = hash(tx, ty);
  const at = (dx, dy) => (scene.grid[ty + dy] || [])[tx + dx];
  switch (ch) {
    case "G": case "g": {
      R(pal.grass, x, y, 16, 16);
      for (let i = 0; i < 4; i++) {
        const bx = x + Math.floor(hash(tx * 7 + i, ty) * 14), by = y + Math.floor(hash(tx, ty * 13 + i) * 13);
        R(pal.grassDark, bx, by, 1, 2); R(pal.grassDark, bx + 1, by + 1, 1, 1);
      }
      if (ch === "g") {
        const cols = ["#ff9fc0", "#ffffff", "#ffd36b", "#ff7aa8"];
        for (let i = 0; i < 2; i++) {
          const fx = x + 3 + Math.floor(hash(tx + i * 31, ty) * 9), fy = y + 3 + Math.floor(hash(tx, ty + i * 17) * 9);
          const c = cols[Math.floor(hash(tx + i, ty + 5) * cols.length)];
          R(c, fx - 1, fy, 3, 1); R(c, fx, fy - 1, 1, 3); R("#ffe68a", fx, fy, 1, 1);
        }
      }
      break;
    }
    case "p": {
      R(pal.path, x, y, 16, 16);
      for (let i = 0; i < 3; i++) R(pal.pathDark, x + Math.floor(hash(tx + i, ty * 3) * 14), y + Math.floor(hash(tx * 5, ty + i) * 14), 2, 1);
      if (at(-1, 0) !== "p") R(pal.pathDark, x, y, 1, 16);
      if (at(1, 0) !== "p") R(pal.pathDark, x + 15, y, 1, 16);
      break;
    }
    case "P": {
      R("#aaa3a9", x, y, 16, 16);
      R("#958e97", x, y + 7, 16, 1); R("#958e97", x, y + 15, 16, 1);
      R("#958e97", x + (ty % 2 ? 4 : 12), y, 1, 7); R("#958e97", x + (ty % 2 ? 12 : 4), y + 8, 1, 7);
      break;
    }
    case "W": case "L": {
      R(pal.water, x, y, 16, 16);
      const s1 = (time * 6 + h * 16) % 16;
      R(pal.waterLight, x + Math.floor(s1), y + 4 + Math.floor(h * 6), 3, 1);
      R(pal.waterLight, x + Math.floor((s1 + 8) % 16), y + 11, 2, 1);
      const up = at(0, -1);
      if (up && !"WLF".includes(up) && up !== "C") R(pal.waterEdge, x, y, 16, 2);
      if (ch === "L") {
        R("#4f9a43", x + 4, y + 5, 8, 6); R("#4f9a43", x + 5, y + 4, 6, 8); R(pal.water, x + 8, y + 4, 2, 3);
        R("#6cc35a", x + 5, y + 6, 3, 2);
        if (h < 0.5) { R("#ffb3cf", x + 9, y + 7, 2, 2); R("#ffffff", x + 9, y + 7, 1, 1); }
      }
      break;
    }
    case "F": {
      R("#aaa3a9", x, y, 16, 16);
      R("#958e97", x, y + 15, 16, 1);
      R("#262a36", x, y + 3, 16, 2); R("#262a36", x, y + 9, 16, 1);
      R("#262a36", x + 2, y + 3, 2, 11); R("#262a36", x + 10, y + 3, 2, 11);
      R("rgba(0,0,0,0.18)", x, y + 13, 16, 2);
      break;
    }
    case "d": {
      R("#b07a45", x, y, 16, 16);
      for (let k = 3; k < 16; k += 4) R("#8a5a2c", x, y + k, 16, 1);
      R("#6e4522", x + 2, y + 1, 1, 1); R("#6e4522", x + 13, y + 9, 1, 1);
      break;
    }
    case "o": {
      R("#d6a676", x, y, 16, 16);
      R("#c4935f", x, y + 7, 16, 1); R("#c4935f", x, y + 15, 16, 1);
      R("#c4935f", x + (ty % 2 ? 4 : 12), y, 1, 7); R("#c4935f", x + (ty % 2 ? 10 : 2), y + 8, 1, 7);
      break;
    }
    case "r": {
      R("#f6bfd0", x, y, 16, 16);
      const edge = "#e58aa6";
      if (at(0, -1) !== "r") R(edge, x, y, 16, 2);
      if (at(0, 1) !== "r") R(edge, x, y + 14, 16, 2);
      if (at(-1, 0) !== "r") R(edge, x, y, 2, 16);
      if (at(1, 0) !== "r") R(edge, x + 14, y, 2, 16);
      R("#fbd6e1", x + 6, y + 6, 4, 4);
      break;
    }
    case "x": {
      R("#efe3ea", x, y, 16, 16);
      R("#d9c8d3", x, y + 13, 16, 3);
      break;
    }
    case "D": {
      R("#d6a676", x, y, 16, 16);
      R("#5a3d33", x, y + 10, 16, 6);
      R("#e58aa6", x + 2, y + 3, 12, 6); R("#f6bfd0", x + 4, y + 5, 8, 2);
      break;
    }
    case "#": {
      R("#2f6b3a", x, y, 16, 16);
      disc(x + 4, y + 5, 4, "#3f8a4a"); disc(x + 12, y + 9, 4, "#3f8a4a"); R("#58a85f", x + 3, y + 3, 2, 1);
      break;
    }
    default:
      R("#000", x, y, 16, 16);
  }
}

// ------------------------------------------------------------------ objects

function pinkTree(x, y, pink = true) {
  const [dark, mid, light] = pink ? ["#d77a95", "#f4a3ba", "#ffd3df"] : ["#2f7a3c", "#4ea14f", "#86cf6a"];
  shadow(x + 16, y + 29, 13, 3);
  R("#6e4632", x + 13, y + 16, 6, 14); R("#8a5a40", x + 14, y + 16, 2, 14);
  disc(x + 16, y + 6, 14, dark); disc(x + 8, y + 10, 8, dark); disc(x + 24, y + 10, 8, dark);
  disc(x + 16, y + 4, 12, mid); disc(x + 10, y + 8, 6, mid); disc(x + 22, y + 8, 6, mid);
  disc(x + 12, y - 1, 4, light); disc(x + 21, y + 2, 3, light);
  for (let i = 0; i < 10; i++) R(dark, x + 5 + Math.floor(hash(x + i, y) * 22), y - 4 + Math.floor(hash(x, y + i) * 18), 1, 1);
}

function rose(x, y, c) { R(c, x, y, 3, 3); R("rgba(0,0,0,0.25)", x + 1, y + 1, 1, 1); }

function addObj(o) {
  o.solidTiles = [];
  if (o.solid !== false) {
    for (let dy = 0; dy < o.h; dy++) for (let dx = 0; dx < o.w; dx++) o.solidTiles.push([o.tx + dx, o.ty + dy]);
  }
  if (Array.isArray(o.only)) o.solidTiles = o.only;
  o.baseY = (o.ty + o.h) * T;
  scene.objects.push(o);
  return o;
}

// ------------------------------------------------------------------ scenes

function newScene(w, h, fill, pal) {
  return {
    w, h, pal, objects: [], lights: [],
    grid: Array.from({ length: h }, () => Array(w).fill(fill)),
  };
}

const PAL_DAY = { grass: "#6cc35a", grassDark: "#4e9e47", water: "#4a8fe0", waterLight: "#a8d8ff", waterEdge: "#3a74c0", path: "#ead8a6", pathDark: "#cdb57e" };
const PAL_DUSK = { grass: "#5aa857", grassDark: "#3f8743", water: "#2c3f7a", waterLight: "#f2b866", waterEdge: "#22336a", path: "#d8c49a", pathDark: "#b9a272" };

function buildRoosevelt() {
  const s = (scene = newScene(24, 17, "G", PAL_DUSK));
  const g = s.grid;
  for (let x = 0; x < s.w; x++) {
    g[0][x] = g[1][x] = "C";
    for (let y = 2; y <= 6; y++) g[y][x] = "W";
    g[7][x] = x < 19 ? "F" : "W";
    g[8][x] = g[9][x] = "P";
    for (let y = 10; y < s.h; y++) g[y][x] = hash(x, y) < 0.12 ? "g" : "G";
  }
  for (let y = 10; y < s.h; y++) g[y][11] = "p";

  addObj({ tx: 19, ty: 4, w: 4, h: 4, draw(x, y) {
    R("#3b3346", x + 1, y + 30, 62, 34);
    R("#cfc6b8", x + 2, y + 18, 60, 44);
    R("#b3342f", x + 2, y + 18, 60, 3);
    R("#5b4a5a", x, y + 8, 64, 12); R("#6d5a6a", x + 4, y + 3, 56, 6); R("#4a3a48", x + 28, y - 4, 8, 8);
    for (const wx of [8, 22, 42]) { R("#ffe39a", x + wx, y + 27, 10, 8); R("#d9b866", x + wx, y + 31, 10, 1); }
    if (s.doorOpen) { R("#ffe9b0", x + 18, y + 46, 12, 16); R("#ffd27a", x + 18, y + 58, 12, 4); }
    else { R("#3a2f36", x + 18, y + 46, 12, 16); R("#ffd98a", x + 19, y + 47, 10, 3); R("#5a4a52", x + 23, y + 48, 1, 14); }
    R("#ffffff", x + 36, y + 44, 18, 7); R("#b3342f", x + 38, y + 46, 14, 3);
  } });
  s.lights.push([19 * T + 13, 4 * T + 31, 30], [19 * T + 47, 4 * T + 31, 30], [19 * T + 24, 4 * T + 49, 24]);

  for (const lx of [3, 8, 15, 20]) {
    addObj({ tx: lx, ty: 10, w: 1, h: 1, draw(x, y) {
      shadow(x + 8, y + 14, 4, 1);
      R("#2a2e3a", x + 7, y - 12, 2, 26); R("#2a2e3a", x + 4, y - 15, 8, 3);
      R("#ffe9a6", x + 5, y - 12, 6, 3); R("#2a2e3a", x + 5, y + 12, 6, 3);
    } });
    s.lights.push([lx * T + 8, 10 * T - 10, 46]);
  }
  for (const bx of [5, 17]) {
    addObj({ tx: bx, ty: 10, w: 1, h: 1, draw(x, y) {
      shadow(x + 8, y + 14, 7, 1);
      R("#7a5235", x + 1, y + 3, 14, 4); R("#5e3e27", x + 1, y + 8, 14, 3);
      R("#3a2a1e", x + 2, y + 11, 2, 3); R("#3a2a1e", x + 12, y + 11, 2, 3);
    } });
  }
  const trees = [[1, 12, 1], [4, 14, 0], [7, 11, 1], [14, 12, 1], [17, 14, 0], [19, 11, 1], [21, 14, 1], [0, 15, 0], [8, 15, 1], [13, 15, 0]];
  for (const [tx, ty, pink] of trees) addObj({ tx, ty, w: 2, h: 2, draw: (x, y) => pinkTree(x, y, !!pink) });

  for (let x = 2; x < s.w * T; x += 12) s.lights.push([x, 49, 12]);
  s.tram = 0;
  s.tramPos = (p) => {
    const ax = -40, ay = 6, bx = 20.5 * T, by = 4 * T - 2;
    return [ax + (bx - ax) * p, ay + (by - ay) * p];
  };

  s.paintBack = () => {
    const mw = s.w * T;
    const sky = c2.createLinearGradient(0, 0, 0, 32);
    sky.addColorStop(0, "#f59a62"); sky.addColorStop(1, "#8a5a8e");
    c2.fillStyle = sky; c2.fillRect(0, 0, mw, 32);
    let x = 0, i = 0;
    while (x < mw) {
      const bw = 8 + Math.floor(hash(i, 1) * 14), bh = 10 + Math.floor(hash(i, 2) * 20);
      R(["#2d2a45", "#35304f", "#3d3352", "#2a3550"][i % 4], x, 32 - bh, bw, bh);
      for (let wy = 32 - bh + 2; wy < 30; wy += 3) {
        for (let wx = x + 1; wx < x + bw - 1; wx += 3) {
          const hh = hash(wx * 3 + i, wy);
          if (hh < 0.4) R(hh < 0.05 && Math.sin(time * 3 + wx) > 0 ? "#fff4c2" : "#ffcf73", wx, wy, 1, 1);
        }
      }
      x += bw + (hash(i, 3) < 0.3 ? 1 : 0); i++;
    }
    R("#1d1a2b", 0, 30, mw, 2);

    for (let lx = 4; lx < mw; lx += 12) {
      for (let k = 0; k < 4; k++) {
        const yy = 72 + k * 9 + Math.floor((Math.sin(time * 2 + lx * 0.3 + k) + 1) * 1.5);
        R(`rgba(255,${200 - k * 20},${110 - k * 20},${0.6 - k * 0.13})`, lx - 1 + (k % 2), yy, 3 - (k > 1 ? 1 : 0), 1);
      }
    }
    for (const tx of [5 * T, 17 * T]) {
      R("#4a3c44", tx - 5, 34, 10, 52); R("#5c4b54", tx - 4, 34, 3, 52); R("#2f262c", tx - 6, 84, 12, 4);
      R("#ffd56a", tx - 1, 32, 2, 2);
    }
    R("#3a2d34", 0, 50, mw, 2); R("#3a2d34", 0, 60, mw, 6); R("#251d23", 0, 66, mw, 3);
    for (let bx = 0; bx < mw; bx += 8) {
      R("#4b3a43", bx, 50, 1, 10);
      for (let k = 0; k < 8; k++) R("#4b3a43", bx + k, 51 + ((bx / 8) % 2 ? 8 - k : k), 1, 1);
    }
    for (let lx = 2; lx < mw; lx += 6) R(Math.sin(time * 4 + lx) > 0.6 ? "#fff3c0" : "#ffd56a", lx, 49, 1, 1);
    for (let lx = 4; lx < mw; lx += 10) R("#fff1b8", lx, 63, 1, 1);
  };

  s.paintFront = () => {
    const [ax, ay] = s.tramPos(0), [bx, by] = s.tramPos(1);
    c2.strokeStyle = "#15121c"; c2.lineWidth = 1;
    c2.beginPath(); c2.moveTo(ax, ay); c2.lineTo(bx, by); c2.stroke();
    const [px, py] = s.tramPos(s.tram).map(Math.round);
    R("#222", px - 1, py, 2, 4);
    R("#8e2323", px - 10, py + 3, 20, 3); R("#d8433f", px - 10, py + 6, 20, 10);
    for (let k = 0; k < 4; k++) R("#ffe7a6", px - 8 + k * 5, py + 8, 3, 4);
    R("#7a1f1f", px - 10, py + 15, 20, 1);
  };

  s.overlay = (ox, oy) => {
    c2.fillStyle = "rgba(28,16,64,0.42)"; c2.fillRect(0, 0, W, H);
    const grad = c2.createLinearGradient(0, 0, 0, H * 0.6);
    grad.addColorStop(0, "rgba(255,120,70,0.22)"); grad.addColorStop(1, "rgba(255,120,70,0)");
    c2.fillStyle = grad; c2.fillRect(0, 0, W, H);
    c2.globalCompositeOperation = "lighter";
    for (const [lx, ly, sz] of s.lights) c2.drawImage(GLOW, lx + ox - sz / 2, ly + oy - sz / 2, sz, sz);
    const [px, py] = s.tramPos(s.tram);
    c2.drawImage(GLOW, px + ox - 14, py + oy - 4, 28, 28);
    c2.globalCompositeOperation = "source-over";
  };
  return s;
}

function buildApartment() {
  const s = (scene = newScene(14, 11, "o", PAL_DAY));
  const g = s.grid;
  for (let x = 0; x < s.w; x++) { g[0][x] = g[1][x] = g[2][x] = "w"; g[10][x] = "x"; }
  for (let y = 0; y < s.h; y++) { g[y][0] = "x"; g[y][13] = "x"; }
  g[10][6] = "D"; g[10][7] = "D";
  for (let y = 5; y <= 7; y++) for (let x = 5; x <= 9; x++) g[y][x] = "r";
  s.inBed = true;

  addObj({ tx: 1, ty: 3, w: 2, h: 3, talk: ["Still warm..."], draw(x, y) {
    shadow(x + 16, y + 47, 15, 2);
    R("#8a5a44", x, y, 32, 48); R("#a56d52", x, y, 32, 5);
    R("#fff8fb", x + 2, y + 5, 28, 41);
    R("#ffffff", x + 5, y + 7, 22, 9); R("#e9e4f2", x + 5, y + 14, 22, 2);
    if (s.inBed) c2.drawImage(FRAMES.izzy.down[0], 0, 0, 16, 10, x + 8, y + 6, 16, 10);
    R("#f39ab4", x + 2, y + 16, 28, 30); R("#ffc2d4", x + 2, y + 16, 28, 4);
    for (const [hx, hy] of [[8, 26], [20, 32], [12, 38], [22, 22]]) { R("#ff6f9a", x + hx, y + hy, 2, 2); R("#ff6f9a", x + hx + 3, y + hy, 2, 2); R("#ff6f9a", x + hx + 1, y + hy + 1, 3, 2); }
  } });
  addObj({ tx: 3, ty: 3, w: 1, h: 1, draw(x, y) {
    R("#a8774f", x + 2, y + 5, 12, 10); R("#c08d5d", x + 2, y + 5, 12, 2);
    R("#ffe0b0", x + 5, y - 2, 6, 5); R("#8a5a44", x + 7, y + 3, 2, 2);
  } });
  addObj({ tx: 5, ty: 3, w: 2, h: 1, talk: ["Old photos and a few favorite books."], draw(x, y) {
    R("#8a5a44", x + 1, y - 6, 30, 21);
    const books = ["#e58aa6", "#7fb3e6", "#ffd36b", "#9b7fd1", "#7fcf9a", "#ff9f80"];
    for (let i = 0; i < 9; i++) R(books[i % 6], x + 3 + i * 3, y - 4 + (i % 3), 2, 7 - (i % 3));
    for (let i = 0; i < 8; i++) R(books[(i + 3) % 6], x + 3 + i * 3, y + 5, 2, 7);
  } });
  addObj({ tx: 9, ty: 3, w: 4, h: 1, talk: ["A little coffee bar. Two mugs, side by side."], draw(x, y) {
    R("#d8d0dc", x, y + 2, 64, 13); R("#ffffff", x, y + 1, 64, 5);
    R("#bfc7d6", x + 8, y + 2, 12, 4); R("#5a5a66", x + 40, y - 6, 8, 9);
    R("#ff8fb1", x + 26, y - 1, 4, 4); R("#7fb3e6", x + 32, y - 1, 4, 4);
  } });
  addObj({ tx: 6, ty: 6, w: 2, h: 1, talk: ["A bouquet of pink roses.", "There's a little card: \"meet me outside.\""], draw(x, y) {
    shadow(x + 16, y + 14, 13, 2);
    R("#8a5a44", x + 3, y + 6, 26, 8); R("#b98560", x + 2, y + 3, 28, 6);
    R("#bfe3f2", x + 13, y - 2, 6, 7); R("#e6f6ff", x + 14, y - 1, 2, 4);
    R("#3f8f4a", x + 12, y - 6, 1, 5); R("#3f8f4a", x + 19, y - 6, 1, 5); R("#3f8f4a", x + 16, y - 8, 1, 7);
    const rc = ["#e0436b", "#ff7aa0", "#ffb3c8", "#ff5c8d"];
    [[9, -10], [13, -12], [17, -11], [21, -9], [11, -7], [15, -8], [19, -6]].forEach(([dx, dy], i) => rose(x + dx, y + dy, rc[i % 4]));
  } });
  addObj({ tx: 11, ty: 6, w: 1, h: 1, talk: ["More roses. Someone really went all out."], draw(x, y) {
    shadow(x + 8, y + 14, 6, 1);
    disc(x + 8, y + 7, 6, "#b98560"); R("#8a5a44", x + 7, y + 10, 2, 5);
    R("#bfe3f2", x + 6, y + 1, 4, 5);
    rose(x + 4, y - 3, "#ff7aa0"); rose(x + 8, y - 5, "#e0436b"); rose(x + 10, y - 2, "#ffb3c8");
  } });
  addObj({ tx: 5, ty: 8, w: 4, h: 1, talk: ["A comfy pink couch."], draw(x, y) {
    shadow(x + 32, y + 15, 30, 1);
    R("#c96d8a", x, y + 2, 64, 13); R("#e58aa6", x + 4, y + 2, 56, 8);
    R("#f6bfd0", x + 6, y + 3, 24, 5); R("#f6bfd0", x + 34, y + 3, 24, 5);
    R("#b55a78", x, y + 1, 4, 14); R("#b55a78", x + 60, y + 1, 4, 14);
  } });
  for (const [px, py] of [[1, 9], [12, 9], [12, 4]]) {
    addObj({ tx: px, ty: py, w: 1, h: 1, draw(x, y) {
      R("#c47a5a", x + 4, y + 9, 8, 6); R("#a8603f", x + 4, y + 9, 8, 1);
      disc(x + 8, y + 5, 5, "#3f8f4a"); disc(x + 6, y + 3, 3, "#58b05a"); disc(x + 11, y + 6, 2, "#58b05a");
    } });
  }

  s.paintBack = () => {
    const x0 = T, x1 = 13 * T;
    const sky = c2.createLinearGradient(0, 0, 0, 44);
    sky.addColorStop(0, "#8fc3f0"); sky.addColorStop(1, "#ffd1dc");
    c2.fillStyle = sky; c2.fillRect(x0, 0, x1 - x0, 44);
    disc(x0 + 150, 12, 6, "#fff3c8");
    let bx = x0, i = 0;
    while (bx < x1) {
      const bw = 6 + Math.floor(hash(i, 9) * 12), bh = 12 + Math.floor(hash(i, 8) * 26);
      R(i % 2 ? "#9aa7c8" : "#8798bd", bx, 44 - bh, bw, bh);
      for (let wy = 44 - bh + 2; wy < 42; wy += 3) for (let wx = bx + 1; wx < bx + bw - 1; wx += 2) if (hash(wx, wy + i) < 0.3) R("#d6e2f7", wx, wy, 1, 1);
      bx += bw; i++;
    }
    for (let fx = x0; fx <= x1; fx += 32) R("#4b3f4f", fx - 1, 0, 2, 44);
    R("#4b3f4f", x0, 0, x1 - x0, 2); R("#4b3f4f", x0, 21, x1 - x0, 1);
    R("#efe6ef", x0, 42, x1 - x0, 6); R("#d9c8d3", x0, 46, x1 - x0, 2);
    for (let lx = x0 + 3; lx < x1; lx += 6) R(Math.sin(time * 3 + lx) > 0 ? "#fff3a8" : "#ffd36b", lx, 3 + (lx % 12 === 3 ? 1 : 0), 1, 1);
  };
  s.paintFront = () => {
    c2.fillStyle = "rgba(255,240,200,0.10)";
    for (let px = 2 * T; px < 13 * T; px += 32) {
      c2.beginPath();
      c2.moveTo(px, 48); c2.lineTo(px + 22, 48); c2.lineTo(px + 52, 150); c2.lineTo(px + 30, 150);
      c2.fill();
    }
  };
  s.tileTalk = { w: ["The whole city is waking up...", "It looks brand new from up here."] };
  return s;
}

function buildGarden() {
  const s = (scene = newScene(22, 20, "G", PAL_DAY));
  const g = s.grid;
  for (let y = 0; y < s.h; y++) {
    for (let x = 0; x < s.w; x++) {
      if (x === 0 || y === 0 || x === s.w - 1 || y === s.h - 1) g[y][x] = "#";
      else g[y][x] = hash(x * 3, y * 7) < 0.18 ? "g" : "G";
    }
  }
  for (let y = 2; y < s.h; y++) g[y][11] = "p";
  for (let y = 6; y <= 11; y++) {
    for (let x = 13; x <= 20; x++) {
      if (((x - 16.5) / 3.9) ** 2 + ((y - 8.5) / 2.7) ** 2 < 1) g[y][x] = hash(x, y * 5) < 0.18 ? "L" : "W";
    }
  }
  g[8][12] = "d"; g[8][13] = "d"; g[8][14] = "d";

  const archTX = 10, archTY = 3;
  addObj({ tx: archTX, ty: archTY, w: 3, h: 1, only: [[10, 3], [12, 3]], draw(x, y) {
    const rc = ["#e0436b", "#ff7aa0", "#ffb3c8", "#ff5c8d"];
    for (const px of [x, x + 32]) {
      shadow(px + 8, y + 15, 6, 1);
      R("#2f7a3c", px + 5, y - 22, 6, 37); R("#3f8f4a", px + 6, y - 22, 2, 37);
      for (let k = 0; k < 8; k++) rose(px + 3 + (k % 2) * 6, y - 22 + k * 5, rc[(k + (px > x ? 1 : 0)) % 4]);
    }
    for (let i = 0; i <= 24; i++) {
      const a = (Math.PI * i) / 24;
      const cx = x + 24 - Math.cos(a) * 16, cy = y - 22 - Math.sin(a) * 12;
      R("#2f7a3c", cx - 2, cy - 2, 5, 5);
      if (i % 2 === 0) rose(cx - 1, cy - 2, rc[i % 4]);
    }
    const hx = x + 21, hy = y - 42 + Math.round(Math.sin(time * 2));
    R("#ff4f8b", hx, hy, 2, 1); R("#ff4f8b", hx + 3, hy, 2, 1); R("#ff4f8b", hx - 1, hy + 1, 7, 2);
    R("#ff4f8b", hx, hy + 3, 5, 1); R("#ff4f8b", hx + 1, hy + 4, 3, 1); R("#ff4f8b", hx + 2, hy + 5, 1, 1);
    R("#ffd0e0", hx, hy + 1, 1, 1);
  } });

  for (const [lx, ly] of [[10, 6], [12, 6], [10, 12], [12, 12], [10, 16], [12, 16]]) {
    addObj({ tx: lx, ty: ly, w: 1, h: 1, draw(x, y) {
      shadow(x + 8, y + 14, 5, 1);
      R("#8d8d97", x + 5, y + 4, 6, 10); R("#a9a9b3", x + 3, y + 2, 10, 3); R("#7a7a84", x + 4, y + 13, 8, 2);
      R("#ffe9a6", x + 6, y + 6, 4, 3);
    } });
  }

  const cand = [[1, 1], [3, 3], [6, 1], [14, 1], [17, 2], [19, 1], [1, 5], [4, 6], [7, 4], [16, 4], [19, 4],
    [1, 9], [4, 10], [7, 8], [8, 12], [1, 13], [5, 14], [8, 16], [14, 13], [17, 12], [19, 15], [14, 16], [2, 17], [16, 17], [19, 18]];
  const used = new Set(scene.objects.flatMap((o) => o.solidTiles.map(([a, b]) => a + "," + b)));
  for (const [tx, ty] of cand) {
    const tiles = [[tx, ty], [tx + 1, ty], [tx, ty + 1], [tx + 1, ty + 1]];
    const ok = tiles.every(([a, b]) => a > 0 && b > 0 && a < s.w - 1 && b < s.h - 1 && !"pWLd".includes(g[b][a]) &&
      !used.has(a + "," + b) && !(b <= 4 && a >= 9 && a <= 13));
    if (!ok) continue;
    tiles.forEach(([a, b]) => used.add(a + "," + b));
    addObj({ tx, ty, w: 2, h: 2, draw: (x, y) => pinkTree(x, y, true) });
  }

  s.petals = true;
  s.overlay = () => {
    c2.fillStyle = "rgba(255,190,215,0.08)"; c2.fillRect(0, 0, W, H);
  };
  return s;
}

// ------------------------------------------------------------------ entities

function addChar(kind, tx, ty, dir, visible) {
  const e = { kind, tx, ty, px: tx * T, py: ty * T, dir, visible, moving: false, prog: 0, steps: 0, speed: 4.2, necklace: false };
  ents.push(e);
  return e;
}

function occupied(x, y, self) {
  return ents.some((e) => e !== self && e.visible && ((e.tx === x && e.ty === y) || (e.moving && e.toX === x && e.toY === y)));
}

function passable(x, y, self) {
  if (x < 0 || y < 0 || x >= scene.w || y >= scene.h) return false;
  if (SOLID.has(scene.grid[y][x])) return false;
  if (scene.blocked.has(x + "," + y)) return false;
  return !occupied(x, y, self);
}

function step(e, d) {
  e.dir = d;
  const [dx, dy] = DIRS[d];
  const nx = e.tx + dx, ny = e.ty + dy;
  if (e.moving || !passable(nx, ny, e)) return Promise.resolve(false);
  return new Promise((res) => {
    e.moving = true; e.toX = nx; e.toY = ny; e.prog = 0; e.onDone = () => res(true);
  });
}

function findPath(e, gx, gy) {
  const key = (x, y) => y * scene.w + x;
  const prev = new Map([[key(e.tx, e.ty), null]]);
  const q = [[e.tx, e.ty]];
  while (q.length) {
    const [x, y] = q.shift();
    if (x === gx && y === gy) break;
    for (const d of Object.keys(DIRS)) {
      const nx = x + DIRS[d][0], ny = y + DIRS[d][1], k = key(nx, ny);
      if (prev.has(k) || !passable(nx, ny, e)) continue;
      prev.set(k, [x, y, d]);
      q.push([nx, ny]);
    }
  }
  if (!prev.has(key(gx, gy))) return null;
  const path = [];
  for (let k = key(gx, gy); prev.get(k); ) {
    const [px, py, d] = prev.get(k);
    path.unshift(d);
    k = key(px, py);
  }
  return path;
}

async function walkTo(e, gx, gy) {
  for (let tries = 0; tries < 80 && !(e.tx === gx && e.ty === gy); tries++) {
    const p = findPath(e, gx, gy);
    if (!p || !p.length) { await sleep(150); continue; }
    await step(e, p[0]);
  }
}

const near = (a, b) => !a.moving && Math.abs(a.tx - b.tx) <= 1 && Math.abs(a.ty - b.ty) <= 1;
const waitFor = (cond) => new Promise((res) => waiters.push({ cond, res }));
const tween = (ms, fn) => new Promise((res) => tweens.push({ t0: performance.now(), ms, fn, res }));
const center = (e) => () => ({ x: e.px + 8, y: e.py + 8 });

function drawChar(e) {
  const fr = FRAMES[e.kind][e.dir];
  const img = e.moving && e.prog < 0.5 ? fr[1 + (e.steps % 2)] : fr[0];
  const x = Math.round(e.px), y = Math.round(e.py) - 3;
  shadow(x + 8, y + 17, 5, 1, 0.28);
  c2.drawImage(img, x, y);
  if (e.necklace && e.dir !== "up") {
    const nx = e.dir === "down" ? x + 6 : e.dir === "left" ? x + 5 : x + 7;
    R("#ffd24a", nx, y + 9, 4, 1); R("#ff4f8b", nx + 1, y + 10, 2, 1);
    if (Math.sin(time * 5) > 0.7) R("#ffffff", nx + 3, y + 8, 1, 1);
  }
}

// ------------------------------------------------------------------ ui

const CSS = `
#story { position: fixed; inset: 0; z-index: 50; background: #000; touch-action: none;
  font-family: "Trebuchet MS", Verdana, sans-serif; -webkit-user-select: none; user-select: none; }
#story canvas { position: absolute; left: 0; top: 0; image-rendering: pixelated; }
#sdlg { position: absolute; left: 50%; transform: translateX(-50%); bottom: 16px; width: min(94vw, 680px);
  box-sizing: border-box; background: #fffdf8; border: 4px solid #3b3552; border-radius: 10px;
  box-shadow: inset 0 0 0 3px #ffd0e0, 0 4px 0 rgba(0,0,0,0.35); padding: 14px 18px 16px; display: none;
  color: #2b2838; font-size: clamp(15px, 4vw, 19px); line-height: 1.45; min-height: 3em; }
#story.touch #sdlg { bottom: 190px; }
#sname { position: absolute; top: -16px; left: 14px; background: #ff87af; color: #fff; font-weight: bold;
  font-size: 13px; letter-spacing: 1px; padding: 2px 10px; border-radius: 6px; border: 3px solid #3b3552; }
#sarrow { position: absolute; right: 12px; bottom: 6px; color: #e2577f; font-size: 13px; animation: sbob 0.8s infinite; }
@keyframes sbob { 50% { transform: translateY(3px); } }
#schoice { position: absolute; right: max(3vw, calc(50% - 340px)); bottom: 150px; background: #fffdf8;
  border: 4px solid #3b3552; border-radius: 10px; padding: 8px 6px; display: none; min-width: 200px; }
#story.touch #schoice { bottom: 330px; }
#schoice div { padding: 8px 12px 8px 28px; font-size: clamp(15px, 4vw, 18px); color: #2b2838; position: relative; cursor: pointer; }
#schoice div.on::before { content: "\\25B6"; position: absolute; left: 8px; color: #e2577f; }
#sitem { position: absolute; left: 50%; top: 58%; transform: translate(-50%, -50%); background: #fffdf8;
  border: 4px solid #3b3552; border-radius: 12px; padding: 18px 26px; display: none; text-align: center; color: #2b2838; }
#sitem canvas { position: static; display: block; margin: 0 auto 10px; width: 128px; height: 96px; }
#stitle { position: absolute; top: 34%; width: 100%; text-align: center; color: #fff; letter-spacing: 3px;
  font-size: clamp(16px, 4.5vw, 24px); text-shadow: 0 2px 10px #000; opacity: 0; transition: opacity 1.2s; pointer-events: none; }
#sfade { position: absolute; inset: 0; background: #000; opacity: 1; pointer-events: none; }
#spad { position: absolute; bottom: calc(22px + env(safe-area-inset-bottom, 0px)); left: 0; right: 0; height: 150px;
  display: none; pointer-events: none; opacity: 0.55; transition: opacity 0.4s; }
#story.touch #spad { display: block; }
#spad.go { opacity: 1; }
#spad.go [data-d] { animation: sglow 1.2s infinite; }
@keyframes sglow { 50% { box-shadow: 0 0 0 4px rgba(255,135,175,0.75); } }
#spad button { position: absolute; pointer-events: auto; border: 3px solid #3b3552; background: rgba(255,253,248,0.9);
  color: #3b3552; font-size: 20px; border-radius: 10px; width: 52px; height: 52px; touch-action: none;
  -webkit-tap-highlight-color: transparent; }
#spad button:active, #spad button.down-held { background: #ffd0e0; }
#spad .up { left: 74px; top: 0; } #spad .down { left: 74px; top: 98px; }
#spad .left { left: 20px; top: 49px; } #spad .right { left: 128px; top: 49px; }
#spad .a { right: 28px; top: 40px; width: 70px; height: 70px; border-radius: 50%; background: #ff87af; color: #fff; font-weight: bold; }
#skeys { position: absolute; top: 10px; right: 14px; color: rgba(255,255,255,0.55); font-size: 12px; }
#story.touch #skeys { display: none; }
`;

function buildUI() {
  const st = document.createElement("style");
  st.textContent = CSS;
  document.head.appendChild(st);
  root = document.createElement("div");
  root.id = "story";
  root.innerHTML = `
    <canvas></canvas>
    <div id="stitle"></div>
    <div id="sdlg"><div id="sname"></div><div id="stext"></div><div id="sarrow">&#9660;</div></div>
    <div id="schoice"></div>
    <div id="sitem"><canvas width="32" height="24"></canvas><div id="sitemtext"></div></div>
    <div id="spad">
      <button class="up" data-d="up">&#9650;</button><button class="down" data-d="down">&#9660;</button>
      <button class="left" data-d="left">&#9664;</button><button class="right" data-d="right">&#9654;</button>
      <button class="a">A</button>
    </div>
    <div id="skeys">arrow keys to move &middot; space to talk</div>
    <div id="sfade"></div>`;
  document.body.appendChild(root);
  if (TOUCH) root.classList.add("touch");
  els.spad = root.querySelector("#spad");
  canvas = root.querySelector("canvas");
  c2 = canvas.getContext("2d");
  for (const id of ["sdlg", "sname", "stext", "sarrow", "schoice", "sitem", "sitemtext", "stitle", "sfade"]) els[id] = root.querySelector("#" + id);

  root.querySelectorAll("#spad [data-d]").forEach((b) => {
    const d = b.dataset.d;
    b.addEventListener("pointerdown", (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); held = d; chooserMove(d); });
    const off = () => { if (held === d) held = null; };
    b.addEventListener("pointerup", off); b.addEventListener("pointercancel", off);
  });
  root.querySelector("#spad .a").addEventListener("pointerdown", (e) => { e.preventDefault(); pressA(); });
  els.sdlg.addEventListener("pointerdown", (e) => { e.preventDefault(); pressA(); });
  els.sitem.addEventListener("pointerdown", (e) => { e.preventDefault(); pressA(); });
  canvas.addEventListener("pointerdown", () => { if (onAdvance) pressA(); });

  const keyDir = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right" };
  window.addEventListener("keydown", (e) => {
    if (!running) return;
    const d = keyDir[e.key] || keyDir[e.key.toLowerCase?.()];
    if (d) { e.preventDefault(); if (!e.repeat) chooserMove(d); held = d; }
    else if (e.key === " " || e.key === "Enter" || e.key === "z" || e.key === "Z") { e.preventDefault(); if (!e.repeat) pressA(); }
  });
  window.addEventListener("keyup", (e) => {
    const d = keyDir[e.key] || keyDir[e.key.toLowerCase?.()];
    if (d && held === d) held = null;
  });
  window.addEventListener("blur", () => { held = null; });

  GLOW = document.createElement("canvas");
  GLOW.width = GLOW.height = 64;
  const gg = GLOW.getContext("2d");
  const rad = gg.createRadialGradient(32, 32, 0, 32, 32, 32);
  rad.addColorStop(0, "rgba(255,200,120,0.55)"); rad.addColorStop(1, "rgba(255,200,120,0)");
  gg.fillStyle = rad; gg.fillRect(0, 0, 64, 64);

  FRAMES = { tevin: buildFrames(SPRITES.tevin, LOOKS.tevin), izzy: buildFrames(SPRITES.izzy, LOOKS.izzy) };
  resize();
  window.addEventListener("resize", resize);
}

function resize() {
  const iw = window.innerWidth, ih = window.innerHeight;
  scale = Math.max(1, Math.min(Math.round(iw / 224), Math.floor(ih / 144)));
  W = Math.ceil(iw / scale); H = Math.ceil(ih / scale);
  canvas.width = W * scale; canvas.height = H * scale;
  canvas.style.width = W * scale + "px"; canvas.style.height = H * scale + "px";
  padH = root.classList.contains("touch") ? Math.ceil(180 / scale) : 0;
}

function pressA() {
  if (chooser) { chooser.pick(); return; }
  if (onAdvance) { onAdvance(); return; }
  if (control && player && !player.moving) interact();
}

function chooserMove(d) {
  if (!chooser) return;
  if (d === "up") chooser.move(-1);
  if (d === "down") chooser.move(1);
}

function pages(text) {
  const parts = text.match(/[.!?\u2014]*[^.!?\u2014]+[.!?\u2014]*\s*/g) || [text];
  const out = [];
  let cur = "";
  for (const p of parts) {
    if (cur && (cur + p).length > 110) { out.push(cur.trim()); cur = ""; }
    cur += p;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function sayOne(name, text) {
  return new Promise((resolve) => {
    els.sdlg.style.display = "block";
    els.sname.textContent = name || "";
    els.sname.style.display = name ? "block" : "none";
    els.stext.textContent = "";
    els.sarrow.style.visibility = "hidden";
    let i = 0, done = false;
    const finish = () => { clearInterval(timer); els.stext.textContent = text; done = true; els.sarrow.style.visibility = "visible"; };
    const timer = setInterval(() => { els.stext.textContent = text.slice(0, ++i); if (i >= text.length) finish(); }, 30);
    onAdvance = () => {
      if (!done) { finish(); return; }
      onAdvance = null;
      els.sdlg.style.display = "none";
      resolve();
    };
  });
}

async function say(name, text) {
  for (const p of pages(text)) await sayOne(name, p);
}

function choice(options) {
  return new Promise((resolve) => {
    let sel = 0;
    els.schoice.innerHTML = "";
    const items = options.map((o, i) => {
      const d = document.createElement("div");
      d.textContent = o;
      d.addEventListener("pointerdown", (e) => { e.preventDefault(); sel = i; paint(); chooser.pick(); });
      els.schoice.appendChild(d);
      return d;
    });
    const paint = () => items.forEach((d, i) => d.classList.toggle("on", i === sel));
    paint();
    els.schoice.style.display = "block";
    els.sdlg.style.display = "block";
    els.sarrow.style.visibility = "hidden";
    const readyAt = performance.now() + 900;
    chooser = {
      move(k) { sel = (sel + k + options.length) % options.length; paint(); },
      pick() {
        if (performance.now() < readyAt) return;
        chooser = null;
        els.schoice.style.display = "none";
        els.sdlg.style.display = "none";
        resolve(sel);
      },
    };
  });
}

function showItem(text) {
  const ic = els.sitem.querySelector("canvas").getContext("2d");
  ic.clearRect(0, 0, 32, 24);
  for (let x = 5; x <= 27; x++) {
    const y = Math.round(3 + 10 * (1 - ((x - 16) / 11) ** 2));
    ic.fillStyle = x % 2 ? "#ffd24a" : "#e8b02a";
    ic.fillRect(x, y, 1, 1);
  }
  const heart = [".##.##.", "#######", "#######", ".#####.", "..###..", "...#..."];
  heart.forEach((row, y) => [...row].forEach((c, x) => {
    if (c === "#") { ic.fillStyle = "#ff4f8b"; ic.fillRect(13 + x, 15 + y, 1, 1); }
  }));
  ic.fillStyle = "#ffd0e0"; ic.fillRect(14, 16, 1, 1);
  els.sitemtext.textContent = text;
  els.sitem.style.display = "block";
  const readyAt = performance.now() + 900;
  return new Promise((resolve) => {
    onAdvance = () => {
      if (performance.now() < readyAt) return;
      onAdvance = null; els.sitem.style.display = "none"; resolve();
    };
  });
}

async function title(text, ms) {
  els.stitle.textContent = text;
  els.stitle.style.opacity = 1;
  await sleep(ms);
  els.stitle.style.opacity = 0;
  await sleep(1200);
}

async function fade(color, ms) {
  els.sfade.style.transition = `opacity ${ms}ms`;
  els.sfade.style.background = color;
  els.sfade.style.opacity = 1;
  await sleep(ms);
}
async function unfade(ms) {
  els.sfade.style.transition = `opacity ${ms}ms`;
  els.sfade.style.opacity = 0;
  await sleep(ms);
}

function interact() {
  const [dx, dy] = DIRS[player.dir];
  const fx = player.tx + dx, fy = player.ty + dy;
  const obj = scene.objects.find((o) => o.talk && o.solidTiles.some(([a, b]) => a === fx && b === fy));
  const tile = (scene.grid[fy] || [])[fx];
  const lines = obj ? obj.talk : scene.tileTalk && scene.tileTalk[tile];
  if (!lines) return;
  setControl(false);
  (async () => {
    for (const l of lines) await say("", l);
    setControl(true);
  })();
}

// ------------------------------------------------------------------ loop

function setScene(s) {
  scene = s;
  ents = [];
  hearts = [];
  petals = [];
  marker = null;
  fw = null;
  scene.blocked = new Set(scene.objects.flatMap((o) => o.solidTiles.map(([a, b]) => a + "," + b)));
}

function snapCam() {
  if (camFollow) { const p = camFollow(); cam.x = p.x; cam.y = p.y; }
}

function setControl(on) {
  control = on;
  if (els.spad) els.spad.classList.toggle("go", on);
}

function updateFireworks(dt) {
  if (!fw) return;
  fw.dark = Math.min(0.5, fw.dark + dt * 0.25);
  fw.next -= dt;
  if (fw.on && fw.next <= 0) {
    fw.next = 0.35 + Math.random() * 0.5;
    fw.rockets.push({ x: W * (0.12 + Math.random() * 0.76), y: H - padH, vy: -(150 + Math.random() * 70), top: H * (0.1 + Math.random() * 0.3), c: FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)] });
  }
  fw.rockets = fw.rockets.filter((r) => {
    r.y += r.vy * dt;
    fw.sparks.push({ x: r.x, y: r.y + 2, vx: 0, vy: 0, life: 0.3, max: 0.3, c: "#ffe3a0" });
    if (r.y > r.top) return true;
    const n = 40, c2nd = FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, sp = 45 + Math.random() * 30;
      fw.sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1.4 + Math.random() * 0.6, max: 2, c: i % 3 ? r.c : c2nd });
    }
    return false;
  });
  fw.sparks = fw.sparks.filter((s) => {
    s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 38 * dt; s.vx *= 0.985;
    s.life -= dt;
    return s.life > 0;
  });
}

function drawFireworks() {
  if (!fw) return;
  c2.fillStyle = `rgba(16,10,40,${fw.dark})`;
  c2.fillRect(0, 0, W, H);
  for (const r of fw.rockets) R("#fff3c0", Math.round(r.x), Math.round(r.y), 1, 2);
  for (const s of fw.sparks) {
    c2.globalAlpha = Math.min(1, s.life / (s.max * 0.5));
    R(s.c, Math.round(s.x), Math.round(s.y), s.max > 1 && s.life > 1 ? 2 : 1, s.max > 1 && s.life > 1 ? 2 : 1);
  }
  c2.globalAlpha = 1;
}

function drawMarker() {
  if (!marker) return;
  const { x, y } = marker();
  const bx = Math.round(x) - 3, by = Math.round(y) - 12 + Math.round(Math.sin(time * 5) * 2);
  R("#3b3552", bx - 1, by - 1, 9, 5); R("#3b3552", bx, by + 4, 7, 2); R("#3b3552", bx + 1, by + 6, 5, 2); R("#3b3552", bx + 2, by + 8, 3, 1);
  R("#ff87af", bx, by, 7, 4); R("#ff87af", bx + 1, by + 4, 5, 2); R("#ff87af", bx + 2, by + 6, 3, 2); R("#ffd0e0", bx + 1, by, 2, 2);
}

function update(dt) {
  if (control && player && !player.moving && held && !onAdvance && !chooser) step(player, held);
  updateFireworks(dt);

  for (const e of ents) {
    if (!e.moving) continue;
    e.prog += dt * e.speed;
    if (e.prog >= 1) {
      e.tx = e.toX; e.ty = e.toY; e.px = e.tx * T; e.py = e.ty * T;
      e.moving = false; e.prog = 0; e.steps++;
      const cb = e.onDone; e.onDone = null; if (cb) cb();
    } else {
      e.px = (e.tx + (e.toX - e.tx) * e.prog) * T;
      e.py = (e.ty + (e.toY - e.ty) * e.prog) * T;
    }
  }

  const now = performance.now();
  tweens = tweens.filter((tw) => {
    const k = clamp((now - tw.t0) / tw.ms, 0, 1);
    tw.fn(k);
    if (k >= 1) { tw.res(); return false; }
    return true;
  });
  waiters = waiters.filter((w) => { if (w.cond()) { w.res(); return false; } return true; });

  if (camFollow) {
    const p = camFollow();
    const k = Math.min(1, dt * 5);
    cam.x += (p.x - cam.x) * k; cam.y += (p.y - cam.y) * k;
  }

  if (scene.petals) {
    if (petals.length < 40 && Math.random() < dt * 14) {
      petals.push({ x: Math.random() * (W + 60) - 30, y: -4, vx: 8 + Math.random() * 10, vy: 12 + Math.random() * 10, ph: Math.random() * 6, c: Math.random() < 0.5 ? "#ffc6d6" : "#f4a3ba" });
    }
    petals = petals.filter((p) => { p.x += (p.vx + Math.sin(time * 2 + p.ph) * 10) * dt; p.y += p.vy * dt; return p.y < H + 4; });
  }
  hearts = hearts.filter((h) => { h.y -= h.vy * dt; h.x += Math.sin(time * 3 + h.ph) * 8 * dt; h.life -= dt; return h.life > 0; });
}

function render() {
  c2.setTransform(scale, 0, 0, scale, 0, 0);
  c2.imageSmoothingEnabled = false;
  R("#000", 0, 0, W, H);
  if (!scene) return;
  const mw = scene.w * T, mh = scene.h * T;
  const availH = H - padH;
  const ox = mw <= W ? Math.floor((W - mw) / 2) : -Math.round(clamp(cam.x - W / 2, 0, mw - W));
  const oy = mh <= availH ? Math.floor((availH - mh) / 2) : -Math.round(clamp(cam.y - availH / 2, 0, mh - availH));

  c2.save();
  c2.translate(ox, oy);
  const x0 = Math.max(0, Math.floor(-ox / T)), x1 = Math.min(scene.w - 1, Math.ceil((W - ox) / T));
  const y0 = Math.max(0, Math.floor(-oy / T)), y1 = Math.min(scene.h - 1, Math.ceil((H - oy) / T));
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) drawTile(scene.grid[ty][tx], tx, ty, tx * T, ty * T);
  if (scene.paintBack) scene.paintBack();

  const list = scene.objects.map((o) => ({ y: o.baseY, f: () => o.draw(o.tx * T, o.ty * T) }));
  for (const e of ents) if (e.visible) list.push({ y: e.py + T + 0.5, f: () => drawChar(e) });
  list.sort((a, b) => a.y - b.y).forEach((d) => d.f());

  if (scene.paintFront) scene.paintFront();
  drawMarker();
  for (const h of hearts) {
    const a = Math.min(1, h.life);
    c2.globalAlpha = a;
    const x = Math.round(h.x), y = Math.round(h.y);
    R("#ff4f8b", x, y, 2, 1); R("#ff4f8b", x + 3, y, 2, 1); R("#ff4f8b", x - 1, y + 1, 7, 2);
    R("#ff4f8b", x, y + 3, 5, 1); R("#ff4f8b", x + 1, y + 4, 3, 1); R("#ff4f8b", x + 2, y + 5, 1, 1);
    c2.globalAlpha = 1;
  }
  c2.restore();

  if (scene.overlay) scene.overlay(ox, oy);
  for (const p of petals) R(p.c, Math.round(p.x), Math.round(p.y), 2, 2);
  drawFireworks();
}

function loop(now) {
  if (!running) return;
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;
  update(dt);
  render();
  requestAnimationFrame(loop);
}

// ------------------------------------------------------------------ the story

async function scene1() {
  setScene(buildRoosevelt());
  const tevin = addChar("tevin", 20, 7, "down", false);
  const izzy = (player = addChar("izzy", 11, 14, "up", false));
  camFollow = () => { const [x, y] = scene.tramPos(scene.tram); return { x, y: y + 40 }; };
  snapCam();
  await unfade(1400);
  await title("roosevelt island \u00b7 6:47 pm", 2400);
  await Promise.all([
    tween(6000, (k) => { scene.tram = smooth(k); }),
    (async () => { await sleep(800); await title(`${opts.fromName} takes the tram over the river...`, 2600); })(),
  ]);
  camFollow = () => ({ x: 20.5 * T, y: 7 * T });
  await sleep(900);
  scene.doorOpen = true;
  await sleep(700);
  tevin.visible = true;
  await sleep(500);
  await step(tevin, "down");
  scene.doorOpen = false;
  await sleep(500);
  tevin.dir = "left"; await sleep(450);
  tevin.dir = "right"; await sleep(450);
  tevin.dir = "left"; await sleep(300);
  camFollow = center(tevin);
  await walkTo(tevin, 12, 8);
  tevin.dir = "up";
  await sleep(1400);

  izzy.visible = true;
  camFollow = center(izzy);
  await sleep(1000);
  await say("", `${opts.fromName} is waiting by the water... go meet him!`);
  marker = () => ({ x: tevin.px + 8, y: tevin.py - 2 });
  await say("", MOVE_HINT);
  setControl(true);
  await waitFor(() => near(izzy, tevin));
  setControl(false);
  marker = null;

  const spot = izzy.tx > tevin.tx && passable(13, 8, izzy) ? [13, 8] : [11, 8];
  await walkTo(izzy, spot[0], spot[1]);
  izzy.dir = "up";
  await sleep(900);
  const toHer = spot[0] < tevin.tx ? "left" : "right";
  const toHim = spot[0] < tevin.tx ? "right" : "left";

  await say(opts.FROM, "Crazy looking at this view... this island holds our whole first chapter.");
  izzy.dir = toHim;
  await sleep(250);
  await say(opts.TO, "Yeah, I\u2019m really gonna miss coming here.");
  tevin.dir = toHer;
  await sleep(400);
  await say(opts.FROM, "Me too. We didn\u2019t get to finish it right the first time\u2014so I want this next chapter sealed for us.");
  await say(opts.TO, "Wait what?");
  await sleep(300);
  await fade("#ffffff", 2600);
  await sleep(700);
}

async function scene2() {
  setScene(buildApartment());
  const izzy = (player = addChar("izzy", 3, 4, "down", false));
  camFollow = () => ({ x: 2 * T, y: 4 * T });
  snapCam();
  els.sfade.style.background = "#ffffff";
  els.sfade.style.opacity = 1;
  await sleep(100);
  await unfade(2600);
  await sleep(900);
  await say("", `${opts.toName} wakes up.`);
  await say(opts.TO, "...was that a dream?");
  scene.inBed = false;
  izzy.visible = true;
  camFollow = center(izzy);
  await sleep(400);
  await say("", "(Maybe she should head outside.)");
  marker = () => ({ x: 7 * T, y: 10 * T + 2 });
  await say("", `Walk to the front door. ${MOVE_HINT}`);
  setControl(true);
  await waitFor(() => izzy.ty === 10 && !izzy.moving);
  setControl(false);
  marker = null;
  await fade("#000000", 1300);
  await sleep(400);
}

async function scene3() {
  setScene(buildGarden());
  const tevin = addChar("tevin", 11, 3, "down", true);
  const izzy = (player = addChar("izzy", 11, 17, "up", true));
  camFollow = center(izzy);
  snapCam();
  await unfade(1600);
  await say("", "Someone is waiting under the flower arch...");
  marker = () => ({ x: tevin.px + 8, y: tevin.py - 2 });
  await say("", `Walk up the path to him. ${MOVE_HINT}`);
  setControl(true);
  await waitFor(() => near(izzy, tevin));
  setControl(false);
  marker = null;
  await walkTo(izzy, 11, 4);
  izzy.dir = "up";
  tevin.dir = "down";
  await sleep(1000);

  await say(opts.FROM, "I don't want to just go back to how things were. I want us to build something better than what we had before.");
  await say("", `${opts.fromName} takes out a necklace.`);
  await showItem(`${opts.fromName} took out a necklace!`);
  await say(opts.FROM, "I can't promise we'll never have hard days. But I can promise you that I won't give up on you just because things get hard. I want to keep choosing you, keep learning you, and keep showing up for you.");
  await sleep(2200);
  await say(opts.FROM, "I want another chance to love you the way you deserve, and to do this right.");
  await say(opts.FROM, `${opts.toName}... will you be my girlfriend again?`);
  const answer = await choice(["Yes", "Tell him in person"]);
  if (answer === 0) {
    izzy.necklace = true;
    for (let i = 0; i < 26; i++) {
      hearts.push({ x: 11 * T + 8 + (Math.random() - 0.5) * 40, y: 4 * T + Math.random() * 10, vy: 12 + Math.random() * 18, ph: Math.random() * 6, life: 2 + Math.random() * 2.5 });
    }
    fw = { on: true, dark: 0, next: 0.2, rockets: [], sparks: [] };
    await say("", `${opts.fromName} puts the necklace on ${opts.toName}.`);
    await sleep(6500);
    fw.on = false;
    await sleep(1500);
  } else {
    await say(opts.FROM, "Take your time. I'll be right here.");
    await sleep(800);
  }
  await fade("#000000", 1600);
  return answer;
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

async function start(o) {
  opts = Object.assign({ to: "izzy", from: "Tevin", scene: 1 }, o);
  opts.toName = cap(opts.to);
  opts.fromName = cap(opts.from);
  opts.TO = opts.to.toUpperCase();
  opts.FROM = opts.from.toUpperCase();
  buildUI();
  running = true;
  last = performance.now();
  requestAnimationFrame(loop);

  if (opts.scene <= 1) await scene1();
  if (opts.scene <= 2) await scene2();
  const answer = await scene3();

  running = false;
  window.removeEventListener("resize", resize);
  root.style.transition = "opacity 1s";
  root.style.opacity = 0;
  if (opts.onEnd) opts.onEnd(answer);
  setTimeout(() => root.remove(), 1100);
}

window.Story = { start };
})();

"""Animated ASCII wildflower bouquet for the terminal.

Run:  python bouquet.py
      python bouquet.py --message "for izzy <3" --seed 7
Press Ctrl+C to quit.
"""

import argparse
import math
import os
import random
import shutil
import sys
import time

PETAL_PALETTES = [
    ([213, 207, 201], 226),  # pink
    ([117, 75, 33], 229),    # blue
    ([183, 141, 99], 220),   # lavender / purple
    ([214, 208, 202], 94),   # orange
    ([227, 221, 178], 130),  # yellow
    ([210, 204, 160], 226),  # red
]
DAISY_PALETTE = ([231, 255, 252], 220)
CLUSTER_PALETTES = [[219, 213, 177], [153, 111, 147], [229, 223, 230]]
STEM_GREENS = [22, 28, 34, 40, 64, 70]
SPARKLE_COLORS = [231, 229, 159, 120, 218, 189]


class Canvas:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.cells = [[None] * w for _ in range(h)]

    def put(self, x, y, ch, color):
        x, y = int(round(x)), int(round(y))
        if 0 <= x < self.w and 0 <= y < self.h:
            self.cells[y][x] = (ch, color)

    def text(self, x, y, s, color):
        for i, ch in enumerate(s):
            if ch != " ":
                self.put(x + i, y, ch, color)

    def render(self):
        out = ["\x1b[H"]
        last = None
        for row in self.cells:
            for cell in row:
                if cell is None:
                    out.append(" ")
                    continue
                ch, color = cell
                if color != last:
                    out.append(f"\x1b[38;5;{color}m")
                    last = color
                out.append(ch)
            out.append("\n")
        out[-1] = ""
        return "".join(out)


class Flower:
    def __init__(self, rng, cx, cy, r):
        self.cx, self.cy, self.r = cx, int(round(cy)), r
        self.seed = rng.randrange(1 << 30)
        self.rot = rng.uniform(0, math.pi)
        self.sway_phase = rng.uniform(0, math.tau)
        self.stem_color = rng.choice(STEM_GREENS)
        self.leaf_at = rng.uniform(0.35, 0.7) if rng.random() < 0.45 else None
        roll = rng.random()
        if roll < 0.25:
            self.kind = "daisy"
            self.colors, self.center = DAISY_PALETTE
            self.k, self.base, self.core = rng.choice([10, 12, 14]), 0.15, 0.3
        elif roll < 0.45:
            self.kind = "cluster"
            self.colors, self.center = rng.choice(CLUSTER_PALETTES), None
        else:
            self.kind = "petal"
            self.colors, self.center = rng.choice(PETAL_PALETTES)
            self.k, self.base, self.core = rng.choice([5, 5, 6, 8]), 0.45, 0.25


def stem_char(dx, dy):
    ang = math.degrees(math.atan2(-dy, dx / 2.0))
    if 72 <= ang <= 108:
        return "|"
    if ang < 20 or ang > 160:
        return "-"
    return "/" if ang < 90 else "\\"


def draw_line(cv, x0, y0, x1, y1, frac, color, ch=None):
    ch = ch or stem_char(x1 - x0, y1 - y0)
    n = int(max(abs(x1 - x0), abs(y1 - y0) * 2)) + 1
    for i in range(int(n * frac) + 1):
        t = i / n
        cv.put(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, ch, color)


def draw_flower(cv, f, bloom, cx):
    cy = f.cy
    R = f.r * bloom
    if R < 0.6:
        cv.put(cx, cy, "o", f.stem_color)
        return
    for y in range(int(cy - R - 1), int(cy + R + 2)):
        for x in range(int(cx - 2 * R - 2), int(cx + 2 * R + 3)):
            dx, dy = (x - cx) / 2.0, y - cy
            d = math.hypot(dx, dy)
            if d > R + 0.4:
                continue
            if f.kind == "cluster":
                h = (((x - cx) * 73856093) ^ ((y - cy) * 19349663) ^ f.seed) % 1000 / 1000
                if h < 0.6:
                    ch = "o" if h < 0.2 else "*" if h < 0.4 else "."
                    cv.put(x, y, ch, f.colors[int(h * 10) % 3])
                continue
            th = math.atan2(dy, dx)
            edge = R * (f.base + (1 - f.base) * abs(math.cos(f.k * th / 2 + f.rot)))
            if d <= R * f.core:
                cv.put(x, y, "@", f.center)
            elif d <= edge:
                frac = d / max(edge, 0.01)
                if frac < 0.55:
                    cv.put(x, y, "@", f.colors[0])
                elif frac < 0.85:
                    cv.put(x, y, "*", f.colors[1])
                else:
                    cv.put(x, y, ":", f.colors[2])


def draw_leaf(cv, x, y, side, color):
    cv.text(int(x) + (1 if side > 0 else -3), int(y), "<%>", color)


def ease_out(t):
    t = max(0.0, min(1.0, t))
    return 1 - (1 - t) ** 3


class Scene:
    def __init__(self, w, h, seed, message):
        self.w, self.h, self.message = w, h, message
        rng = random.Random(seed)
        self.bx = w // 2
        self.tie_y = h - 7
        dome_cy = int(h * 0.45)
        rx, ry = min(w * 0.40, h * 1.3), h * 0.33
        scale = max(0.8, h / 40)

        self.flowers = []
        target = max(10, min(28, int(w * h / 180)))
        tries = 0
        while len(self.flowers) < target and tries < 4000:
            tries += 1
            a = rng.uniform(math.pi * 0.95, math.pi * 2.05)
            r = math.sqrt(rng.uniform(0.15, 1.0))
            cx = self.bx + math.cos(a) * rx * r
            cy = dome_cy + math.sin(a) * ry * r
            fr = rng.uniform(1.6, 3.2) * scale
            if cy - fr < 1 or cy > self.tie_y - 6:
                continue
            ok = all(
                math.hypot((cx - o.cx) / 2, cy - o.cy) > (fr + o.r) * 0.8
                for o in self.flowers
            )
            if ok:
                self.flowers.append(Flower(rng, cx, cy, fr))

        self.flowers.sort(key=lambda f: f.cy)
        by_dist = sorted(self.flowers, key=lambda f: -f.cy)
        for i, f in enumerate(by_dist):
            f.grow_start = i * 0.06
            f.bloom_start = 1.1 + i * 0.09

        self.sparkles = [
            (rng.randrange(w), rng.randrange(h - 2), rng.uniform(0, math.tau),
             rng.uniform(1.0, 3.0), rng.choice(SPARKLE_COLORS))
            for _ in range(max(15, w * h // 120))
        ]

    def frame(self, t):
        cv = Canvas(self.w, self.h)
        bx, ty = self.bx, self.tie_y

        if t > 1.5:
            for x, y, ph, sp, col in self.sparkles:
                b = (math.sin(t * sp + ph) + 1) / 2
                if b > 0.93:
                    cv.put(x, y, "+", col)
                elif b > 0.75:
                    cv.put(x, y, "*", col)
                elif b > 0.5:
                    cv.put(x, y, ".", 240)

        for f in self.flowers:
            sway = math.sin(t * 0.9 + f.sway_phase) * 0.7 if t > 3 else 0
            f.draw_x = int(round(f.cx + sway))
            grow = ease_out((t - f.grow_start) / 1.2)
            draw_line(cv, bx, ty, f.draw_x, f.cy, grow, f.stem_color)
            draw_line(cv, bx, ty, bx - (f.cx - bx) * 0.08, ty + 4, min(1, t), f.stem_color)
            if f.leaf_at and grow > f.leaf_at + 0.1:
                lx = bx + (f.draw_x - bx) * f.leaf_at
                ly = ty + (f.cy - ty) * f.leaf_at
                draw_leaf(cv, lx, ly, 1 if f.cx > bx else -1, 70)

        for f in self.flowers:
            bloom = ease_out((t - f.bloom_start) / 0.7)
            if (t - f.grow_start) / 1.2 >= 1:
                draw_flower(cv, f, bloom, f.draw_x)

        if t > 0.8:
            cv.text(bx - 3, ty - 1, "\\\\ //", 211)
            cv.text(bx - 3, ty, "<<@>>", 197)
            cv.text(bx - 3, ty + 1, " / \\", 211)
            cv.text(bx - 4, ty + 2, " /   \\", 211)

        if self.message and t > 2.5:
            shown = self.message[: int((t - 2.5) * 12)]
            cv.text(bx - len(self.message) // 2, self.h - 1, shown, 246)
        return cv.render()


def main():
    ap = argparse.ArgumentParser(description="ASCII wildflower bouquet")
    ap.add_argument("--message", default="wildflowers, made by hand, for izzy")
    ap.add_argument("--seed", type=int, default=None, help="same seed = same bouquet")
    ap.add_argument("--fps", type=float, default=20)
    args = ap.parse_args()
    seed = args.seed if args.seed is not None else random.randrange(10**6)

    if os.name == "nt":
        os.system("")  # enables ANSI escape codes in the Windows console

    sys.stdout.write("\x1b[?25l\x1b[2J")
    try:
        size = None
        start = time.time()
        while True:
            w, h = shutil.get_terminal_size((100, 40))
            if (w, h) != size:
                size = (w, h)
                scene = Scene(w - 1, h - 1, seed, args.message)
                sys.stdout.write("\x1b[2J")
            sys.stdout.write(scene.frame(time.time() - start))
            sys.stdout.flush()
            time.sleep(1 / args.fps)
    except KeyboardInterrupt:
        pass
    finally:
        sys.stdout.write(f"\x1b[0m\x1b[?25h\x1b[2J\x1b[H(seed {seed})\n")
        sys.stdout.flush()


if __name__ == "__main__":
    main()

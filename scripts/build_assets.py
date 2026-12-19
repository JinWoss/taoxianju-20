#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build dish crops + paper grain from the single permitted source image.

Source: assets/source/menu.webp (copied from the #17 project's existing
AI-generated 3x3 dish grid, 1254x1254, 3x3 cells).
Only the four on-menu dishes are cropped:
  鱼籽炸酱面 (cell 0,0) / 卤蛋 (cell 2,0) / 拍黄瓜 (cell 2,1) / 豆浆 (cell 2,2)
The cell boundary seam is at x/y ~417-419 and ~835-838; crops stay inside a
single cell on purpose.  Each crop is Lanczos-upscaled 3x and gently sharpened
(the source is a small contact sheet; the upscale is honest resampling, not
new detail).  Everything here is our own generated derivative, no network.
"""
from pathlib import Path
from PIL import Image, ImageFilter, ImageEnhance
import random

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets" / "source" / "menu.webp"
OUT = ROOT / "docs" / "assets" / "dishes"
TEX = ROOT / "docs" / "assets" / "textures"
OUT.mkdir(parents=True, exist_ok=True)
TEX.mkdir(parents=True, exist_ok=True)

# source-space boxes (left, top, right, bottom) -- kept inside each 418px cell
CROPS = {
    "noodles": (7, 7, 411, 411),
    "egg": (16, 852, 402, 1238),
    "cucumber": (432, 850, 824, 1242),
    "soy": (856, 850, 1242, 1236),
}

TARGET = 1200

def main():
    im = Image.open(SRC).convert("RGB")
    assert im.size == (1254, 1254), im.size
    for name, box in CROPS.items():
        part = im.crop(box)
        # cover-crop to a square so every photo tile can be masked freely
        w, h = part.size
        s = min(w, h)
        left = (w - s) // 2
        top = (h - s) // 2
        part = part.crop((left, top, left + s, top + s)).resize((TARGET, TARGET), Image.LANCZOS)
        part = part.filter(ImageFilter.UnsharpMask(radius=2.2, percent=72, threshold=2))
        part = ImageEnhance.Color(part).enhance(1.03)
        part.save(OUT / f"{name}.jpg", quality=92, subsampling=0, optimize=True)
        print(f"{name}: {part.size} -> {OUT / (name + '.jpg')}")

    # paper grain: transparent PNG, dark + light specks, drawn by code (no source)
    random.seed(20261219)
    size = 420
    grain = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    px = grain.load()
    for y in range(size):
        for x in range(size):
            r = random.random()
            if r < 0.52:
                # dark speck
                a = int(random.random() * 28)
                px[x, y] = (10, 28, 24, a)
            else:
                a = int(random.random() * 22)
                px[x, y] = (255, 253, 247, a)
    # wrap-around blur for a seamless tile
    tile = Image.new("RGBA", (size * 3, size * 3))
    for ox in (0, size, size * 2):
        for oy in (0, size, size * 2):
            tile.paste(grain, (ox, oy))
    tile = tile.filter(ImageFilter.GaussianBlur(0.45)).crop((size, size, size * 2, size * 2))
    tile.save(TEX / "grain.png", optimize=True)
    print("textures/grain.png ->", tile.size)

    # a very quiet halftone dot tile (for menu / poster backgrounds)
    ht = Image.new("RGBA", (24, 24), (0, 0, 0, 0))
    hp = ht.load()
    for y in range(24):
        for x in range(24):
            d = ((x - 12) ** 2 + (y - 12) ** 2) ** 0.5
            if d < 3.2:
                hp[x, y] = (255, 211, 120, 60)
    ht.save(TEX / "dot.png")
    print("textures/dot.png ->", ht.size)


if __name__ == "__main__":
    main()

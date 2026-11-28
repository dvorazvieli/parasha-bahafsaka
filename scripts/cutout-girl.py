"""Remove the light-gray studio background from photos of the girl.
usage: python scripts/cutout-girl.py <in> <out.png> [x0,y0,x1,y1] [--holes]
--holes also clears background enclosed by the girl (e.g. behind the neck, between the legs)"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
holes = "--holes" in sys.argv
args = [v for v in sys.argv[1:] if v != "--holes"]
src, out = args[0], args[1]
keep = [int(v) for v in args[2].split(",")] if len(args) > 2 else None   # x0,y0,x1,y1 box that is never background (e.g. white book pages)
im = Image.open(src).convert("RGB")
a = np.asarray(im).astype(np.int16)
spread = a.max(2) - a.min(2)
bright = a.min(2)
cand = (spread < 16) & (bright > 135)          # gray-ish and light = background / floor
if keep: cand[keep[1]:keep[3], keep[0]:keep[2]] = False
h, w = cand.shape
m = np.full((h + 2, w + 2), 255, np.uint8); m[1:-1, 1:-1] = cand * 255
mi = Image.fromarray(m, "L").copy(); ImageDraw.floodfill(mi, (0, 0), 128, thresh=0)
bg = np.asarray(mi)[1:-1, 1:-1] == 128
if holes: bg |= cand
alpha = Image.fromarray(((~bg) * 255).astype(np.uint8))
alpha = alpha.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))   # soft edge, no gray halo
rgba = im.convert("RGBA"); rgba.putalpha(alpha)
rgba = rgba.crop(rgba.getbbox())
rgba.thumbnail((700, 900))
rgba.save(out, optimize=True)
print(out, rgba.size)

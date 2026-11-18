import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
src, out = sys.argv[1], sys.argv[2]
T, R, Y0, Y1 = 40, int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5])
a = np.asarray(Image.open(src).convert("RGB")).astype(np.float32)
d = 255 - a.min(axis=2); h, w = d.shape
def flood_outside(free):
    m = np.full((h + 2, w + 2), 255, np.uint8); m[1:-1, 1:-1] = free * 255
    mi = Image.fromarray(m, "L").copy(); ImageDraw.floodfill(mi, (0, 0), 128, thresh=0)
    return np.asarray(mi)[1:-1, 1:-1] == 128
bg = flood_outside(d < T)
# close the object mask (round kernel via alternating filters) to seal gaps in the cloud outline
obj = Image.fromarray(((d >= 20) * 255).astype(np.uint8))
k = 9; n = R // 4
for _ in range(n): obj = obj.filter(ImageFilter.MaxFilter(k))
for _ in range(n): obj = obj.filter(ImageFilter.MinFilter(k))
closed = np.asarray(obj) > 0
inside = ~flood_outside(~closed)
yy = np.arange(h)[:, None].repeat(w, 1)
cand = bg & inside & (yy > Y0)
ci = Image.fromarray((cand * 255).astype(np.uint8)).copy()
dr = ImageDraw.Draw(ci)
for seg in [((222,572),(314,572)), ((1038,562),(986,562)), ((416,258),(403,230)), ((486,174),(507,164)), ((686,230),(716,202)), ((933,248),(942,276)), ((984,298),(948,312))]: dr.line(seg, fill=0, width=5)
seeds = [(190,420),(1080,420),(450,300)]
for sd in seeds:
    if ci.getpixel(sd) != 255: print("skip", sd); continue
    ImageDraw.floodfill(ci, sd, 128, thresh=0)
fill = np.asarray(ci) == 128
bg &= ~fill
lo = 6
alpha = np.ones((h, w), np.float32)
alpha[bg] = np.clip((d[bg] - lo) / (T - lo), 0, 1)
A = np.maximum(alpha, 1e-3)[..., None]
rgb = np.clip((a - 255 * (1 - A)) / A, 0, 255); rgb[alpha == 0] = 0
img = Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8), "RGBA")
img = img.crop(img.getbbox()); img.save(out, optimize=True)
print(img.size, "filled px:", int(fill.sum()))
for name, col in [("dark", (20, 30, 70)), ("pink", (236, 72, 120))]:
    b = Image.new("RGBA", img.size, col + (255,)); b.alpha_composite(img); b.convert("RGB").save(f"prev5_{name}.png")

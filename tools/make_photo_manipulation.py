"""Builds the photo manipulation "The Last Light" (Plate 03).
Before: original photo of a blue whale fluke (Melissa McMasters, iNaturalist, CC BY).
After:  sky replaced with a painted sunset, sun + glow, warm light reflected on the sea
        (texture blended from a second photo by Justin Diaz, CC BY), colour grade,
        a second whale's breath (William Stephens, CC BY) blended in, vignette, title.
Usage: python tools/make_photo_manipulation.py <whale-photos dir> <out dir> <font.ttf/woff2>
"""
import sys, numpy as np
from PIL import Image, ImageFilter, ImageDraw, ImageFont

src, out, font_path = sys.argv[1], sys.argv[2], sys.argv[3]
W, H = 1600, 1066
base = Image.open(f"{src}/9709060.jpg").convert("RGB").resize((W, H), Image.LANCZOS)
base.save(f"{out}/last-light-before.jpg", quality=86)
a = np.asarray(base).astype(np.float32) / 255
lum = a @ np.array([.299, .587, .114])

# horizon: biggest jump in row brightness in the upper half
rows = lum.mean(1)
d = np.abs(np.diff(np.convolve(rows, np.ones(9) / 9, "same")))
hz = int(np.argmax(d[int(H*.2):int(H*.6)]) + H*.2)
yy = np.arange(H)[:, None]
sky = ((yy < hz + 2) & (lum > .55)).astype(np.float32)
sky = np.asarray(Image.fromarray((sky*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))).astype(np.float32)/255

# painted sunset sky
t = np.clip(yy / max(hz, 1), 0, 1)
top, mid, low = np.array([.10, .16, .32]), np.array([.62, .36, .42]), np.array([1.0, .70, .38])
grad = np.where(t[..., None] < .6, top + (mid-top)*(t[..., None]/.6), mid + (low-mid)*((t[..., None]-.6)/.4))
grad = np.broadcast_to(grad, (H, W, 3)).copy()
sx, sy = int(W*.30), hz - 6
xx = np.arange(W)[None, :]
r = np.sqrt((xx-sx)**2 + (yy-sy)**2)
glow = np.exp(-(r/(W*.16))**2)[..., None] * np.array([1, .78, .5]) * .85
disc = np.clip((W*.045 - r)/3, 0, 1)[..., None] * np.array([1, .95, .82])
sky_img = np.clip(grad + glow + disc, 0, 1)

# warm grade on the sea
sea = a.copy()
sea = np.clip((sea - .45) * 1.35 + .45, 0, 1) ** 2.6 * .55
sea = sea * np.array([.82, .78, 1.0]) + np.array([.03, .02, .06])
# sunset colour reflected near the horizon
fade = np.exp(-np.clip(yy - hz, 0, None) / (H * .18))[..., None]
sea = sea + fade * np.array([.22, .09, .03])
# light path on the water: sparkle texture from a second photo
spark = Image.open(f"{src}/21534898.jpg").convert("L").resize((W, H), Image.LANCZOS)
sp = np.asarray(spark).astype(np.float32)/255
sp = np.clip((sp - .55) * 2.2, 0, 1)
path = np.exp(-((xx - sx)/(W*.12 + (yy-hz).clip(0)*.35))**2) * (yy > hz)
sea = 1 - (1 - sea) * (1 - (sp * path)[..., None] * np.array([1, .72, .42]) * .9)
sea = sea + (glow * .25) * (yy > hz)[..., None]

img = sky[..., None] * sky_img + (1 - sky[..., None]) * sea

# a second whale's breath, screen-blended far away on the right
blow = Image.open(f"{src}/63098761.jpg").convert("L").crop((0, 0, 1000, 1150)).resize((300, 345))
b = np.asarray(blow).astype(np.float32)/255
b = np.clip((b - .62) * 2.6, 0, 1) * np.linspace(1, 0, 345)[:, None] ** .6
bx, by = int(W*.70), hz - 300
layer = np.zeros((H, W)); y0 = max(by, 0)
layer[y0:by+345, bx:bx+300] = b[y0-by:, :min(300, W-bx)]
img = 1 - (1 - img) * (1 - layer[..., None] * np.array([1, .86, .72]) * .55)

# vignette
vx = (xx/W - .5); vy = (yy/H - .5)
img = img * (1 - .55 * np.clip((vx**2 + vy**2) * 1.6, 0, 1))[..., None]
im = Image.fromarray((np.clip(img, 0, 1)*255).astype(np.uint8))

d = ImageDraw.Draw(im)
try:
    f1 = ImageFont.truetype(font_path, 86); f2 = ImageFont.truetype(font_path, 26)
except Exception:
    f1 = ImageFont.truetype("DejaVuSerif.ttf", 80); f2 = ImageFont.truetype("DejaVuSerif.ttf", 24)
d.text((80, H - 210), "The Last Light", font=f1, fill=(255, 241, 222))
d.text((84, H - 104), "Blue whale sanctuary  ·  5,000 – 15,000 remain", font=f2, fill=(255, 226, 196))
im.save(f"{out}/last-light-after.jpg", quality=86)
print("horizon", hz)

#!/usr/bin/env python3
"""Compose assets/cover.png (1200x675) and assets/thumbnail.png (600x338)
from the full-house scene captured by scripts/make-cover.mjs."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[1]
scene = Image.open(root / 'test-results' / 'cover-scene.png').convert('RGB')

# Crop the 1000x650-aspect scene to 16:9, keeping the sign and tables.
target_ratio = 16 / 9
w, h = scene.size
crop_h = int(w / target_ratio)
top = max(0, min(h - crop_h, int(h * 0.008)))
cover = scene.crop((0, top, w, top + crop_h)).resize((1200, 675), Image.LANCZOS)

# Bottom title band with a soft dark gradient.
band_h = 168
gradient = Image.new('L', (1, band_h))
for y in range(band_h):
    gradient.putpixel((0, y), int(215 * (y / band_h) ** 1.4))
gradient = gradient.resize((1200, band_h))
shade = Image.new('RGB', (1200, band_h), (36, 24, 17))
cover.paste(Image.composite(shade, cover.crop((0, 675 - band_h, 1200, 675)), gradient), (0, 675 - band_h))

draw = ImageDraw.Draw(cover)
serif_bold = '/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc'
title_font = ImageFont.truetype(serif_bold, 84)
sub_font = ImageFont.truetype(serif_bold, 34)
draw.text((48, 675 - 138), 'GAIWAN', font=title_font, fill=(255, 243, 214))
draw.text((52, 675 - 52), '盖碗 · 成都茶馆  A Chengdu Teahouse', font=sub_font, fill=(243, 211, 138))
# Small genre tag, top-right.
tag_font = ImageFont.truetype(serif_bold, 26)
tag = 'SIMULATION & MANAGEMENT'
tw = draw.textlength(tag, font=tag_font)
draw.rounded_rectangle([1200 - tw - 72, 28, 1200 - 36, 76], radius=24, fill=(49, 92, 82))
draw.text((1200 - tw - 54, 38), tag, font=tag_font, fill=(255, 248, 232))

cover.save(root / 'assets' / 'cover.png')
cover.resize((600, 338), Image.LANCZOS).save(root / 'assets' / 'thumbnail.png')
print('cover', cover.size, 'thumbnail', (600, 338))

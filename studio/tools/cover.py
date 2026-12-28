"""cover.py <clean picture> <out.jpg> <words>: the 1080x1920 thumbnail; the picture tells it, the words are short or empty"""
import sys
from PIL import Image, ImageDraw, ImageFont
F = 'C:/Windows/Fonts/impact.ttf' if sys.platform == 'win32' else '/System/Library/Fonts/Supplemental/Impact.ttf'; src, out, words = sys.argv[1:4]
im = Image.open(src).convert('RGB'); t = words.strip().upper()
if t:   # inside the middle 3:4, which is what the profile grid shows
    n = 170; f = ImageFont.truetype(F, n)
    while n > 60 and f.getlength(t) > 900: n -= 6; f = ImageFont.truetype(F, n)
    ImageDraw.Draw(im).text((540, 270), t, font=f, fill=(255, 210, 58), stroke_width=n // 11, stroke_fill=(0, 0, 0), anchor='ma')
im.save(out, quality=93)

"""covers.py <project folder> <frame A> <frame B>: two 1080x1920 covers + the 1280x720 YouTube picture, from clean frames and the words in project.json"""
import json, sys
from PIL import Image, ImageDraw, ImageFont
F = 'C:/Windows/Fonts/impact.ttf' if sys.platform == 'win32' else '/System/Library/Fonts/Supplemental/Impact.ttf'; R, A, B = sys.argv[1:4]; R = R.rstrip('/'); C = json.load(open(R + '/story/project.json'))['covers']; W, Y = (255, 255, 255), (255, 210, 58)
def text(d, x, y, t, n, c, w, a='ma'):
    t = t.upper(); f = ImageFont.truetype(F, n)
    while n > 30 and f.getlength(t) > w: n -= 4; f = ImageFont.truetype(F, n)
    d.text((x, y), t, font=f, fill=c, stroke_width=n // 11, stroke_fill=(0, 0, 0), anchor=a)
for i, src in enumerate([A, B]):   # words stay inside the middle 3:4, which is what the profile grid shows
    im = Image.open(src).convert('RGB'); im = Image.blend(im, Image.new('RGB', im.size), 0.12); d = ImageDraw.Draw(im); a, b = C[i]
    text(d, 540, 300, a, 118, W, 980); text(d, 540, 435, b, 140, Y, 980); im.save(f'{R}/renders/cover_{i + 1}.jpg', quality=93)
s = Image.open(A).convert('RGB'); b = Image.new('RGB', (1280, 720), s.resize((1, 1)).getpixel((0, 0))); b = Image.blend(b, Image.new('RGB', b.size), 0.45); b.paste(s.crop((0, 420, 1080, 1500)).resize((720, 720)), (560, 0)); d = ImageDraw.Draw(b)
text(d, 36, 210, C[0][0], 90, W, 520, 'la'); text(d, 36, 340, C[0][1], 120, Y, 520, 'la'); b.save(R + '/renders/youtube_1280x720.jpg', quality=93)

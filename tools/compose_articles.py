"""Set each captured article (news/raw/<id>-logo/head/date.png, from tools/capture_articles.mjs) on a uniform card:
masthead logo, headline, date line, trimmed of page margins, on white with a thin edge → news/<id>.webp.
The headline and date keep one scale (as on the page); the logo is set to a common height.
Run from the film folder: python3 tools/compose_articles.py"""
import glob, os
from PIL import Image, ImageChops

RAW, OUT = 'news/raw', 'news'
W, PAD, LOGO_H, GAP, DATE_MIN = 860, 36, 46, 22, 30      # px; cards show at ~300 px wide in a 1080p frame, so this is ~2.5× oversampled
EDGE = (210, 206, 196)


def trim(im, tol=18):
    """crop away the page background around a capture (taken from its top-left pixel)"""
    im = im.convert('RGB')
    bg = Image.new('RGB', im.size, im.getpixel((0, 0)))
    box = ImageChops.difference(im, bg).convert('L').point(lambda v: 255 if v > tol else 0).getbbox()
    return im.crop(box) if box else im


ids = sorted({os.path.basename(f).rsplit('-', 1)[0] for f in glob.glob(f'{RAW}/*-head.png')})
for i in ids:
    part = lambda k: trim(Image.open(f'{RAW}/{i}-{k}.png')) if os.path.exists(f'{RAW}/{i}-{k}.png') else None
    logo, head, date = part('logo'), part('head'), part('date')
    s = min(1.0, W / head.width)                              # headline fills the width (never enlarged)
    head = head.resize((round(head.width * s), round(head.height * s)), Image.LANCZOS)
    if date:
        date = date.resize((round(date.width * s), round(date.height * s)), Image.LANCZOS)
        if date.height < DATE_MIN: date = date.resize((round(date.width * DATE_MIN / date.height), DATE_MIN), Image.LANCZOS)   # small print stays legible
        if date.width > W: date = date.resize((W, round(date.height * W / date.width)), Image.LANCZOS)
    if logo:
        lh = LOGO_H if logo.width > 2 * logo.height else round(LOGO_H * 1.5)   # square marks a little taller
        lw = round(logo.width * lh / logo.height)
        if lw > W * 0.6: lw = round(W * 0.6)
        logo = logo.resize((lw, round(logo.height * lw / logo.width)), Image.LANCZOS)
    parts = [p for p in (logo, head, date) if p]
    h = PAD * 2 + sum(p.height for p in parts) + GAP * (len(parts) - 1)
    card = Image.new('RGB', (W + PAD * 2, h), (255, 255, 255))
    y = PAD
    for p in parts: card.paste(p, (PAD, y)); y += p.height + GAP
    px = card.load()
    for x in range(card.width): px[x, 0] = px[x, card.height - 1] = EDGE      # thin edge
    for yy in range(card.height): px[0, yy] = px[card.width - 1, yy] = EDGE
    card.save(f'{OUT}/{i}.webp', quality=90, method=6)
    print(i, card.size, os.path.getsize(f'{OUT}/{i}.webp') // 1024, 'KB')

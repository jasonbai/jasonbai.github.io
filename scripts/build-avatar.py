"""Regenerate the text portrait: python3 scripts/build-avatar.py /path/to/avatar.jpg"""
import sys, json
from PIL import Image
image = Image.open(sys.argv[1]).convert('RGB').crop((85, 55, 820, 885)).resize((86, 49), Image.Resampling.LANCZOS)
rows = []
for y in range(image.height):
    runs = []
    for x in range(image.width):
        r,g,b = image.getpixel((x,y))
        ink = 1 - (r+g+b)/765
        red = r > g*1.6 and r > b*1.5 and r > 60
        color = 'hair' if red else 'ink'
        # Similar-density alternatives prevent flat regions repeating one glyph.
        bands = (' ', '.', ':', ':-', '-+!', '+*!', '*x?', 'x#!', '#%?', '%#x!?')
        band = min(9, int(ink * 10))
        if red:
            band = min(9, 4 + int((1 - g / 255) * 5))
        choices = bands[band]
        variation = (x * 73856093 ^ y * 19349663) % len(choices)
        char = ' ' if ink < .14 else choices[variation]
        if runs and runs[-1][0] == color: runs[-1][1] += char
        else: runs.append([color,char])
    rows.append(runs)
with open('src/avatar-data.json','w') as f: json.dump(rows,f)

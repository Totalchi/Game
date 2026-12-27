"""The letters of the game: Jersey 10 and Jersey 20 (SIL Open Font License, see public/licenses.txt) with one thing changed,
how high a line of them is. A stylesheet can say that too, but Safari does not listen to it, and then every word sits too low.

    python3 -m venv v && v/bin/pip install fonttools brotli
    v/bin/python tools/letters/ward.py
"""
from pathlib import Path
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[2]
# Which file, what it becomes, and how far a line reaches above and below the foot of the letters, in shares of their size.
for src, out, up, below in (('jersey-20', 'ward', .74, .18), ('jersey-10', 'ward-bold', .70, .16)):
    f = TTFont(ROOT / f'node_modules/@fontsource/{src}/files/{src}-latin-400-normal.woff2')
    em, was = f['head'].unitsPerEm, (f['hhea'].ascent, f['hhea'].descent, f['hhea'].lineGap)
    a, d, o = round(em * up), round(em * below), f['OS/2']
    f['hhea'].ascent, f['hhea'].descent, f['hhea'].lineGap = a, -d, 0
    o.sTypoAscender, o.sTypoDescender, o.sTypoLineGap, o.usWinAscent, o.usWinDescent = a, -d, 0, a, d
    if o.version >= 4: o.fsSelection |= 1 << 7
    for n in f['name'].names:
        if n.nameID in (1, 4, 6, 16): n.string = {'ward': 'Ward', 'ward-bold': 'Ward Bold'}[out].replace(' ', '' if n.nameID == 6 else ' ')
    f.flavor = 'woff2'
    to = ROOT / f'src/ui/kit/{out}.woff2'
    f.save(to)
    print(out, 'em', em, 'was', [round(v / em, 4) for v in was], 'now', a / em, d / em, f'{to.stat().st_size} bytes, {len(f.getBestCmap())} letters')

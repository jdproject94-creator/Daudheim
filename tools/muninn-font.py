"""Bake Muninn's WOFF from the survival HUD pixel rows. Requires fontTools."""
from pathlib import Path
import re
import unicodedata
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

dist = Path(__file__).resolve().parents[1] / 'dist'
source = (dist / 'field-vitals.js').read_text().split('const type={')[1].split('}')[0]
rows = dict(re.findall(r"([A-Z0-9]):'([0-9a-f]+)'", source))
assert len(rows) == 36
rows.update(dict(zip('abcdefghijklmnopqrstuvwxyz', """
00000e010f110f 1010161911111e 00000f1010100f 01010d1311110f 00000e111f100e
060909081c0808 00000f11110f010e 10101619111111 04000c0404040e 020006020202120c
10101214181412 0c04040404040e 00001a15151515 00001619111111 00000e1111110e
00001e11111e1010 00000f11110f0101 00001619101010 00000f100e011e 08081c08080906
0000111111130d 00001111110a04 0000111115150a 0000110a040a11 00001111110f010e
00001f0204081f
""".split(), strict=True)))
rows.update({
 ' ':'00', '.':'00000000000004', ',':'0000000000040408', ':':'00040000000400',
 ';':'0004000000040408', '!':'04040404040004', '?':'0e110102040004', '·':'00000004000000',
 '+':'0004041f040400', '-':'0000000e000000', '–':'0000001f000000', '—':'0000001f000000',
 '/':'01010204081010', '×':'00110a040a1100', '=':'00001f001f0000', '%':'19190204081313',
 '[':'0e08080808080e', ']':'0e02020202020e','(':'02040808080402', ')':'08040202020408',
 '’':'040408', "'":'0404', '"':'0a0a', '°':'0c120c', '◆':'00040e1f0e0400',
 '…':'00000000000015', '←':'0004081f080400','↑':'040e1504040404','↓':'04040404150e04','−':'0000001f000000','→':'0004021f020400', '#':'0a0a1f0a1f0a0a', '&':'0c12140815120d',
 'Æ':'0f14141f141417','Ø':'0f13131519191e','ø':'00000f1315191e','ð':'0a040a011e110e',
 'Þ':'101e1111111e10','þ':'10101e11111e1010','ß':'0c121214121216'
})
patterns = {c: list(bytes.fromhex(v)) for c,v in rows.items()}
for ch in 'äöüÄÖÜáéíóúÁÉÍÓÚåÅ':
    base, mark = unicodedata.normalize('NFD', ch)
    accent = {'\u0308':[10,0], '\u0301':[2,4], '\u030a':[4,10]}[mark]
    patterns[ch] = accent + patterns[base] if base.isupper() else accent + patterns[base][2:]

font = FontBuilder(1200, isTTF=True)
cmap = {ord(c): f'uni{ord(c):04X}' for c in patterns}
glyphs, metrics = {}, {}
for c, pixels in {None:[31,17,17,17,17,17,31], **patterns}.items():
    pen = TTGlyphPen(None)
    name = cmap[ord(c)] if c else '.notdef'
    columns = [i for i in range(5) if any(row & (16 >> i) for row in pixels)]
    lo,hi = (0,4) if c and c.isdigit() else (min(columns),max(columns)) if columns else (0,2)
    # Trace only exterior edges so scaling never opens seams between rows.
    edges = {}
    for j,row in enumerate(pixels):
        y = 6-j + (2 if c and c.isupper() and len(pixels)==9 else 0)
        for i in columns:
            if not row & (16 >> i): continue
            x = i-lo
            box = [(x,y),(x,y+1),(x+1,y+1),(x+1,y),(x,y)]
            for a,b in zip(box,box[1:]):
                if a in edges.get(b,[]):
                    edges[b].remove(a)
                    if not edges[b]: del edges[b]
                else:
                    edges.setdefault(a,[]).append(b)
    while edges:
        start = a = next(iter(edges))
        pen.moveTo((a[0]*100,a[1]*100))
        while True:
            b = edges[a].pop()
            if not edges[a]: del edges[a]
            if b == start: break
            pen.lineTo((b[0]*100,b[1]*100))
            a = b
        pen.closePath()
    glyphs[name] = pen.glyph()
    metrics[name] = ((hi-lo+2)*100, 100 if c=='1' else 0)
font.setupGlyphOrder(list(glyphs))
font.setupCharacterMap(cmap)
font.setupGlyf(glyphs)
font.setupHorizontalMetrics(metrics)
font.setupHorizontalHeader(ascent=900,descent=-300)
font.setupNameTable(dict(familyName='Muninn',styleName='Regular'))
font.setupOS2(sTypoAscender=900,sTypoDescender=-300,usWinAscent=900,usWinDescent=300)
font.setupPost()
font.font.flavor='woff'
font.font.recalcTimestamp=False
font.font['head'].created=font.font['head'].modified=3800000000
font.save(dist/'muninn.woff')

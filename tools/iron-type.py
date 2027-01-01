"""Daudheim carved display capitals. One hexadecimal byte per pixel row."""
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

rows = """
182c4e4e4e7e4e4e4e67
7c6e6e6c786c6e6e6e7c
1c36626060606062361c
786c6666666666666c78
3e66626068786062663e
3e666260687860606070
1c366260606e6666361e
e76666667e66666666e7
3c18181818181818183c
1f06060606060666463c
e7666c7870786c6666e7
7030303030303031323e
446e7f6b636363636377
e766766e6e66666666e7
183c6666666666663c18
7c666666667c60606070
183c66666666666e3c1b
7c6666667c786c666667
3c6662603c1e0646663c
7e5a181818181818183c
e7666666666666663c18
e76666666666663c1810
77636363636b7f776322
e766663c18183c6666e7
e76666663c181818183c
7e46060c18306060627e
"""
font=FontBuilder(1200,isTTF=True)
glyphs={}
metrics={}
cmap={}
def carve(name,pattern,width):
    pen=TTGlyphPen(None)
    for y,value in enumerate(bytes.fromhex(pattern)):
        for x in range(8):
            if value & (128>>x):
                l,b=x*100,800-y*100
                pen.moveTo((l,b))
                pen.lineTo((l,b+100))
                pen.lineTo((l+100,b+100))
                pen.lineTo((l+100,b))
                pen.closePath()
    glyphs[name]=pen.glyph()
    metrics[name]=(width,0)
carve('.notdef','',500)
carve('space','',400)
cmap[32]='space'
for n,pattern in enumerate(rows.split()):
    letter=chr(n+65)
    carve(letter,pattern,550 if letter=='I' else 850)
    cmap[n+65]=letter
font.setupGlyphOrder(list(glyphs))
font.setupCharacterMap(cmap)
font.setupGlyf(glyphs)
font.setupHorizontalMetrics(metrics)
font.setupHorizontalHeader(ascent=950,descent=-250)
font.setupNameTable(dict(familyName='Daudheim Iron',styleName='Regular'))
font.setupOS2(sTypoAscender=950,sTypoDescender=-250,usWinAscent=950,usWinDescent=250)
font.setupPost()
font.font.flavor='woff'
font.save('dist/iron.woff')

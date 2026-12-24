"""Saltwind's hand-lettered display face. Each pair of hex digits is one row."""
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
letters = """
A 0e11111f111111
B 1e11111e11111e
C 0f10101010100f
D 1e11111111111e
E 1f10101e10101f
F 1f10101e101010
G 0f10101711110f
H 1111111f111111
I 07020202020207
J 0701010111110e
K 11121418141211
L 1010101010101f
M 111b1515111111
N 11191915131311
O 0e11111111110e
P 1e11111e101010
Q 0e11111115120d
R 1e11111e141211
S 0f10100e01011e
T 1f040404040404
U 1111111111110e
V 11111111110a04
W 1111111515150a
X 11110a040a1111
Y 11110a04040404
Z 1f01020408101f
a 00001e010f110f
b 10101e1111111e
c 00000f1010100f
d 01010f1111110f
e 00000e111f100e
f 0304040f040404
g 00000f1111110f010e
h 10101e11111111
i 01000101010101
j 010001010101010106
k 101011121c1211
l 02020202020201
m 00001a15151515
n 00001e11111111
o 00000e1111110e
p 00001e1111111e1010
q 00000f1111110f0101
r 00000b0c080808
s 00000f100e011e
t 04040f04040403
u 0000111111110f
v 00001111110a04
w 0000111115150a
x 0000110a040a11
y 00001111110f01010e
z 00001f0204081f
0 0e11111319110e
1 040c040404040e
2 1e01010e10101f
3 1e01010e01011e
4 02060a121f0202
5 1f10101e01011e
6 0f10101e11110e
7 1f010204080808
8 0e11110e11110e
9 0e11110f01011e
! 01010101010001
? 0e110102040004
. 00000000000001
, 0000000000000102
' 01010200000000
- 0000000f000000
+ 0004041f040400
/ 01010204081010
: 00000100000100
& 0c12140815120d
""".strip()
data={c:bytes.fromhex(rows) for c,rows in [s.split() for s in letters.splitlines()]}
data[' ']=bytes(7)
f=FontBuilder(1000,isTTF=True)
cmap={ord(c):"s"+str(ord(c)) for c in data}
f.setupGlyphOrder(['.notdef']+list(cmap.values()))
f.setupCharacterMap(cmap)
metrics={'.notdef':(500,0)}
glyphs={'.notdef':TTGlyphPen(None).glyph()}
for c,rows in data.items():
    p=TTGlyphPen(None)
    w=max(rows).bit_length()
    if c==' ': w=2
    for j,row in enumerate(rows):
        for i in range(w):
            if row & (1<<(w-1-i)):
                x=(i*100); y=(6-j)*100
                p.moveTo((x,y)); p.lineTo((x,y+100)); p.lineTo((x+122,y+100)); p.lineTo((x+122,y)); p.closePath()
    glyphs[cmap[ord(c)]]=p.glyph()
    metrics[cmap[ord(c)]]=(w*100+155,0)
f.setupGlyf(glyphs)
f.setupHorizontalMetrics(metrics)
f.setupHorizontalHeader(ascent=820,descent=-240)
f.setupNameTable({'familyName':'Saltwind','styleName':'Regular'})
f.setupOS2(sTypoAscender=820,sTypoDescender=-240,usWinAscent=820,usWinDescent=240)
f.setupPost()
f.font.flavor='woff'
f.save('dist/saltwind.woff')

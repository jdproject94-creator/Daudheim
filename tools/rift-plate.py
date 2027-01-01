"""Bake stereographic sky faults for the eclipse. Requires NumPy, Pillow and SciPy."""
import random
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter
rng=random.Random(417)
n=1536
lines=Image.new('L',(n,n))
draw=ImageDraw.Draw(lines)
def fault(a,b,w,depth,branch=True):
    x,y=a;u,v=b
    if not depth:
        draw.line((a,b),255,max(1,round(w)))
        return
    k=rng.uniform(-.205,.205)
    m=((x+u)/2+k*(y-v),(y+v)/2+k*(u-x))
    fault(a,m,w*rng.uniform(.77,1.16),depth-1,branch)
    fault(m,b,w*rng.uniform(.74,1.26),depth-1,branch)
    if branch and depth>=3 and rng.random()<.65:
        j=rng.choice([-1,1])*rng.uniform(.35,.9)
        fault(m,(m[0]+.44*(u-x)+j*(v-y),m[1]+.44*(v-y)-j*(u-x)),w*.22,depth-1,False)
# Broken edges of two major plates and several smaller shears.
for w,path in [
 (20,[(-14,9),(-47,24),(-86,21),(-143,63),(-217,48),(-330,112),(-452,110),(-805,321)]),
 (15,[(14,-4),(53,-21),(91,-12),(139,-32),(206,-83),(308,-81),(440,-178),(810,-215)]),
 (9,[(-7,-16),(-27,-51),(-17,-89),(-60,-146),(-54,-204),(-174,-433),(-119,-801)]),
 (7,[(13,11),(58,24),(88,65),(157,63),(249,134),(280,209),(709,637)]),
 (5,[(-44,21),(-64,57),(-114,87),(-129,164),(-281,364),(-331,810)]),
 (5,[(87,-13),(116,-102),(190,-139),(262,-296),(729,-614)]),
 (6,[(-146,62),(-199,-22),(-316,-41),(-552,-274),(-794,-298)])]:
    for i,(a,b) in enumerate(zip(path,path[1:])):
        fault(tuple(x+n//2 for x in a),tuple(x+n//2 for x in b),w*(.4 if not i else 1),5 if i<4 else 7)
noise=np.random.default_rng(815).standard_normal((n,n),dtype=np.float32)
def cloud(s):
    v=gaussian_filter(noise,s,mode='wrap')
    return v/v.std()
edge=np.asarray(lines)>0
d=distance_transform_edt(~edge)-distance_transform_edt(edge)
vein=d+cloud(1)*.65+cloud(4)*.9
smoke=cloud(2)*.09+cloud(6)*.105+cloud(19)*.11+cloud(42)*.08
glow=gaussian_filter(np.exp(-abs(d)/13),8)+.4*gaussian_filter(np.exp(-abs(d)/22),29)
plate=np.stack([.5-vein/48,glow,.5+smoke],axis=2)
Image.fromarray(np.uint8(np.clip(plate,0,1)*255)).save('dist/sky-rifts.png')

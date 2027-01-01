"""Bake the two stone reliefs from original paths. Run at repo root with Pillow, NumPy and SciPy."""
from pathlib import Path
from math import sin,cos,pi
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates

rng=np.random.default_rng(90213)
TAU=2*pi
# Paths stay in the original design units. Rasterise each cut at its final
# texel density before weathering, computing normals and tracing horizons.
def canvas(w,h,scale):
 global relief,draw,W,H,S
 S=scale
 W,H=round(w*S),round(h*S)
 relief=Image.new('L',(W,H),142)
 draw=ImageDraw.Draw(relief)

def line(points,w,h):
 draw.line([(round(x*S),round(y*S)) for x,y in points],h,max(1,round(w*S)),joint='curve')
def shape(points,h):
 draw.polygon([(round(x*S),round(y*S)) for x,y in points],h)
def disc(x,y,r,h):
 draw.ellipse(tuple(round(v*S) for v in (x-r,y-r,x+r,y+r)),h)
def boss(x,y,r,n=0):
 for f,h in [(1,44),(.94,180),(.84,128),(.77,161),(.67,69)]:
  disc(x,y,r*f,h)
 if n:
  for j in range(n):
   a=TAU*j/n+pi/2
   leaf=[(x+r*d*cos(a+t),y+r*d*sin(a+t)) for d,t in [(.05,0),(.39,-2.25/n),(.65,0),(.39,1.9/n)]]
   shape(leaf,172)
   line([leaf[0],leaf[2]],2,96)
 if r>=24:
  for j in range(2*n):
   t=(j+.5)*TAU/(2*n)
   disc(x+r*.88*cos(t),y+r*.88*sin(t),1.6,59)
 disc(x,y,r*.24,201)
 disc(x,y,r*.13,140)

def cord(points,width):
 for w,h in [(width+6,44),(width,173),(width-5,143),(max(1,width-10),164)]:
  if w>0:line(points,w,h)

def sweep(points,width):
 # Round the carved rails through their guide points with tangent continuity.
 p=np.asarray([points[0],*points,points[-1]],dtype=float)
 curve=[]
 for a,b,c,d in zip(p,p[1:],p[2:],p[3:]):
  for t in np.linspace(0,1,16,endpoint=False):
   curve.append(b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*b-a-3*c+d))))
 cord([*curve,points[-1]],width)

def weave(x,t,b,spread,turns,width):
 # Two ribbon beasts. Each successive crossing reverses which neck is on top.
 def path(k,lo,hi):
  return [(x+spread*cos(pi*u)*k,t+u*(b-t)/turns) for u in np.linspace(lo,hi,int(32*(hi-lo))+3)]
 for k in [-1,1]:cord(path(k,0,turns),width)
 for j in range(0,turns,2):cord(path(-1,j+.23,j+.77),width)
 for j in range(1,turns):
  boss(x,t+j*(b-t)/turns,spread*.45)

def beast(x,y,s=1,v=1,scale=1):
 # Hooked jaw, almond eye, swept ear and cheek curl. Local y follows the neck.
 def pts(p):return [(x+i*s*scale,y+j*v*scale) for i,j in p]
 outer=pts([(-23,74),(-27,44),(-22,4),(-31,-30),(-10,-18),(-1,-38),(6,-17),(20,-9),(26,6),(45,13),(51,7),(54,27),(42,39),(21,29),(11,34),(22,44),(37,44),(30,55),(14,53),(-1,46),(-3,74)])
 shape(outer,184);line(outer+[outer[0]],4,48)
 for p,w in [([(-19,69),(-13,47),(-18,20),(-12,3),(0,-6),(18,0)],4),([(-13,14),(6,4),(18,9),(9,19),(-2,21)],5),([(35,18),(47,24),(40,28)],4),([(-6,38),(6,24),(20,24),(43,34)],4),([(-12,53),(3,39),(15,48)],3),([(-14,0),(-21,-15),(-9,-8)],3)]:
  line(pts(p),max(1,round(w*scale)),42)
 for j in range(3):
  line(pts([(-10+j*5,28),(-13+j*5,35)]),2*scale,72)
 line(pts([(-4,-9),(-1,-23),(3,-11)]),2*scale,76)
 disc(*pts([(6,12)])[0],3*scale,216)
 shape(pts([(25,30),(31,33),(27,42)]),200)

def gate(x,base,idx):
 # Stone lintel, rebates, paired leaves, a slab laid across both, and a unique seal.
 def arch(w,sill,top):
  spring=top+101
  return [(x-w,sill),(x-w+9,spring+48),(x-w-2,spring+13)]+[(x-w*cos(t),spring-101*sin(t)) for t in np.linspace(0,pi,13)]+[(x+w+2,spring+13),(x+w-9,spring+48),(x+w,sill)]
 y=base-373
 for w,dy,h in [(94,0,55),(89,6,181),(84,13,99),(80,16,167),(70,28,128),(65,36,177),(59,42,46),(54,50,102),(48,58,76)]:
  shape(arch(w,base-dy*.48,y+dy),h)
 for sign in [-1,1]:
  for j in range(8):
   yy=base-44-j*24
   line([(x+sign*64,yy+6),(x+sign*75,yy-3)],4,69)
  for j in range(1,4):
   k=x+sign*j*12
   line([(k,y+65+j*10),(k,base-25)],2,48)
 line([(x,y+61),(x,base-25)],6,33)
 for a in np.linspace(.10,pi-.10,11):
  disc(x+74*cos(a),y+126-100*sin(a),3,64)
 # Chisel the joints between the voussoirs, leaving the keystone whole.
 for a in np.linspace(.2,pi-.2,10):
  line([(x+(91-k)*cos(a),y+104+1.15*k-100*sin(a)) for k in (0,19)],2.5,58)
 for d in [78,212]:
  yy=base-d
  for w,h in [(23,41),(16,148),(9,129)]:line([(x-56,yy),(x+56,yy)],w,h)
  for dx in (-40,40):disc(x+dx,yy,4,185)
 lock=base-145
 for a in [-1,1]:
  cord([(x-66,lock+a*45),(x+66,lock-a*45)],14)
  for b in [-1,1]:boss(x+66*b,lock+a*45,9)
 boss(x,lock,34,idx+3)
 for dy,width,w,h in [(0,102,18,58),(-6,99,10,184),(-19,87,9,151)]:
  line([(x-width,base+dy),(x+width,base+dy)],w,h)
 for sign in [-1,1]:
  for j in range(4):disc(x+sign*(24+j*17),base-6,2,68)

def shaft():
 canvas(768,3072,4/3)
 for sign in [-1,1]:
  def X(d):return 384+sign*d
  for d,w,h in [(65,9,76),(74,5,178),(275,9,63),(284,5,184),(362,8,55),(368,4,194)]:
   line([(X(d),260),(X(d),2664)],w,h)
  for j in range(4):
   y=2545-j*551
   gate(X(173),y,j*2+int(sign>0))
   cy=y-421
   for k in [-1,1]:
    cord([(X(173+92*k),cy-54),(X(173+66*k),cy-28),(X(173+21*k),cy-20),(X(173+9*k),cy)],10)
   boss(X(173),cy-29,18,5)
   if j<3:
    cord([(X(73),cy-60),(X(136),cy-71),(X(173),cy-58),(X(210),cy-71),(X(275),cy-60)],10)
  weave(X(323),305,2590,27,26,15)
  beast(X(333),239,-sign,1,.94)
  beast(X(333),2652,-sign,-1,.94)
  # The two animals bite the hooked crest above the uppermost door.
  cord([(X(275),283),(X(253),219),(X(213),192),(X(128),158),(X(79),103),(X(71),45)],22)
  beast(X(213),205,-sign,1,1.64)
 for off in [-1,1]:
  line([(384+off*47,114),(384+off*47,2630)],5,46)
  line([(384+off*41,157),(384+off*41,2614)],3,183)
 for i in range(5):
  y=382+i*551
  boss(384,y,26,8)
  for k in [-1,1]:
   line([(384,y+k*16),(384-29,y+k*67),(384,y+k*113),(384+29,y+k*67),(384,y+k*16)],6,70)
 bake('blade-relief',1.79)

def threshold():
 canvas(768,768,1.5)
 # Unroll one quadrant of the base. The first 2.44 metres are planar.
 # The braid continues around the curved return to the side centreline.
 x=12
 def arch(w,base):
  # The inner rebates roll around the foot of the opening. Leave the
  # outer pillars standing on the sill with room for the two bosses.
  fillet=38 if w<=172 else 12
  foot=[(x+w-fillet+fillet*sin(a),base-fillet+fillet*cos(a)) for a in np.linspace(0,pi/2,13)]
  crown=[(x-w*cos(t),362-.85*w*sin(t)) for t in np.linspace(0,pi,97)]
  return [(x-w,base)]+crown+foot[::-1]
 for w,h in [(260,39),(251,171),(243,92),(235,154),(225,57),(218,163),(172,60),(165,177),(157,91),(151,171),(145,28),(132,58),(128,23)]:
  shape(arch(w,686-max(0,165-w)*.47),h)
 def X(d):return x+d
 weave(X(195),354,671,16,5,14)
 for d in [180,210]:
  for a in np.linspace(.04,1.56,17):
   disc(X(d*cos(a)),362-d*.85*sin(a),4,55)
 for j in range(12):
  y=390+j*24
  line([(X(229),y+9),(X(245),y-3)],4,55)
 # Fine nicked inner fillet inside the wider braid.
 for y in range(386,653,14):
  line([(X(159),y+5),(X(164),y)],2,47)
 for a in np.linspace(.06,1.53,15):
  line([(X(158*cos(a)),362-134*sin(a)),(X(165*cos(a+.026)),362-140*sin(a+.026))],2,47)
 for d in [155,225,243]:
  line(arch(d,669),3,56)
 for a in np.linspace(.0,1.5,13):
  line([(X(224*cos(a)),362-190*sin(a)),(X(244*cos(a-.01)),362-208*sin(a-.01))],4,52)
 sweep([(X(195),365),(X(186),324),(X(167),274),(X(135),239),(X(104),225),(X(64),208),(X(22),205)],21)
 # Carve the heads facing inwards over the black opening.
 sweep([(X(81),191),(X(145),169),(X(209),210),(X(267),292),(X(299),365),(X(318),393)],24)
 beast(X(88),89,-1,1,1.61)
 weave(X(291),437,622,24,2,16)
 beast(X(300),365,-1,1,1.0)
 boss(X(291),654,27,6)
 boss(X(195),361,29,8)
 boss(X(195),654,27,8)
 line([(X(119),384),(X(119),661)],3,83)
 cord([(x,72),(x+45,125),(x,183)],13)
 boss(x,127,29,8)
 # Binding bands follow the rounded back of the jamb. The upper bands
 # close around a rosette, so neither neck meets a blank diagonal edge.
 for d,w,h in [(339,9,50),(348,5,169),(627,9,50),(636,5,173),(712,9,48),(719,5,164)]:
  line([(X(d),217),(X(d),662)],w,h)
 for d in [383,675]:
  weave(X(d),257,622,22,5,15)
  for yy in [230,651]:boss(X(d),yy,25,6)
 for d in (418,426,608,616):
  line([(X(d),218),(X(d),669)],5,68 if d in (418,616) else 165)
 # Two hooked heads with alternating necks set into the flank.
 weave(X(518),304,584,66,2,27)
 for s in [-1,1]:
  beast(X(518+s*59),246,-s,1,1.22)
  beast(X(518+s*59),641,-s,-1,1.22)
 boss(X(518),444,40,8)
 for yy in [292,595]:boss(X(518),yy,20,6)
 # Continuous rails crest the flank and turn into the gate surround.
 for offset in [0,19]:
  sweep([(X(123),108+offset),(X(187),127+offset),(X(253),181+offset),
        (X(303),194+offset),(X(384),178+offset),(X(488),122+offset),
        (X(548),122+offset),(X(650),178+offset),(X(724),194+offset)],10)
 boss(X(518),136,33,8)
 for d in [305,624]:
  boss(X(d),129,22,5)
 sweep([(X(302),435),(X(344),392),(X(398),378),(X(433),342),(X(460),313)],15)
 for d in [339,418]:
  boss(X(d),389 if d==339 else 358,14,5)
 for yy in [673,683]:line([(X(258),yy),(X(726),yy)],5,58 if yy==673 else 169)
 # Fold the artwork into its border padding before filtering.
 relief.paste(relief.crop((round(12*S),0,round(24*S),H)).transpose(Image.Transpose.FLIP_LEFT_RIGHT),(0,0))
 relief.paste(relief.crop((round(696*S),0,round(732*S),H)).transpose(Image.Transpose.FLIP_LEFT_RIGHT),(round(732*S),0))
 # The cut continues around the foot in geometry.
 for y in [694,717,740]:
  line([(0,y),(768,y)],17,19)
  line([(0,y+8),(768,y+8)],5,195)
  line([(0,y-9),(768,y-9)],4,159)
 bake('blade-threshold',2.72)

def visibility(z):
 # Estimate ambient visibility by integrating the horizon in eight directions.
 # Positive height rises out of the slab. Each radius increases the horizon
 # only when a more distant ridge rises above the nearer obstruction.
 radii=[round(r*S) for r in (2,4,8,14,24)]
 pad=np.pad(z,radii[-1],mode='edge')
 blocked=np.zeros_like(z)
 for i,j in [(1,0),(1,1),(0,1),(-1,1),(-1,0),(-1,-1),(0,-1),(1,-1)]:
  slope=np.zeros_like(z)
  for r in radii:
   a,b=radii[-1]+i*r,radii[-1]+j*r
   rise=(pad[a:a+H,b:b+W]-z)*(.052*S)
   np.maximum(slope,rise/(r*(i*i+j*j)**.5),out=slope)
  blocked+=slope/np.sqrt(1+slope*slope)
 return np.clip(1-blocked/8,0,1)

def write(name,channels,steps):
 data=np.stack(channels,axis=-1)
 quantized=np.round(data*steps)*255/steps
 image=Image.fromarray(np.rint(quantized).astype(np.uint8))
 image.save(Path('dist')/(name+'.webp'),lossless=True,method=3)

def bake(name,sigma):
 # Two scales of erosion, chisel scars, embedded iron and oxidised high spots.
 for _ in range(W*H//5100):
  x,y=rng.integers(W),rng.integers(H)
  for j in range(rng.integers(2,8)):
   a,b=x+rng.integers(-13,18),y+rng.integers(2,17)
   draw.line([(x,y),(a,b)],int(rng.integers(68,140)),int(rng.integers(1,4)))
   x,y=a,b
 y,x=np.indices((H,W),dtype=np.float32)
 def noise(n):
  field=rng.standard_normal((H//n+1,W//n+1),dtype=np.float32)
  return map_coordinates(field,[y/n,x/n],order=1)
 wear=noise(19)*.45+noise(5)*.25+noise(2)*.22
 field=np.asarray(relief,dtype=np.float32)
 h=map_coordinates(field,[y+wear*1.24,x+noise(9)*.76+wear*.88],mode='nearest',order=1)
 eroded=np.clip(wear*.48+noise(32)*.32-.52,0,.86)
 h=(h-142)*(1-eroded)
 z=gaussian_filter(h,sigma*.62)
 dy,dx=np.gradient(z)
 rim=np.hypot(dx,dy)
 bevel=np.clip((dx*.49+dy*.93)*.038,-.88,1.)
 scar=np.clip((z-gaussian_filter(z,6*S))/72,-1,1)
 # Retain broad baked values for distant mip levels. Blue spans the whole
 # relief from high ridges to the bottom of the cuts, including raised detail.
 worn=np.clip((rim*.027+np.maximum(z,0)*.009)*(1.+wear*.28)+scar*.23,0,1)
 shade=np.clip(.15+z*.0028+bevel*.69+scar*.19+worn*.23,0,1)
 depth=np.clip((60-z)/180,0,1)
 write(name,(shade,worn,depth),[31,31,63])
 # Tangent-space XY, with +v up (image rows increase down), and visibility.
 # The central flat encodes exactly 128 in both normal channels.
 nz=1/np.sqrt(1+(.052*rim)**2)
 write(name+'-surface',(.5-.026*nz*dx,.5+.026*nz*dy,visibility(z)),[64,64,31])

if __name__=='__main__':
 threshold()
 shaft()

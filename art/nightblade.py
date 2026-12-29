"""Night Blade. Build with Blender in background mode using this script.
The wrist controls are in camera space. All action lengths are in seconds.
The hilt can turn independently inside the weapon hand.
"""
import os,sys
sys.dont_write_bytecode=True
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from studio import *
root=obj('Blade rig')
grip=obj('Knife grip',None,root)
pivot=obj('Hilt pivot',None,grip)
guard=obj('Open left hand',None,root)
blade=Part('Edge','Parkerized steel',pivot)
guardMetal=Part('Guard','Hardware',pivot)
inlay=Part('Copper','Lacquer',pivot)
wrap=Part('Hilt','Grip tape',pivot)
# Y is the blade axis. Preserve the tip and edge used by the existing
# field dressing and food animations. Grind the fuller into both faces.
loft=[
 (6.05,-1.85,-1.26,1.83,.33),(7.5,-1.87,-1.27,1.91,.34),
 (7.92,-1.65,-1.15,1.91,.33),(8.46,-1.76,-1.13,1.91,.33),
 (8.86,-2.31,-1.12,1.91,.33),(12.6,-2.15,-1.03,1.91,.33),
 (17.8,-2.27,-1.2,1.91,.32),(20.8,-2.27,-1.12,1.87,.31),
 (22.37,-2.14,-1.04,1.86,.295),(23.1,-2.01,-.93,1.55,.28),
 (24.8,-1.62,-.61,1.29,.24),(26.6,-.97,-.17,1.105,.19),
 (28.2,-.14,.32,.97,.117),(29.8,.86,.86,.86,.001)]
# Stacked hollow grind, narrow cutting bevel and a rolled swedge.
for sign in (-1,1):
 rows=[]
 for y,a,b,c,w in loft:
  rows.append([xyz(sign*w*v,y,z) for v,z in [
   (0,a),(.083,lerp(a,b,.056)),(.19,lerp(a,b,.155)),(.57,lerp(a,b,.648)),(1,b),
   (1,lerp(b,c,.038)),(1,lerp(b,c,.418)),(.976,lerp(b,c,.45)),
   (.66,lerp(b,c,.512)),(.66,lerp(b,c,.636)),(.91,lerp(b,c,.688)),
   (1,lerp(b,c,.714)),(.971,lerp(b,c,.858)),(.324,lerp(b,c,.979)),(.186,c),(0,c)]])
 tones=['f3fbff','c0d2dc','859aab','6f889a','afbec5','3e4e5d','52636c','182127','141c22','5f7280','8d9da4','415364','617787','a0adb3','9da8ac']
 for i,(a,b) in enumerate(zip(rows,rows[1:])):
  for j,col in enumerate(tones):
   verts=[a[j],a[j+1],b[j+1],b[j]]
   if sign>0:verts.reverse()
   # Individual faces keep the grind lines sharp at grazing angles.
   face=[blade.pt(pt,tone(col,1-.17*rand.random()),pt.z,pt.y) for pt in verts]
   blade.faces.append(tuple(face))
 for r0,r1 in zip(rows[4:7],rows[5:8]):
  a=r0[8].lerp(r0[9],.59);b=r1[8].lerp(r1[9],.59)
  inlay.cyl(a+sign*.012*X,b+sign*.012*X,.051,'c28748',8)
 # Copper insert under the thumb ramp and a short three-notch maker's mark.
 for i in range(3):
  y=9.51+i*.52
  inlay.path([(sign*.345,y,-.89),(sign*.345,y+.26,-.357),(sign*.345,y,.141)],.078,'e19743' if i==0 else 'c47931',6)
 marking(guardMetal,sign,(sign*.342,7.023,-sign*.746),.515,'V-17','a6aaa0',1.04)
 for i in range(8):
  y=8.67+.371*i
  guardMetal.cyl((sign*.299,y,1.48),(sign*.098,y+.118,1.887),.082,black,8,.053,.014)
 # Small variations along the honed bevel.
 for j in range(26):
  y=9.2+12.6*rand.random();r=rand.random()
  idx=next(i for i,row in enumerate(loft) if row[0]>y)
  a,b=rows[idx-1],rows[idx];t=(y-loft[idx-1][0])/(loft[idx][0]-loft[idx-1][0])
  p=a[1].lerp(b[1],t);u=a[2].lerp(b[2],t)
  blade.cyl(p+X*sign*.006,p.lerp(u,r)+Y*(r*.093)+X*sign*.013,.014,steel,4,.003)
# Beveled guard, flared quillons, retaining pin and recessed screws.
m=guardMetal
m.loft([(5.147,0,0,2.11,1.49,black),(5.37,0,0,2.36,1.61,slate),
 (5.49,0,0,3.29,1.571,coal),(5.624,0,0,3.647,1.48,steel),
 (6.171,0,0,3.737,1.384,blue),(6.342,0,0,3.419,1.163,edge),
 (6.386,0,0,2.337,.831,steel),(6.56,0,0,2.081,.627,dark)],steel,32,axis=1,power=.52)
for s in (-1,1):
 m.box((0,6.221,s*3.413),(1.994,1.089,1.493),blue,.295,Quat(X,.415*s),n=3,wear=.115)
 for side in (-1,1):
  boltHead(m,side,1.343,5.924,s*2.493,.24,.8*s,False)
  m.cyl((side*1.081,6.281,s*3.373),(side*1.594,5.879,s*2.966),.048,edge,7)
for i in range(7):m.box((0,6.071+(i-3)*.115,3.886+.055*(i-3)),(1.559,.068,.126),dark,.023,Quat(X,.415))
# Palm swell with braided grip. Crossings alternate over and under.
wrap.loft([(y,0,0,r*1.11,r,c) for y,r,c in [
 (-6.7,1.52,dark),(-6.08,1.619,dark),(-5.59,1.523,rub),(-4.31,1.39,steel),
 (-.68,1.498,coal),(3.754,1.413,steel),(4.752,1.528,dark),(5.41,1.532,black)]],rub,24,axis=1,power=.83)
for s in (-1,1):
 for j in range(8):
  strand=[]
  for i in range(87):
   t=i/86;y=lerp(-5.95,5.1,t)
   a=.25*pi*j+2.79*s*pi*t
   r=1.531+.067*s*cos(8*a)+.061*cos(y*.82)
   strand.append(xyz(r*cos(a),y,1.125*r*sin(a)))
  wrap.path(strand,.132,('373d38' if j%2 else '293334') if s>0 else '22292a',7,1,grain=.09)
for y in (-6.012,5.026):
 for dy,r,h,col in [(-.263,1.769,.28,coal),(-.079,1.801,.081,'c18548'),(.038,1.82,.131,pewter),(.178,1.777,.138,steel)]:
  target=inlay if col=='c18548' else m
  target.cyl((0,y+dy-h*.5,0),(0,y+dy+h*.5,0),r,col,28,lip=.029,wear=.05)
m.box((0,-6.61,0),(2.89,1.071,3.615),coal,.349,n=3,wear=.164)
m.ring((0,-7.969,0),X,1.397,.406,steel,48,12)
for s in (-1,1):
 inlay.ring((s*.371,-7.969,0),X,1.401,.078,'b98347',44,7)
 m.ring((s*.256,-7.969,0),X,1.122,.073,black,36,7)
for part in (blade,guardMetal,inlay,wrap):part.mesh()
from blade_hands import *
leftKeys=fit_glove(guard,True)
rightKeys=fit_glove(grip,False)
cuffL=obj('CuffL',None,root);sleeve(cuffL,-1)
cuffR=obj('CuffR',None,root);sleeve(cuffR,1)

# The garment has a real elbow. Both sections keep constant length, with
# overlapping gathers and a rounded canvas patch at the bend.
def upper_arm(parent,sign):
 # Compress the loose material into the elbow. A flat open end would
 # protrude past the upper sleeve when the arm is bent.
 forearm=parent.children[0].data
 for item in forearm.vertices:
  v=item.co
  if -v.y>23.8:
   t=S(-v.y,23.8,31.64)
   factor=1-.807*t*t
   v.x*=factor;v.z*=factor
 forearm.update()
 pivot=obj('ElbowL' if sign<0 else 'ElbowR',None,parent)
 coat=Part('CoatL' if sign<0 else 'CoatR','Twill',pivot)
 rows=[(-5.51,0,0,1,1,'333931'),(-4.8,0,0,3.19,3.19,'414639'),(-3.37,0,0,5.017,5.017,'353b31')]
 for i in range(72):
  z=-2.602+.52*i
  r=6.18+.049*z+.182*cos(.48*z)
  rows.append((z,0,0,r,r,'505543' if z<14 else '43493c'))
 def fold(p,color,i,j,a,z):
  radius=(.349*cos(2.03*z+.943*sin(a*3)+.14*cos(5*a-1.1*z))+.273*sin(3*a+.8*z)+.25*cos(7*a-.26*z)+.112*sin(9*a+z*1.27))*S(z,-5,-1)
  return p+xyz(radius*cos(a),radius*sin(a),0),tone(color,.791+.373*radius)
 coat.loft(rows,web,28,warp=fold)
 for j in [-1,1]:
  a=j*.91
  seam=[(r*sin(a),r*cos(a),z) for r,z in [(6.217,.389),(6.572,5.7),(6.661,9.232),(6.834,14.255),(7.406,24.311)]]
  coat.path(seam,.148,'414537',7,2)
  coat.path([xyz(*pt)+xyz(.18*j,.056,0) for pt in seam],.066,'76735c',6,2)
 coat.mesh(hard=1.36)
 return pivot
elbowL=upper_arm(cuffL,-1)
elbowR=upper_arm(cuffR,1)

def basis(socket,knuckles):
 z=(socket-knuckles).normalized()
 x=Y.cross(z).normalized()
 return Matrix((x,z.cross(x),z)).to_quaternion()
rightBasis=basis(WR,MR);leftBasis=basis(WL,ML)

# Key the hilt and palm, not the knife tip. Columns are normalized phase,
# hand position, palm angles, elbow pole offsets, and forearm roll.
# There are separate lead and trailing poses at each change of direction.
idle=(20.33,-11.52,-36.19,3.23,35.7,38.95,15.2,-11.1,9.2)
guarded=(-18.98,-15.39,-36.344,13.49,-43.58,-122.56,8.3,1.48,-39.5)
rest=(0,*idle);end=(1,*idle);left=(0,*guarded);last=(1,*guarded)
# Determined from the plane of each blade pose. Fractional frame
# compensation is applied below after sampling at the export rate.
def contact(z,p,h,b,dp,dh,t):
 q=rot(*map(math.radians,(p,h,b)))@rightBasis
 v=q@xyz(0,21,-2.14)
 return (.43,-v.x,-v.y,z,p,h,b,dp,dh,t)
# Direct diagonal. Sweep through the reticle at speed, then trail the
# point below the outgoing line as the forearm returns to the near side.
sweep=[rest,
 (.076,21.681,-10.79,-35.556,4.21,34.671,36.536,15.12,-10.24,8.474),
 (.174,26.685,-8.41,-33.741,6.497,30.11,18.158,14.198,-8.014,2.833),
 (.252,30.42,-6.687,-34.49,7.014,27.273,-2.77,13.607,-6.6,-8.133),
 (.305,30.811,-6.614,-37.225,5.061,29.842,-12.323,13.228,-6.415,-13.981),
 (.357,26.173,-9.37,-45.836,1.16,37.25,-13.17,13.534,-6.41,-15.11),
 contact(-54.86,-5.7,51.5,-4.25,14.7,-6.47,-11.146),
 (.504,-7.674,-21.175,-54.312,-9.122,59.188,15.217,15.3,-6.73,1.712),
 (.559,-15.529,-23.302,-50.38,-10.713,60.901,29.227,14.81,-5.78,12.23),
 (.599,-16.57,-23.467,-47.473,-10.941,60.744,35.013,14.587,-5.319,15.885),
 (.683,-9.33,-22.826,-41.778,-7.139,56.111,42.111,15.211,-5.67,17.26),
 (.797,9.893,-17.501,-35.813,-1.097,43.017,47.317,15.246,-8.541,16.488),
 (.891,18.575,-11.732,-35.461,3.909,35.44,42.029,15.245,-10.6,10.313),
 (.941,20.439,-11.15,-36.22,3.904,34.984,38.553,15.13,-11,9),end]
# The return comes from underneath on a different plane. No repeated
# wind-up pose or mirror transform at either end of the swing.
back=[rest,
 (.111,13.085,-15.25,-35.412,1.077,40.88,45.04,15.3,-9,13.89),
 (.214,-.548,-19.82,-40.628,-3.24,46.06,55.788,14.514,-5.36,25.322),
 (.274,-4.54,-19.981,-43.401,-1.57,37.958,63.271,13.063,-1.35,30.124),
 (.329,-4.796,-18.241,-46.366,1.858,19.796,66.308,11.457,3.414,33.394),
 (.377,-.359,-15.191,-50.215,7.319,-4.877,64.667,8.093,10.48,34.344),
 contact(-54.674,14.92,-22.1,58.764,5.176,18.06,32.03),
 (.484,20.348,-7.023,-53.578,15.055,-23.51,47.604,5.473,17.38,28.31),
 (.532,29.37,-5.593,-47.018,12.22,-19.91,38.528,8.359,14.866,24.81),
 (.587,33.597,-5.704,-40.565,9.94,-3.68,31.536,11.298,10.757,20.287),
 (.637,33.205,-6.46,-37.72,8.084,6.541,28.345,13.65,6.143,17.653),
 (.719,29.005,-7.08,-34.832,6.746,18.608,28.7,15.35,-2,13),
 (.848,21.781,-11.438,-35.814,3.38,33.67,36.166,15,-10,8.95),
 (.918,19.939,-11.839,-36.419,2.744,36.589,39.543,15.35,-11,9.5),end]
# Local pivot driven independently of the knuckles. The tip travels on
# the far side of the hand, with the edge and grip moving as one piece.
# Open the finger pads before the lateral shift, then reform the grasp.
seat=-.41
def change_hand(t):
 opening=gate(t,.001,.043,.17,.208)+gate(t,.676,.726,.891,.94)
 rotation=gate(t,.066,.152,.761,.864)
 slip=gate(t,.032,.065,.148,.179)+gate(t,.716,.758,.861,.899)
 tuck=gate(t,.057,.078,.139,.158)+gate(t,.745,.774,.846,.872)
 shift=xyz(-(4.93-.931*tuck)*slip,seat*rotation,-.215*slip)
 return shift,Quat(X,-pi*rotation),opening,rotation,tuck

# The first beat seats the handle. Carry the wrist above the eye line,
# drop through the reticle, arrest briefly and lift clear before returning.

inverted=xyz(0,seat-29.8,-.86)
def downbeat(z,p,h,b,dp,dh,t):
 q=rot(*map(math.radians,(p,h,b)))@rightBasis
 v=q@inverted
 return (.43,-v.x,-v.y,z,p,h,b,dp,dh,t)
thrust=[rest,
 (.044,19.93,-12.54,-35.52,2.13,36.33,35.74,15.3,-10.4,9),
 (.098,21.57,-12.858,-34.12,1.14,40.04,24.32,14.9,-8.7,6.6),
 (.157,23.26,-6.01,-35.36,11.65,46.81,3.73,12.6,-6.55,1.7),
 (.204,24.59,2.92,-36.91,28.2,50.39,-8.36,6.42,-3.33,-4.05),
 (.256,25.21,11.4,-38.19,44.28,51.44,-9.56,-1.4,-1.14,-7.56),
 (.297,24.796,18.14,-39.559,55.17,52.348,-4.31,-7.689,.54,-6.898),
 (.333,23.49,26.358,-41.971,64.52,52.11,3.69,-13.413,1.571,-4.254),
 (.362,21.75,32.536,-44.16,70.33,51.654,10.284,-16.69,2.12,-.921),
 (.38,20.115,34.129,-45.511,71.642,51.476,13.872,-17.33,2.378,.749),
 (.401,16.57,32.111,-48.816,70.114,52.069,14.284,-17.38,2.878,2.847),
 downbeat(-54.14,63.16,53.531,10.02,-14.768,3.046,4.18),
 (.472,6.807,13.31,-58.546,52.291,51.94,3.18,-11.79,3.844,2.618),
 (.514,5.367,5.013,-59.376,43.276,48.871,-3.136,-8.543,4.568,-1.451),
 (.539,5.511,4.33,-59.049,41.72,47.381,-5.201,-7.534,4.88,-2.913),
 (.583,6.294,5.013,-57.442,42.48,46.623,-5.103,-7.71,5.322,-3.328),
 (.645,9.716,9.207,-50.848,46.508,47.549,-2.07,-7.824,4.782,-3.286),
 (.694,16.268,11.059,-44.469,44.597,47.977,.695,-5.371,3.95,-1.592),
 (.736,20.892,8.432,-40.802,36.267,46.44,3.432,-.881,1.738,.367),
 (.791,23.463,-.324,-36.29,20.417,42.852,10.731,5.739,-3.181,2.867),
 (.858,23.162,-11.126,-33.498,4.427,38.41,20.587,13.964,-8.231,4.809),
 (.896,22.007,-13.124,-33.662,1.266,36.525,31.416,15.448,-10.149,7.512),
 (.958,20.154,-11.218,-36.326,3.561,35.46,39.726,15.227,-11.196,9.574),end]

quick=[(0,24.5,-50,-24,-16,29,61,11,-6,21),
 (.094,26.93,-44.3,-25,-12.61,22,59.85,11,-4,24),
 (.159,29.279,-29.09,-28.199,-8.53,19.82,53.335,12.1,-2,22.47),
 (.238,32.048,-18.41,-33.16,-4.516,19.525,41.709,13,-1.67,17),
 (.302,32.627,-15.83,-36.976,-2.663,19.768,37.33,13.2,-1.1,15),
 (.371,28.868,-12.863,-45.497,.728,25.41,40.279,12.2,-4,17),
 contact(-54.667,3.48,39.802,58.35,10.9,-5.81,24.07),
 (.486,3.838,-6.277,-55.291,4.995,51.114,68.172,11.3,-5.18,30.12),
 (.55,-6.664,-5.944,-49.068,6.173,53.53,75.138,11.867,-4.901,32.61),
 (.604,-8.256,-6.617,-43.764,6.36,57.179,74.281,12.505,-4.483,32.74),
 (.683,-3.684,-12.346,-37.838,1.546,56.242,68.153,13.7,-6.581,30),
 (.801,12.928,-22.921,-30.332,-7.54,43.803,52.496,15,-9.07,25),
 (.905,25.787,-39.054,-23.861,-19.019,31.194,45.387,15.3,-8,19),
 (1,29.644,-50.369,-18.3,-23,27.771,46.041,14.6,-7.84,18)]
draw=[(0,24.86,-48.92,-19,-21,27,62,12,-8,22),
 (.17,25.04,-40.56,-21.08,-17.19,26.06,56.61,12.9,-8,20.8),
 (.376,24.609,-21.28,-28.808,-7.51,27.121,42.421,14,-8,13),
 (.58,21.477,-11.452,-35.721,3.766,33.784,35.122,15,-10.46,8),
 (.699,20.191,-10.667,-36.602,4.712,36.262,36.486,15.1,-11.01,8.6),
 (.826,20.058,-11.18,-36.435,3.68,36.358,39.12,15.1,-11.243,9.43),end]
run=[rest,(1,18.81,-15.834,-33.046,-2.74,39.04,53.245,13.882,-9.402,17)]
# The free hand shifts weight before the weapon arm and floats home
# slightly later. Curl phases are keyed separately from its location.
reach=(-16.717,-13.523,-39.24,17.01,-43.844,-112.3,7.11,1.1,-35.511)
near=(-22.91,-21.678,-27.01,14.75,-29.61,-94.926,9.44,-3.97,-29.54)
hide=(-24.384,-24.31,-23.677,15.63,-24.43,-84.63,10.6,-3.119,-27)
sweepL=[left,(.159,*reach),
 (.259,-17.332,-14.015,-38.318,16.55,-42.55,-111.267,7.633,-1.041,-35),
 (.383,-19.393,-18.749,-32.247,14.91,-30.57,-102.773,8.88,-4,-32),
 (.477,*near),(.62,*hide),(.784,-22.615,-21.995,-28.661,14,-26.647,-96.561,9.537,-3.941,-30),
 (.926,-19.317,-15.382,-36.541,14.317,-43.296,-121.737,8.286,-2.281,-39),last]
backL=[left,(.146,*near),(.278,*hide),(.436,*near),
 (.576,-17.372,-15.971,-35.889,14.882,-34.496,-113.37,8.71,-2,-36.841),
 (.721,*reach),(.895,-17.258,-15.334,-37.237,14.199,-36.2,-121.561,8.26,-2.45,-39),last]
thrustL=[left,
 (.101,-18.266,-14.32,-37.832,16.22,-43.85,-115.12,7.4,1.24,-36.703),
 (.23,-16.422,-11.152,-40.37,20.606,-42.445,-102.264,6.941,.044,-31.817),
 (.313,-15.882,-10.927,-41.186,21.256,-40.603,-98.555,6.797,-1.21,-30.816),
 (.379,-17.063,-12.922,-39.145,18.852,-38.714,-98.547,7.04,-1.83,-30.924),
 (.466,-21.734,-17.88,-33.029,13.517,-32.329,-103.382,9.24,-3.379,-30.233),
 (.564,-22.225,-19.914,-29.912,11.792,-28.415,-104.834,9.781,-4.467,-31.412),
 (.705,-20.72,-17.496,-33.337,14.682,-32.993,-110.717,9.966,-4.076,-34.602),
 (.844,-18.872,-14.83,-36.89,15.945,-40.587,-119.929,8.48,-1.45,-38.945),
 (.941,-18.769,-15.153,-36.59,13.61,-43.832,-122.675,8.31,.582,-39.786),last]
quickL=[(0,-19,-43,-22,9,-29,-76,9,-3,-21),
 (.143,-18.514,-24.323,-29.017,10.316,-30.04,-95,9,-3.3,-32),
 (.289,-17.34,-16.745,-35.19,13.38,-33.541,-113.9,9,-3.6,-36.13),
 (.373,-18.857,-17.136,-34.507,13.082,-32.469,-109,9,-4.13,-35),
 (.539,*near),(.73,*hide),(1,-17,-42,-23,10,-29,-93,10,-5,-24)]
drawL=[(0,-17.81,-33.55,-24,7,-27.1,-90,8,-2,-29.14),
 (.275,-18.723,-23.71,-30.379,9,-29.361,-99.411,9,-3,-33.425),
 (.503,-17.291,-16.669,-35.927,13.413,-35,-116.378,8.2,-2.6,-37.73),
 (.656,-17.26,-15.089,-37.408,14.823,-37.051,-123.613,8,-2,-39.8),last]
runL=[left,(1,-21.24,-18.59,-33.412,12.85,-29.382,-98.627,8.811,-1,-30.67)]


def link(a,b,trim,lead,mid):
 return [(u-.43,*p) for u,*p in a if .43<=u<=trim]+mid+[(u+.57,*p) for u,*p in b if lead<=u<=.43]
cross=link(sweep,back,.559,.269,[
 (.214,-15.372,-23.16,-46.311,-9.989,60.12,38.64,14.71,-4.41,15.93),
 (.398,-6.078,-20.677,-38.618,-4.55,52.118,45.365,15.33,-4.55,15.412),
 (.606,-3.182,-18.243,-37.806,-2.632,48.065,50.455,15.073,-4.19,21.738),
 (.727,-4.675,-18.853,-39.59,-3.267,46.481,56.962,14.95,-3.774,25.348)])
crossL=[(0,*move(sweepL,.43)),(.163,*hide),(.519,-21.342,-19.221,-29.512,14.97,-27,-97.61,9.6,-4.16,-30.394),
 (.784,*hide),(1,*move(backL,.43))]
returnCut=link(back,sweep,.587,.242,[
 (.258,31.422,-6.293,-36.306,8.519,11.917,29.769,14.992,1.774,14.013),
 (.429,25.648,-8.664,-33.237,6.059,23.245,32.269,14.7,-6.412,11.2),
 (.577,24.261,-9.551,-33.214,5.298,27.822,29.392,13.348,-7.817,6.566),
 (.701,26.001,-8.747,-33.721,6.25,30.194,18.79,14.219,-8.001,3.464)])
returnL=[(0,*move(backL,.43)),(.308,*reach),(.49,-16.8,-14.441,-38.71,15.68,-36.72,-119,7.6,-3.6,-37),
 (.73,*reach),(.824,*move(sweepL,.254)),(.953,*move(sweepL,.383)),(1,*move(sweepL,.43))]
# Short, zero-phase smoothing of the authored spacing. Keep planted
# endpoints and the deliberate fast middle of the swing.
def ease_lanes(track,t):
 if t<=0 or t>=1:return move(track,t)
 delta=min(.012,.42*t,.42*(1-t))
 poses=[move(track,t+step*delta) for step in (-2,-1,0,1,2)]
 return [sum(x*w for x,w in zip(lane,[1,4,6,4,1]))/16 for lane in zip(*poses)]
def solve(track,t,left=False):
 values=ease_lanes(track,t)
 p,h,b,dp,dh,tw=map(math.radians,values[3:])
 palm=rot(p,h,b)@(leftBasis if left else rightBasis)
 pole=rot(p+dp,h+dh,tw)
 return V(values[:3]),palm,pole
# The upper arm leads from the shoulder. Find the two-link elbow nearest
# the animated pole, with a soft pull on the clavicle near full extension.
def arm(cuff,elbow,wrist,pole,side):
 reach=S(-wrist.z,30,58)
 crossing=S(-wrist.x*side,-14,9)
 shoulder=xyz(side*(18-4.8*reach-6.8*crossing),-22.8+2.1*reach,6-15.8*reach-2.07*crossing)
 axis=pole@Z
 # Ease the shoulder in its socket to maintain the line through the palm.
 upper=wrist+axis*27-shoulder
 shoulder+=upper.normalized()*max(-6.8,min(6.8,(upper.length-30)*.803))
 anchor=shoulder-wrist
 r=min(56.86,max(4.1,anchor.length));along=anchor.normalized()
 height=(r*r+27**2-30**2)/(2*r)
 across=(axis-along*axis.dot(along)).normalized()
 target=(along*height+across*sqrt(max(0,27**2-height**2))).normalized()
 correction=axis.rotation_difference(target)
 factor=min(1,math.radians(6.5)/max(.00001,correction.angle))
 q=Quat().slerp(correction,factor)@pole
 pos=wrist+(q@Z)*27
 upper=q.inverted()@(shoulder-pos).normalized()
 if upper.z<-.83:
  upper.z=-.83;upper.normalize()
 place(cuff,wrist,q,key=True)
 place(elbow,(0,0,27),Z.rotation_difference(upper),key=True)

scene.render.fps=120
takes={};frame=0
for name,sec,rh,lh in [('Slash',.55,sweep,sweepL),('Backhand',.55,back,backL),('Thrust',.84,thrust,thrustL),
                       ('Quick',.72,quick,quickL),('Draw',.23,draw,drawL),('Across',.55,cross,crossL),
                       ('Outside',.55,returnCut,returnL),('Run',.16,run,runL)]:
 n=round(sec*scene.render.fps)
 takes[name]=[frame,n]
 scene.timeline_markers.new('Downstab' if name=='Thrust' else name,frame=frame)
 if name=='Thrust':
  for nmark,label in [(11,'Roll'),(22,'Reverse grip'),(38,'Apex'),(54,'Settle'),(82,'Regrip')]:
   scene.timeline_markers.new(label,frame=frame+nmark)
 attack=name in ('Slash','Backhand','Thrust','Quick')
 if attack:scene.timeline_markers.new(('Downstab' if name=='Thrust' else name)+' • contact',frame=frame+round(n*.43))
 if name in ('Across','Outside'):scene.timeline_markers.new(name+' • link',frame=frame+round(n*.57))
 # Resolve the contact at the exact interpolated time used by the game.
 if attack:
  t=.43*n;a=int(t)
  p0,q0,_=solve(rh,a/n);p1,q1,_=solve(rh,(a+1)/n)
  at=p0.lerp(p1,t-a)+q0.slerp(q1,t-a)@(inverted if name=='Thrust' else xyz(0,21,-2.14))
 for j in range(n+1):
  u=j/n;scene.frame_set(frame+j)
  rp,rq,rf=solve(rh,u);lp,lq,lf=solve(lh,u,True)
  if attack:
   rp-=gate(u,.262,.398,.461,.588)*xyz(at.x,at.y,0)
   pressure=.275+.725*gate(u,.021,.264,.52,.864)
   wait=.045 if name=='Backhand' else .158
   outer=.658+.287*gate(u,wait,.418,.55,.846)
   inner=.428+.411*gate(u,wait+.061,.493,.592,.954)
  elif name=='Draw':
   pressure=.275+.603*(1-S(u,.38,.891));inner=.428+.304*(1-S(u,.27,.756));outer=.658+.296*(1-S(u,.345,.857))
  elif name=='Run':
   pressure=.275+.495*S(u,0,1);inner=.428+.322*S(u,.18,1);outer=.658+.269*S(u,0,.898)
  else:
   pressure=1-.426*gate(u,.094,.454,.498,.848)
   outer=.934-.273*gate(u,.161,.498,.557,.796)
   inner=.747-.302*gate(u,.243,.537,.612,.899)
  place(grip,rp,rq,key=True);place(guard,lp,lq,key=True)
  slide,turn,opened,under,tuck=change_hand(u) if name=='Thrust' else (zero,Quat(),0,0,0)
  place(pivot,slide,turn,key=True)
  if name=='Thrust':
   pressure=.275+.725*gate(u,.179,.265,.58,.764)
   outer=.658+.291*gate(u,.284,.438,.597,.905)
   inner=.428+.448*gate(u,.314,.473,.58,.95)
  morph(rightKeys,[pressure*(1-opened),opened*tuck,under*(1-opened),opened*(1-tuck)])
  morph(leftKeys,[inner,0,outer])
  arm(cuffL,elbowL,lp+lq@WL,lf,-1)
  arm(cuffR,elbowR,rp+rq@WR,rf,1)
 frame+=n+2
scene.frame_end=frame-2
root['clips']=json.dumps(takes)
root['wristR']=list(WR);root['wristL']=list(WL)


for a in bpy.data.actions:
 for fc in a.fcurves:
  for k in fc.keyframe_points:k.interpolation='LINEAR'
scene.frame_set(0)
if not draft:
 bake({'Edge','Guard','Copper','Hilt','Right'})
 for name in ('Left','SleeveL','SleeveR','CoatL','CoatR'):bake({name})
bpy.ops.export_scene.gltf(filepath=os.path.join(outdir,'knife.glb'),export_format='GLB',export_animations=True,
 export_animation_mode='SCENE',export_frame_step=1,export_frame_range=True,export_force_sampling=True,export_extras=True,
 export_materials='NONE',export_vertex_color='ACTIVE',export_active_vertex_color_when_no_material=True,
 export_yup=True,export_morph=True,export_morph_normal=True,export_try_sparse_sk=False,export_cameras=False)
camera_and_lights()
scene.frame_set(0);bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(outdir,'Night-Blade.blend'),compress=True)

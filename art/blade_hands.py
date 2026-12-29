"""Close-view gloves for the Night Blade, in the handle and free-palm frames.
Units are cm. The wrist, finger roots and sewn panels share the same surface.
"""
from studio import *
from math import copysign, radians, exp, tanh

WR=xyz(1.88,-4.26,6.96)
WL=xyz(-5.733,-2.111,5.663)
MR=xyz(3.12,.055,-.84)
ML=xyz(-2.948,.14,-1.193)
lining='20231f'; rubber='282d2c'; piping='171b19'; suede='514f40'; stitch='b4a789'
olive='686852'; welt='84806a'; flap='393e36'
def superellipse(x,p=.79):return copysign(abs(x)**p,x)
def bump(t,c,w):return exp(-((t-c)/w)**2)
def threadline(k,surface,a,b,n,base=None,shade=stitch,r=.027):
 if base:k.path([surface(lerp(a,b,i/n)) for i in range(n+1)],.061,base,6,1)
 for i in range(n):
  k.cyl(surface(lerp(a,b,(i+.08)/n)),surface(lerp(a,b,(i+.66)/n)),r,shade,5)

def digit(k,pp,r,normal,thumb=False):
 # The seam and contact pads are part of the same moving cross sections.
 pts=list(map(V,pp))
 rr=[r*m for m in ([1.144,1.198,1.082,1.02,.966,.947,.887,.743,.017] if thumb else [1.07,1.066,1,.982,.915,.926,.856,.685,.024])]
 ref=normal.copy();n=33;norm=[];side=[]
 for j in range(n):
  u=j*.25
  tangent=(curve(pts,u+.027)-curve(pts,u-.027)).normalized()
  ref=(ref-tangent*ref.dot(tangent)).normalized()
  norm.append(ref);side.append(tangent.cross(ref))
 def surface(u,a,bias=0):
  edge=superellipse(sin(a),.84)
  back=superellipse(cos(a),.83)
  g=curve(rr,u)
  wrinkle=.025*sin(11*u+sin(2*a))*cos(4*a+u)
  seam=sum(bump(u,t,.108) for t in (2.337,3.961,5.594))
  ridges=.071*bump(u,2.005,.364)+.049*bump(u,4.239,.261)
  g*=1+wrinkle-.079*seam+ridges
  return curve(pts,u)+curve(norm,u*4)*back*(g*(1 if back>0 else .89)+bias)+curve(side,u*4)*edge*(g*.974+bias)
 rows=[]
 for i in range(n):
  u=i*.25;ring=[]
  for j in range(14):
   a=j*pi/7
   shade=(olive if u<2.27 else suede if u<5.58 else flap) if cos(a)>.13 else rubber if cos(a)>-.45 else '353732'
   wrinkle=1-.394*(bump(u,2.312,.154)+bump(u,3.89,.151)+bump(u,5.58,.142))
   ring.append(k.pt(surface(u,a),tone(shade,(.971+.128*cos(a)+.071*sin(u*8+3*a))*wrinkle),u,a*r))
  rows.append(ring)
 k.span(rows)
 # Soft knuckle caps and transverse compression pleats on the back.
 for left,right in ((.81,2.282),(2.49,3.737),(4.169,5.341)):
  rows=[]
  for i in range(7):
   t=i/6;u=lerp(left,right,t)
   width=.772*(.46+.54*sin(t*pi)**.62)
   rows.append([k.pt(surface(u,a*width,(-.045 if j in (0,6) or i in (0,6) else .095+.063*sin(pi*t)*cos(a))),rubber if j in (0,6) or i in (0,6) else '454738',u,a) for j,a in enumerate([-1,-.88,-.63,0,.63,.88,1])])
  k.faces.extend((a[j],a[j+1],b[j+1],b[j]) for a,b in zip(rows,rows[1:]) for j in range(6))
  for t in (.37,.63):
   u=lerp(left,right,t)
   k.path([surface(u,a,.145) for a in [-.46,-.25,0,.25,.46]],.048,'767562' if t<.5 else lining,6,1)
 for a in (-1.237,1.237):
  k.path([surface(.54+i*.25,a,.012) for i in range(27)],.042,lining,5,1)
  threadline(k,lambda t:surface(t,a*.889,.029),.94,6.73,11,shade='908972')
 for t in (2.302,3.952,5.594):
  k.path([surface(t,a,.011) for a in [-1.236,-.847,-.389,0,.389,.847,1.236]],.032,piping,5,2)
 for t in (4.469,4.774,5.059,6.163):
  k.path([surface(t,pi+a,.019) for a in [-.843,-.427,0,.427,.843]],.043,'1e211f',5,1)

def palm(k,left):
 # The palm widens at the metacarpal heads and cups into the handle.
 # Its radial and ulnar borders have separate contours.
 s=-1 if left else 1
 if left:
  line=[WL,xyz(-5.294,-1.703,4.601),xyz(-4.447,-.952,3.092),xyz(-3.701,-.37,1.551),xyz(-3.258,.07,.019),ML,xyz(-2.667,.127,-1.81)]
  width=[2.914,3.18,3.59,4.187,4.288,4.165,3.712]
  thick=[2.49,2.659,2.521,2.197,1.918,1.434,.867]
  angles=[.21,.24,.256,.178,.082,-.069,-.058]
 else:
  line=[WR,xyz(2.276,-3.552,5.813),xyz(2.724,-2.579,4.417),xyz(3.093,-1.762,3.091),xyz(3.464,-.878,1.264),MR,xyz(2.695,.027,-1.479)]
  width=[2.94,3.273,3.889,4.204,4.361,4.15,3.699]
  thick=[2.431,2.49,2.424,2.015,1.746,1.364,.89]
  angles=[.562,.519,.406,.32,.017,-.219,-.228]
 def surface(u,a,bias=0):
  h=superellipse(cos(a));d=superellipse(sin(a))
  q=curve(angles,u)
  tangent=(curve(line,u+.05)-curve(line,u-.05)).normalized()
  w=xyz(0,cos(q),sin(q));normal=w.cross(tangent).normalized()*(-s)
  # Keep the knuckle surfaces convex through the finger sockets.
  normal=normal.lerp(X*s,S(u,2.71,4.441)*.826).normalized()
  heel=bump(u,2.09,1.144)*(.719*bump(h,.48,.477)+.295*bump(h,-.675,.347))*max(0,-d)
  leather=.046*cos(9.14*u+sin(3*a+1.291))*sin(4*a+u)-.137*bump(u,1.036+.156*h,.157)
  cup=.459*(h*h)*S(u,1.33,4.89)
  return curve(line,u)+w*h*(curve(width,u)+bias)+normal*((curve(thick,u)+heel+leather+bias)*d-cup)
 rows=[]
 for j in range(31):
  u=j/5
  row=[]
  for i in range(32):
   a=i*pi/16
   col=olive if sin(a)>.33 else flap if sin(a)>-.09 else suede
   row.append(k.pt(surface(u,a),tone(col,(.895+.121*sin(5*a+1.32*u))*(1-.196*bump(u,1+.148*cos(a),.18))),a*3.1,u*1.75))
  rows.append(row)
 k.span(rows,flip=left)
 def surfacePanel(u0,u1,mid,radius,lift,col):
  rows=[]
  for j in range(12):
   q=j/11
   u=lerp(u0,u1,q);a=mid+.037*sin(4*q)
   wid=radius*(.79+.21*sin(q*pi)**.64)
   rr=[]
   for i in range(11):
    t=i*.2-1
    high=min(1,min(i,10-i,j,11-j)*.849)
    outside=i in (0,10) or j in (0,11)
    off=-.043 if outside else lift*(.54+.46*high)*(1-.41*t*t)+.084*sin(q*pi)
    col0=piping if outside else '34382e' if i in (1,9) or j in (1,10) else col
    rr.append(k.pt(surface(u,a+t*wid,off),col0,t*2.6,u*2))
   rows.append(rr)
  for a,b in zip(rows,rows[1:]):
   for i in range(10):
    pts=[a[i],a[i+1],b[i+1],b[i]]
    k.faces.append(tuple(pts[::-1] if left else pts))
 surfacePanel(.531,3.91,1.571,1.127,.215,'64644e')
 surfacePanel(.741,4.938,-1.61,1.073,.126,'37392f')
 for side in [-1,1]:
  a=1.57+side*1.206
  k.path([surface(i*.264,a) for i in range(1,20)],.087,lining,6,2)
  threadline(k,lambda t:surface(t,a+side*.056,.062),.49,4.69,15)
  k.path([surface(i*.189+.59,1.57+side*.697,.212) for i in range(16)],.084,rubber,6,2)
  threadline(k,lambda t:surface(t,1.57+side*.621,.288),.94,3.377,10)
 # Rubber metacarpal guard with four separate raised islands.
 for j,a in enumerate([.61,1.278,1.869,2.511]):
  scale=[.314,.309,.304,.314][j]
  v=[.139,-.041,.024,.306][j]
  surfacePanel(2.604-v,5.683-v,a,scale,.486,'333932')
  for n in range(3):
   u=3.11+.214*n-v
   k.path([surface(u,a+t,.536) for t in (-.129,-.061,.03,.146)],.051,welt,6,1)
  k.path([surface(u-v,a,.59) for u in (3.871,4.214,4.589,4.913)],[.028,.087,.089,.034],piping,7,2)
 # Stitched heel and a worn amber identification tab.
 for j in range(4):
  a=1.34+j*.146
  k.path([surface(u,a,.276) for u in (1.243,1.529,2,2.21)],.105,'b97638' if not j else rubber,7,2)
 for j in range(3):
  a=-1.41+.14*j
  k.path([surface(u,a,.189) for u in (1.426,1.798,2.392,2.56)],.053,lining,6,2)
 return line


def hand(left,pose,parent):
 k=Part('Left' if left else 'Right','Gloves',parent)
 ctr=palm(k,left)
 starts=[]
 for j in range(4):
  y=[3.146,1.043,-1.036,-2.997][j]
  r=[1.061,1.082,1.014,.919][j]
  if left:
   # The smaller fingers curl inward first. Two independent shape
   # channels keep the index/thumb from closing in sync with the pair.
   active=pose=='Catch' or (pose=='Inner' and j<2) or (pose=='Outer' and j>=2)
   p=xyz(-3.133+.089*j,y,[-1.246,-1.498,-1.27,-.602][j])
   angles=([18,29,34,42][j],[19,28,32,36][j],[9,13,16,17][j])
   if active:angles=([39,50,54,63][j],[58,62,64,68][j],[28,32,36,37][j])
   a,b,c=angles
   reach=[.97,1.035,.954,.804][j];spread=[.122,.018,.004,-.068][j]
   pp=[p]
   for i,(da,h) in enumerate(zip([a*.84,a,a+.15*b,a+.895*b,a+b,a+b+.84*c,a+b+c,a+b+c],[1.46,1.334,1.007,1.095,1.119,1.005,.722,.528])):
    theta=radians(da)
    pp.append(pp[-1]+xyz(sin(theta),spread+(j-1)*.028*S(i,2,6),-cos(theta))*h*reach)
   if pose=='Catch' and not j:
    pp=[p,(-2.38,3.115,-2.351),(-1.528,2.933,-3.728),(-.172,2.769,-4.618),(1.025,2.481,-4.839),(2.041,2.171,-4.311),(2.454,2.004,-3.926),(2.693,1.938,-3.657),(2.827,1.886,-3.375)]
  else:
   # An asymmetric closed wrap, with the palm heel meeting the last two pads.
   p=xyz([2.984,3.16,3.045,2.817][j],y,[-1.392,-1.094,-.592,.122][j])
   f=[.044,.112,.192,.391][j]
   pp=[p,(2.339,y+.029,-2.414+f),(1.144,y+.066,-2.988+f*.433),
       (-.098,y+.044,-3.124+f*.57),(-1.734,y+.056,-2.438+f*.16),
       (-2.619,y+.011,-1.184-f*.457),(-2.721,y-.021,.287-f*.81),
       (-2.303,y-.062,1.237-f*1.134),(-1.768,y-.149,1.787-f*1.295)]
   pp=[V(pt)+xyz(-(1-S(i,5,8))*.09,.097*(.85-j),-.164+.106*j)*S(i,0,3) for i,pt in enumerate(pp)]
   if pose=='Clasp':
    pp=[pt+xyz(.148,-.052,-.074)*S(i,3,7) for i,pt in enumerate(pp)]
   if pose=='Release':
    # Uncurl the fingertips first, keeping the leather on the far edge
    # of the handle until the thumb has cleared the other side.
    dz=[.08,0,.136,.297][j];spread=[.055,.016,-.011,-.057][j]
    pp=[p,(2.463,y,-2.455),(1.474,y,-3.125),(.246,y,-3.653),
        (-.897,y,-3.953),(-2.07,y,-4.12),(-3.206,y,-4.038),
        (-4.082,y,-3.82),(-4.674,y,-3.429)]
    pp=[V(pt)+xyz(.095*j+.154,i*spread,dz+.302)*S(i,0,5) for i,pt in enumerate(pp)]
   elif pose=='Roll':
    dz=[.14,0,.092,.481][j];spread=[.076,.016,-.017,-.068][j]
    pp=[p,(2.321,y,-2.365),(1.358,y,-2.962),(.121,y,-3.215),
        (-.906,y,-3.04),(-1.47,y,-2.137),(-1.706,y,-.968),
        (-1.689,y,.118),(-1.402,y,.676)]
    pp=[V(pt)+xyz(.097*j+.107,i*spread,dz)*S(i,0,4) for i,pt in enumerate(pp)]
   elif pose=='Reverse':
    pp=[pt+xyz(.042,-.067-.05*j,.075-.047*j)*S(i,0,4) for i,pt in enumerate(pp)]
  digit(k,pp,r,-X if left else X)
  starts.append(p)
 # Thumb opposition is continuous from the heel to the last knuckle.
 if left:
  thumb=[(-4.097,.013,3.527),(-3.131,1.613,3.045),(-1.994,2.748,2.111),(-.529,3.593,1.322),(.789,4.356,.641),(1.784,4.522,-.097),(2.287,4.443,-.907),(2.634,4.273,-1.602),(2.906,4.084,-2.172)]
  if pose=='Inner':thumb=[V(p)+xyz(.223,-.518,.529)*S(i,1,7) for i,p in enumerate(thumb)]
  if pose=='Catch':
   thumb=[(-4.271,.137,3.609),(-3.202,1.114,2.89),(-1.791,1.861,2.207),(-.588,2.339,1.684),(.871,2.209,1.033),(1.877,2.11,.321),(2.379,1.97,-.602),(2.618,1.916,-1.493),(2.716,1.891,-1.851)]
  padLine=[(-5.22,-1.868,4.987),(-3.933,-.784,3.301),(-2.947,.21,1.863),(-2.522,1.28,1.162),(-1.542,2.223,.519)]
 else:
  thumb=[(1.729,-1.389,5.766),(.397,.477,4.702),(-.719,1.914,3.863),(-1.842,2.784,3.355),(-2.976,3.364,2.812),(-3.832,3.444,1.816),(-4.277,3.297,.625),(-4.36,3.132,-.326),(-4.237,2.936,-1.045)]
  if pose=='Clasp':thumb=[V(p)+xyz(.146,-.33,-.242)*S(i,2,8) for i,p in enumerate(thumb)]
  if pose=='Release':
   thumb=[(1.729,-1.389,5.766),(.588,-.106,5.576),(-.371,.711,5.724),(-1.38,1.564,5.686),(-2.763,2.244,5.529),(-3.817,2.641,5.161),(-4.696,2.947,4.855),(-5.287,3.051,4.484),(-5.593,3.071,4.158)]
  elif pose=='Roll':
   thumb=[(1.729,-1.389,5.766),(.891,.56,4.943),(.156,2.016,4.042),(-.29,3.439,3.675),(-.722,4.157,2.721),(-1.139,4.455,1.462),(-1.06,4.394,.261),(-.969,4.029,-.542),(-.798,3.561,-1.157)]
  elif pose=='Reverse':
   thumb=[(1.729,-1.389,5.766),(.414,.481,4.774),(-.66,2.1,3.912),(-1.726,3.38,3.23),(-2.591,4.52,2.745),(-3.132,5.065,1.778),(-3.274,5.266,.577),(-3.194,5.302,-.407),(-2.921,5.083,-1.105)]
  padLine=[(1.927,-3.868,6.367),(1.568,-2.259,5.118),(1.311,-.324,4.279),(.525,1.428,3.577),(-.734,2.976,3.072)]
  k.path([(1.623,-4.142,6.816),(.865,-3.666,5.061),(.415,-3.343,3.745),(-.471,-2.299,2.974),(-1.219,-1.529,2.343)],[1.451,1.952,1.859,1.407,.876],flap,16,3,Z,.959,.021)
 k.path(padLine,[1.791,2.46,2.263,1.982,.883],flap,18,4,Z,.944,.022)
 k.path([ctr[2],ctr[3].lerp(V(thumb[2]),.51),thumb[2],thumb[3],thumb[4]],[1.757,1.989,1.631,1.476,.996],suede,16,3,Z,.948,.019)
 digit(k,thumb,1.189,(Y-X*.41).normalized(),True)
 # Stitch along the thumb saddle, following the moving tendons.
 pts=list(map(V,thumb))
 for side in (-1,1):
  q=[pt+(Z*.83-X*.51)*(.904-i*.03)+Y*(side*.348) for i,pt in enumerate(pts[:5])]
  k.path(q,[.038,.078,.081,.077,.021],lining,7,3)
  threadline(k,lambda t:curve(q,t)+Z*.087,.44,3.494,10,shade=welt)
 for j in range(3):
  center=starts[j].lerp(starts[j+1],.5)
  toward=(xyz(.483,0,-1.04) if left else xyz(-.729,0,-.77))
  k.path([center+Z*1.34,center,center+toward],[.97,.741,.302],flap,10,2,X,.974)
 return k
def fit_glove(parent,left):
 names=['Inner','Catch','Outer'] if left else ['Clasp','Roll','Reverse','Release']
 k=hand(left,'Rest',parent)
 o=k.mesh([(n,hand(left,n,parent)) for n in names],hard=1.435)
 return o.data.shape_keys.key_blocks


"""R.O.G.U.E. | First person arms, Vesna Hollow
blender -b -t 2 --factory-startup --python-exit-code 1 --python art/lineup.py -- OUTPUT pm
Use the internal weapon key (see models below). Add --draft for a quick preview.
A normal build saves an editable, self-contained .blend plus an animated GLB.
"""
import os, sys
sys.dont_write_bytecode=True
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from studio import *
from choreography import animate

# designation, housing, accents, lamp, sight, sight height, tip, fore-end, eye relief,
# grip reach, feed width/depth/height/curvature, action type, duration, ready transform.
models={
 'pm':('PM','475058','703c2e','ffbe76','post',2.43,13.27,0,31.5,0,1.48,3.41,9.18,0,'heel',1.39,(10.76,-10.43,-41,.106,.172,-.076)),
 'falcon':('F9 Falcon','58554e','a17c4d','ff5533','reflex',3.99,17,0,28,0,2.03,3.54,10.27,0,'drop',1.17,(11.58,-11.17,-42.21,.113,.182,-.038)),
 'kestrel':('Kestrel SD','46594b','2d3536','97ffbf','post',2.97,31,0,29,0,1.89,3.42,9.92,0,'overhand',1.31,(11.06,-10.88,-43,.096,.16,-.062)),
 'vektor':('Vektor K-41','59604a','393f36','ffb768','post',5.17,44,29,21.5,21.11,2.89,6.29,17.43,.216,'rock',1.64,(11.87,-11.47,-31.6,.071,.174,-.069)),
 'grom':('Grom-12','583531','8c5036','ff6744','rib',4.59,58,35,22,25.45,3.75,7.47,15.64,.079,'lug',2.35,(13.3,-12.98,-32.56,.08,.177,-.117)),
 'berkut':('Berkut RPK-42','464f43','807455','ffc878','reflex',6.4,67,36,21,27.26,4.08,6.4,21.46,.237,'heavy',2.96,(12.82,-14.23,-33.53,.096,.155,-.084)),
 'jackal':('J7 Jackal','97826b','615240','88ffde','prism',6.97,60,38,18.7,26.67,3.04,7.2,15.69,.081,'side',2.07,(13.07,-14.42,-32.48,.09,.183,-.066)),
 'wraith':('M41 Wraith','526475','363f4c','ff9e48','post',5.18,53,33,21.5,25.66,2.86,6.3,18.04,.131,'pad',1.64,(12.53,-12.34,-31.77,.086,.156,-.061)),
 'volk':('Volk S-40','694331','955735','fa603d','scope',7.16,64,32,16.65,23.11,2.98,6.27,11.78,.147,'sweep',1.93,(13.55,-15.9,-33.9,.092,.161,-.045)),
 'lynx':('Lynx XR-42','4d656c','91a6a7','78ebfc','scope',7.38,79,44,16.6,29.7,3.01,7.14,8.29,.066,'straight',2.26,(13.23,-16.44,-35.18,.096,.145,-.057)),
 'ulf':('AK-42 Ulf','92552f','d6aa62','ffae31','reflex',6.4,61,32,21,24.03,2.89,6.26,18.44,.354,'arc',1.94,(12.24,-13.43,-32.5,.099,.143,-.115)),
 'norn':('Norn-12','895234','cf9d5b','ffc54a','bead',3.58,68.46,33,23,24.87,0,0,0,0,'hinge',2.17,(11.67,-11.68,-32.06,.083,.158,-.072)),
 'brine':('Brine-12','435b63','c37d41','fa6e36','reflex',6.4,54,32,21.7,24.34,3.79,7.42,16,.0,'drum',3.31,(13.58,-14.34,-34.38,.093,.184,-.092)),
 'lance':('Lance M5','415565','b5c0bf','ffac49','prism',6.97,66,41,17.2,28.49,2.83,6.3,11.54,.068,'lever',1.84,(12.86,-14.24,-33.57,.091,.161,-.051)),
 'rook':('Rook 9S','504043','988f79','ff7654','reflex',6.4,47,28,22,20.43,2.87,6.13,15.87,.177,'hook',1.61,(11.53,-12.7,-31.38,.08,.165,-.107)),
 'eiger':('Eiger A7','515c48','b59e72','ffcb70','scope',7.38,86,48,16.24,31.21,2.93,7.17,6.32,.049,'turn',2.59,(13.93,-17.05,-35.73,.088,.169,-.046))
}
id=sys.argv[sys.argv.index('--')+2]
title,coat,trim,led,sight,H,length,end,relief,palmZ,width,depth,height,bend,action,duration,hip=models[id]
ispm=action in ('drop','overhand','heel')
wood=id in ('ulf','volk','norn')
east=id in ('vektor','berkut','ulf','volk','rook','grom')
long=id in ('jackal','lynx','eiger')
norn=id=='norn'
drum=id=='brine'
slug=drum or id=='grom'
manual=action in ('turn','straight')
silenced=id in ('rook','volk','kestrel')
tube=sight in ('prism','scope')
bore=.62 if norn else 1.22 if slug else 0
rand.seed(4711+list(models).index(id)*37)
root=obj('Rig')
def pivot(name,where=(0,0,0),parent=root):return place(obj(name,None,parent),where)
slide=pivot('Slide')
carrier=pivot('Feed')
trigger=pivot('Shoe',(0, -2.32 if ispm else -3.37,-3.32))
latch=pivot('Catch')
factory=pivot('Sights',parent=slide if ispm or norn else root)
grip=pivot('Grip');support=pivot('Support')
wrL=pivot('CuffL');wrR=pivot('CuffR')
# Per-finish batches keep draw calls independent of the number of small fittings.
walnut=mat('Oiled timber',.025,.49);materials['Oiled timber']=walnut
parts={}
def part(name,finish='Parkerized steel',parent=root):
 p=Part(name,finish,parent);parts[name]=p;return p
g=part('Receiver');h=part('Fittings','Hardware');p=part('Furniture','Moulded resin')
w=part('Walnut','Oiled timber');t=part('Bindings','Grip tape')
a=part('Carrier','Parkerized steel',slide);j=part('Paddle','Hardware',latch)
m=part('Magazine','Moulded resin',carrier);u=part('Rounds','Lacquer',carrier)
tape=part('Tape','Grip tape',carrier)
s=part('Optic','Hardware',factory);f=part('Sight paint','Luminous paint',factory)
light=part('Enamel','Luminous paint')
c=part('Trigger','Hardware',trigger)
pair=(-1,1)
brass='c7964f';umber='452319';gilt='d5a967'
meta=dict(id=id,title=title,H=H,tip=-length,bore=bore,relief=relief,end=end,sight=sight,
 led=int(led,16),magFoot=dict(height=height,width=width,depth=depth,bend=bend),action=action)
def ring(k,y,z,r,thick,col,n=28,x=0):k.ring((x,y,z),Z,r,thick,col,n,6)
def disc(k,x,y,z,r,col,d=.09):
 k.cyl((x,y,z),(x,y,z+d),r,col,16,lip=min(.035,d*.24))
def pin(k,x,y,z,r,col,axis=Y):
 q=xyz(x,y,z);k.cyl(q,q+axis*.16,r,col,12,lip=.027)
def rail(k,y,start,stop,wid=2.14):
 k.box((0,y-.23,(start+stop)/2),(wid*.86,.43,start-stop+.48),blue,.08,wear=.11)
 for i in range(round((start-stop)/1.018)+1):
  z=start-i*1.018
  k.loft([(z+.263,0,y,wid*.45,.111),(z+.217,0,y,wid*.5,.162),(z-.194,0,y,wid*.5,.162),(z-.257,0,y,wid*.461,.113)],steel,12,power=.44,warp=lambda p,col,i,*args:(p,blend(col,bright,.08*rand.random() if i in (0,3) else 0)))
def striation(k,y,z,d,r,pitch,n,base,x=0):
 for i in range(n):
  angle=i*2*pi/n
  k.rod(z,z+d,pitch,base,6,x+r*cos(angle),y+r*sin(angle),.013,.065)
def checkers(k,x,y,z,d,hgt,clr,n=12):
 for side in pair:
  for i in range(n):
   yy=y+i*hgt/n
   for basis in pair:
    dz=(yy-y)*-.19
    k.cyl((x*side,yy,z+dz-d/2),(x*side,yy+.76*basis,z+dz+d/2),.035,clr,5)
def timber(v,c,i,j,a,z):
 band=sin(a*9.19+z*.134+.267*sin(z*.66)+.2*sin(7*a))
 return v,tone(c,1+.13*band+.088*sin(19*a+z*.268)+.077*sin(39*a+.59*z+.14*sin(z)))
def finish(k,x,y,z,n,lenZ,col):
 # Interrupted edge wear and drag marks around latches and exposed rails.
 for i in range(n):
  yy=y+rand.uniform(-.162,.162);zz=z-rand.random()*lenZ
  k.cyl((x,yy,zz),(x,yy+rand.uniform(-.071,.071),zz-rand.uniform(.057,.754)),rand.uniform(.005,.022),col,4)
def gripFrame():
 # A flared backstrap, relieved finger panels and individual trigger shoe.
 scale=.88 if ispm else 1
 dep= .921 if id in ('pm','rook') else 1.037 if id in ('grom','berkut') else 1
 bottom=-11.13 if id=='pm' else -12.32 if ispm else -13.84
 q=w if wood else p
 col=trim if id=='pm' else coat if wood else '303534' if east else '323639'
 rows=[(bottom,2.398,0,2.116,1.452,dark),(bottom+.283,2.357,0,2.328,1.65,col),(bottom+.773,2.291,0,2.241,1.631,col),(-9.46,1.711,0,2.284,1.563,col),(-7.151,1.24,0,2.03,1.477,col),(-5.633,.92,0,2.066,1.456,col),(-4.616,.716,0,2.219,1.514,col),(-3.39,.51,0,2.357,1.578,col),(-2.29,.35,0,2.432,1.321,col)]
 q.loft([(y,z*scale,x,d*dep,r*scale,v) for y,z,x,d,r,v in rows],col,32,1,.667,warp=timber if wood else None)
 checkers(q,1.511*scale,bottom+1.081,2.16,2.821,-5.616-bottom,tone(col,1.31),14)
 for side in pair:
  boltHead(h,side,1.56*scale,bottom+2.59,1.906,.327,.866)
  if id=='pm':
   h.cyl((1.32*side,-6.326,1.085),(1.423*side,-6.326,1.085),.991,umber,24)
   for i in range(5):
    ang=i*2*pi/5;to=ang+4*pi/5
    h.cyl((1.43*side,-6.326+.697*cos(ang),1.085+.697*sin(ang)),(1.43*side,-6.326+.697*cos(to),1.085+.697*sin(to)),.069,'b77849',6)
  if id=='ulf':
   pt=xyz(1.59*side,-8.642,1.622)
   for aa,bb in [((-2.27,.423),(2.27,-.423)),((0,0),(1.36,-1.543)),((0,0),(1.36,1.173)),((-1,.2),(.36,-1.343)),((-1,.2),(.36,1.373))]:
    h.cyl(pt+xyz(0,*aa),pt+xyz(0,*bb),.071,gilt,6)
 floor=-5.94 if ispm else -6.9
 g.path([(0,-2,-1.241),(0,floor+1.167,-1.42),(0,floor+.163,-2.07),(0,floor,-3.53),(0,floor+.124,-5.391),(0,floor+.847,-6.117),(0,-2.12,-6.4)],.184,steel if not wood else '655846',10,3,X,3.27)
 c.path([(0,0,0),(0,-.56,.096),(0,-1.279,.025),(0,-1.932,-.43),(0,-2.157,-.736)],[.318,.285,.219,.18,.078],pewter if not norn else gilt,10,3,X,1.464)
 if norn:c.path([(0,-.036,-1.386),(0,-1.313,-1.245),(0,-1.958,-1.654)],.183,steel,9,3)
 if not wood and id!='pm':
  c.box((0,-1.209,-.185),(.209,1.572,.281),coal,.09,Quat(X,.162))
gripFrame()

def muzzle(start):
 # Vary the exposed barrel assembly as well as the muzzle silhouette.
 tip=-length
 def rod(b,e,r,c,n=24,r2=None):g.rod(b,e,r,c,n,0,bore,.047,.068,r2)
 if silenced:
  radius={'kestrel':1.73,'volk':2.045,'rook':1.927}[id]
  rod(tip,start+.47,radius-.114,coal,36)
  for i in range(3):
   z=start-i*.346
   rod(z-.31,z,radius+.108,steel if i!=1 else dark)
  striation(h,bore,start-1.783,1.11,radius+.046,.057,32,pewter)
  n=6 if id=='volk' else 3 if id=='kestrel' else 4
  gap=(start-tip-2.87)/n
  for x in range(n):
   z=tip+1.14+x*gap
   rod(z,z+gap-.062,radius,'373e40' if x%2 else '31363a',32)
   rod(z,z+.113,radius+.033,slate)
   if id=='rook':striation(h,bore,z+.05,gap-.202,radius-.006,.052,13,pewter)
  rod(tip,tip+.904,radius+.055,steel,32)
  rod(tip-.028,tip+.046,radius-.114,ink,28)
  for x in range(6):
   a0=x*pi/3
   g.box(((radius-.04)*cos(a0),bore+(radius-.04)*sin(a0),tip+.414),(.24,.267,.722),dark,.061,Quat(Z,a0))
  ring(h,bore,tip,radius-.266,.091,pewter)
  return
 rad=.91 if ispm else 1.259 if slug else 1.024 if manual else .815
 rod(start,tip+.031,rad,'3f4548',28)
 if ispm:
  rod(tip+.061,tip+.363,rad+.06,pewter)
 elif slug:
  for i in range(5):rod(tip+.618*i,tip+.618*i+.53,rad+.164,blue if i%2 else slate)
  rod(start,tip+5.847,.783,dark)
  h.rod(start,tip+5.294,.833,slate,24,0,-.968,.08,.1)
  g.rod(tip+5.147,tip+6.848,1.02,blue,22,0,-.968,.104)
  g.box((0,.077,start-3.411),(2.353,2.77,2.911),blue,.255,n=2)
 else:
  collar=5.8 if manual else 4.2
  rod(tip+collar,start,rad+.13,steel,32)
  for j0 in (1,1.28,1.66,collar-.167):
   rod(tip+j0,tip+j0+.141,rad+.213,pewter)
  if manual:
   striation(h,0,tip+collar+.81,start-tip-collar-1.06,rad+.031,.147,11,blue)
  if east or id=='wraith':
   rod(start-1.327,start+.551,rad+.46,blue)
   h.rod(start-2.93,-19,.496,steel,20,0,1.54,.073,.046)
   g.box((0,.996,start-1.132),(1.911,2.291,2.18),steel,.186)
  rod(tip,tip+collar,rad+.336,blue,28)
  if long or id in ('lance','berkut'):
   g.box((0,0,tip+collar*.454),((3.59 if manual else 2.793),2.519,collar*.979),steel,.393,n=2,wear=.13)
   for sign in pair:
    for i in range(3):
     h.box((sign*(1.787 if manual else 1.386),0,tip+.596+collar*i/3.51),(.095,1.693,collar*.167),ink,.047,Quat(Y,-.063*sign))
  else:
   for i in range(6):
    a0=pi*i/3
    g.box(((rad+.32)*sin(a0),(rad+.32)*cos(a0),tip+1.727),(.391,.174,2.744),ink,.079,Quat(Z,-a0))
  rod(tip-.048,tip+.21,rad+.347,coal,26)
 rod(tip-.061,tip,.8*rad,black,26)
 ring(h,bore,tip-.042,.816*rad,.044,nickel)

def pistol():
 compact=id=='pm'; falcon=id=='falcon'
 front=-12.997 if compact else -16.718 if falcon else -15.893
 r=1.308 if compact else 1.574 if falcon else 1.463
 top=1.659 if compact else 1.764
 aft=3.044 if compact else 3.273
 color=blue if compact else coat
 g.loft([(z,0,y,xx,yy) for z,y,xx,yy in [(3.671,-1.487,.714,.429),(2.925,-1.798,1.206,.877),(.844,-1.798,r,1.229),(-4.831,-1.957,r,.906),(-6.262,-1.845,r,.971),(front+.381,-1.738,r-.293,.671),(front+.129,-1.617,r-.356,.498)]],coal if falcon else color,24,power=.458)
 # Faceted slide with a crowned top and grooves cut into both rear shoulders.
 a.loft([(z,0,.214,r*mul,hh,clr) for z,mul,hh,clr in [(front,.819,1.047,steel),(front+.291,.957,1.326,color),(front+.618,1,1.381,color),(-6.42,1,1.423,color),(-4.413,1,1.423,color),(-.251,1,1.409,color),(aft-.348,1,1.406,color),(aft,.852,1.317,slate)]],color,32,power=.754 if compact else .356)
 a.box((0,top-.135,(aft+front)*.5),(.772 if compact else 2.107,.221,aft-front-.41),blue if not falcon else '686452',.078,n=2,wear=.09)
 a.box((.367,1.387,-4.75),(2.162,.68,3.373),ink,.236,n=2)
 a.box((.584,.978,-4.57),(1.83,1.26,3.329),black,.156,n=2)
 g.box((.21,1.245,-4.526),(1.682,.901,3.137),trim if falcon else slate,.176,n=2,wear=.143)
 for sign in pair:
  a.box((sign*(r-.076),-.664,(front+aft)/2),(.211,.164,aft-front-.449),slate,.051,wear=.125)
  for k in range(10 if compact else 8):
   z=aft-.476-k*(.286 if compact else .387)
   a.box((sign*(r-.02),.224,z),(.129,1.493,.137 if compact else .209),dark if k%2 else steel,.052,Quat(X,.044 if compact else .334),n=1,wear=.085)
  if not compact:
   for k in range(6):
    z=front+1.026+k*.468
    a.box((sign*r,.269,z),(.094,1.496,.258),blue,.044,Quat(X,.39),n=1,wear=.086)
    if falcon:a.box((sign*.825,1.59,z),(.368,.09,.28),ink,.042,Quat(Y,sign*.342))
   for k in range(4):
    g.box((0,-2.366,front+1.482+k*1.054),(2.307,.341,.659),steel,.082)
   g.box((sign*1.397,-3.131,-1.481),(.36,.954,1.276),blue,.152)
  for yy,zz in [(-1.683,2.194),(-1.803,-4.228),(-1.939,-.34)]:
   boltHead(h,sign,r-.088,yy,zz,.189,.628,False)
  finish(a,-sign*(r+.017),-.57,aft-1.22,13,abs(front)-1.98,edge)
  if compact:
   a.cyl((sign*1.291,.433,1.792),(sign*1.607,.433,1.792),.513,blue,20,lip=.088)
   a.box((sign*1.582,.528,.927),(.379,.589,1.971),pewter,.105,Quat(X,.217),wear=.117)
   a.cyl((sign*1.313,.568,.471),(sign*1.346,.568,.471),.147,'c35032',16)
 # Back plate and hammer, serrations, slide stop.
 disc(a,0,.33,aft-.007,.946 if compact else .762,dark,.126)
 for i in range(7):a.box((0,-.381+.206*i,aft+.124),(1.191,.103,.068),pewter,.028)
 if compact or id=='kestrel':
  h.cyl((-.34,-.62,aft+.174),(.34,-.62,aft+.174),.778,coal,20,lip=.071)
  h.box((0,.184,aft+.704),(.67,.48,1.362),steel,.082,Quat(X,-.529),n=2)
  for i in range(5):h.box((0,.244+i*.107,aft+.388+i*.168),(.721,.168,.089),pewter,.042)
 if compact:
  j.box((0,0,0),(1.504,.451,.825),steel,.105)
 else:
  j.box((0,0,0),(.37,.42,2.342),steel,.078,wear=.113)
  if id=='kestrel':j.cyl((0,0,0),(.624,0,0),.173,slate,12,lip=.026)
  for i in range(6):j.box((-.191,.041,.88-.282*i),(.125,.347,.112),edge,.044)
 marking(a,-1,(-r-.015,-.099,-6.57),.481,'P-18' if compact else 'F9' if falcon else 'S-9',bright)
 muzzle(front)
 # Magazine origin at the heel, matching the existing extender sockets.
 m.box((0,0,0),(width+.903,.657,4.678),rub,.193,Quat(X,-.169),n=2,wear=.117)
 m.box((0,.289,.029),(width+.57,.231,4.286),slate,.081,Quat(X,-.17))
 m.loft([(y,-y*.196,0,.484*depth,w0*width) for y,w0 in [(.176,.535),(.728,.515),(height-1.164,.491),(height-.274,.409),(height,.32)]],steel,16,1,.284)
 for sign in pair:
  for i in range(2 if compact else 5):
   y0=1.87+i*1.273
   m.cyl((sign*width*.483,y0,.733-y0*.198),(sign*width*.525,y0,.733-y0*.198),.163,black,10)
  m.box((sign*.63,height-.273,-height*.184),(.172,.69,2.795),pewter,.069)
 u.rod(-height*.196-1.11,-height*.196+1.308,.48,brass,20,0,height,.044)
 u.rod(-height*.196-1.611,-height*.196-1.104,.163,'b86943',16,0,height,.051,0,.441)
 meta.update(heel=[0,-11.134 if compact else -12.271,2.093],latch=[0,-10.886,4.528] if compact else [-1.695,-1.409,.356],
             charge=2.681 if compact else 3.191,rear=aft)
 if falcon:meta['counter']=['Slide',.282,aft+.194,1.733,.921]


def stock():
 if wood:
  ash= '9e6539' if id=='ulf' else coat
  rows=[(2.59,-.671,1.658,1.702),(4.352,-1.377,1.905,2.37),(7.171,-1.957,1.667,2.197),(9.097,-1.981,1.676,2.156),(12.673,-2.53,2.128,3.181),(15.318,-2.939,2.393,3.867),(22.864,-3.761,2.57,4.929),(25.7,-4.03,2.48,5.442)]
  w.loft([(z,0,y,r,u0) for z,y,r,u0 in rows],ash,36,power=.748,warp=timber)
  for z,col,r in [(25.55,trim,2.516),(25.844,umber,2.62),(26.24,dark,2.64)]:
   p.box((0,-4.067,z),(r*2,10.517,.592),col,.282,Quat(X,.059),n=2)
  if id!='ulf':
   for i in range(8 if norn else 10):
    z=12.21+i*1.149
    t.loft([(zz,0,-.659,2.28+i*.032,1.713) for zz in (z,z+1.301)],['553626','472b22','61422f'][i%3],20,power=.639,twist=.0053)
    for sign in pair:h.rod(z+.234,z+.906,.053,gilt,6,sign*2.315,-.556)
  else:
   for sign in pair:
    for i in range(4):
     xx=sign*2.35
     h.cyl((xx,-3.099,16.71+i),(xx,-1.897,16.936+i),.084,'e7cca4',5)
  return
 if id in ('vektor','rook','grom'):
  g.box((0,-.76,4.177),(3.111,3.975,1.66),steel,.267,n=2)
  h.cyl((1.405,-2.518,4.202),(1.405,1.344,4.202),.491,pewter,18,lip=.11)
  for y1,y2 in ((.219,-.461),(-1.898,-7.733)):
   g.cyl((0,y1,4.424),(0,y2,25.268),.729 if id!='rook' else .597,blue,18,lip=.085)
  if id=='rook':
   for i in range(9):t.rod(7.417+i*.894,8.505+i*.894,.893,'655748' if i%2 else '796e65',20,0,.145-i*.028,.081)
  p.box((0,-4.377,25.296),(2.83,10.431,1.547),rub,.4,n=3)
 else:
  g.rod(2.73,23.575,1.501,slate,28,0,-.18,.101,.138)
  for i in range(5):g.rod(3.91+.531*i,4.209+.531*i,1.665,coal if i%2 else steel,26,0,-.187)
  p.loft([(z,0,y,b,k) for z,y,b,k in [(7.48,-.277,1.773,1.63),(8.063,-.357,1.93,1.783),(15.454,-.385,2.112,1.772),(18.04,-.593,2.23,2.007),(25.627,-.903,2.329,2.467)]],coat,28,power=.695)
  for sign in pair:
   sidepanel(p,sign,[(9.36,-.807),(25.285,-.264),(25.375,-8.861),(23.326,-8.696),(11.73,-3.681)],.873,.493,blue)
   for i in range(6):p.box((1.369*sign,-2.751-.221*i,15.759+i*1.145),(.091,1.767,.448),coal,.044,Quat(X,.473))
   boltHead(h,sign,1.783,-.75,10.53,.277,.724)
  p.box((0,-3.9,25.947),(4.893,11.729,1.346),rub,.434,n=2)
  if manual:
   p.box((0,1.083,15.915),(4.459,1.334,12.32),rub,.548,n=3)
   for z in [12.441,18.813]:pin(h,-2.143,.928,z,.351,trim,-X)
  if id in ('berkut','brine','lance'):
   for i in range(6):
    z=9.121+i
    t.rod(z,z+1.106,2.088,['534f3d','746746','645946'][i%3],24,0,-.257,.081,.051)
 # Folding stocks use a narrower, shorter pad than fixed stocks.
 folding=id in ('vektor','rook','grom')
 for i in range(12):p.box((0,-8.411+i*.75,26.041 if folding else 26.577),(2.346 if folding else 2.719,.161,.202),coal,.077)

def handguard():
 z0=-14.031;z1=-end;L=end+z0
 col=coat if east else trim if manual else '393f40' if id=='wraith' else coat
 smoothWood=id in ('ulf','volk')
 chunky=id in ('berkut','grom','brine')
 rx=2.331 if chunky else 2.171 if smoothWood else 2.069
 yr=2.703 if chunky else 2.552
 yc=-.443 if not slug else -.155
 k=w if smoothWood else p
 k.loft([(z,0,yc,rx*r,yr*r,clr) for z,r,clr in [(z0,1.02,blue),(z0-.694,1.018,col),(z0-1.32,.973,col),(z0-L*.364,1,col),(z0-L*.746,.957,col),(z1+1.252,.914,col),(z1+.32,.932,col),(z1,.891,blue)]],col,32,power=.631 if east else .51,warp=timber if smoothWood else None)
 for z in (z0-.373,z1+.37):
  g.loft([(z+.37,0,yc,rx*1.023,yr*1.019),(z+.309,0,yc,rx*1.058,yr*1.042),(z-.253,0,yc,rx*1.051,yr*1.039),(z-.379,0,yc,rx*1.013,yr*1.014)],steel,26,power=.497)
 for sign in pair:
  for z in (z0-1.464,z1+1.192):boltHead(h,sign,rx*.988,yc,z,.269,.636)
 if east:
  g.rod(z1-.62,z0,1.307,steel,26,0,1.412,.14,.079)
  for i in range(3):g.rod(z1-.37+i*.532,z1-.039+i*.532,1.416,blue,24,0,1.42)
  if smoothWood:
   w.loft([(z,0,1.479,r,1.326) for z,r in [(z1+1.043,1.4),(z1+1.506,1.852),(-19.85,1.901),(-18.45,1.387)]],trim if id=='volk' else coat,32,power=.79,warp=timber)
   for sign in pair:
    w.path([(sign*(rx-.117),-.561,z0-.88-i*(L-1.91)/7) for i in range(8)],[.048,.325,.446,.436,.398,.317,.216,.081],umber,12,2,X,.462)
    for i in range(5):
     h.box((sign*1.881,.919,-20.892-i*1.936),(.276,.716,1.14),dark,.119,n=2)
   if id=='ulf':
    for q in (-1,1):
     for u0 in (-1,1):h.cyl((0,2.85,-22.04+q*.822),(u0*.926,2.544,-22.991+q*.822),.073,gilt,6)
  else:
   ribs={'vektor':7,'rook':5,'grom':10,'berkut':12}[id]
   for i in range(ribs):
    z=z0-1.474-i*(L-2.69)/(ribs-1)
    k.loft([(z+dz,0,yc,rx*mul,yr*mul) for dz,mul in [(.32,.962),(.235,1.057),(-.202,1.063),(-.325,.973)]],blend(col,pewter,.151+i%2*.124),20,power=.596)
   for sign in pair:
    for i in range(ribs//2):g.box((sign*1.981,.834,-16.71-i*2.543),(.611,.654,1.227),ink,.168,n=2)
   if id=='rook':rail(h,2.943,-14.04,z1+.397)
 else:
  rail(h,2.862,-14.096,z1+.381)
  for sign in pair:
   # Slotted two-storey handguard with raised shoulders and dark rear walls.
   for row in (0,1):
    count=int((L-2)/(2.981 if manual else 3.632))
    for i in range(count):
     z=z0-2.121-i*(L-3.87)/(count-1);y=yc-.811+row*1.746
     x=(rx-.067-.148*i/count)*sign
     k.box((x,y,z),(.26,1.018,2.554),blue,.128,n=2)
     h.box((x+.121*sign,y,z),(.131,.697,2.204),ink,.055)
     h.box((x+.203*sign,y-.302,z),(.057,.048,1.924),pewter,.022)
   for i in range(int((L-3)*.819)):g.box((sign*1.659,1.502,z0-1.447-i*1.21),(.598,.434,.734),coal,.088,Quat(Z,-sign*.769))
  if id in ('jackal','brine'):
   for i in range(6):p.box((0,-2.626,-17.818-i*1.202),(3.38,.964,.95),rub,.232,n=2)
 if manual or id=='berkut':
  for sign in pair:
   x=sign*2.417
   boltHead(h,sign,2.616,-1.04,z1+1.588,.513)
   h.cyl((x,-1.07,z1+1.86),(sign*3.038,-.538,z1-10.791),.461,blue,16,lip=.091)
   h.cyl((sign*2.931,-.624,z1-8.1),(sign*3.177,-.341,z1-14.285),.32,pewter,14)
   p.rod(z1-15.377,z1-13.001,.637,rub,16,sign*3.201,-.349,.17)
   for u0 in range(6):h.rod(z1-4.579-u0*.482,z1-4.293-u0*.482,.526,steel,14,2.81*sign,-.77)
 y=yc+.51
 h.ring((-rx-.7,y,z1+2.579),Z,.912,.149,slate,26,7,ratio=1.173)
 h.cyl((-rx+.134,y,z1+2.574),(-rx-.825,y,z1+2.582),.352,steel,14)
 muzzle(z1)

def receiver():
 paint='363b3d' if wood else coat
 g.box((0,-1.946,-5.231),(3.835,3.363,18.604),paint,.251,n=2,wear=.066)
 g.box((0,-.428,-5.327),(4.008,.299,18.594),blue,.089,wear=.134)
 if east:
  g.loft([(z,0,.658,r,1.831*min(1,r/1.782),c0) for z,r,c0 in [(-14.47,1.53,blue),(-14.134,1.789,slate),(-12.348,1.754,steel),(-11.179,1.733,slate),(-9.134,1.741,steel),(-4.311,1.738,steel),(.949,1.731,slate),(2.427,1.732,steel),(3.079,1.682,slate),(3.734,1.267,blue),(4.017,.631,coal)]],blue,32,power=.857)
  for z in ([-13.57,-11.551,-8.797,-6.117,-2.675,1.228,2.84] if id in ('grom','vektor','berkut') else [-13.71,-10.84,1.469,2.66]):
   ring(h,.64,z,1.795,.108,'545957',32)
  g.box((0,1.079,3.662),(1.821,1.396,1.428),blue,.259,n=2)
  for i in range(6):h.box((0,.672+i*.173,4.361),(1.393,.083,.092),pewter,.034)
  for j0 in range(48):
   y=rand.uniform(.21,1.378);z=rand.choice([-13.12,-10.574,2.653,-1.259])+rand.uniform(-.48,.502)
   h.cyl((y,2.498-.334*y*y,z),(y+.137,2.498-.334*(y+.137)**2,z+.067),.023,edge,5)
  if id=='vektor':rail(h,2.765,-1.91,-10.714)
 else:
  g.loft([(z,0,.993,r,1.676,c0) for z,r,c0 in [(4.007,1.797,blue),(3.836,2.086,paint),(3.158,2.136,paint),(-6.558,2.114,paint),(-8.521,2.137,paint),(-13.849,2.124,paint),(-14.583,1.906,blue)]],paint,32,power=.399)
  rail(g,2.88,2.741,-13.199)
  g.box((0,1.3,3.985),(3.211,2.389,.345),blue,.136,n=2)
  if drum:
   for i in range(-3,4):g.box((i*.341,1.27,4.222),(.221,1.469,.158),steel,.065)
  else:
   meta['counter']=['Rig',1.651,4.364,2.247,1.05]
   p.box((0,1.64,4.156),(2.784,1.556,.393),rub,.165,n=2)
   for sign in pair:disc(h,sign*1.307,1.691,4.357,.074,nickel)
  for sign in pair:
   for i in range(7):g.box((2.051*sign,1.969,-1.227-i*1.739),(.142,.412,1.359),trim,.07,Quat(Z,sign*.387))
 for sign in pair:
  g.box((sign*1.862,-2.912,-5.141),(.259,.177,17.83),blue,.051,wear=.108)
  for ix,z in enumerate([-13.499,-9.414,-6.391,-4.586,-1.551,2.583]):boltHead(h,sign,1.934,-1.092-ix%3*.567,z,.21+ix%2*.053,.79*ix,ix%2)
  finish(h,1.94*sign,-2.78,2.716,22,16.112,edge)
  h.cyl((1.907*sign,-1.489,.119),(2.192*sign,-1.489,.119),.451,coal,16,lip=.04)
  h.box((2.221*sign,-1.139,-.627),(.241,.391,2.056),steel,.111,Quat(X,.426),n=2,wear=.075)
  for z,col in [(-.516,'c84829'),(-1.062,'ddd5ac')]:
   h.cyl((sign*1.942,-.789,z),(sign*1.959,-.789,z),.087,col,12)
 g.box((-1.949,-1.861,-10.544),(.191,1.552,4.981),blue,.094)
 for sign in pair:boltHead(h,-1,2.057,-1.846,-10.544+2.21*sign,.176,.726)
 marking(h,1,(1.941,-2.345,-12.198),.374,'42-'+str(717+length),bright)
 # Individual side controls, bolt handle and guideway.
 side=-1 if action in ('side','sweep','hook') else 1
 cy=.359 if east else .864;cz=-3.899 if manual else -10.796 if action=='hook' else -8.316 if east else -9.271
 g.box((side*2.005,cy,-5.723),(.389,1.384,13.716),ink,.106,n=2)
 g.box((side*2.197,cy-.664,-5.658),(.167,.12,13.755),edge,.042)
 a.box((2.183*side,cy,cz+.66),(.221,.994,6.186),slate,.092,n=2,wear=.11)
 a.box((2.314*side,cy,cz+.39),(.113,.664,5.604),steel,.045,wear=.079)
 if manual:
  handle=xyz(5.944,cy-1.628,cz+.363)
  a.cyl((1.654,cy,cz),handle,.44,pewter,20,lip=.09,wear=.114)
  a.cyl((4.874,cy-1.177,cz+.31),(7.062,cy-2.166,cz+.487),1.019,blue,24,.794,.219,.076)
  for i in range(5):
   v=handle+xyz(-.8+i*.367,.317-i*.161,0)
   a.ring(v,xyz(1,-.466,.081),.916,.088,trim,24,5)
 elif action in ('pad','lever'):
  handle=xyz(-2.397,-.294,-8.192)
  g.box((-2.023,-.442,-8.178),(.751,2.241,1.426),blue,.218,n=2)
  h.box(handle,(.294,1.83,1.085),steel,.092,Quat(X,.32 if action=='lever' else -.21))
  for i in range(5):h.box((-2.584,.385-.274*i,-8.326),(.118,.118,.986),pewter,.041)
  g.box((0,2.243,3.518),(5.918,.576,.787),steel,.147,n=2,wear=.119)
 else:
  handle=xyz(side*(4.365 if drum else 4.012),cy+.059,cz)
  a.cyl((1.941*side,cy,cz),handle,.306,steel,16,.392,.043,.119)
  a.box(handle,(1.569,.681,1.191),blue,.221,n=2,wear=.151)
  for i in range(7):
   x=(3.51+i*.174+abs(handle.x)-4.012)*side
   a.cyl((x,cy+.058,cz),(x+.137*side,cy+.058,cz),.529-.008*(i-3)**2,steel if i%2 else coal,16,lip=.021)
 meta.update(handle=list(handle),charge=6.14 if manual else 4.68 if long or slug else 4.29 if east else 4.04,
             latch=[0,-3.732,-6.718] if east or drum else [-2.117,-3.142,-7.241])
 if east or drum:
  j.box((0,-.661,.08),(1.336,1.551,.492),steel,.157,wear=.11)
  j.box((0,-1.336,.195),(1.502,.364,.756),blue,.116,n=2)
  for i in range(4):j.box((0,-1.39+i*.18,.364),(1.31,.068,.149),pewter,.022)
 else:
  j.box((0,0,0),(.443,.923,1.716),slate,.132,wear=.09)
  for i in range(5):j.box((-.243,0,-.599+i*.299),(.082,.742,.183),pewter,.029)
 stock();handguard()


def boxMag():
 y0=-3.668 if east else -4.315
 z0=-10.637 if east else -10.735
 W,D=width/2,depth/2
 g.box((0,y0+.251,z0),(width+.81,1.046 if east else 2.174,depth+.68),blue if wood else coat,.294,n=2,wear=.084)
 g.box((0,y0-(.157 if east else .68),z0),(width+.961,.266,depth+.853),steel,.084,wear=.103)
 meta['heel']=[0,y0,z0]
 def bow(y):return -.5*bend*y*y/height
 def station(y,r,c):return (y,bow(y),0,D*r,W*r,c)
 pal={'vektor':'8d492e','ulf':'70412d','berkut':'424838','wraith':'4f5753','jackal':'6b6559','lance':'676f71','grom':'3b3031','eiger':'4f5144','volk':'433331','rook':'433942'}
 clr=pal.get(id,blue)
 material=slate if not east else blend(clr,'827361',.23)
 if drum:
  m.box((0,-3.566,0),(width,7.51,depth),slate,.252,n=2)
  yy=-10.741
  m.rod(-4.203,4.203,6.209,blue,46,0,yy,.281,.123)
  for sign in pair:
   for z,r,col in [(4.044,6.28,steel),(4.272,5.963,coal),(4.433,5.331,slate),(4.57,3.194,dark),(4.767,2.396,trim),(4.998,1.806,coal)]:
    m.rod(sign*z,sign*(z+.238),r,col,36,0,yy,.082,.044)
   for i in range(12):
    az=i*pi/6
    m.box((4.26*sin(az),yy+4.26*cos(az),4.612*sign),(.379,2.136,.174),steel,.077,Quat(Z,-az))
    disc(m,5.541*sin(az),yy+5.541*cos(az),4.488*sign,.163,edge)
  for i in range(32):
   az=i*pi/16
   m.box((6.218*sin(az),yy+6.218*cos(az),0),(.539,.267,7.527),slate if i%4 else trim,.089,Quat(Z,-az))
  ratchet=part('Crank','Hardware',pivot('Spindle',(0,yy,5.113),carrier))
  ratchet.box((0,0,0),(3.917,.569,.528),trim,.192,n=2)
  disc(ratchet,0,0,.233,.575,pewter)
  disc(ratchet,0,0,.321,.265,dark)
 else:
  body=[station(1.462,.877,steel),station(.39,.938,blue),station(-.596,.977,blue),station(-1.104,1.027,material),station(-1.411,1.021,clr)]
  for i in range(12):
   y=-1.482-i*(height-1.931)/11
   body.append(station(y,.989-.015*sin(i*.314),clr))
  body.extend([station(-height+.346,1.034,material),station(-height,1.047,dark)])
  m.loft(body,clr,24,1,.249,warp=lambda p,c,i,j,a,y:(p,tone(c,.96+.087*cos(a*4+.103*y))))
  for sign in pair:
   n=6 if id in ('grom','lance','berkut') else 4 if long else 5
   for j0 in range(n):
    z=((j0/(n-1))-.5)*depth*.737
    path=[(sign*W,-y,bow(y)+z) for y in [1.716+i*(height-2.437)/7 for i in range(8)]]
    m.path(path,[.043,.122,.145,.147,.145,.149,.131,.056],material,8,1,X,.879)
   if id in ('wraith','berkut','rook','grom','lynx'):
    for i in range(int((height-2)/1.638)):
     y=2.026+i*1.638
     m.box((sign*W,-y,bow(y)),(.179,.231,depth*.819),tone(material,.886),.071,Quat(X,y*bend/height))
   for i in range(4):
    y=2.457+i*(height-3.94)/3
    m.cyl((sign*W,-y,bow(y)+1.428),(sign*(W+.119),-y,bow(y)+1.428),.171,ink,12)
    if i>0:m.cyl((sign*(W+.119),-y,bow(y)+1.428),(sign*(W+.127),-y,bow(y)+1.428),.105,brass,9)
  if id in ('vektor','ulf','rook','berkut','jackal','lance'):
   for j0 in range(3 if id=='ulf' else 2):
    y=-height+.96+.628*j0
    tone0={'vektor':'364d69','ulf':'ad9a70','rook':'976038','berkut':'91815b','jackal':'49443b','lance':'60818d'}[id]
    tape.loft([station(y+dy,r,col) for dy,r,col in ((-.364,1.034,dark),(-.312,1.118,tone0),(.306,1.116,tone(tone0,.84)),(.355,1.071,slate))],tone0,24,1,.295,warp=lambda p,c,i,j,a,z:(p+Y*(.052*cos(7*a)+p.z*.037*(-1)**j0),c))
  m.box((0,-height,bow(height)),(width+.429,.738,depth+.459),coal,.173,Quat(X,bend),n=2,wear=.158)
  m.box((0,-height-.316,bow(height)),(width+.141,.311,depth+.069),rub,.108,Quat(X,bend))
 # The follower and rim are visible for the outgoing empty magazine.
 m.box((0,1.321,0),(width*.804,.412,depth*.88),dark,.176,n=2)
 for sign in pair:
  m.box((sign*W*.771,1.568,.086),(.281,1.114,depth*.791),steel,.09,n=2,wear=.086)
  m.box((sign*W*.695,2.078,.093),(.56,.138,depth*.827),edge,.065)
 if slug:
  u.rod(-3.121,1.92,.851,'ac3a24',22,0,1.873,.091)
  u.rod(1.894,3.181,.889,brass,22,0,1.873,.067)
  u.rod(3.117,3.246,.96,gilt,22,0,1.873)
 else:
  for x,y in [(-.412,1.834),(.438,1.599)]:
   for z,zz,r,rr,col in [(-.911,-.652,.061,.364,'d28a54'),(-.651,-.416,.371,.404,'ba6f41'),(-.416,-.241,.423,.507,brass),(-.241,.701,.507,.531,brass),(.701,.76,.436,.434,umber),(.76,.822,.54,.54,gilt),(.822,.834,.206,.197,nickel)]:
    u.rod(z*D,zz*D,r,col,14,x,y,.024,.026,rr)

def sideBySide():
 stock()
 # Engraved action body and lever. Shell paths are local to the hinge.
 metal='625f55'
 meta.update(heel=[0,2.353,7.721],latch=[0,1.294,-2.612],charge=0)
 g.loft([(z,0,y,r,v) for z,y,r,v in [(3.417,-.381,1.156,1.499),(1.984,-.54,1.817,1.811),(-1.381,-.893,2.353,2.289),(-3.274,-.772,2.732,2.541),(-3.662,-.752,2.824,2.693)]],metal,32,power=.574)
 g.box((0,-2.251,-7.021),(4.963,2.434,8.063),metal,.545,n=3,wear=.109)
 for sign in pair:
  sidepanel(g,sign,[(-.876,-2.891),(-.398,-1.27),(-1.79,.28),(-3.743,-.756),(-6.403,-1.724),(-10.922,-1.561),(-11.354,-2.291),(-10.241,-3.484),(-3.68,-3.453)],2.445,.199,steel)
  for u0 in range(3):
   z=-3.258-2.473*u0
   for k in range(13):
    ang=2*pi*k/13
    h.cyl((2.656*sign,-2.364+.691*sin(ang),z+.919*cos(ang)),(2.656*sign,-2.364+.689*sin(ang+.986),z+.917*cos(ang+.986)),.042,gilt,5)
   boltHead(h,sign,2.651,-2.36,z,.222,.81)
  boltHead(h,sign,2.686,-1.732,-11.354,.531,.023)
  for i in range(6):disc(h,sign*.657,.517-i*.225,1.563,.047,brass)
 j.path([(0,0,0),(0,.382,.678),(0,.472,1.921),(0,.231,3.115),(0,.069,3.572)],[.346,.354,.224,.477,.283],gilt,14,3,Y,.61)
 for i in range(5):j.box((0,.592-.045*i,2.822+i*.13),(.708,.073,.064),umber,.033)
 # Local y/z offsets put the closed barrels on their established bore line.
 for sign in pair:
  x=sign*1.292
  for z,zz,r,col in [(7.589,-56.951,1.254,blue),(7.589,-.86,1.372,slate),(7.631,7.704,1.354,edge),(7.708,7.752,1.166,ink),(-56.39,-57.173,1.347,steel)]:
   a.rod(z,zz,r,col,30,x,2.353,.041,.056)
  for z in [-56.93,-55.57,-16.171,-1.711,2.726,5.137,7.118]:
   ring(a,2.353,z,1.318 if z<0 else 1.412,.071,gilt if z in (5.137,-55.57) else pewter,26,x)
  for i in range(7):
   a.box((sign*2.61,2.78,5.851-i*.732),(.101,.841,.143),gilt,.046,Quat(X,.417))
 a.box((0,4.231,-24.693),(1.035,.28,64.137),steel,.079)
 for i in range(24):a.box((0,3.383,6.596-i*2.718),(.941,1.527,1.279),blue,.092)
 a.box((0,4.401,-24.53),(.136,.093,64.129),gilt,.034)
 fore=part('Forestock','Oiled timber',slide)
 fore.loft([(z,0,.088,r,v) for z,r,v in [(1.67,1.97,1.067),(.244,2.559,1.525),(-6.583,2.596,1.819),(-16.116,2.492,1.657),(-20.213,2.394,1.388),(-21.629,1.647,1.211)]],coat,32,power=.729,warp=timber)
 for i in range(14):fore.box((0,-.36,-2.594-i*1.121),(4.928,2.593,.361),umber,.176,n=2)
 s.box((0,4.707,-55.438),(.429,.721,1.284),blue,.129,n=2)
 f.rod(-55.613,-54.931,.142,led,18,0,H+1.733-.144)
 for i in range(2):
  shell=part('Hull'+str(i),'Lacquer',pivot('Shell'+str(i),parent=carrier))
  for z,zz,r,col in [(-6.17,-1.009,1.029,'a13220'),(-5.93,-5.726,1.05,'76291d'),(-1.056,.083,1.1,brass),(.04,.197,1.176,gilt),(.198,.261,.451,umber),(.26,.303,.386,nickel)]:
   shell.rod(z,zz,r,col,24)
  for k in range(8):disc(shell,.813*sin(k*pi/4),.813*cos(k*pi/4),.198,.086,'79512c',.023)
 carrier.parent=slide


def optics():
 if sight in ('post','rib'):
  zf,zb={'pm':(-12.39,1.749),'kestrel':(-14.631,1.07),'wraith':(-40.317,1.38),'vektor':(-39.91,-6.43),'grom':(-51.83,-12.48)}[id]
  w0=.797 if ispm else 1.105
  if not ispm:
   # Carry the rear notch down to the rail without shifting the aim line.
   top=H-.798
   s.box((0,(top+2.866)*.5,zb),(2.53,top-2.866,2.181),blue,.164,n=2)
   s.box((0,(H-1.433)*.5+.832,zf),(1.291,H-1.421,1.887),blue,.187,n=2)
   s.cyl((-1.273,H-1.894,zf),(1.273,H-1.894,zf),.327,slate,18,lip=.068)
   if sight=='post':
    for sign in pair:
     s.path([(sign*x,H+y,zf) for x,y in [(.221,-1.634),(.949,-1.197),(1.313,-.581),(1.413,.047),(1.283,.728),(.731,1.207)]],.153,steel,10,3,Z,2.138)
     boltHead(s,sign,1.199,H-1.894,zf,.248,.538)
   else:
    s.rod(zf+.909,zb,.229,pewter,16,0,H-1.284)
    s.box((0,H-1.763,(zf+zb)/2),(.725,.92,zb-zf),blue,.083)
  else:
   s.box((0,(H+1.407)*.5-.201,zb),(2.161,H-1.781,1.172),steel,.069,n=2)
  s.box((0,H-.696,zb),(w0*2.69,.336,1.173),blue,.087,wear=.095)
  for sign in pair:
   s.box((sign*(.305+w0*.49),H-.313,zb),(w0,.622,.976),coal,.055,wear=.128)
   f.rod(zb+.49,zb+.523,.094,'f2e4bb' if id!='kestrel' else led,14,.554*sign,H-.284)
   if not ispm:boltHead(s,sign,1.251,H-1.451,zb,.289,.794)
  s.box((0,H-.486,zf),(.319,.947,.867),blue,.046)
  if ispm:s.box((0,1.907,zf),(.411,.644,1.254),blue,.083)
  f.box((0,H-.184,zf+.446),(.165,.269,.041),led,.013)
 elif sight=='reflex':
  z={'falcon':-.54,'berkut':-5.175,'ulf':-8.18,'brine':-2.743,'rook':-.551}[id]
  q=.78 if ispm else 1
  meta.update(lensZ=z+.48*q,rad=1.611*q)
  low=1.536 if ispm else 2.537
  floor=H-q*1.668
  s.box((0,(low+floor)/2,z),(4.019*q,floor-low,3.887*q if ispm else 6.434),blue,.176,n=2,wear=.112)
  s.box((0,floor-.072,z),(4.284*q,.354,3.322*q),steel,.131,n=2)
  for sign in pair:
   for dx in (-1,1):boltHead(s,sign,2.004*q,low+(floor-low)*.47,z+dx*(.912 if ispm else 1.94),.296*q,.713)
  if id in ('berkut','ulf','rook'):
   for zz,r,clr in [(z-.699,1.916,blue),(z+.747,1.902,steel),(z+.936,1.911,slate)]:ring(s,H,zz,r,.213,clr,36)
   for i in range(36):
    angle=i*pi/18
    s.box((1.914*sin(angle),H+1.914*cos(angle),z),(.361,.332,1.58),coal if id!='ulf' else '545045',.048,Quat(Z,-angle))
   s.cyl((-2.665,H,z),(-1.835,H,z),.901,slate,22,lip=.066)
   for i in range(5):s.cyl((-2.71+i*.145,H,z),(-2.613+i*.145,H,z),.944,blue if i%2 else steel,20,lip=.028)
   if id=='berkut':meta['counter']=['Sights',3.549,z+3.239,2.314,1.099]
  else:
   pts=[(q*x,H+q*y,z) for x,y in [(-1.911,-1.675),(-1.993,.643),(-1.633,1.469),(-.961,1.876),(0,1.965),(.961,1.876),(1.633,1.469),(1.993,.643),(1.911,-1.675)]]
   s.path(pts,.254*q,blue,10,3,Z,3.318)
   s.path([V(pt)+Z*.79*q for pt in pts],.066*q,trim,7,3)
   for sign in pair:
    disc(s,1.413*sign,floor-.371,z+1.676*q,.159,edge)
    s.box((sign*.791,floor-.335,z+1.726*q),(.432,.057,.038),bright,.01)
   s.box((.791,floor-.335,z+1.727*q),(.057,.317,.038),bright,.009)
 elif tube:
  prism=sight=='prism'
  rear=1.42 if prism else 6.15
  front=-10.63 if prism else -19.351 if not manual else -23.538
  rad=2.529 if prism else 3.36 if manual else 3.13
  meta.update(lensZ=rear+.361,rad=rad)
  # Hollow multi-step lathed casing. The in-game lens supplies the reticle
  # and world pass masking, allowing daylight through the optic.
  def section(rows,n=40):
   loops=[]
   for z,r,clr in rows:
    loops.append([s.pt((r*sin(a),H+r*cos(a),z),tone(clr,.93+.09*sin(4*a+z)),r*a,z) for a in (i*2*pi/n for i in range(n))])
   s.span(loops,cap=False)
  shell=coat if id not in ('volk','lynx') else blue if id=='volk' else trim
  r=rad+.519
  section([(rear,rad,ink),(rear,r-.136,steel),(rear-.134,r,slate),(rear-1.17,r,rub),(rear-1.25,r-.088,rub),
    (rear-2.67,r-.131,blue),(rear-4.31,r-.473,shell),(rear-6.35,r-.669,slate),(front+4.87,r-.657,shell),
    (front+2.77,r-.194,shell),(front+2.43,r-.057,pewter),(front,r,blue),(front,rad,ink),(front+.31,rad-.027,dark),(rear-.331,rad-.027,ink),(rear,rad,ink)])
  for dz,clr in [(0,coal),(-.17,edge),(-.926,coal),(-1.243,slate),(-2.821,edge),(-3.269,trim),(-3.718,blue)]:
   ring(s,H,rear+dz,r-.149 if dz<-1.25 else r-.035,.139,clr,40)
  striation(s,H,rear-2.622,1.317,r-.138,.092,54,'444848')
  for i in range(36):
   a0=i*pi/18;r0=r-.235
   s.box((r0*sin(a0),H+r0*cos(a0),rear-3.366),(.073,.098,.52 if i%3==0 else .269),gilt if i%9==0 else nickel,.022,Quat(Z,-a0))
  rail(s,2.983,.119,-13.183,2.431)
  for z in (-1.485,-8.271):
   s.box((0,3.621,z),(3.127,1.417,2.64),steel,.147,n=2)
   ring(s,H,z,r-.326,.283,blue)
   for sign in pair:boltHead(s,sign,1.581,3.491,z,.329,.563)
  z0=-4.421 if prism else -6.938
  for axis in (Y,-X,X):
   for offset0,offset1,radius,color in [(r-.938,r+.364,1.61,blue),(r+.31,r+1.472,1.471,steel),(r+1.392,r+1.767,1.51,coal),(r+1.729,r+1.864,1.378,slate)]:
    s.cyl(xyz(0,H,z0)+axis*offset0,xyz(0,H,z0)+axis*offset1,radius,color,26,lip=.064,wear=.065)
   for i in range(24):
    ang=i*pi/12
    cen=xyz(0,H,z0)+Z*(1.476*sin(ang))+axis.cross(Z)*(1.476*cos(ang))+axis*(r+.354)
    s.cyl(cen,cen+axis*(1.271 if i%3 else 1.062),.073,trim if i%3 else slate,6)
  if id=='eiger':
   for i in range(9):ring(s,H,front+i*.349,r,.126,trim if i%3==0 else coal,32)
  if manual:
   s.box((3.021,H-1.632,-2.846),(1.943,2.365,6.593),blue,.317,n=2)
   for i in range(4):f.box((3.377,H-2.349+i*.473,.47),(.58,.193,.065),led if i==3 else steel,.03)
if norn:sideBySide()
else:
 if ispm:pistol()
 else:receiver();boxMag()
 optics()
for k in parts.values():
 if k.v:k.mesh()
leftkeys,lw=build_hand(['Lrest','Lfree','Lreach','Lmag','Lpost','Lbrace','Lpinch','Lcup','Lhook'],support)
rightkeys,rw=build_hand(['Rrest','Rsafe','Rfree','Rhook'],grip)
sleeve(wrL,-1);sleeve(wrR,1)
animate(globals())
root['profile']=json.dumps(meta,separators=(',',':'))
if not draft:
 bake({'Receiver','Fittings','Walnut','Forestock','Furniture','Bindings','Carrier','Paddle','Trigger','Optic'})
 bake({'Magazine','Tape','Rounds','Crank'})
 for key in ('Left','Right','SleeveL','SleeveR'):bake({key})
bpy.ops.export_scene.gltf(filepath=os.path.join(outdir,id+'.glb'),export_format='GLB',export_animations=True,
 export_animation_mode='SCENE',export_frame_step=1,export_frame_range=True,export_force_sampling=True,
 export_materials='NONE',export_vertex_color='ACTIVE',export_active_vertex_color_when_no_material=True,
 export_yup=True,export_morph=True,export_morph_normal=True,export_try_sparse_sk=False,export_cameras=False,export_extras=True)
camera_and_lights()
scene.frame_set(0)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(outdir,title+'.blend'),compress=True)


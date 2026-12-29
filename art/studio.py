"""Shared Blender mesh, glove, light and keyframe builders for Vesna Hollow."""
import bpy, bmesh, os, sys, random, math, json, struct
import numpy as np
from mathutils import Vector as V, Matrix, Quaternion as Quat, Euler
from mathutils.bvhtree import BVHTree
from math import sin,cos,pi,sqrt,atan2
from functools import lru_cache
outdir=sys.argv[sys.argv.index('--')+1]
os.makedirs(outdir,exist_ok=True)
draft='--draft' in sys.argv
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene.unit_settings.scale_length=.01
scene.unit_settings.length_unit='CENTIMETERS'
scene.render.fps=60
scene.frame_start=0
scene.frame_end=240
scene.render.resolution_x=1600
scene.render.resolution_y=900
scene.view_settings.view_transform='AgX'
scene.world=bpy.data.worlds.new('Overcast')
scene.world.color=(.24,.28,.35)
scene.render.engine='CYCLES'
scene.cycles.samples=5 if draft else 64
scene.cycles.use_denoising=False
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
rand=random.Random(177)
X,Y,Z=V((1,0,0)),V((0,1,0)),V((0,0,1))
zero=V((0,0,0))
C=Matrix(((1,0,0),(0,0,-1),(0,1,0)))
swap=C.to_quaternion()
def xyz(x,y,z):return V((x,y,z))
def rot(a,b,c):return Quat(Y,b)@Quat(X,a)@Quat(Z,c)
def smooth(x):
 x=max(0,min(1,x));return x*x*(3-2*x)
def sat(x):return min(1,max(0,x))
def S(t,a,b):return smooth((t-a)/(b-a))
def gate(t,a,b,c,d):return S(t,a,b)*(1-S(t,c,d))
def lerp(a,b,t):return a*(1-t)+b*t
def curve(p,t):
 t=min(max(0,t),len(p)-1)
 i=min(int(t),len(p)-2);u=t-i
 a,b,c,d=p[max(0,i-1)],p[i],p[i+1],p[min(i+2,len(p)-1)]
 return b+.5*u*((c-a)+u*((2*a-5*b+4*c-d)+u*(3*(b-c)+d-a)))
@lru_cache(maxsize=1024)
def rgb(c):
 if type(c)==tuple:return c
 return tuple(((int(c[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))
def tone(c,f):
 return tuple(min(1,max(0,k*f)) for k in rgb(c))
def blend(a,b,f):
 return tuple(lerp(x,y,f) for x,y in zip(rgb(a),rgb(b)))
def obj(name,data=None,parent=None):
 o=bpy.data.objects.new(name,data)
 scene.collection.objects.link(o)
 if parent:o.parent=parent
 if not data:o.empty_display_type='PLAIN_AXES';o.empty_display_size=.6
 o.rotation_mode='QUATERNION'
 return o
def place(o,p,q=None,sc=None,key=False):
 o.location=C@V(p)
 if q is not None:
  qq=swap@q@swap.inverted()
  if qq.dot(o.rotation_quaternion)<0:qq.negate()
  o.rotation_quaternion=qq
 if sc is not None:o.scale=(sc[0],sc[2],sc[1])
 if key:
  o.keyframe_insert('location')
  if q is not None:o.keyframe_insert('rotation_quaternion')
  if sc is not None:o.keyframe_insert('scale')
 return o
def mat(name,metal,rough):
 m=bpy.data.materials.new(name);m.use_nodes=True
 nt=m.node_tree;bs=nt.nodes.get('Principled BSDF')
 bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
 vc=nt.nodes.new('ShaderNodeVertexColor');vc.layer_name='Finish';vc.location=(-430,370)
 nt.links.new(vc.outputs[0],bs.inputs['Base Color'])
 m.diffuse_color=(.13,.15,.16,1)
 return m
materials={n:mat(n,m,r) for n,m,r in [('Parkerized steel',.62,.385),('Moulded resin',.09,.59),('Luminous paint',.02,.45),('Hardware',.41,.37),('Gloves',.015,.7),('Twill',.02,.8),('Grip tape',.025,.82),('Lacquer',.36,.4)]}
# Surface builders. Each group becomes a single indexed mesh per finish and moving part.
class Part:
 def __init__(self,name,finish='Parkerized steel',parent=None):
  self.name=name;self.finish=finish;self.parent=parent
  self.v=[];self.faces=[];self.color=[];self.uv=[]
 def pt(self,p,c,u,v):
  self.v.append(V(p));self.color.append(rgb(c));self.uv.append((u/11,v/11));return len(self.v)-1
 def span(self,rings,cap=True,flip=False):
  f=self.faces;n=len(rings[0]);i0=len(f)
  for a,b in zip(rings,rings[1:]):
   f.extend((a[j-1],a[j],b[j],b[j-1]) for j in range(n))
  if cap:f.extend([tuple(reversed(rings[0])),tuple(rings[-1])])
  if flip:f[i0:]=[tuple(reversed(t)) for t in f[i0:]]
 def box(self,p,size,c,bevel=.035,q=None,axis=2,n=1,wear=.0):
  p=V(p);w,h,d=[size[(axis+i)%3]/2 for i in (1,2,3)]
  u,v,t=[(X,Y,Z)[(axis+i)%3] for i in (1,2,3)]
  if q:u,v,t=[q@a for a in (u,v,t)]
  r=min(bevel,w*.98,h*.98,d*.98)
  # Rectangular fillets follow a genuine rounded section even on the bevel rings.
  loops=[];n=0 if r<=.0005 else n
  outline=[(a,b,cos((k+j/max(1,n))*pi/2),sin((k+j/max(1,n))*pi/2)) for k,(a,b) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))) for j in range(n+1)]
  steps=[(-d,0,1),(-d+r,r,1),(d-r,r,1),(d,0,1)] if n else [(-d,0,1),(d,0,1)]
  if n>1:steps=[(-d,0,1),(-d+.293*r,.707*r,1),(-d+r,r,0),(d-r,r,0),(d-.293*r,.707*r,1),(d,0,1)]
  for z,rr,ed in steps:
   ring=[]
   for a,b,ca,sa in outline:
    x=a*(w-r)+ca*max(.001,rr);y=b*(h-r)+sa*max(.001,rr)
    pos=p+x*u+y*v+z*t
    ink=blend(c,'b6ad99',wear*ed*(.12+.88*rand.random()**2)) if wear else c
    ring.append(self.pt(pos,ink,x+.49*z+.45*p.x+.2*p.y,z+y+.3*p.z))
   loops.append(ring)
  self.span(loops)
 def cyl(self,a,b,r,c,n=16,r2=None,lip=.0,wear=.0):
  a,b=V(a),V(b);dz=b-a;h=dz.length;t=dz.normalized()
  u=(X if abs(t.x)<.8 else Z).cross(t).normalized();v=t.cross(u)
  if r2 is None:r2=r
  bevel=min(lip,h*.45,r*.65,r2*.65)
  pattern=[(0,r-bevel,0),(bevel,r,1),(h-bevel,r2,1),(h,r2-bevel,0)] if bevel else [(0,r,0),(h,r2,0)]
  rings=[]
  for z,w,k in pattern:
   ring=[]
   for j in range(n):
    angle=j*2*pi/n
    color=blend(c,'b9b7a8',k*wear*(.16+.84*rand.random()**2)) if wear else c
    ring.append(self.pt(a+t*z+w*(u*cos(angle)+v*sin(angle)),color,r*angle+.7*a.x+.3*a.y,z+a.z-.3*a.x))
   rings.append(ring)
  self.span(rings)
 def rod(self,z0,z1,r,c,n=24,x=0,y=0,lip=.025,wear=0,r2=None):
  self.cyl((x,y,z0),(x,y,z1),r,c,n,r2,lip,wear)
 def loft(self,rows,c,n=24,axis=2,power=.65,twist=0,warp=None):
  u,v,t=[(X,Y,Z)[(axis+i)%3] for i in (1,2,3)]
  loops=[]
  for i,(z,x,y,w,h,*extra) in enumerate(rows):
   ring=[]
   for j in range(n):
    a=2*pi*(j+.5)/n;xx=math.copysign(abs(cos(a))**power,cos(a));yy=math.copysign(abs(sin(a))**power,sin(a))
    angle=twist*z
    p=(x+xx*w*cos(angle)-yy*h*sin(angle))*u+(y+xx*w*sin(angle)+yy*h*cos(angle))*v+t*z
    col=extra[0] if extra else c
    if warp:p,col=warp(p,col,i,j,a,z)
    ring.append(self.pt(p,col,a*w,z))
   loops.append(ring)
  self.span(loops,flip=rows[0][0]>rows[-1][0])
 def plate(self,outline,a,b,c,axis=0):
  # Extruded profile in the perpendicular plane. X section uses (Y,Z).
  u,v,t=[(X,Y,Z)[(axis+i)%3] for i in (1,2,3)]
  rings=[[self.pt(u*x+v*y+t*z,c,x+z*.43,y+z*.28) for x,y in outline] for z in (a,b)]
  area=sum(outline[i-1][0]*y-outline[i-1][1]*x for i,(x,y) in enumerate(outline))
  self.span(rings,flip=area*(b-a)<0)
 def path(self,points,radius,c,n=8,sub=1,ref=None,flat=1,grain=0,cap=True,detail=None):
  pts=[V(p) for p in points];rs=radius if type(radius) in (tuple,list) else [radius]*len(pts)
  rings=[];length=0
  for i in range((len(pts)-1)*sub+1):
   t=i/sub;p=curve(pts,t);r=curve(rs,t)
   w=(curve(pts,t+.01)-curve(pts,t-.01)).normalized()
   if i==0:u=V(ref) if ref is not None else (Y if abs(w.y)<.83 else X)
   else:length+=(p-prev).length
   u=(u-w.dot(u)*w).normalized();v=w.cross(u);prev=p
   ring=[]
   for j in range(n):
    a=j*2*pi/n;mul=1+grain*cos(5*a+t*2.73)*sin(4.13*t-2*a)
    col=c;pos=p+r*mul*(u*cos(a)*flat+v*sin(a))
    if detail:pos,col=detail(pos,col,t,a,r,w,u,v)
    ring.append(self.pt(pos,col,a*r,length))
   rings.append(ring)
  self.span(rings,cap)
 def ring(self,p,normal,r,thick,c,n=28,k=7,range_a=(0,2*pi),ratio=1):
  base=V(p);t=V(normal).normalized();u=(X if abs(t.x)<.82 else Y);u=(u-t*u.dot(t)).normalized();v=t.cross(u)
  self.path([base+r*(cos(a)*u+sin(a)*ratio*v) for a in [lerp(*range_a,i/n) for i in range(n+1)]],thick,c,k,1,t,cap=range_a!=(0,2*pi))
 def mesh(self,shapes=None,hard=.94):
  me=bpy.data.meshes.new(self.name);me.from_pydata([C@p for p in self.v],[],self.faces);me.materials.append(materials[self.finish]);me.update()
  ob=obj(self.name,me,self.parent)
  me.polygons.foreach_set('use_smooth',np.ones(len(self.faces),dtype=bool))
  me.set_sharp_from_angle(angle=hard)
  col=me.color_attributes.new(name='Finish',type='FLOAT_COLOR',domain='POINT')
  base=np.array([(*p,1) for p in self.color],dtype=np.float32)
  col.data.foreach_set('color',base.ravel())
  uv=me.uv_layers.new(name='Surface')
  ix=np.empty(len(me.loops),dtype=np.int32);me.loops.foreach_get('vertex_index',ix)
  uv.data.foreach_set('uv',np.array(self.uv,dtype=np.float32)[ix].ravel())
  if shapes:
   ob.shape_key_add(name='Basis',from_mix=False)
   for name,pose in shapes:
    assert len(pose.v)==len(self.v) and pose.faces==self.faces,(self.name,name,len(self.v),len(pose.v))
    key=ob.shape_key_add(name=name,from_mix=False)
    key.data.foreach_set('co',np.array([C@p for p in pose.v],dtype=np.float32).ravel())
  me.update()
  return ob
dark='1c2022';ink='101315';steel='42494d';blue='30373c';coal='282d30';rub='24262a'
edge='737b7c';bright='a3a89e';salt='858784';pewter='565b5a';nickel='92988f';slate='485153';black='15191a'
def boltHead(part,s,x,y,z,r,angle=0,slot=True):
 pt=xyz(s*x,y,z);a=X*s
 part.cyl(pt-.075*a,pt+.04*a,r*1.17,dark,16,lip=.017)
 part.cyl(pt+.034*a,pt+.124*a,r,pewter,16,lip=.033,wear=.15)
 if slot:
  part.box(pt+.127*a,(.011,r*.35,r*1.53),ink,.001,Quat(X,angle),0)
 else:part.cyl(pt+.122*a,pt+.127*a,r*.48,dark,6)
def sidepanel(k,s,outline,w,d,c):
 k.plate([(y,z) for z,y in outline],s*w,s*(w+d),c)
def marking(k,s,p,h,txt,c,scale=1):
 # Machine-engraved stencil strokes in Y and Z on a receiver surface.
 alphabet={'0':'012345','1':'12','2':'01643','3':'01623','4':'5612','5':'05623','6':'056432','7':'012','8':'0123456','9':'015623','A':'501264','C':'0543','B':'012345678','L':'543','P':'01564','F':'0564','S':'05623','V':'5ad1','X':'bcde','R':'01564d','-':'6','/':'bc'}
 seg={'0':(0,1,1,1),'1':(1,1,1,.5),'2':(1,.5,1,0),'3':(1,0,0,0),'4':(0,0,0,.5),'5':(0,.5,0,1),'6':(0,.5,1,.5),'7':(.5,.5,.5,1),'8':(.5,0,.5,.5),'a':(0,.5,.5,0),'b':(0,0,.5,.5),'c':(.5,.5,1,1),'d':(.5,.5,1,0),'e':(0,1,.5,.5)}
 for i,char in enumerate(txt):
  def at(u,v):return xyz(p[0],p[1]+v*h,p[2]+s*h*scale*(u*.61+i*.84))
  for j in alphabet.get(char,''):
   x,y,u,v=seg[j];k.cyl(at(x,y),at(u,v),h*.049,c,5)

# Articulated gloves. All poses have the same topology, including the cap seams.
# Each finger has three phalanx segments, taper, compression folds and raised padding.
web='717563';liner='262c2c';palm='444b40';leather='50514a';pad='313432';binding='7d7c63';thread='b5a17c'
def glove(kind,parent):
 isL=kind[0]=='L';s=-1 if isL else 1
 rest=kind in ('Lrest','Lfree','Lcup')
 loose=kind in ('Lfree','Lreach','Rfree')
 magpose=kind in ('Lmag','Lbrace','Lguide','Lpeel')
 knife=kind in ('Rknife','Rclamp')
 guard=kind in ('Lready','Lfold','Lhold')
 hook=kind=='Rhook'
 pointing=kind=='Rsafe'
 k=Part('Left' if isL else 'Right','Gloves',parent)
 if rest:
  A=xyz(-6.359,-5.975,6.212);B=xyz(-1.073,-4.479,-.22)
  back=xyz(-.31,-1,-.3).normalized()
  widths=[xyz(.06,-.253,-1),xyz(.071,-.306,-1),xyz(.241,-.259,-1),xyz(.074,.124,-1),xyz(.053,.061,-1)]
  ctr=[A,xyz(-5.632,-4.653,3.905),xyz(-4.693,-3.617,1.922),xyz(-3.312,-3.717,.576),B]
  thickness=[2.723,2.851,2.382,2.04,1.321]
  rad=[3.006,3.099,3.995,4.374,4.069]
  finger0=[xyz(-2.411,-4.204,-3.295),xyz(-2.317,-4.316,-1.201),xyz(-2.217,-4.382,.826),xyz(-2.055,-4.413,2.758)]
 elif isL:
  A=xyz(-5.733,-2.111,5.663);B=xyz(-2.661,-.046,-1.225)
  back=xyz(-1,0,-.316).normalized()
  widths=[xyz(-.055,1,-.27),xyz(-.037,1,-.205),xyz(.015,1,-.15),xyz(.047,1,-.03),xyz(0,1,-.012)]
  ctr=[A,xyz(-4.596,-1.267,3.662),xyz(-3.609,-.577,2.377),xyz(-3.059,-.214,.342),B]
  thickness=[2.807,2.824,2.272,1.704,1.231]
  rad=[2.941,3.099,3.989,4.24,3.908]
  finger0=[xyz(-3.095,3.005,-.392),xyz(-3.02,.996,-.422),xyz(-3.001,-1.047,-.351),xyz(-2.881,-2.879,-.312)]
 else:
  A=xyz(4.716,-1.408,5.688);B=xyz(2.527,.017,-1.373)
  back=xyz(1,.061,-.066).normalized()
  widths=[xyz(.074,1,-.293),xyz(.029,1,-.306),xyz(-.051,1,-.287),xyz(-.034,1,-.242),xyz(0,1,-.17)]
  ctr=[A,xyz(4.198,-.736,3.161),xyz(3.643,-.219,1.843),xyz(3.17,-.038,.061),B]
  thickness=[2.693,2.732,2.242,1.716,1.309]
  rad=[2.994,3.162,4.068,4.316,3.914]
  finger0=[xyz(2.995,3.047,-.917),xyz(3.021,.963,-.419),xyz(2.937,-1.116,-.099),xyz(2.954,-2.955,.421)]
 # Continuous contoured palm loft, with a rolled edge under the knuckles.
 def face(u,v,off=0):
  w=curve(widths,u).normalized()
  norm=(back-back.dot(w)*w).normalized()
  return curve(ctr,u)+curve(rad,u)*w*v+norm*(curve(thickness,u)*sqrt(max(0,1-v*v))+.035*sin(v*28+u*2.111)+off)
 rings=[]
 for i in range(21):
  u=4*i/20
  w=curve(widths,u).normalized();norm=(back-w*back.dot(w)).normalized()
  ring=[]
  for j in range(20):
   a=j*pi/10
   v=math.copysign(abs(cos(a))**.764,cos(a));d=math.copysign(abs(sin(a))**.812,sin(a))
   r=curve(thickness,u)*d
   # Thenar and hypothenar pads, with tension just below the knuckles.
   crest=math.exp(-((u-1.85)/.844)**2)
   r+=min(d,0)*crest*(.61*math.exp(-((v-.52)/.397)**2)+.33*math.exp(-((v+.61)/.312)**2))
   r-=.148*d*math.exp(-((u-2.835-.216*v)/.139)**2)
   crease=.074*sin(8*u+1.2*cos(a*3-2*u))*cos(4*a+.4*u)+.038*sin(13*u+3*a)
   pos=curve(ctr,u)+w*v*curve(rad,u)+norm*(r+crease)
   col=tone('696e59' if d>.091 else '454740',(.99+.132*sin(3.22*u+2*a))*(.84+.14*d))
   ring.append(k.pt(pos,col,a*3.5,u*2.1))
  rings.append(ring)
 k.span(rings,flip=isL)
 # Raised knuckle shell, leather welts and saddle seams, set on the contoured hand.
 def strip(u,v,r,ink):
  k.path([face(t,y,o) for (t,y,o) in zip(u,v,[.18]*len(u))],r,ink,6,2)
 for a in (-1,1):
  strip([.7,1.28,2.02,2.86,3.657],[a*.66,a*.714,a*.768,a*.818,a*.875],.094,leather)
  for j in range(7):
   t=1.13+j*.312;v=a*(.676+.049*t)
   k.cyl(face(t,v,.306),face(t+.18,v+.012*a,.29),.032,thread,5)
 strip([1,1.26,1.388,1.35,1.04],[-.79,-.434,0,.423,.775],.094,binding)
 strip([1.07,1.33,1.46,1.42,1.11],[-.79,-.434,0,.423,.775],.046,liner)
 for j in range(4):
  v=.696-j*.464
  path=[face(u,v*(.842+.04*u),.159) for u in (1.827,2.103,2.457,2.98,3.379,3.715,3.84)]
  k.path(path,[.087,.528,.655,.967,.933,.572,.136],liner,10,2,back,.551)
  k.path([pt+back*.147 for pt in path],[.037,.307,.5,.749,.711,.33,.08],'42463d',10,2,back,.597)
  k.path([pt+back*.068 for pt in path[2:6]],[.283,.93,.889,.248],pad,10,2,back,.681)
  for a in (-1,1):
   k.path([face(2.696,v+a*.062,.556),face(3.079,v+a*.061,.829),face(3.51,v+a*.057,.624)],.053,'61614e',5,2)
  # A hard articulated shield over each knuckle, a double welt at its
  # perimeter, and flexible accordion folds behind the finger joint.
  shell=[]
  for i in range(9):
   t=i/8;u=2.36+t*1.196
   cen=face(u,v*(.842+.04*u),.126)
   line=[]
   for j0 in range(12):
    a0=j0*pi/6
    across=curve(widths,u).normalized()
    spread=.74*sqrt(max(.013,1-((t-.5)*1.882)**2))
    pos=cen+across*(spread*math.copysign(abs(cos(a0))**.759,cos(a0)))+back*(.436+.332*sin(a0)+.121*sin(pi*t))
    line.append(k.pt(pos,('585b50' if i in (1,7) else '393d39') if sin(a0)>.05 else '222725',a0*.67,u))
   shell.append(line)
  k.span(shell,flip=isL)
  for i in range(3):
   u=1.879+i*.144
   k.path([face(u-.053,v*.925-.143,.352),face(u,v*.925,.39),face(u-.05,v*.925+.143,.336)],.068,'636756' if i!=1 else liner,6,2)
 # Saddle stitching travels with the knuckles when each finger bends.
 for flip in (-1,1):
  for i in range(10):
   u=.96+i*.233
   k.cyl(face(u,flip*.557,.314),face(u+.149,flip*.557,.314),.028,'a79673',5)
 # Padded thumb web, lateral wrist reinforcement and an amber cloth tab.
 for i in range(4):
  v=-.28+.136*i
  k.path([face(1.287,v,.297),face(1.529,v,.335),face(1.794,v,.296)],.102 if i==0 else .077,'c47e38' if i==0 else '292d2b',6)
 def finger(path,r,ref,j):
  # Articulation lines follow the tangent of each digit in every shape key.
  pp=[V(pt) for pt in path];folds=(2.21,3.91)
  rr=[r*q for q in (.971,1.05,1.002,.932,.879,.853,.738,.456,.048)]
  if knife or guard:
   rr=[r*q for q in (.99,1.044,1.011,.969,.958,.922,.89,.722,.198)]
  def detail(pos,c,t,a,rad,w,u,v):
   groove=sum(math.exp(-((t-f)/.157)**2) for f in folds)
   ridge=.026*sin(t*9.231+sin(a*3))*sin(a*4)+.021*sin(t*18+cos(a*2.3))
   flatten=.13*max(0,-cos(a))**2*S(t,4.11,6.88)
   fold=.062*math.exp(-((t-4.28)/.26)**2)+.052*math.exp(-((t-2.48)/.31)**2)
   pos+=rad*(ridge-.103*groove+fold-flatten)*(u*cos(a)+v*sin(a))
   return pos,tone((web if t<=2.875 else leather) if cos(a)>.182 else '363a36',(.938+.126*cos(a))*(1-.479*groove))
  k.path(pp,rr,leather,12,3,ref,1,.026,detail=detail)
  # Follow the curve with a rotation-minimizing frame, no independent floating caps.
  ups=[];sides=[];up=ref.copy()
  for ii in range(33):
   t=ii*.25
   w=(curve(pp,t+.019)-curve(pp,t-.019)).normalized()
   up=(up-w*up.dot(w)).normalized();ups.append(up);sides.append(w.cross(up))
  def patch(t,a=0,offset=0):
   return curve(pp,t)+(curve(rr,t)+offset)*(curve(ups,t*4)*cos(a)+curve(sides,t*4)*sin(a))
  k.path([patch(t,0,.004) for t in (1.357,1.78,2.119,2.523,2.864)],[.159*r,.579*r,.659*r,.534*r,.109*r],pad,8,2,ref,.377)
  k.path([patch(t,.059,.005) for t in (3.136,3.588,3.976,4.451)],[.1*r,.56*r,.508*r,.062*r],liner,8,2,ref,.297)
  for t in (1.85,2.139,2.431):
   k.path([patch(t,a,.183*r) for a in (-.405,0,.405)],.065*r,'5d5f50',6,2)
  for t in (2.917,4.658,5.04):
   k.path([patch(t,a,.012) for a in (-1.292,-.63,.043,.711,1.291)],.043*r,'202421',5,2)
  k.path([patch(t,1.13,.023) for t in (1.192,2.192,3.067,3.818,4.644,5.466,6.124,6.441)],.038*r,'797660',5,2)
  # Turned fingertip leather, piping and the nonslip pads under the distal joint.
  for t in (5.21,6.348):
   k.path([patch(t,a,.037) for a in (-1.288,-.61,.02,.61,1.288)],.034*r,binding if t<6 else liner,5,2)
  for t in (3.29,3.59,4.836,5.117,5.418):
   k.path([patch(t,pi+a,.017) for a in (-.816,0,.816)],.054*r,'222726',5,2)
  for i in range(5):
   t=1.133+i*.927
   k.cyl(patch(t,1.133,.076),patch(t+.36,1.133,.076),.029,thread,5)
  if j==4 or j==0:
   for i in range(6):
    t=1.31+i*.751
    k.cyl(patch(t,-.779,.061),patch(t+.31,-.779,.061),.028,'afa182',5)
 # Each digit has a different length and resting curl.
 for j,first in enumerate(finger0):
  r=[1.024,1.056,.998,.893][j]
  if rest:
   z=first.z;short=[.356,0,.248,1.274][j]
   pts=[first,(-.853,-4.419,z-.209),(.972,-4.273,z-.372),(2.423,-3.455,z-.544),(3.114,-2.366,z-.592),(3.249,-1.095-short*.56,z-.657),(3.196,.034-short*.81,z-.729),(3.122,.604-short*.899,z-.762),(3.088,.736-short*.914,z-.785)]
   if loose:pts=[V(pt)+xyz(.36*max(0,i-1),-.721*max(0,i-1),j*.11) for i,pt in enumerate(pts)]
   finger(pts,r,-Y,j)
  elif isL:
   y=first.y;dy=(j-1)*.079
   m=1 if magpose or loose else 0
   dep=[.224,.068,.026,-.179][j]+m*1.431
   pts=[first,(-2.755,y,-1.844),(-1.672,y-.058,-2.459-dep),(-.256,y-.11,-2.653-dep),(1.222,y-.154,-2.305-dep),(2.161,y-.235,-1.414-dep),(2.479,y-.31,-.411-dep),(2.436,y-.311,.265-dep),(2.396,y-.309,.424-dep)]
   if loose:pts=[V(pt)+xyz(-.109*i,-.063*i*j,-.51*max(0,i-2)) for i,pt in enumerate(pts)]
   if kind=='Lhook':
    if j==0:pts=[first,(-2.893,3.16,-2.253),(-2.88,3.263,-3.911),(-2.181,3.316,-5.611),(-1.33,3.135,-6.359),(.075,3.16,-6.601),(1.053,3.13,-6.161),(1.38,3.147,-5.768),(1.46,3.147,-5.637)]
    else:pts=[V(pt)+xyz(-.323*max(0,i-1),-.094*i,-.31*max(0,i-1)) for i,pt in enumerate(pts)]
   if kind=='Lbrace':pts=[V(pt)+xyz(-.723+.13*i,-.095*j,-.297*min(4,i)+.044*j) for i,pt in enumerate(pts)]
   if kind=='Lpinch':pts=[V(pt)+xyz(.406,-.142*j,.431) for pt in pts]
   if kind in ('Lguide','Lpeel'):
    # Index and middle settle against the shell first. The small
    # fingers lag the palm, then clear the magazine independently.
    f=([.06,.21,.64,.91] if kind=='Lguide' else [.56,.77,.48,.27])[j]
    pts=[V(pt)+xyz(-.153*i,-.058*i*j,-.51*max(0,i-2))*f for i,pt in enumerate(pts)]
   if guard:
    # A cupped guard. The little and ring fingers stay tucked. The
    # index has a slightly larger arc until the glove closes fully.
    reach=[1.02,1.068,.97,.78][j]
    pts=[first]
    if kind!='Lhold':
     # The knuckle is higher than the middle joint. The tip comes
     # home against the palm, with no hole through the inside curl.
     relax=0 if kind=='Lfold' else (.632-.132*j)
     for i,(x,z) in enumerate([(-2.58,-1.82),(-1.878,-2.79),(-.591,-3.433),(.553,-3.305),(.844,-2.156),(.544,-.88),(-.077,-.18),(-.414,.008)]):
      pts.append(xyz(-3+(x+3)*reach+relax*S(i,2,5),y+(.99-j)*.011*i,z*reach+.11*j-relax*S(i,0,6)))
    elif j:
     turns=[.04,.24,.95,1.66,2.21,2.47,2.58,2.75]
     for i,(a,h) in enumerate(zip(turns,[1.58,1.41,1.38,1.25,1.1,.783,.478,.212])):
      a+=.157*j*S(i,0,4)
      pts.append(pts[-1]+xyz(sin(a)*reach*h,(1.17-j)*.072*h,-cos(a)*reach*h))
    else:
     pts=[first,(-2.79,3.11,-1.93),(-2.01,3.04,-3.33),(-.68,2.82,-4.37),(.627,2.53,-4.67),(1.827,2.294,-4.34),(2.522,2.02,-3.91),(2.791,1.907,-3.55),(2.849,1.87,-3.39)]
   finger(pts,r*(1.076 if guard else 1),-X,j)
  else:
   y=first.y;z=first.z
   pts=[first,(2.639,y+.067,z-1.459),(1.784,y+.161,z-2.484),(.237,y+.21,z-2.86),(-1.032,y+.222,z-2.614),(-2.027,y+.25,z-1.729),(-2.39,y+.26,z-.59),(-2.297,y+.28,z-.192),(-2.203,y+.29,z-.025)]
   if j==0:
    pts=[first,(2.937,3.177,-2.604),(2.707,3.263,-4.308),(2.192,3.35,-5.555),(1.333,3.397,-6.059),(.42,3.442,-6.107),(-.278,3.49,-5.725),(-.588,3.549,-5.247),(-.608,3.549,-5.105)]
    if pointing or loose:pts=[first,(3.042,3.681,-2.833),(2.902,4.51,-4.477),(2.829,5.324,-5.693),(2.827,5.788,-7.023),(2.772,6.126,-8.038),(2.711,6.321,-8.577),(2.683,6.476,-8.976),(2.671,6.487,-9.052)]
    if hook:pts=[first,(2.95,3.25,-2.54),(2.92,3.28,-4.1),(2.336,3.232,-5.581),(1.313,3.21,-6.33),(-.05,3.168,-6.664),(-1.054,3.129,-6.161),(-1.38,3.147,-5.768),(-1.46,3.147,-5.637)]
   elif loose or hook:
    pts=[V(pt)+xyz(.401*max(0,i-1),0,-.213*max(0,i-1)) for i,pt in enumerate(pts)]
   if knife:
    # The palm, heel and four separate finger pads surround an oval grip.
    dy=[.136,.014,-.052,-.052][j]
    curl=[.026,.068,.133,.284][j]
    pts=[first,(2.626,y+dy,-1.42),(1.795,y+dy,-2.378),(.489,y,-2.786),(-.961,y-.037,-2.53),(-2.494,y-.06,-1.15),(-2.72,y-.095,.438-curl),(-2.137,y-.105,1.467-curl),(-1.486,y-.108,1.939-curl)]
    # The fingers overlap the palm side of the handle even at rest.
    # Tension compresses each pad without lifting off the grip.
    pts=[V(pt)+xyz(-.142,-.026*j,.492-.058*j)*S(i,5,8) for i,pt in enumerate(pts)]
    if kind=='Rknife':
     pts=[V(pt)+xyz(-.09,-.016*j,-.058-.036*j)*S(i,2,6) for i,pt in enumerate(pts)]
   finger(pts,r*(1.092 if knife else .976),X,j)
 if rest:
  thumb=[(-5.88,-4.878,3.528),(-4.893,-3.142,2.411),(-4.084,-1.194,1.116),(-3.656,.363,-.127),(-3.453,1.19,-1.837),(-3.248,1.642,-3.313),(-3.085,1.684,-4.337),(-2.974,1.648,-4.938),(-2.947,1.576,-5.179)]
  if kind=='Lcup':thumb=[(-5.88,-4.878,3.528),(-4.893,-3.142,2.411),(-4.084,-1.194,1.916),(-3.427,.349,1.47),(-2.747,1.418,1.196),(-1.711,1.826,.863),(-.363,2.117,.54),(.62,2.084,.321),(.784,2.067,.299)]
  if loose:thumb=[V(pt)-X*(.32*i) for i,pt in enumerate(thumb)]
 elif isL:
  d=.858 if magpose or loose else 0
  thumb=[(-4.313,0,3.686),(-3.376,1.724,3.399+d),(-2.259,2.718,3.184+d),(-1.146,3.543,3.068+d),(-.111,4.017,2.883+d),(.941,4.129,2.721+d),(1.712,4.203,2.389+d),(2.042,4.24,2.098+d),(2.201,4.253,1.998+d)]
  if kind in ('Lguide','Lpeel'):
   thumb=[V(pt)+xyz(-.132*i,.043*i,.091*i)*(.6 if kind=='Lguide' else 1) for i,pt in enumerate(thumb)]
  if guard:
   thumb=[(-4.391,.14,3.949),(-3.136,1.239,3.184),(-1.803,2.459,2.52),(-.367,3.412,1.731),(.965,3.712,.573),(1.923,3.27,-.703),(2.196,2.124,-1.62),(2.069,1.361,-2.17),(1.934,1.082,-2.241)]
   if kind=='Lfold':thumb=[V(pt)+xyz(.103,-.77,-.363)*S(i,2,8) for i,pt in enumerate(thumb)]
   if kind=='Lhold':thumb=[(-4.313,.117,3.686),(-3.216,1.109,2.92),(-1.801,1.851,2.19),(-.587,2.332,1.645),(.862,2.236,1.082),(1.827,2.124,.332),(2.389,1.977,-.698),(2.644,1.897,-1.589),(2.712,1.89,-1.833)]
  if kind=='Lbrace':thumb=[(-4.683,0,3.686),(-4.261,1.867,2.241),(-3.778,3.672,.521),(-3.174,4.328,-.726),(-2.723,4.767,-2.561),(-2.542,4.931,-4.37),(-2.473,5.035,-5.683),(-2.417,5.143,-6.321),(-2.412,5.141,-6.47)]
  if kind=='Lhook':thumb=[V(pt)+xyz(-.35*i,.04*i,.09*i) for i,pt in enumerate(thumb)]
  if kind=='Lpinch':thumb=[V(pt)+xyz(.291,-.177*i,-.843) for i,pt in enumerate(thumb)]
  if loose:thumb=[V(pt)+xyz(-.331*i,.078*i,.076*i) for i,pt in enumerate(thumb)]
 else:
  thumb=[(4.26,.147,3.66),(3.026,1.994,3.312),(1.729,2.784,2.733),(.218,3.266,2.349),(-1.395,3.476,1.982),(-2.33,3.481,1.064),(-2.714,3.531,-.201),(-2.633,3.671,-.773),(-2.571,3.716,-.989)]
  if knife:
   thumb=[(4.26,.147,3.66),(3.083,1.81,3.48),(1.741,2.717,2.929),(.21,3.21,2.762),(-1.238,3.365,2.756),(-2.826,3.36,2.174),(-3.912,2.807,1.194),(-4.187,2.178,.305),(-4.216,1.997,.084)]
   if kind=='Rclamp':thumb=[V(pt)+xyz(.062,-.196,-.335)*S(i,2,8) for i,pt in enumerate(thumb)]
  if loose or hook:thumb=[V(pt)+xyz(.368*i,0,.24*i) for i,pt in enumerate(thumb)]
 # Thumb web: bridge palm to the base of the proximal phalanx. Blended
 # with the same shape keys as the thumb, including the folded pistol brace.
 base0=curve(ctr,1.32)+curve(widths,1.32).normalized()*1.393
 base1=V(thumb[2])
 k.path([curve(ctr,.886),base0,V(thumb[1]),base1,V(thumb[3])],[1.48,1.951,1.569,1.314,.547],palm,14,3,back,.843,.03)
 k.path([V(thumb[i])+back*(.887 if i<3 else .961) for i in range(4)],[.187,.571,.67,.13],'383b38',9,3,back,.644)
 for i in range(6):
  t=.52+i*.386
  p0=[V(pt) for pt in thumb]
  k.cyl(curve(p0,t)+back*1.187,curve(p0,t+.204)+back*1.178,.035,binding,5)
 # The fleshy heel closes around the backstrap below the thumb. Shape
 # its two lobes independently so the central crease flexes on release.
 if not isL:
  released=loose or hook
  path=[(3.821,-1.974,5.331),(2.977,-1.419,4.826),(1.805,-.713,4.049),(.748,.489,3.554),(.047,1.854,3.18),(-.223,2.884,2.846),(-.559,3.439,2.447)]
  heel=[(3.185,-1.915,5.167),(2.448,-2.056,4.483),(1.468,-2.203,3.957),(.546,-2.294,3.716),(-.458,-2.416,3.33)]
  def flex(pt,i):
   return V(pt)+xyz(.439*i if released else 0,.062*i if released else 0,.051*i if released else 0)
  for pts,rr,ink in [(path,[1.59,2.487,2.728,2.136,1.776,1.317,.613],'484e43'),(heel,[1.816,2.227,1.95,1.359,.429],'41453c')]:
   k.path([flex(pt,i) for i,pt in enumerate(pts)],rr,ink,16,4,Z,.867,.037)
  # Curved suede reinforcement, edge binding and offset thread.
  seam=[(2.941,-2.381,6.434),(1.894,-1.997,5.904),(.754,-1.19,5.51),(-.316,-.32,4.98),(-1.02,.461,4.377),(-1.217,1.428,3.978),(-1.28,2.203,3.333)]
  guides=[flex(pt,i*.84+1.3) for i,pt in enumerate(seam)]
  k.path(guides,[.068,.102,.116,.121,.119,.117,.039],liner,7,3)
  for j in range(12):
   t=.176+j*.477
   k.cyl(curve(guides,t)+Z*.091,curve(guides,t+.263)+Z*.091,.039,binding,5)
  for j in range(3):
   k.path([flex(pt,i+1) for i,pt in enumerate([(2.84,-1.183+.18*j,6.543),(1.882,-.971+.217*j,6.323),(1.162,-.577+.24*j,6.119),(.602,-.065+.209*j,5.799)])],[.031,.081,.061,.027],pad,6,2)
 # Flexible webs fill the space where adjacent fingers meet the palm.
 for i in range(3):
  mid=finger0[i].lerp(finger0[i+1],.5)
  toward=xyz(1.132,0,-.062) if rest else xyz(0,.04,-1.033)
  k.path([mid-toward*1.131,mid,mid+toward],[.838,.788,.353],palm,9,2,back,.799)
 finger(thumb,1.203,-X if rest else Y,4)
 if guard:
  # Thenar and hypothenar pads close the gap behind the thumb.
  k.path([(-4.838,-1.27,4.745),(-3.502,-.437,3.387),(-2.403,.63,2.061),(-1.676,1.47,.992),(-.941,2.71,.511)],
   [1.776,2.392,2.34,1.847,.613],'4d5545',14,3,Z,.87,.024)
 if knife:
  # The little finger presses against a padded heel along the pommel.
  k.path([(2.991,-3.01,5.289),(2.016,-3.148,4.49),(.446,-2.987,3.577),(-.591,-2.283,3.176),(-.929,-1.387,2.684)],
   [1.363,1.956,1.894,1.214,.593],'434b40',14,3,Z,.891,.023)
  # Put the hilt diagonally across the palm. Move the wrist opening,
  # seams and heel together, keeping the knuckles and grip contacts.
  shift=xyz(2.62,-3.754,6.718)-A
  for p in k.v:
   f=S(p.z+.188*(p.x-4.716)-.24*(p.y+1.408),.367,5.688)
   p+=f*shift
  A+=shift
 return k,A
def build_hand(poses,parent):
 (k,a),*more=[glove(i,parent) for i in poses]
 shape=k.mesh([(name,geo) for name,(geo,_) in zip(poses[1:],more)],hard=1.46)
 return shape.data.shape_keys.key_blocks,[a]+[b for _,b in more]
def sleeve(node,sign):
 k=Part('SleeveL' if sign<0 else 'SleeveR','Twill',node)
 # Radial folds gathered under a cinched sleeve band.
 rows=[(-.38,3.141,'242723'),(-.25,3.47,'434539'),(-.12,3.637,'262925'),(.117,3.703,'494b3f'),(1.837,3.856,'393d33'),(2.159,4.072,'292f29'),(3.339,4.091,web),(3.786,4.437,web),(4.049,4.91,binding),(4.201,4.899,web),(4.318,4.893,leather),(4.612,5.121,web),(7.993,5.119,web),(8.224,5.038,'2e342e'),(8.47,5.28,'63624f'),(8.587,5.327,liner)]
 for j in range(62):rows.append((8.808+j*.374,5.297+j*.020,'535747'))
 def folds(p,c,i,j,a,z):
  if z<8.76:return p,c
  u=z-8.76
  phase=2.01*u+sin(2.113*u+.21*sin(2*a))*.81+2.1*cos(a*2+.28*u)+.81*sin(5*a-.449*u)
  offset=(.368*sin(phase)+.196*cos(a*4-.837*z)+.28*sin(a*8+u*.23)+.151*cos(phase*2))*min(1,u*.921)
  return p+xyz(offset*cos(a),offset*sin(a),0),tone(c,.854+.281*offset)
 k.loft([(z,0,0,r,r,c) for z,r,c in rows],web,32,power=1,warp=folds)
 for z,r in [(-.151,3.688),(.083,3.764),(2.17,4.114),(4.045,4.931),(8.499,5.327)]:
  k.ring((0,0,z),Z,r,.117,liner,28,6)
 for z,r in [(-.052,3.687),(1.927,3.95),(4.223,4.943),(8.653,5.339)]:
  for j in range(-10,11):
   a=j*.13; k.box((r*sin(a),r*cos(a),z),(.346,.093,.063),thread,.001,Quat(Z,-a),n=0)
 k.box((0,3.67,1.142),(4.796,.789,2.611),liner,.313,n=2)
 k.box((0,4.053,1.197),(4.34,.264,2.257),'64604f',.115,n=2)
 for j in range(9):k.box((-1.732+j*.417,4.169,1.17),(.24,.168,1.583),liner,.057)
 for z in (.224,2.148):
  for i in range(-5,6):k.box((i*.387,4.184,z),(.225,.05,.04),thread,.012)
 k.box((.84,4.282,1.011),(1.618,.15,1.107),leather,.068)
 for i in (-1,0,1):k.box((.863+i*.366,4.369,1.007),(.163,.045,.71),('c89248' if i==1 else '98927d'),.019,Quat(Y,.224))
 for s in (-1,1):
  a=s*.899
  path=[(r*sin(a),r*cos(a),z) for r,z in [(4.95,8.81),(5.57,9.29),(5.64,10.27),(5.88,12.88),(6,16.111),(6.31,20.526),(6.54,24.321)]]
  k.path(path,.149,'3c4035',7,2)
  k.path([xyz(*pt)+xyz(.179*s,.055,0) for pt in path],.086,'797259',6,2)
 for j in (-1,1):k.box((j*2.11,4.081,1.243),(.223,.241,2.416),leather,.09)
 if sign>0:
  k.rod(4.57,8.011,5.249,'2f3431',28,lip=.098)
  k.box((0,5.01,6.303),(4.669,.71,2.57),leather,.26)
  for j in range(3):k.box((j*.59-1.34,5.382,6.303),(.282,.09,1.552),'b27636',.042,Quat(Y,.222))
 k.mesh(hard=1.3)
def move(keys,t):
 for i in range(len(keys)-1):
  if keys[i+1][0]>=t:break
 a,b=keys[i],keys[i+1];pre=keys[max(0,i-1)];post=keys[min(len(keys)-1,i+2)]
 u=sat((t-a[0])/(b[0]-a[0]));ease=u*u*(3-2*u)
 def lane(k):
  v0=0 if (b[k]-a[k])*(a[k]-pre[k])<=0 else (b[k]-pre[k])*(b[0]-a[0])/(b[0]-pre[0])
  v1=0 if (post[k]-b[k])*(b[k]-a[k])<=0 else (post[k]-a[k])*(b[0]-a[0])/(post[0]-a[0])
  return lerp(a[k],b[k],ease)+u*(1-u)*((1-u)*v0-u*v1)
 return [lane(k) for k in range(1,len(a))]
def transform(keys,t):
 vec=move(keys,t)
 return V(vec[:3]),rot(*vec[3:])
def morph(keys,w):
 for i,x in enumerate(w,1):
  keys[i].value=x
  keys[i].keyframe_insert('value')
def wrist(anchors,w):
 return sum((a*b for a,b in zip(anchors,[1-sum(w)]+w)),V((0,0,0)))
def forearm(node,where,side,pos,q):
 vec=q.inverted()@(xyz(side*30,-28,-4)-pos)-where
 qq=Z.rotation_difference(vec.normalized())
 place(node,where,qq,(1,1,max(.81,vec.length/29)),True)
# Static local occlusion avoids costly additional shadow passes in the hands camera.
def bake(group):
 objects=[o for o in scene.objects if o.type=='MESH' and o.name in group]
 if not objects:return
 verts=[];faces=[]
 for o in objects:
  m=o.data;off=len(verts)
  verts.extend(o.matrix_world@p.co for p in m.vertices)
  faces.extend(tuple(i+off for i in f.vertices) for f in m.polygons)
 bvh=BVHTree.FromPolygons(verts,faces)
 n=14;stencil=[xyz(sqrt(1-(i+.67)/n)*cos(2.4*i),sqrt(1-(i+.67)/n)*sin(2.4*i),sqrt((i+.67)/n)) for i in range(n)]
 for ob in objects:
  m=ob.data;cols=m.color_attributes['Finish'].data;M=ob.matrix_world;q=M.to_quaternion()
  data=np.empty(len(cols)*4,dtype='f');cols.foreach_get('color',data);data.shape=(-1,4)
  for i,p in enumerate(m.vertices):
   normal=q@p.normal
   if not normal.length_squared:continue
   turn=Z.rotation_difference(normal);org=M@p.co+normal*.022;occ=0
   for d in stencil:
    dist=bvh.ray_cast(org,turn@d,4.2)[3]
    if dist!=None:occ+=1/(1+dist*.88)
   mul=(1-.79*occ/n)**1.64
   data[i,:3]*=mul
  cols.foreach_set('color',data.ravel());m.update()
def camera_and_lights():
 cam=obj('Eye',bpy.data.cameras.new('View camera'));cam.rotation_quaternion=swap
 cam.data.clip_start=.3;cam.data.clip_end=500;cam.data.type='PERSP';cam.data.sensor_fit='VERTICAL';cam.data.angle_y=math.radians(62)
 scene.camera=cam
 for i,(pt,col,power) in enumerate([((-45,56,59),(.81,.889,1),229000),((35,-5,29),(1,.64,.383),84400),((18,78,48),(.66,.79,1),146000)]):
  ob=obj('Softbox',bpy.data.lights.new('Area','AREA'))
  ob.location=V(pt);ob.rotation_quaternion=(xyz(7,37,-11)-ob.location).to_track_quat('-Z','Y')
  ob.data.shape='RECTANGLE';ob.data.size=53 if i==0 else 28;ob.data.size_y=13 if i==0 else 44
  ob.data.energy=power;ob.data.color=col
 for area in bpy.context.screen.areas:
  if area.type=='VIEW_3D':
   area.spaces.active.clip_end=2000
   area.spaces.active.region_3d.view_perspective='CAMERA'
   area.spaces.active.shading.color_type='VERTEX'
   area.spaces.active.overlay.show_overlays=False

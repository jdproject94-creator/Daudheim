"""Camera-space choreography for the field kit. Times are fractions of a
particular weapon's handling duration. Each contact anchor is local to the
part being held. Wrist positions are solved after blending finger poses.
"""
from studio import *

# Seat approach, tilt angles, draw direction, incoming sweep, release,
# pouch change, seat, grip height, and wrist bias. These also drive the cue sheet.
takes={
 'pm':      (( 9.13,-3.12,-42.33,.094,.669,-.547),(-4.73,5.22,.296),(-6.72,9.14),.214,.451,.684,0,-.119),
 'falcon':  (( 6.54,-2.63,-40.41,.203,.538,-.786),( 2.38,4.18,.067),(-9.62,6.22),.133,.354,.598,0,-.173),
 'kestrel': ((10.27,-3.35,-42.43,.129,.804,-.643),(-2.91,6.25,.181),(-6.7,10.44),.192,.404,.611,0,-.087),
 'vektor':  ((10.38,-3.93,-36.31,.009,.726,-.679),(-7.34,2.91,.224),(-3.76,6.48),.189,.411,.589,7.824,-.021),
 'grom':    ((13.32,-2.58,-41.9,-.047,.834,-.494),(-4.27,8.39,.135),(-9.25,5.62),.212,.429,.628,7.984,.046),
 'berkut':  (( 8.41,-1.61,-41.67,.086,.646,-.714),(-9.15,6.62,.258),(-7.17,7.31),.234,.456,.638,9.753,.087),
 'jackal':  ((10.57,-4.37,-38.14,.065,.903,-.391),(-3.9,5.41,.052),(-8.02,3.12),.183,.421,.637,7.589,-.079),
 'wraith':  (( 8.72,-3.54,-36.53,.111,.569,-.717),(4.625,3.14,.019),(-11.92,8.01),.131,.353,.587,8.158,-.152),
 'volk':    ((11.83,-4.69,-39.71,-.059,.731,-.566),(-6.1,7.76,.187),(-5.54,6.91),.202,.419,.616,6.729,.071),
 'lynx':    ((13.86,-5.81,-40.85,-.125,.758,-.449),(-5.53,8.22,.071),(-6.57,9.32),.237,.453,.637,5.234,.043),
 'ulf':     ((11.42,-2.58,-37.48,-.087,.841,-.611),(-8.88,4.03,.369),(-7.34,7.26),.219,.451,.617,8.399,.103),
 'brine':   ((11.9,-1.12,-41.88,.092,.702,-.432),(-9.91,9.95,.126),(-6.24,10.28),.206,.434,.593,10.93,-.019),
 'lance':   ((10.52,-4.23,-38.07,.014,.669,-.812),(-7.63,2.72,.041),(-6.2,6.12),.17,.428,.686,6.483,-.088),
 'rook':    (( 7.24,-3.67,-35.04,.081,.599,-.886),(-7.17,4.49,.244),(-3.61,8.73),.184,.397,.604,7.489,-.046),
 'eiger':   ((10.74,-5.39,-39.81,-.046,.843,-.618),(-3.63,6.53,.027),(-8.43,7.77),.218,.428,.578,4.291,.089),
}
zero3=xyz(0,0,0);one=xyz(1,1,1)
def blendQ(a,b,t):return a.slerp(b,sat(t))
def blendPose(a,b,t):
 return [lerp(x,y,t) for x,y in zip(a,b)]
def prod(a,b):return V(tuple(x*y for x,y in zip(a,b)))
def pose(name='rest'):
 return [float(name==x) for x in ['free','reach','mag','post','brace','pinch','cup','hook']]

def animate(env):
 # Each export runs in a fresh, factory-startup Blender process.
 globals().update({k:env[k] for k in ('id','meta','height','width','depth','bend','palmZ','ispm','wood','manual','drum','slug','east','norn','action','duration','hip','root','carrier','latch','slide','grip','support','wrL','wrR','leftkeys','rightkeys','lw','rw')})
 # Store keyframe ranges at the same real-time pace as the game's unmodified
 # handling. The player resamples the take if skills or magazine mods change it.
 frames=round(duration*60)
 cycleFrames=round((.556 if id=='lynx' else .724)*60) if manual else 0
 scene.frame_end=frames*2+cycleFrames
 meta.update(span=frames/60,cycle=cycleFrames/60)
 if norn:
  cues=[(.035,'latch'),(.14,'open'),(.249,'hull'),(.456,'pouch'),(.635,'shell'),(.706,'shell'),(.876,'shut')]
  extra=[]
 else:
  _,_,_,unlock,swap,seat,_,_=takes[id]
  meta.update(swap=swap,outAt=min(.121,unlock-.023),backAt=seat+.139,gripAt=-max(21.9,min(26.35,palmZ)))
  if manual:
   meta.update(emptySwap=swap+.057,emptyCues=[(.018,'reach'),(unlock+.101,'release'),(swap+.026,'pouch'),(swap+.118,'reach'),(seat+.023,'seat'),(.736,'reach')])
  cues=[(.018,'reach'),(unlock,'release'),(swap-.031,'pouch'),(swap+.061,'reach'),(seat,'seat')]
  if drum:cues+=[(.662,'wind'),(.688,'wind')]
  if manual:extra=[(.126,'lift'),(.178,'pull'),(.809,'snap'),(.871,'down')]
  elif action=='heel':extra=[(.748,'tap'),(.766,'snap')]
  elif action=='drop':extra=[(.637,'tap'),(.663,'snap')]
  elif action=='overhand':extra=[(.763,'pull'),(.842,'snap')]
  elif action in ('lever','pad'):extra=[(seat+.086,'tap'),(seat+.112,'snap')]
  else:extra=[(.81,'pull'),(.884,'snap')]
  cues.append((min(.958,seat+.167),'reach'))
 meta.update(cues=sorted(cues),extra=extra)
 for start,name,events in [(0,'Tactical',cues),(frames,'Empty',meta.get('emptyCues',cues)+extra)]:
  scene.timeline_markers.new(name,frame=start)
  for u,name0 in events:
   if name0!='reach':scene.timeline_markers.new(name0.capitalize(),frame=start+round(u*frames))
 if manual:scene.timeline_markers.new('Cycle',frame=frames*2)
 for fr in range(scene.frame_end+1):
  scene.frame_set(fr)
  cycle=fr>=frames*2 and manual
  t=(fr-frames*2)/cycleFrames if cycle else (fr%frames)/frames
  empty=fr>=frames and fr<frames*2
  if norn:hinged(t,empty)
  else:exchange(t,empty,cycle)
 for action0 in bpy.data.actions:
  for fc in action0.fcurves:
   for key0 in fc.keyframe_points:key0.interpolation='LINEAR'
 scene.frame_set(0)

def arms(pos,q,lp,lq,lscale,w,rp,rq,rscale,wr):
 place(root,pos,q,key=True)
 for node,handKeys,anchors,where,rot0,scale,weights,nodeW,side in [
   (support,leftkeys,lw,lp,lq,lscale,w,wrL,-1),(grip,rightkeys,rw,rp,rq,rscale,wr,wrR,1)]:
  place(node,where,rot0,scale,True)
  morph(handKeys,weights)
  forearm(nodeW,where+rot0@prod(wrist(anchors,weights),scale),side,pos,q)

def triggerPose():
 biases={'pm':(.06,-7.158,1.003,.895,.941,.884),'falcon':(.13,-7.42,1.33,.981,.979,.967),'kestrel':(.092,-7.338,1.113,.956,.959,.934),
         'norn':(.029,-8.139,1.414,.998,1,1),'grom':(.06,-8.389,1.659,1.019,1,1.021),'rook':(.019,-8.08,1.118,.971,.971,.947)}
 x,y,z,sx,sy,sz=biases.get(id,(.038,-8.321,1.489,1,1,1))
 angle=takes[id][-1] if not norn else .124
 return xyz(x,y,z),rot(angle*.41,angle*.23,-angle*.212),xyz(sx,sy,sz)

def ready():
 if ispm:
  bias={'pm':(-.355,-7.92,.881,.059,-.087,-.161),'falcon':(-.483,-8.23,1.237,.038,-.011,-.093),'kestrel':(-.436,-8.23,1.039,-.064,-.06,-.119)}[id]
  return V(bias[:3]),rot(*bias[3:]),xyz(.993,.983,.991),pose('brace')
 a0=takes[id][-1] if not norn else .027
 wide=1.05 if slug or id=='berkut' else .95 if id in ('rook','vektor') else 1
 return xyz(-.122 if wood else -.057,.262 if slug else .319,-palmZ),rot(-.047+a0*.48,a0*.683,a0),xyz(wide,1,1),pose()

def exchange(t,empty,cycle):
 focus,(dx,dz,arc),(ix,iz),unlock,swap,seat,grab,bias=takes[id]
 press=action in ('lever','pad')
 side=action in ('side','sweep','hook')
 right=not (press or side or manual or ispm)
 autoDrop=action in ('pad','drop')
 # Empty rifles turn to present the relevant control. Partial reloads retain
 # the shooting grip. The open-bolt precision takes start with an extraction.
 early=empty and manual
 if early:unlock+=.101;swap+=.057;seat+=.023
 extraRoll=empty and (right or manual)
 lockPos=xyz(*focus[:3]);lockQ=rot(*focus[3:])
 if cycle:
  pos=V(hip[:3])+xyz(-2.641,-1.558,-1.242)*gate(t,.08,.268,.732,.984)
  q=rot(*hip[3:]).slerp(rot(.048,.018,.144 if id=='lynx' else .251),gate(t,.078,.317,.716,.992))
 else:
  lead=gate(t,.016,unlock-.004,seat+.027,.803 if extraRoll else .965)
  # Body movement anticipates the hands and recoils a little on seating.
  pull=S(t,unlock,swap)
  feed=S(t,swap,seat)
  pressIn=gate(t,seat-.052,seat-.002,seat+.012,seat+.047)
  shift=xyz(.58,-.531,.452)*(pull-feed)+xyz(.186,1.139,-.647)*pressIn
  pos=V(hip[:3]).lerp(lockPos,lead)+shift
  q=blendQ(rot(*hip[3:]),lockQ,lead)@rot(.048*pressIn-.036*(pull-feed),.057*(pull-feed),-.055*(pull-feed))
  if early:
   initial=gate(t,.011,.117,.194,.302)
   pos=pos.lerp(xyz(-4.629,-10.761,-41.351),initial)
   q=blendQ(q,rot(.146,-.477,.296),initial)
  if extraRoll:
   late=gate(t,seat+.036,.791,.887,.997)
   pos=pos.lerp(xyz(-7.295 if right else -5.927,-7.635 if right else -9.66,-41.261 if drum or manual else -38.812),late)
   q=blendQ(q,rot(.146 if id!='ulf' else .094,-.591+bias,.431+bias*.637),late)
  if empty and side:
   late=gate(t,seat,.791,.881,.992)
   pos=pos.lerp(xyz(9.158,-7.42,-40.11),late)
   q=blendQ(q,rot(.091,.682+bias,-.433),late)
  pos.y-=.557*gate(t,.003,.032,.04,.08)
 # Magazine pivot. Empty pistol and drop-free carbine magazines fall under
 # gravity. The replacement is acquired beneath the edge of the view.
 origin=V(meta['heel'])
 if ispm:drop=23.577
 else:drop=35.43 if not drum else 39.718
 fall=(swap-unlock)
 floorZ=dz+1.876 if not ispm else dz
 y0=4.046 if ispm else 4.837
 heel=.196 if ispm else .034
 path=[(0,0,0,0,0,0,0),(unlock-.025,0,0,0,0,0,0),
       (unlock+.007,0,-.117,heel*.11,.108*arc,0,0),
       (unlock+fall*.247,.081*dx,-1.491,.16+.97*heel,arc*.829,bias*.459,.019),
       (unlock+fall*.486,.323*dx,-y0*1.817,2.62 if ispm else dz*.416,arc+.056,-.136,.137 if autoDrop else -.148),
       (swap-.023,dx,-drop,floorZ,arc+.22,-.362,-.31),
       (swap+.027,ix,-drop-.671,iz,arc+.159,.174,.156),
       (lerp(swap,seat,.555),.341*ix,-10.777 if not ispm else -8.606,iz*.324,arc*.93+.147,.113,.116),
       (lerp(swap,seat,.796),-.437,-2.539,.421 if ispm else -.273,arc*.841,-.037,.024),
       (seat-.013,0,-.287,.063,.14*arc,0,0),(seat,0,0,0,0,0,0),(1,0,0,0,0,0,0)]
 mp,mq=transform(path,t) if not cycle else (V(zero3),Quat())
 mp+=origin
 place(carrier,mp,mq,key=True)
 vis=.00001 if empty and t<swap else 1
 place(bpy.data.objects['Rounds'],zero3,Quat(),(vis,vis,vis),True)
 place(latch,meta['latch'],rot(-.434*gate(t,unlock-.033,unlock,unlock+.021,unlock+.064) if not cycle else 0,0,0),key=True)
 if drum:
  wind=gate(t,.621,.683,.706,.757);place(bpy.data.objects['Spindle'],(0,-10.741,5.113),Quat(Z,wind*1.517),key=True)
 # Left palm keys are authored in object space. Close around the magazine
 # before pulling, stay attached to it until the last seating impulse.
 lp,lq,ls,w=ready()
 rp,rq,rs=triggerPose()
 wr=[1,0,0]
 if not cycle:
  if ispm:
   # The left hand cradles the heel of the pistol mag from below.
   off=xyz(-.292,-2.274,.617);twist=rot(.111,-.027,.041)
   scale=xyz(.901,.902,.927);clasp=pose('cup')
  elif drum:
   off=xyz(-2.532,-12.833,1.371);twist=rot(-.311,-.242,-.437)
   scale=xyz(1.041,1,1.04);clasp=pose('cup')
  else:
   off=xyz(-.06,-grab,-.5*bend*grab*grab/height)
   twist=rot(grab*bend/height,bias*.569,bias*.379)
   scale=xyz(1+(width-2.9)*.161,.899 if manual else 1,.879+depth*.021)
   clasp=pose('mag')
  release=seat+(.037 if not extraRoll else .013)
  end=.768 if extraRoll else .817 if side and empty else .938
  if press and empty:end=.929
  # For clean drop-free changes reach directly down to the pouch first.
  start=max(.204 if early else .014,unlock-.229)
  if autoDrop:
   hold=S(t,unlock-.079,swap-.033)*(1-S(t,release,end))
   posL=xyz(ix,-drop+origin.y,iz+origin.z)+off
   if t>swap-.035:
    posL=posL.lerp(mp+mq@off,S(t,swap-.035,swap+.016))
   targetQ=blendQ(twist,mq@twist,S(t,swap-.035,swap+.016))
   squeeze=S(t,swap-.079,swap+.061)
  else:
   hold=gate(t,start+.041,unlock-.009,release,end)
   posL=mp+mq@off;targetQ=mq@twist
   squeeze=S(t,unlock-.073,unlock-.013)
  sweep=sin(hold*pi)
  if ispm:
   bypass=xyz(-6.786,-4.43,1.093)
  else:bypass=xyz(-4.927 if not drum else -8.94,-4.891,2.014)
  lp=lp.lerp(posL,hold)+bypass*sweep
  lq=blendQ(lq,targetQ,hold)@rot(.196*sweep,-.17*sweep,-.11*sweep)
  ls=ls.lerp(scale,hold)
  active=gate(t,start,unlock-.006 if not autoDrop else swap-.079,release,end+.037)
  close=squeeze*(1-S(t,release,release+.052))
  grasp=blendPose(pose('free') if drum or ispm else pose('reach'),clasp,close)
  w=blendPose(w,grasp,active)
  if drum:
   # The still-cupped hand rolls over the drum to tension its winding catch.
   k=gate(t,.609,.652,.687,.741)
   lp=lp.lerp(origin+xyz(-1.851,-11.664,6.85),k)
   lq=blendQ(lq,rot(.116,.461,wind*.887),k)
   w=blendPose(w,pose('pinch'),k)


 # Action-specific second beats. Handle and index finger share a moving pivot.
 z=meta['charge']
 boltOffset=0;turn=0;reach=0;clear=0;hook=0;peel=0
 if ispm:
  if empty:
   if action=='overhand':
    boltOffset=z*(.83*(1-S(t,.832,.871))+.17*gate(t,.761,.82,.832,.871))
    grabSlide=gate(t,.614,.756,.827,.999)
    wristQ=rot(.17,-.092,-.135)
    lp=lp.lerp(xyz(-.12,-.869,-2.857+max(boltOffset,z*S(t,.801,.86))),grabSlide)
    lp+=xyz(-6.84,.78,1.279)*sin(grabSlide*pi)
    lq=blendQ(lq,wristQ,grabSlide);w=blendPose(w,pose('post'),grabSlide)
   else:
    t0=.748 if action=='heel' else .637
    boltOffset=z*(1-S(t,t0,t0+.043))
    tap=gate(t,seat-.004,t0,t0+.036,.917)
    lp=lp.lerp(xyz(-.561,-6.467,1.131),tap)
    lq=blendQ(lq,rot(-.091,-.07,.044),tap);w=blendPose(w,pose('brace'),tap)
    if action=='drop':place(latch,meta['latch'],rot(.315*tap,0,0),key=True)
 elif manual and (cycle or empty):
  # The Lynx has a straight-pull action. The Eiger also lifts and turns.
  if cycle:
   a0,b0,c0,d0,e0,f0,g0,h0=(.03,.224,.365,.496,.556,.722,.826,.996)
   reach=gate(t,a0,b0,g0,h0)
  else:
   a0,b0,c0,d0,e0,f0,g0,h0=(.018,.103,.139,.184,.783,.837,.878,.991)
   reach=gate(t,a0,b0,d0,.286)+gate(t,.673,e0,g0,h0)
  turn=.834*gate(t,b0,c0,f0,g0) if action=='turn' else 0
  boltOffset=z*gate(t,c0 if turn or action=='turn' else b0,d0,e0,f0)
  hook=S(reach,.51,.992);clear=sin(reach*pi)
 elif empty and right:
  lead=.705 if id!='berkut' else .713
  reach=gate(t,lead,.798,.883,.992)
  clear=sin(reach*pi)
  hook=gate(t,.758,.803,.875,.938)
  boltOffset=z*gate(t,.801,.862,.873,.902)
  peel=z*(gate(t,.801,.862,.922,.998)-gate(t,.801,.862,.873,.902))
 elif empty and side:
  lead=seat+.018
  sweep=gate(t,lead,.794,.888,.995)
  boltOffset=z*gate(t,.802,.86,.876,.902)
  target=V(meta['handle'])+Z*(z*gate(t,.802,.86,.925,1)-1.452)
  twist=rot(.06,-.065,.112+bias)
  ll=target-twist@xyz(-.105,3.218,-6.531)
  lp=lp.lerp(ll,sweep)+xyz(-5.721,-.467,1.515)*sin(pi*sweep)
  lq=blendQ(lq,twist,sweep)
  w=blendPose(w,pose('hook'),sweep)
 elif empty and press:
  hit=seat+.086
  boltOffset=z*(1-S(t,hit+.011,hit+.051))
  pad=gate(t,seat+.014,hit-.011,hit+.034,.963)
  # Place the heel of the thumb over the release on the left wall.
  where=V(meta['handle'])+xyz(-.368,-3.717,-2.013)
  lp=lp.lerp(where,pad)+xyz(-2.687,0,0)*sin(pad*pi)
  w=blendPose(w,pose('reach'),pad);lq=blendQ(lq,rot(-.079,.179,.041),pad)
 spin=Quat(Z,turn)
 pivot=xyz(0,.864,0)
 offset=Z*boltOffset+pivot-spin@pivot
 place(slide,offset,spin,key=True)
 if reach>0:
  target=spin@V(meta['handle'])+offset+Z*(peel-1.523)
  twist=spin@rot(.047*reach-.114*clear,.163*clear,-.178*reach-.109*clear)
  loc=target-twist@xyz(.142,3.21,-6.533)
  rp=rp.lerp(loc,reach)+xyz(6.41,-.846,.628)*clear
  rq=blendQ(rq,twist,reach)
  free=S(reach,0,.579)
  wr=[1-free,free*(1-hook),free*hook]
 arms(pos,q,lp,lq,ls,w,rp,rq,rs,wr)

def hinged(t,empty):
 hinge=xyz(0,-1.733,-11.381)
 # Only one shell is extracted on a partial reload. The other live
 # round rides with the barrel. The empty take brings in a paired load.
 opened=gate(t,.081,.261,.745,.911)
 release=gate(t,.017,.091,.787,.907)
 bq=Quat(X,-.673*opened)
 at=transform([(0,*hip),(.086,11.7,-7.83,-33.18,.167,.278,-.113),(.259,10.19,-7.076,-39.684,.271,.44,-.168),(.464,9.827,-7.246,-38.586,.261,.411,-.212),(.712,9.725,-6.743,-39.31,.252,.397,-.24),(.858,11.218,-6.188,-35.16,.054,.345,-.112),(.929,12.147,-10.37,-32.86,.111,.187,-.056),(1,*hip)],t)
 place(slide,hinge,bq,key=True)
 place(latch,meta['latch'],Quat(Y,.626*release),key=True)
 place(carrier,meta['heel'],Quat(),key=True)
 load=S(t,.443,.637)
 pull=gate(t,.155,.249,.281,.333)
 for i in (0,1):
  spent=empty or i==1
  time0=t-(.017*i if empty else 0)
  eject=S(time0,.226,.401) if spent else 0
  handoff=spent and t>.417
  sign=i*2-1
  if handoff:
   feed=1-S(t,.453,.613+.057*i)
   loc=xyz(sign*1.292-(.486+.159*i)*feed-7.947*(1-load),4.171*feed-13.477*(1-load),8.613*feed+9.26*(1-load))
   oq=rot(.174*feed,-.168*feed,.147*feed)
  else:
   loc=xyz(sign*(1.292+4.089*eject*eject),3.027*eject-13.31*eject**3,.807*pull+eject*23.94)
   oq=rot(-3.314*eject,sign*1.011*eject,sign*.678*eject)
  scl=.00001 if spent and .394+.015*i<t<.444 else 1
  place(bpy.data.objects['Shell'+str(i)],loc,oq,(scl,scl,scl),True)
 lp,lq,ls,w=ready()
 lp=hinge+bq@(lp-hinge);lq=bq@lq
 lift=gate(t,.187,.422,.688,.826)
 # Lead the shells with the fingertips, then follow the brass with the
 # thumb. The wrist stays to the left so the breech remains visible.
 feed=1-S(t,.453,.67)
 offset=xyz(.24 if empty else 1.292,0,.637)+xyz(-.63*feed-7.947*(1-load),4.171*feed-13.477*(1-load),8.613*feed+9.26*(1-load))
 wristQ=rot(-.046,-.923,.619)
 local=offset-wristQ@xyz(1.699,3.109,1.571)
 lp=lp.lerp(hinge+bq@(V(meta['heel'])+local),lift)
 lp.x-=7.892*sin(lift*pi)
 lq=blendQ(lq,bq@wristQ,lift)
 w=blendPose(w,pose('pinch'),lift)
 rp,rq,rs=triggerPose()
 rp.y+=.361*release
 arms(*at,lp,lq,ls,w,rp,rq,rs,[1,0,0])


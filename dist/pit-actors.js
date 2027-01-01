import {sit} from './likeness.js'
// Messel runs on the pit clock. Paths, cage, reader and both sets of hands
// can be evaluated at any instant, including while pausing at the threshold.
import * as T from './lib/three.module.min.js'
import {liftState,pitDepth} from './messel-route.js'
import {scanTime} from './intake-trailer.js'
import {tapeSwap} from './tape-swap.js'
import {fieldTape,tabPos} from './field-hardware.js'
import {throughGate,gateStairs,steps,gateTime} from './gate-walk.js'
import {crossing} from './transit.js'
import {uniformParts} from './wardrobe.js'
import {shoulderSpan,shoulderY,eyeY} from './human-frame.js'
import {stationLegs} from './service-kit.js'
import {springTrack} from './motion-spring.js'
import {clerkHand,poseDigits} from './clerk-hand.js'
import {batch} from './body-mesh.js'
import {solveArm} from './limb-ik.js'
import {orientCuff} from './carry.js'
import {poseGlove} from './gloves.js'
import {fingerRadius} from './finger-pose.js'
import {weathered} from './oilskin.js'
import {ease,minimumJerk as progress} from './sector.js'

const {sin,cos,min,max,abs,PI,atan2,hypot}=Math
const V=(...p)=>new T.Vector3(...p)
const mix=(a,b,u)=>a+(b-a)*u
const hold=(a,b,c,d,t)=>ease(a,b,t)*(1-ease(c,d,t))
const wrap=(v,n)=>v-n*Math.floor(v/n)
const east=PI/2,west=-PI/2,north=PI
const clerkX=14.48,floor=.045
const outgoing=['Kurt Behr','Elke Kern','Peter Roth','Maren Haag','Lotte Maurer','Otto Stern','Ina Beck','Rolf Koch']
const returning=['Anja Wolf','Hanno Vogt','Lars Weber','Petra Dietz','Milan Graf','Nora Brandt','Hugo Weiss','Sven Hirsch']

// Round each corner over adjacent strides. Braking and acceleration only
// happen at a full stop, so each waypoint isn't a separate walking cycle.
function route(points){
 let length=0
 const keys=points.map(([t,x,z],i)=>{
  const prev=points[i-1],next=points[i+1]
  if(prev)length+=hypot(x-prev[1],z-prev[2])
  let vx=0,vz=0
  if(prev&&next&&(x!==prev[1]||z!==prev[2])&&(x!==next[1]||z!==next[2])){
   vx=(next[1]-prev[1])/(next[0]-prev[0])
   vz=(next[2]-prev[2])/(next[0]-prev[0])
  }
  return {x,z,t,vx,vz,length}
 })
 return t=>{
  let i=1
  while(i<keys.length-1&&t>keys[i].t)i++
  const a=keys[i-1],b=keys[i],dt=b.t-a.t
  const f=max(0,min(1,(t-a.t)/dt)),a0=f*(1-f)*(1-f),a1=f*f*(f-1),s=f*f*(3-2*f)
  const x=mix(a.x,b.x,s)+dt*(a.vx*a0+b.vx*a1)
  const z=mix(a.z,b.z,s)+dt*(a.vz*a0+b.vz*a1)
  const v=6*f*(1-f)/dt,va=1-f*(4-3*f),vb=f*(3*f-2)
  const dx=(b.x-a.x)*v+a.vx*va+b.vx*vb,dz=(b.z-a.z)*v+a.vz*va+b.vz*vb
  return {x,z,yaw:atan2(dx,dz),walk:min(1,hypot(dx,dz)*.73),stride:(2*PI/1.3)*(a.length+hypot(x-a.x,z-a.z))}
 }
}
// One group is already walking the span while the previous one rides.
// Negative times are relative to the next lower landing's cycle.
function fromCoach(i,x,z){
 const order=3-i, start=-126+order*1.32, board=-31+order*1.33
 const queue=-21-order*1.65
 const path=route([[start,17.13,-202],[start+.89,15.67,-202],
  [start+2.5,13,-200],[start+24,12.8,-157],[start+82,12.8,-41],
  [-36+order*.55,12.8,queue],[board,12.8,queue],
  [board+1.64+order*.57,12.77,-17.96],[board+2.8+order*.57,10.55,-17.91],
  [board+4.34+order*.57,10.53,z],[board+6.1+order*.57,x,z]])
 return t=>{
  const p=path(t)
  if(t>=board+6.1+order*.57)p.yaw=west
  else if(t>=-36+order*.55&&t<=board)p.yaw=0
  return {...p,transfer:-1,activity:'Bound for Daudheim',hidden:t<start}
 }
}
function deployment(i){
 const row=i>>1,col=i%2,offset=row*.05
 const x=12.44+1.41*row,z=col?-13.64:-14.94,s=6.6+offset
 const approach=fromCoach(i,x,z)
 const lane=col?3.47:1.68,arrival=19.06+i*2.97
 const corner=3.56+col*(1.39+row*.56)
 // Two lines leave the lift. Stop behind the stripe until the person
 // in front has crossed, then file down to the middle of the north face.
 const stand=-9.41-row*1.21,queue=i?[[arrival-4.17-1.11*row,lane,stand]]:[]
 const at=route([[s,x,z],[s+.45,x-.59,z],[s+(x-6.6)/1.96+.18,6.6,z],
  [s+(x-corner)/1.96+.24,corner,z+.46],
  [s+6.87+1.41*row-.87*col,lane+.34+col*row*.21,-12.06],
  [s+8.64+row*1.42,lane,stand],...queue,
  [arrival-3.18,lane-.29,-8.71],[arrival-1.63,lane*.37,-6.27],[arrival-.61,.073,-4.64],[arrival,0,-4.04]])
 return t=>{
  const p=at(t)
  if(t< -17)return approach(t)
  if(t<=s)p.yaw=west
  if(t>=arrival)p.yaw=0
  return {...p,transfer:t-arrival,activity:t<s?'Bound for Daudheim':t<arrival?'Approaching the Threshold':'Crossing into Daudheim'}
 }
}
function clearance(i){
 // With four arrivals, the first two take the far corners of the
 // lift. The last pair file behind them. Everyone faces the doors.
 const row=i>>1,col=i%2,standX=7.83+col*1.29,standZ=-12.74+row*1.18
 const aboard=91-22*i,lane=col?-13.64:-14.94,end=14.09-1.43*row
 const off=aboard+42.25+(3-i)*1.28
 const exit=route([[off,end,lane],[off+1.69,10.52,lane],[off+3.35,10.54,-17.92],
  [off+5.11,14.06,-17.96],[off+9,14.07,-25.68],[off+10.18,16.48,-26]])
 const leave=aboard+10.37+row*.19,finish=aboard+14.61+row*.21
 // Returnees leave the south arch and clear the rail before turning
 // towards intake. Meet the original appointment at the desk.
 const path=route([[-17.49,0,4.32],[-16.72,.78,4.87],[-14.74,4.79,4.69],
  [-12.04,10.19,0],[-10.79,11.49,0],
  [-1.58,11.49,0],[0,12.99,0],[11,12.99,0],[11.52,12.927,-.47],[12.66,12.724,-2.01],
  [14.01,11.75,-3.42],[16.91,11.75,-7.72],[18.34,10.35,-9.08],[19.68,standX,-10.47],
  [21.97-row*.89,standX,standZ],[leave,standX,standZ],
  [aboard+11.64+row*.76,standX+.62,lane],[finish-.51,end-.5,lane],[finish,end,lane]])
 return t=>{
  const p=path(t)
  if(t>=off)return {...exit(t),transfer:t+20,activity:"Leaving the lift",hidden:t>off+10.18}
  if(t< -16.72)p.yaw*=ease(-17.49,-16.86,t)
  if(t>=-12.04&&t< -10.79)p.yaw=mix(p.yaw,east,ease(-12.04,-10.83,t))
  if(t>=-10.79&&t<=11)p.yaw=east+.22*ease(10.46,11,t)
  if(t>=11&&t<11.55)p.yaw=mix(east+.22,north,ease(11,11.55,t))
  const turnAt=21.97-row*.89
  if(t>=turnAt-.75&&t<=turnAt){
   // Square up with the waiting lane before coming to a complete stop.
   p.yaw+=atan2(sin(north-p.yaw),cos(north-p.yaw))*ease(turnAt-.75,turnAt,t)
  }
  if(t>turnAt&&t<leave){
   const look=.96+.31*col+.07*sin(t*.51+i)
   p.yaw=mix(north,look,hold(21.97-row*.89,22.91-row*.89,leave-1.1,leave,t))
  }
  if(t>finish-.08)p.yaw=east+PI*ease(finish-.08,finish+.99,t)
  p.activity=t< -16?'Back from Daudheim':t<0?'Waiting for intake':t<11?'Submitting Field Tape':t<20?'Cleared for the lift':t<leave?'Waiting for the lift':'Returning to the rim'
  p.transfer=t+20
  return p
 }
}

// Two-bone sleeve placement in torso coordinates. Wrists can reach the
// same cartridge while it travels from chest mount to reader to file.
const armAxis=V(),pole=V()
function reach(upper,lower,s,target){
 return solveArm(upper,lower,target,pole.set(s*.71,-1,-.41))
}
const fabric=weathered()
const tray=V(13.73,1.026,0),file=V(14.22,1.118,.655)
function onReader(cam,t,occupied){
 // When Marta is already serving the player the prior tape stays on the
 // reader until intake completes. Never lift a second tape into empty air.
 const pass=occupied?0:ease(9.7,11.23,t)
 cam.position.copy(tray).lerp(file,pass)
 cam.position.y+=.137*sin(PI*pass)-.296*ease(11.24,11.77,t)
 cam.rotation.set(-PI/2,.025*sin(pass*PI),east*pass)
}
const target=V(),aim=V(),wrist=V(),torsoToGun=new T.Quaternion(),q=new T.Quaternion(),rotation=new T.Euler()
function fieldWork(agent){
 const find=s=>agent.body.getObjectByName(s),torso=find('torso'),gun=find('weapon'),head=find('mask')
 const arm=find('arm1'),fore=find('fore1'),hand=find('hand1'),stock=find('hand-1')
 const grip=V().fromArray(hand.userData.wrist),trigger=V().fromArray(stock.userData.wrist)
 const stockArm=find('arm-1'),stockFore=find('fore-1')
 const camera=fieldTape()
 return {camera,pose(age,step,clock,occupied,near){
  const lean=hold(.37,1.93,2.93,4.07,age),busy=hold(.13,.96,2.57,3.83,age)
  const look=hold(-.65,.43,3.47,4.49,age)+.65*hold(5.25,6.5,8.96,10.44,age)
  torso.rotation.x+=.295*lean
  head.rotation.x+=.43*look
  head.rotation.y*=1-.87*hold(-1,0,10.5,11,age)
  // Keep control of the sling with the firing hand, muzzle down and
  // away from the reader. Free the other glove to pull the tape from the camera.
  gun.rotation.set(1.39,.27,-.052,'YXZ')
  gun.position.set(-.284,.304,.244).sub(aim.copy(trigger).applyQuaternion(gun.quaternion))
  const brace=reach(stockArm,stockFore,-1,target.set(-.284,.304,.244))
  orientCuff(brace,gun,stock,stockArm,stockFore,-1)
  torso.updateWorldMatrix(true,false)
  const drop=ease(1.01,2.4,age)
  camera.visible=age>=.93&&age<11.81&&agent.body.visible
  if(age<2.4){
   camera.position.set(tabPos.x,tabPos.y,tabPos.z+.051*ease(.93,1.28,age)).applyMatrix4(torso.matrixWorld).lerp(tray,drop)
   camera.position.y+=.074*sin(drop*PI)
   camera.rotation.set(-drop*PI*.5,east*(1-drop),-.09*sin(drop*PI))
  }else if(camera.visible)onReader(camera,age,occupied)
  if(camera.visible)camera.scale.setScalar(ease(.93,1.13,age))
  wrist.set(.227+.015*sin(clock),-.024+.046*step.walk,.165+.16*sin(step.stride)*step.walk)
  if(busy>0){
   target.copy(camera.position);target.z-=.068;target.x-=.045;target.y+=.056*drop
   wrist.lerp(torso.worldToLocal(target),busy)
  }
  const solved=reach(arm,fore,1,wrist)
  torsoToGun.copy(gun.quaternion).invert()
  q.setFromEuler(rotation.set(1.24-busy*1.09,-.24-.61*busy,.17+.37*busy,'YXZ'))
  hand.quaternion.copy(torsoToGun).multiply(q)
  hand.position.copy(wrist).sub(gun.position).applyQuaternion(torsoToGun).sub(aim.copy(grip).applyQuaternion(hand.quaternion))
  orientCuff(solved,gun,hand,arm,fore,1)
  poseGlove(hand,near?1-.66*busy:1)
 }}
}

// Keep the forearm and sleeve lengths constant. The elbow lies on the
// circle shared by the shoulder and wrist spheres, below and slightly
// outside the ribs. Work in the clerk's frame so a lean moves the shoulder
// without pulling a planted wrist off the counter.
function placeSleeve({upper,lower,palm,s},toBody,reach){
 pole.set(s*(.33-.037*reach),-1,-.38+.078*reach).applyQuaternion(toBody)
 const solver=solveArm(upper,lower,palm.position,pole,0,true)
 // Project the authored palm's lateral axis into the hinge frame. Only
 // the forearm takes its share of roll. The independently mounted palm
 // retains the exact orientation required to pinch the moving tape.
 armAxis.set(1,0,0).applyQuaternion(palm.quaternion)
  .applyQuaternion(q.copy(lower.quaternion).invert())
 solver.applyRoll(upper,lower,atan2(armAxis.z,armAxis.x))
}

// The fingers stop supporting the cartridge before the forearm relaxes.
// Model the brief excess muscle force as a change of equilibrium height.
// F/k = m_tape * g / (m_hand * omega²), in metres.
const returnArm=t=>progress(1.58,2.39,t)
const releaseOmega=21,unloadedHeight=.095*9.81/(.42*releaseOmega**2)
const unloaded=springTrack(3.46,releaseOmega,.64,t=>
 unloadedHeight*(progress(1.6,1.68,t)-progress(1.73,1.96,t)))
// The wrist sags behind the elbow as the empty arm turns back, then
// catches up as the hand approaches the worktop.
const turnWrist=springTrack(3.46,22,.56,returnArm)
function clerk(){
 const rig=batch(fabric)
 const {root,part,finish}=rig
 const row={name:'Marta Dietz',gender:1,team:9,group:'Messel'}
 const clothes=uniformParts(row),span=shoulderSpan(clothes.width)
 root.userData.kit=clothes.kit
 const feet=part(root,'Work trousers'),torso=part(root,'Service tunic',0,.91,0)
 stationLegs(feet,clothes)
 const {head}=clothes
 head.name='Clerk';head.position.set(0,eyeY,.026)
 torso.add(clothes.torso,head)
 sit(row.name,head)
 const glove=0x45777e
 const arms=[]
 for(const s of [-1,1]){
  const upper=part(torso,'Cuff '+s,span*s,shoulderY,.016),lower=part(torso,'Forearm '+s),palm=part(torso,'Glove '+s)
  upper.add(clothes.arms[s]);lower.add(clothes.fore[s])
  arms.push({upper,lower,palm,s,...clerkHand(rig,palm,s,glove,fabric)})
 }
 finish()
 root.name='Marta Dietz · Altland processing clerk'
 root.position.set(clerkX,floor,0);root.rotation.y=west
 const trayCam=new T.Object3D(),toBody=new T.Quaternion(),hand=new T.Quaternion()
 const edge=V(),normal=V(),contact=V(.03,.048,.124),fromWorld=root.quaternion.clone().invert()
 const motion={t:0,a:0,keys:0,filing:0,offer:0,pinch:0,relax:0,retain:0,contact,normal,edge}
 const resting={...motion}
 function pose(t,exchange,occupied,near){
  const a=exchange?.age??0
  const offer=exchange?1-progress(2.4,3.46,a):0
  const forward=progress(.16,1.24,a)*(1-progress(1.63,2.57,a))
  const shift=progress(.1,.94,a)*(1-progress(1.78,2.43,a))
  const settle=hold(1.12,1.45,1.61,1.94,a)
  const carry=progress(.33,1.24,a),back=returnArm(a)
  const age=scanTime(t),keys=hold(2.73,3.67,7.8,8.54,age),fileCam=occupied?0:hold(8.83,9.64,11.28,12.47,age)
  const lift=occupied?0:hold(8.64,9.54,10.04,11.5,age),stow=occupied?0:hold(10.08,11.14,11.57,12.83,age)
  const read=hold(.47,1.91,2.59,3.43,age),nod=hold(8.21,8.53,8.57,8.89,age)
  const look=1-progress(.52,1.23,a)+.29*hold(1.32,1.6,1.86,2.26,a)
  // Weight shifts first, the eyes follow the lift, then come back to the
  // recipient. Return to desk work only after withdrawing the empty hand.
  torso.position.x=mix(-.06*keys+.068*stow,.033*shift+.008*forward,offer)
  torso.position.z=mix(.04*keys+.038*lift,.024*forward-.003*settle,offer)
  torso.rotation.set(
   mix(.089+.098*read+.339*lift+.12*stow+.151*keys+.007*sin(1.82*t),.105+.112*forward+.007*sin(3.8*a),offer),
   mix(-.45*keys+.48*stow,-.037-.063*shift-.012*forward,offer),
   mix(-.08*stow+.104*keys,-.035*shift-.012*settle,offer),'YXZ')
  head.rotation.set(
   mix(.037+.34*read+.09*keys+.135*nod+.395*fileCam+.018*sin(1.66*t),.054+.389*look-.135*forward,offer),
   mix(-.43*keys+.33*stow+.061*sin(.92*t),.351+.107*look-.045*settle,offer),
   mix(.016*sin(t),.034*shift-.016*settle,offer),'YXZ')
  toBody.copy(torso.quaternion).invert()
  onReader(trayCam,age,occupied)
  for(const limb of arms){
   const {palm,s}=limb
   // The right hand braces on the desk between short key presses.
   // The left rests on its little-finger edge, ready to take the tape.
   let pitch=s>0?.12+.138*keys:.183,yaw=s>0?.046+.53*keys:.066-.45*stow+.126*lift,roll=s>0?1.58:-PI+.064
   const advance=s>0?forward:0
   limb.upper.position.set(span*s-.004*advance,shoulderY+.009*advance-.004*settle,.016+.017*advance)
   let pinch=0,relax=0
   wrist.set(s>0?.268:-.231,(s>0?1.042+.024*keys:1.047)-floor,s>0?.253:.334)
   if(s<0){
    aim.set(-.696+.02*cos(t*3.1),1.126-floor,.356+.013*sin(t*3))
    wrist.lerp(aim,keys)
    wrist.y+=.16*keys*(1-keys)
    yaw=mix(yaw,-.64,keys)
    pitch=mix(pitch,.139,keys)
    yaw=mix(yaw,.066,offer)
    pitch=mix(pitch,.183,offer)
    wrist.lerp(aim.set(-.231,1.047-floor,.334),offer)
   }else{
    // Pick up from above the reader and release just over the chute.
    const p=trayCam.position,pass=ease(9.7,11.23,age),arc=sin(PI*pass)
    yaw=mix(yaw,-.415+1.357*pass-.37*arc-.215*stow,fileCam)
    roll=mix(roll,3.035,fileCam)
    pitch=mix(pitch,.186-.176*pass-.48*arc,fileCam)
    hand.setFromEuler(rotation.set(pitch,yaw,roll,'YXZ'))
    const clearance=.033+.004*arc+.002*pass
    aim.set(p.z,max(1.026+pass*.092,p.y)+clearance-floor,clerkX-p.x)
    aim.sub(target.set(.032,.036,.116).applyQuaternion(hand))
    if(fileCam){
     // Hook the thumb over the far edge as two fingers retain the label.
     edge.set(.033,.038,.013).applyQuaternion(trayCam.quaternion).applyQuaternion(fromWorld)
     edge.y-=clearance
     edge.add(target).applyQuaternion(q.copy(hand).invert())
    }
    wrist.lerp(aim,fileCam)
    wrist.y+=.187*fileCam*(1-fileCam)
    if(offer){
     // Both pads close around one rigid cartridge point. Open the thumb
     // first, then draw the elbow back without tracking the departing tape.
     const release=progress(1.38,1.59,a)
     pinch=offer*(1-progress(1.66,2.22,a))
     relax=release*(1-progress(1.8,2.24,a))
     normal.set(0,0,1).applyQuaternion(exchange.clerkRotation).applyQuaternion(fromWorld)
     const turn=mix(back,turnWrist(a),.68)
     const reachPitch=.35-.505*carry-.247*sin(PI*carry)+.032*settle
     pitch=mix(pitch,mix(reachPitch,.12,turn)-.215*sin(PI*turn),offer)
     yaw=mix(yaw,mix(-.136+.209*carry,-.069,back)-.125*sin(PI*back),offer)
     roll=mix(roll,mix(.51+.42*normal.x+.043*settle,1.58,turn),offer)
     hand.setFromEuler(rotation.set(pitch,yaw,roll,'YXZ'))
     normal.applyQuaternion(q.copy(hand).invert())
     aim.copy(exchange.clerkTip).sub(root.position).applyQuaternion(fromWorld)
     aim.sub(target.copy(contact).applyQuaternion(hand))
     aim.lerp(target.set(.268,1.042-floor,.253),back)
     aim.y+=.055*sin(PI*back)+unloaded(a)
     aim.z-=.018*sin(PI*back)
     aim.x-=.048*sin(PI*back)
     wrist.lerp(aim,offer)
    }
   }
   hand.setFromEuler(rotation.set(pitch,yaw,roll,'YXZ'))
   palm.position.copy(wrist).sub(torso.position).applyQuaternion(toBody)
   palm.quaternion.multiplyQuaternions(toBody,hand)
   placeSleeve(limb,toBody,advance)
   const filing=s>0?fileCam*(1-offer):0
   if(near){
    motion.t=t;motion.a=a;motion.keys=keys;motion.filing=filing
    motion.offer=offer;motion.pinch=pinch;motion.relax=relax
    motion.retain=1-progress(11.07,11.26,age)
    poseDigits(limb,motion)
   }else if(limb.near!==false)poseDigits(limb,resting)
   limb.near=near
  }
  if(offer)return 'Issuing a fresh Field Tape'
  return keys?'Verifying field footage':fileCam?'Filing Field Tape':age<2.65?'Checking recorder ID':'Awaiting next return'
 }
 return {root,pose,arms}
}

// The review reuses Marta's complete character and glove deformers. Her
// desk-relative poses still belong to the gameplay transaction above.
export function clerkReview(){
 const {root,arms}=clerk(),torso=root.getObjectByName('Service tunic')
 const head=torso.getObjectByName('Clerk'),identity=new T.Quaternion()
 root.position.set(0,0,0);root.quaternion.identity()
 root.userData.legProfile='clerk'
 root.userData.contact={name:'Marta Dietz',role:'Clerk',faction:'Altland'}
 const rest={t:0,a:0,keys:0,offer:0,filing:0,pinch:0,relax:0}
 for(const arm of arms)poseDigits(arm,rest)
 function pose(clip,t,gait){
  const phase=gait?.phase??t*PI/3
  const swing=gait?sin(gait.stride)*gait.walk:0,low=gait?.duck??0
  torso.position.y=.91+.003*sin(2*phase)
  torso.rotation.set(.023,-.062*swing,.009*sin(phase))
  head.rotation.set(.04+.025*sin(2*phase),.116*cos(phase)*(1-low),.014*sin(phase))
  for(const arm of arms){
   const {s,palm}=arm
   const stride=-s*swing
   palm.position.set(s*(.259+.047*low),-.076+.047*stride*stride+.123*low,
    .062+.19*stride+.194*low+.01*sin(2*phase))
   palm.rotation.set(1.21-.36*stride-.82*low,-s*.07,s*1.46,'YXZ')
   placeSleeve(arm,identity,0)
  }
 }
 pose('Idle',0)
 return {root,yaw:-.27,clips:{Idle:6},pose}
}

function worker(name,gender,home){
 const info={name,gender,faction:'Merc',team:3,group:'Messel'}
 const person=crossing(info)
 person.root.name=name+' · Field Operative'
 person.body.userData.contact=info
 const work=home?fieldWork(person):null
 if(work)person.root.name+=' · returnee'
 return {...person,info,work,home}
}
function inSight(walls,p,x,z,y){
 const h=1.67-.59*(p.stance||0)+(p.y||0)
 const dx=x-p.x,dz=z-p.z
 for(const w of walls){
  if(w.h<min(h,y)||abs(dx)<1e-6&&abs(p.x-w.x)>w.w/2||abs(dz)<1e-6&&abs(p.z-w.z)>w.d/2)continue
  const a=(w.x-w.w/2-p.x)/(dx||1e-8),b=(w.x+w.w/2-p.x)/(dx||1e-8)
  const c=(w.z-w.d/2-p.z)/(dz||1e-8),d=(w.z+w.d/2-p.z)/(dz||1e-8)
  const near=max(.001,min(a,b),min(c,d)),far=min(.98,max(a,b),max(c,d))
  if(near<=far&&min(mix(h,y,near),mix(h,y,far))<=w.h)return false
 }
 return true
}
export function pitActors(scene,walls,handMats){
 const registrar=clerk(),team=[]
 const footStairs=gateStairs(0,0)
 const floorAt=()=>0
 const wakes={south:0,north:0}
 scene.add(registrar.root)
 function enroll(name,i,gender,home){
  const a=worker(name,gender,home)
  a.slot=i%4;a.path=home?clearance(a.slot):deployment(a.slot)
  a.index=i;team.push(a);scene.add(a.root)
  if(home)scene.add(a.work.camera)
 }
 outgoing.forEach((name,i)=>enroll(name,i,i%2,false))
 returning.forEach((name,i)=>enroll(name,i,[0,3,5].includes(i)?1:0,true))
 // Hidden until the exchange. Upload both gloves during the first crossing.
 const swapScene=handMats?tapeSwap(scene,handMats):null
 function shiftAge(t,a){
  return a.home?wrap(t+91-22*a.index+20,176)-20:wrap(t-88*(a.index>>2)+130,176)-130
 }
 // Reserve the return lane before anyone emerges from the smoke.
 // In the outbound queue the player may follow one metre behind.
 function gateBusy(t,side){
  return team.some(a=>{
   if((side===1)!==a.home)return false
   const age=shiftAge(t,a)
   if(a.home)return age>=156-gateTime||age< -16.72
   const step=a.path(age)
   return !step.hidden&&step.z>=-4.85&&step.transfer<.95
  })
 }
 let lastClock
 function update(t,cam,swap,sound){
  const dt=t-lastClock
  lastClock=t
  wakes.south=wakes.north=0
  const exchange=swapScene?.pose(cam,swap,sound)
  const lift=liftState(t)
  // Skip filing when the transaction overlaps the pickup. Derive this
  // from both clocks so seeking to a frame gives the same result.
  const start=exchange?scanTime(t)-exchange.age:-Infinity
  const occupied=start+3.46>=9.64&&start<=11.24
  registrar.activity=registrar.pose(t,exchange,occupied,!cam?.position||registrar.root.position.distanceToSquared(cam.position)<fingerRadius*fingerRadius)
  for(const a of team){
   // Two alternating groups allow an uninterrupted queue while the previous
   // batch ascends. Deployment cohorts alternate inside the coach.
   const age=shiftAge(t,a)
   const boarding=age-91+22*a.slot
   const step=a.path(age)
   // Fire only on a continuous approach. A clock seek, save restore or
   // returning to the lift must not replay the queue's earlier crossings.
   // Returnees wrap from 176 to zero at the south gate.
   const cueAt=a.home?.08:.62
   if(dt>0&&dt<.4&&step.transfer>=cueAt&&step.transfer-dt<cueAt&&cam?.position){
    const {x,y,z}=cam.position,point={x:0,y:1.95,z:a.home?2.3:-2.3}
    const d=hypot(x,y-point.y,z-point.z)
    if(d<32)sound?.cue?.(a.home?'hazeOut':'hazeIn',min(.27,5/(d+3)),.97+.02*a.slot,0,point)
   }
   let route
   const last=a.lastContact
   a.lastContact=null
   if(!step.hidden&&step.transfer>=0&&step.transfer<3.6){
    const start=a.home?4.32:4.04
    const v=throughGate(start,step.transfer,a.home)
    const face=a.home?'south':'north'
    wakes[face]=max(wakes[face],v.wake)
    if(v.hidden)step.hidden=true
    else if(!a.home||step.transfer<=2.51){
     step.x=0;step.z=a.home?v.d:-v.d;step.yaw=0
     step.walk=v.walk;step.stride+=v.travel*(2*PI/1.3)
     route={gate:true,seek:true,footGround:floorAt,footStairs,start:a.index,
      x:step.x,z:step.z,angle:0,travelX:0,travelZ:1,lift:v.lift}
    }
   }
   const active=!step.hidden&&(a.home||step.transfer<3.6)
   a.root.visible=active
   if(!active){if(a.work)a.work.camera.visible=false;continue}
   const upstairs=a.home?boarding>=41:age< -17
   const onDeck=a.home?boarding>=14.9:age<6.6
   const y=upstairs?pitDepth:onDeck?lift.deck:a.home?floor*ease(8.7,9.28,step.x)*ease(-7.47,-7.07,step.z):0
   if(cam?.position&&abs(cam.position.y-y)>170){
    a.root.visible=false
    if(a.work)a.work.camera.visible=false
    continue
   }
   a.root.position.set(step.x,y+(route?.lift||0),step.z)
   if(route){
    const stride=PI*(a.home?-1:1)*(steps.edge-abs(step.z))/steps.run
    if(last!=null&&stride>last&&stride-last<PI){
     a.x=step.x;a.z=step.z
     sound?.npcStep?.(a,last,stride)
    }
    a.lastContact=stride
   }
   a.root.rotation.y=step.yaw
   a.activity=step.activity
   a.set(t+a.index*.19,step.walk,step.stride,-1,a.home,route)
   if(a.work)a.work.pose(age,step,t,occupied,!cam?.position||a.root.position.distanceToSquared(cam.position)<fingerRadius*fingerRadius)
   a.model.head.rotation.y+=.12*sin(t*1.37+a.index*2.62)*(1-step.walk)
  }
 }
 function inspect(p){
  let best=5.7,label=''
  function look(actor,name){
   if(!actor.root.visible||actor.body&&!actor.body.visible)return
   const {x,y,z}=actor.root.position
   const dx=x-p.x,dz=z-p.z,d=-sin(p.yaw)*dx-cos(p.yaw)*dz
   if(d<.31||d>best||abs(cos(p.yaw)*dx-sin(p.yaw)*dz)>.31) return
   const h=1.67-.59*(p.stance||0)+(p.y||0)+Math.tan(p.pitch)*d
   if(h<y+.21||h>y+1.85||!inSight(walls,p,x,z,h))return
   best=d;label=name+' · '+actor.activity
  }
  look(registrar,'Marta Dietz  /  Altland clerk')
  for(const a of team)look(a,a.info.name+'  /  Field Operative')
  return label
 }
 return {update,inspect,wakes,gateBusy}
}

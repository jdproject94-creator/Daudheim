import {lightPhase,recoverySpan} from './knife-combo.js'
// The glove and the hilt have separate tracks during a grip change.
import {fm500} from './fm500.js'
import {equipmentHand} from './field-arms.js'
import {playerRig} from './player-rig.js'
import {blenderBlade} from './forge-rig.js'
import * as T from './lib/three.module.min.js'
const {cos,sin,PI,max,min}=Math
const sat=t=>max(0,min(t,1)),smooth=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)}
const V=(...p)=>new T.Vector3(...p)
export function fieldKnife(unit,mats,{kit,group}){
 const root=group(unit,'FM-500'),rig=blenderBlade(root,mats)
 const fist=rig?.fist||group(root,'Knife grip')
 const pivot=rig?.pivot||(rig?fist:group(fist,'Hilt pivot'))
 const guard=rig?.guard||group(root,'Open left hand')
 let pinch,openFingers
 // Only the grip channels are needed from the original armature.
 pivot.clear()
 pivot.add(fm500())
 if(!rig){
 openFingers=equipmentHand(fist,mats,[
  [2.96,-2.11,5.84,2.82,2.65],[2.76,-1.81,4.59,3.18,2.94],
  [2.49,-1.11,3.53,3.61,2.86],[2.37,-.32,1.96,4.21,2.11],
  [2.49,-.12,.3,4.32,1.76],[2.21,.03,-.99,3.96,1.39]
 ],[0,1,0],(digit,open)=>{
  for(let i=0;i<4;i++){
   const y=3.16-i*2.10,r=1.105-i*.045,z=.14*i
   const finger=open?
    [[2.7,y,.58],[2.22,y,-1.56+z],[.56,y+.07,-2.94+z],[-1.43,y,-3.19+z],[-2.61,y-.18,-3.44+z],[-3.63,y-.21,-3.28+z],[-3.94,y-.27,-3.21+z]]:
    [[2.7,y,.58],[2.22,y,-1.56+z],[.56,y+.07,-2.77+z],[-1.43,y,-2.25+z],[-2.36,y-.38,-.45+z],[-2.29,y-.43,.44+z],[-2.17,y-.4,.6+z]]
   digit(finger,r)
  }
  digit.thumb(open?
   [[.52,-.1,3.04],[-.49,1.37,3.55],[-1.46,2.22,3.91],[-2.53,2.71,3.99],[-3.07,2.93,3.67],[-3.65,3.02,3.44],[-4.16,2.94,3.19]]:
   [[.52,-.1,3.04],[-.49,1.37,2.95],[-1.95,2.88,1.93],[-2.52,3.81,.47],[-2.36,4.29,-1.19],[-2.14,4.27,-1.7],[-1.97,4.27,-1.95]],1.26,[1,0,0])
 })
 // Low open guard. The free hand curls as the blade changes sides.
 pinch=equipmentHand(guard,mats,[
  [-.59,-1.72,5.76,2.81,2.53],[-.48,-1.41,4.4,3.15,2.88],
  [-.21,-.71,2.89,3.89,2.37],[-.16,-.32,1.56,4.22,2.07],
  [-.27,-.11,-.42,4.28,1.81],[-.39,.01,-1.64,4.01,1.29]
 ],[0,-1,0],(digit,bent)=>{
  for(let j=0;j<4;j++){
   const y=3.11-j*2.08,a=-4.28+j*.51
   const points=bent?
    [[-.72,y,.25],[-.5,y,a+1.18],[.59,y,a-.57],[2.29,y-.08,a-.88],[3.4,y-.37,a+.28],[3.5,y-.65,a+.76],[3.48,y-.81,a+.97]]:
    [[-.72,y,.25],[-.5,y,a+.83],[.68,y+.05,a-1.39],[1.76,y-.02,a-2.26],[3.23,y-.15,a-2.46],[3.51,y-.24,a-2.09],[3.64,y-.33,a-1.91]]
   digit(points,1.04-j*.052)
  }
  digit.thumb(bent?
   [[.94,.18,2.11],[1.76,1.15,.65],[2.26,2.36,.19],[3.49,2.87,-.29],[4.19,2.69,-1.38],[4.2,2.64,-1.79],[4.18,2.62,-2.05]]:
   [[.94,.18,2.11],[1.76,1.15,.65],[2.32,2.77,-.09],[3.7,3.44,-.28],[5.21,3.74,-1.1],[5.59,3.54,-1.36],[5.69,3.44,-1.47]],1.2,[1,0,0])
 })
 }
 const arms=playerRig(mats,root)
 const left=rig?.left||new T.Group(),right=rig?.right||new T.Group()
 const heelShift=V()
 function present(){
  for(const [limb,guide,hand] of [[arms.left,left,guard],[arms.right,right,fist]]){
   limb.mount(root)
   limb.cuff.position.copy(guide.position)
   limb.cuff.quaternion.copy(guide.quaternion)
   limb.solve.follow()
   limb.bind(hand,true,hand===fist?heelShift:null)
  }
  heelShift.set(0,0,0)
 }
 const wristL=rig?.wristL||V(-.48,-1.41,4.4)
 const wristR=rig?.wristR||V(2.76,-1.81,4.59)
 fist.userData.socket=wristR.toArray()
 const axis=V(0,0,1),delta=V()
 function anchor(arm,hand,socket,elbow,lift=0,twist=0){
  arm.position.copy(socket).applyQuaternion(hand.quaternion).add(hand.position)
  delta.set(elbow,-30+lift,1).sub(arm.position)
  arm.quaternion.setFromUnitVectors(axis,delta.normalize())
  if(twist)arm.rotateZ(twist)
 }
 // If model streaming fails, keep the same arm-led silhouette, timing
 // and contact poses on the lightweight gloves. The last three columns
 // are the angles of the palm in degrees, before the grip offset.
 function simpleRig(){
  const rest=[0,20.33,-11.52,-36.19,3.23,35.7,38.95],end=[1,...rest.slice(1)]
  const diagonal=[10.04,-16.12,-54.86,-5.7,51.5,-4.25],rising=[10.47,-11.52,-54.67,14.92,-22.1,58.764]
  const low=[-15.53,-23.3,-50.38,-10.71,60.9,29.23],high=[33.6,-5.7,-40.56,9.94,-3.68,31.54]
  const pre=[30.42,-6.69,-34.49,7.01,27.27,-2.77],under=[-4.54,-19.98,-43.4,-1.57,37.95,63.27]
  const curves={
   Slash:[rest,[.174,26.68,-8.41,-33.74,6.5,30.11,18.16],[.252,...pre],[.357,26.17,-9.37,-45.84,1.16,37.25,-13.17],
    [.43,...diagonal],[.559,...low],[.683,-9.3,-22.8,-41.8,-7,56,42],[.797,9.9,-17.5,-35.8,-1.1,43,47.3],end],
   Backhand:[rest,[.274,...under],[.329,-4.8,-18,-46,1.86,19.8,66.3],[.43,...rising],
    [.484,20.3,-7.02,-53.6,15,-23.5,47.6],[.587,...high],[.72,29,-7,-35,7,19,29],end],
   Thrust:[rest,[.098,21.57,-12.86,-34.12,1.14,40.04,24.32],[.157,23.26,-6,-35.36,11.65,46.81,3.73],
    [.204,24.59,2.92,-36.91,28.2,50.39,-8.36],[.256,25.21,11.4,-38.19,44.28,51.44,-9.56],
    [.333,23.49,26.36,-41.97,64.52,52.11,3.69],[.38,20.12,34.13,-45.51,71.64,51.48,13.87],
    [.401,16.57,32.11,-48.82,70.11,52.07,14.28],[.43,11.34421,24.23782,-54.14,63.16,53.531,10.02],
    [.472,6.81,13.31,-58.55,52.29,51.94,3.18],[.539,5.51,4.33,-59.05,41.72,47.38,-5.2],
    [.645,9.72,9.21,-50.85,46.51,47.55,-2.07],[.694,16.27,11.06,-44.47,44.6,47.98,.7],
    [.736,20.89,8.43,-40.80,36.26,46.44,3.43],[.791,23.46,-.32,-36.29,20.42,42.85,10.73],
    [.858,23.16,-11.13,-33.5,4.43,38.41,20.59],[.896,22.01,-13.12,-33.66,1.27,36.53,31.42],end],
   Draw:[[0,25,-49,-19,-21,27,62],[.38,24.6,-21,-29,-7.5,27,42],[.7,20,-10.6,-36.6,4.7,36,36.4],end],
   Across:[[0,...diagonal],[.129,...low],[.55,-3,-18,-38,-3,48,50],[.844,...under],[1,...rising]],
   Outside:[[0,...rising],[.157,...high],[.55,24,-9.5,-33,5,28,29],[.822,...pre],[1,...diagonal]],
   Run:[rest,[1,18.81,-15.83,-33.05,-2.74,39,53.25]]
  }
  const z=V(-1.24,-4.315,7.8).normalize(),x=V(0,1,0).cross(z).normalize()
  const grasp=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,z.clone().cross(x),z)).invert()
  const cache=[fist,guard,right,left,pivot].map(node=>({node,p:V(),q:new T.Quaternion()}))
  let opening=0
  function sample(name,u){
   opening=0
   track(fist,curves[name],u,PI/180)
   right.rotation.set(sampleAngles[4]*PI/180+.214,sampleAngles[5]*PI/250,sampleAngles[6]*PI/333-.17,'YXZ')
   fist.quaternion.multiply(grasp)
   if(name==='Thrust'){
    opening=smooth(0,.043,u)*(1-smooth(.17,.208,u))+smooth(.676,.726,u)*(1-smooth(.891,.94,u))
    const flip=smooth(.066,.152,u)*(1-smooth(.761,.864,u))
    const slide=smooth(.032,.065,u)*(1-smooth(.148,.179,u))+smooth(.716,.758,u)*(1-smooth(.861,.899,u))
    pivot.rotation.x=-PI*flip
    pivot.position.set(-4.5*slide,-.41*flip,-.31*slide)
    const lift=smooth(.099,.344,u)*(1-smooth(.43,.576,u))
    right.rotation.x-=.469*lift
    right.rotation.y+=.262*lift
   }else{pivot.position.set(0,0,0);pivot.quaternion.identity()}
   const away=name==='Draw'?1-smooth(0,.65,u):0
   const tuck=smooth(-17,8,-fist.position.x)
   guard.position.set(-18-5*tuck,-15-8*tuck-29*away,-39+15*tuck+15*away)
   guard.rotation.set(.25-.039*tuck,-.67+.21*tuck,-2.13+.57*tuck,'YXZ')
   left.rotation.set(.4-.022*tuck,-.59+.15*tuck,-.69+.18*tuck,'YXZ')
  }

  return {sample,
   blend(name,u,amount){
    for(const {node,p,q} of cache){p.copy(node.position);q.copy(node.quaternion)}
    const keep=opening
    sample(name,u)
    opening=keep
    for(const {node,p,q} of cache){
     if(node===pivot){node.position.copy(p);node.quaternion.copy(q);continue}
     node.position.lerp(p,1-amount);node.quaternion.slerp(q,1-amount)
    }
   },
   flex(){pinch(.32);openFingers(opening)}
  }
 }
 const animation=rig||simpleRig()
 // Hold the hide with the free hand, set the point, then draw twice toward
 // the wrist. The right arm and knife remain a rigid unit through each cut.
 const cut=[
  [.07,25,-41,-27,-.91,1.13,-.45],
  [.145,22,-20,-33,-.71,1.12,-.39],
  [.209,19,-4,-39,-1.09,.84,-.12],
  [.264,16.6,1.4,-43,-1.48,.66,-.01],
  [.307,16.6,1.26,-49,-1.802,.693,.105],
  [.339,17.46,.53,-48,-1.772,.717,.134],
  [.376,18.86,-1.34,-43,-1.711,.841,.071],
  [.428,21.91,-6.89,-34,-1.565,1.029,-.016],
  [.472,23,-9.1,-31,-1.41,1.166,-.24],
  [.513,22,-5.2,-35,-1.33,1.047,-.17],
  [.565,17.3,.12,-45,-1.526,.768,-.012],
  [.604,16.4,-.37,-47,-1.762,.704,.13],
  [.631,16,-1.3,-46,-1.724,.825,.089],
  [.675,18.3,-3.21,-39,-1.58,1.025,-.04],
  [.717,22.4,-7.45,-34,-1.62,1.159,-.111],
  [.758,25.5,-13.8,-29,-1.55,1.22,-.22],
  [.824,21.7,-9.3,-32,-.97,1.18,-.37],
  [.866,18.2,-10.7,-35,-.91,1.1,-.68],
  [1,25,-41,-24,-1.28,.4,-.75]
 ]
 const brace=[
  [.07,-22,-39,-26,-.03,-.35,-.47],
  [.125,-16,-13.2,-36,-.22,-.63,-.96],
  [.2,-10.21,-4.13,-54.5,-.32,-.52,-1.31],
  [.236,-9.52,-4.79,-56.8,-.36,-.57,-1.25],
  [.293,-12.9,-2.11,-55.2,-.25,-.51,-1.02],
  [.336,-13.1,-2.24,-54.9,-.296,-.59,-1.04],
  [.424,-15.95,-4.82,-49.22,-.31,-.64,-1.24],
  [.482,-16.34,-4.19,-48.95,-.283,-.6,-1.27],
  [.558,-13.59,-3.57,-52.92,-.29,-.59,-1.14],
  [.614,-13.9,-2.8,-53.58,-.308,-.62,-1.097],
  [.663,-16,-1.53,-49.8,-.253,-.589,-.947],
  [.727,-18.93,-2.3,-43.3,-.09,-.58,-.735],
  [.773,-20.8,-4.7,-39.3,-.091,-.649,-.544],
  [.863,-14.55,-10.92,-34.9,-.285,-.733,-.727],
  [.966,-18.31,-38.74,-22,-.251,-.438,-.932],
  [1,-19,-42,-22,-.26,-.42,-.98]
 ]
 // A folded strip of pelt. The thumb constrains the short end, the
 // incision constrains the long end until the final draw frees it.
 const strip=new T.PlaneGeometry(1,1,9,12)
 const pelt=new T.Mesh(strip,mats[2].clone())
 pelt.material.side=T.DoubleSide
 pelt.name='Drawn hide';pelt.frustumCulled=false;pelt.visible=false
 root.add(pelt)
 const colors=[]
 for(let i=0;i<130;i++){
  const u=i%10,v=(i/10|0),grain=.54+.4*sin(89*u+v*.376)**2+.18*sin(v*57.85+u*.51)
  const tone=new T.Color(u===9||v===12?0x753931:u===8?0x46201a:u%2?0x39291e:0x523e2a).multiplyScalar(grain)
  colors.push(...tone.toArray())
 }
 strip.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const start=V(),end=V(),hinge=V()
 function pullHide(p){
  const taut=smooth(.216,.311,p),lift=smooth(.645,.75,p)
  pelt.visible=p>.216&&p<.962
  if(!pelt.visible)return
  if(rig)start.set(2.71,1.89,-2.593)
  else start.set(3.7,1.65,-2.73)
  start.applyQuaternion(guard.quaternion).add(guard.position)
  end.set(.3,-8.1,-66.4+5.8*smooth(.325,.422,p))
  end.lerp(hinge.set(7.5,-14.3,-3.7+.93*sin(61*p)).add(start),lift)
  const pos=strip.attributes.position
  for(let i=0;i<130;i++){
   const a=i%10,t=(i/10|0)/12,u=(a-4.5)/4.5
   const r=taut*t*(1+.128*sin(a*5.21+7))
   const w=taut*(1.71+4.3*t+2.9*t*lift)*(1+.069*cos(147*t))
   const fold=taut*(.61*cos(1.73*a+1.83*t)+.14*sin(6.11*t+a*.11)+.59*t*u)
   const x=start.x+(end.x-start.x)*r,y=start.y+(end.y-start.y)*r,z=start.z+(end.z-start.z)*r
   pos.setXYZ(i,x+w*u*(.75+.22*lift),y+fold+w*u*(.21+.15*lift)+(1.65-2.14*lift)*sin(t*PI),z+w*u*(.76-.46*lift)+fold*.42)
  }
  pos.needsUpdate=true
  strip.computeVertexNormals()
 }
 // The provision rig looks up this group when it borrows the knife.
 const stain=group(pivot,'Wet bevel')
 const wet=kit(stain,mats)
 for(const sign of [-1,1])wet.pin([sign*.21,12,-1.48],[sign*.21,18,-1.48],.045,0x461a1a,0,5,.029)
 wet.finish();stain.visible=false
 // Monotone interpolation keeps the blade moving smoothly through contact.
 const sampleAngles=[]
 function track(hand,keys,u,scale=1){
  let i=1
  while(i<keys.length-1&&u>keys[i][0])i++
  const a=keys[i-1],b=keys[i],d=b[0]-a[0],t=sat((u-a[0])/d)
  const prev=keys[i-2]||a,next=keys[i+1]||b
  for(let j=1;j<7;j++){
   const span=b[j]-a[j]
   const l=prev===a?0:(a[j]-prev[j])/(a[0]-prev[0])
   const r=next===b?0:(next[j]-b[j])/(next[0]-b[0])
   const v=span/d
   const m0=l*v>0?2*d*v*l/(v+l):0,m1=r*v>0?2*d*v*r/(v+r):0
   sampleAngles[j]=a[j]+span*t*t*(3-2*t)+t*(1-t)*(m0*(1-t)-m1*t)
  }
  hand.position.set(sampleAngles[1],sampleAngles[2],sampleAngles[3])
  hand.rotation.set(sampleAngles[4]*scale,sampleAngles[5]*scale,sampleAngles[6]*scale,'YXZ')
 }
 function dress(progress){
  if(!rig){openFingers(0);pivot.position.set(0,0,0);pivot.quaternion.identity()}
  const catchHide=smooth(.168,.233,progress)
  if(rig){
   rig.sample('Slash',0)
   rig.flex(.17*smooth(.077,.162,progress),.32,catchHide)
  }else pinch(catchHide)
  track(fist,cut,progress);track(guard,brace,progress)
  stain.visible=progress>.317
  // Two uneven pressure pulses. Tension releases first in the point,
  // then in the wrist. The off-hand resists rather than mirroring it.
  const pressure=smooth(.293,.33,progress)*(1-smooth(.368,.427,progress))
      +smooth(.601,.622,progress)*(1-smooth(.66,.71,progress))
  const drag=pressure*(.69*sin(141*progress)+.33*sin(201*progress+1.3))
  fist.rotation.x+=.013*drag
  fist.rotation.y+=.009*drag
  fist.position.z+=.353*drag
  guard.position.x-=pressure*.48+.14*drag
  guard.rotation.z+=.018*pressure
  pullHide(progress)
  anchor(left,guard,wristL,-24)
  anchor(right,fist,wristR,31)
  present()
 }
 // One continuous path across the hand-off. Time 1 is an interior
 // sample, not a pose to hold. Rows are centimetres and YXZ degrees.
 // Brake on the side reached by the cutting edge. Turn the wrist
 // there, leaving the next strike to carry the point through centre.
 const onRight=[
  [.55,32,-7,-47,-15,-36,42],[.71,34,-5,-41,-21,-16,32],
  [.91,30,-4,-37,-34,-4,22],[1.11,28,-8,-36,-42,-12,16],
  [1.29,31,-9,-43,-40,-22,17]]
 const onLeft=[
  [.55,-6,-11,-49,-34,13,59],[.71,-8,-13,-45,-26,1,71],
  [.92,-5,-15,-41,-23,-7,76],[1.12,-2,-12,-39,-19,2,68],
  [1.29,-4,-10,-42,-18,12,74]]
 const leftToPoint=[
  [.55,-6,-11,-49,-34,13,59],[.73,-4,-14,-44,-34,24,53],
  [.91,7,-16,-38,-40,27,43],[1.11,19,-14,-35,-54,23,20],
  [1.31,18,-13,-39,-55,23,12]]
 const pointToRight=[
  [.55,11,-11,-59,-65,19,10],[.74,20,-12,-46,-60,13,14],
  [.92,28,-10,-39,-48,0,15],[1.11,31,-7,-37,-39,-13,15],
  [1.29,31,-9,-43,-40,-22,17]]
 const cutToPoint=[
  [.55,32,-7,-47,-15,-36,42],[.71,33,-8,-40,-23,-2,31],
  [.92,26,-11,-36,-50,19,25],[1.11,21,-14,-33,-56,24,18],
  [1.31,18,-13,-39,-55,23,12]]
 const pointToCut=[
  [.55,11,-11,-59,-65,19,10],[.74,18,-13,-45,-53,19,20],
  [.90,16,-14,-37,-33,25,42],[1.11,9,-10,-38,-21,15,68],
  [1.29,-4,-10,-42,-18,12,74]]
 const pointToPoint=[
  [.55,11,-11,-59,-65,19,10],[.74,17,-13,-46,-60,19,12],
  [.91,21,-14,-41,-63,20,16],[1.12,23,-12,-35,-58,24,15],
  [1.31,18,-12,-39,-54,23,12]]
 const transition=new T.Group()
 let linkTurn=0
 function connect(blade,draw){
  if(!blade||blade.heavy||draw<1)return 0
  const incoming=blade.phase<.5
  const join=incoming?blade.incoming:blade.outgoing
  if(!join)return 0
  const clock=blade.phase+(incoming?1:0)
  const {start,release,fromPoint,toPoint,fromRoll,toRoll,fromInward,toInward,blocked}=join
  const pull=fromPoint||blocked
  // If released, let momentum decay instead of winding up the next attack.
  const over=release==null?0:max(0,clock-release)
  const u=clock-over+over/(1+over*12)
  const fade=release==null?1-smooth(1.20,1.32,u):1-smooth(0,recoverySpan,over)
  const blend=smooth(start,min(.99,start+.23),u)*fade
  if(!blend)return 0
  let keys
  if(pull)keys=toPoint?pointToPoint:toInward?pointToRight:pointToCut
  else if(toPoint)keys=fromInward?leftToPoint:cutToPoint
  else keys=toInward?onRight:onLeft
  track(transition,keys,u,PI/180)
  const shift=smooth(.90,1.26,u)
  // Let the point stay low on a second thrust. After a wall stop,
  // withdraw straight toward the body before changing cutting planes.
  if(toInward)linkTurn=fromPoint?1-.22*smooth(.6,1.24,u):.78*smooth(.63,1.24,u)
  else if(fromInward&&!blocked){
   linkTurn=toPoint ? .84-.36*smooth(.55,.88,u)+.52*smooth(.88,1.29,u) : .84*(1-smooth(.56,1.04,u))
  }else if(fromPoint&&toPoint)linkTurn=1-.16*smooth(.59,.97,u)*(1-smooth(.97,1.31,u))
  else if(toPoint)linkTurn=smooth(.68,1.22,u)
  else linkTurn=fromPoint?1-smooth(.56,.99,u):0
  transition.rotateY(1.31*linkTurn)
  const angle=fromRoll*(1-smooth(.49,.92,u))+toRoll*shift
  add.setFromAxisAngle(axis,angle)
  transition.position.applyQuaternion(add)
  transition.quaternion.premultiply(add)
  return blend
 }
 const add=new T.Quaternion(),eul=new T.Euler()
 // Rotate around the wrist. A pose can change through blending or
 // turning, so resolve the wrist socket last, after all those layers.
 function placeArm(hand,cuff,socket,pitch,yaw,bank){
  delta.copy(socket).applyQuaternion(hand.quaternion)
  hand.position.add(delta)
  add.setFromEuler(eul.set(pitch,yaw,bank,'YXZ'))
  hand.quaternion.premultiply(add)
  cuff.quaternion.premultiply(add)
  cuff.position.copy(hand.position)
  hand.position.sub(delta.copy(socket).applyQuaternion(hand.quaternion))
 }
 // Coordinates in the camera's rigid centimetre space. Sample palm motion
 // separately from finger pressure and the axial grip roll. Both strokes
 // pass through the reticle at the simulation's .43 event.
 const rest=[19.5,-12.2,-37,-19,36,25]
 const sweep=[[0,...rest],[.105,25,-9.6,-33,-21,36,39],
  [.285,-4,-10.2,-42,-18,12,74],[.354,-1,-9.5,-50,-14,-14,73],
  [.43,12,-8.1,-55,-11,-44,63],[.548,32,-7.3,-47,-15,-36,42],
  [.635,34,-8.2,-39,-18,-5,24],[.83,21,-13.6,-35,-23,32,21],[1,...rest]]
 // Right-to-left cut. Roll the edge into the stroke with the right
 // forearm, then let the hand travel left past the reticle.
 const inward=[[0,...rest],[.12,26,-11,-34,-29,14,21],
  [.28,31,-9,-42,-40,-22,17],[.35,27,-10,-50,-54,-14,16],
  [.43,13,-11,-55,-62,12,22],[.545,-6,-11,-49,-34,13,59],
  [.65,-10,-14,-42,-21,19,73],[.82,12,-16,-36,-29,32,48],[1,...rest]]
 // Point first, short draw, extension through centre, then pull straight back.
 const forwardThrust=[[0,...rest],[.14,23,-14,-31,-29,32,23],
  [.25,21,-14,-32,-47,24,14],[.34,16,-12.5,-43,-58,22,11],
  [.43,11.8,-10.8,-56,-64,20,11],[.51,10.9,-10.5,-59.5,-65,19,10],
  [.56,11.2,-10.8,-59,-65,19,10],[.72,19,-14,-38,-51,24,14],
  [.86,21,-14,-33,-29,31,22],[1,...rest]]
 // Roll low beside the hip, raise with the point already down, then
 // carry the shoulder forward through impact before lifting clear.
 const plunge=[[0,...rest],[.093,27,-17,-33,-21,42,14],[.181,28,-7,-36,-9,56,-4],
  [.283,23,13,-39,25,59,4],[.345,19.5,19.8,-41,44,54,12],
  [.386,16.5,20,-46,47,53,13],[.43,10.7,18,-54,43,51,13],
  [.522,6.7,1.3,-60,23,53,6],[.578,7,.3,-59,21,53,5],
  [.709,18,6,-44,15,51,3],[.812,27,-12,-34,-11,44,12],
  [.915,21,-14,-35,-23,34,25],[1,...rest]]
 function inwardTurn(u){
  return .84*smooth(.035,.33,u)*(1-smooth(.55,.93,u))
 }
 const forearm=new T.Group(),target=new T.Group(),hold=V(),rotation=new T.Quaternion()
 function strokePose(blade,u,linked,draw,wall,load,run){
  const heavy=blade?.heavy,reverse=blade?.reverse
  const keys=heavy?plunge:reverse?forwardThrust:blade?.direction===-1?inward:sweep
  let phase=u,retract=0
  if(wall&&u>.43){
   const stop=.43+.012*(1-Math.exp((.43-u)/.012))
   // Withdraw from the contact pose without tracing the rest of the cut.
   phase=stop
   retract=smooth(.48,heavy?.69:.88,u)
  }else if(blade?.impact)phase-=.038*load
  const weight=(1-run)*smooth(.48,1,draw)
  if(!wall)phase=lightPhase(phase,blade?.tempo)
  track(target,keys,phase,PI/180)
  // Pronate the fist around the handle. Keep the elbow down and the
  // pommel outside the sight line without breaking finger contact.
  if(reverse&&!heavy)target.rotateY(1.31*smooth(.02,.37,phase)*(1-smooth(.57,.91,phase)))
  if(keys===inward)target.rotateY(1.31*inwardTurn(phase))
  // Arc around the camera's sight line. Moving both the hand and its
  // orientation keeps the blade on target, including on diagonal cuts.
  if(blade?.roll){
   const angle=blade.roll*smooth(.075,.285,phase)*(1-smooth(.49,.82,phase))
   add.setFromAxisAngle(axis,angle)
   target.position.applyQuaternion(add)
   target.quaternion.premultiply(add)
  }
  if(retract){
   hold.copy(target.position);rotation.copy(target.quaternion)
   track(target,keys,heavy?max(.69,u):1,PI/180)
   target.position.lerp(hold,1-retract)
   target.quaternion.slerp(rotation,1-retract)
  }
  if(linked){
   target.position.lerp(transition.position,linked)
   target.quaternion.slerp(transition.quaternion,linked)
  }
  fist.position.lerp(target.position,weight)
  fist.quaternion.slerp(target.quaternion,weight)
  const counter=(1-linked)*smooth(.04,.34,u)*(1-smooth(.46,.92,u))+.56*linked
  guard.position.x-=weight*counter*(heavy?2.2:3.4)
  guard.position.y-=weight*(1.25+counter*(heavy?2.7:1.5))
  // Keep the support glove tucked as the edge rolls over on the left.
  // The usual wind-up will take over as soon as the next cut starts.
  if(linked&&transition.position.x<10){
   const tuck=weight*linked*(1-smooth(-2,10,transition.position.x))
   guard.position.y-=7*tuck
   guard.position.z+=7*tuck
  }
  guard.rotateZ(weight*counter*(heavy?.14:-.1))
  if((reverse||keys===inward||linked)&&!heavy){
   const extend=reverse?smooth(.09,.44,u)*(1-smooth(.56,.9,u)):keys===inward?inwardTurn(phase)*(1-retract):0
   const extension=weight*((1-linked)*extend+linked*linkTurn)
   guard.position.z+=3.7*extension
   guard.position.y+=1.4*extension
   anchor(forearm,fist,wristR,26,7,-.14)
   right.quaternion.slerp(forearm.quaternion,extension)
  }
 }
 function performance({time,walk,stride,sprint,blade,afloat=0,turnX=0,turnY=0,narrow=0},draw){
  const u=blade?.recover?0:blade?.phase||0
  const name=blade?.heavy?'Thrust':(blade?.reverse||blade?.direction===-1)?'Slash':'Backhand'
  const contact=blade?.impact||0,wall=contact===1
  const shock=contact*smooth(.43,.49,u)*(1-smooth(.5,.72,u))
  const load=smooth(.43,.519,u)*(1-smooth(.55,.792,u))
  // Give on a soft hit. Against a hard surface brake almost at once,
  // then withdraw from that pose without swiping through the obstacle.
  if(!blade&&draw<1)animation.sample('Draw',draw)
  else if(blade?.reverse&&!blade.heavy)animation.sample('Slash',0)
  else if(wall&&blade.heavy&&u>.43&&u<.686){
   // On a hard stop the glove stays closed in reverse. Join the lift
   // to the withdrawal so the knife cannot turn through the wrist.
   animation.sample(name,.43+.009*(1-Math.exp((.43-u)/.009)))
   animation.blend(name,.686+(u-.686)*smooth(.511,.686,u),smooth(.477,.686,u))
  }else if(wall&&!blade.heavy&&u>.43){
   animation.sample(name,.43+.019*(1-Math.exp((.43-u)/.019)))
   animation.blend('Slash',0,smooth(.495,.924,u))
  }else animation.sample(name,lightPhase(u-(contact&&!wall ? .038*load : 0),blade?.tempo))
  const linked=connect(blade,draw)
  if(linked)animation.blend('Slash',0,linked)
  // Separate rhythms for the shoulder swing, step compression and breath.
  // All layers drop out before contact. The leading arm comes back later.
  const blend=smooth(.16,1,draw)
  const travel=blade?.heavy?smooth(0,.133,u)*(1-smooth(.883,1,u)):smooth(.006,.278,u)*(1-smooth(.728,.988,u))
  const free=(1-max(linked,travel))*blend
  const lag=(1-max(linked,smooth(.01,.21,u)*(1-smooth(.819,1,u))))*blend
  const run=sprint*free,step=walk*free,lead=walk*lag
  if(run>0)animation.blend('Run',1,run)
  strokePose(blade,u,linked,draw,wall,load*(contact?1:0),run)
  const cycle=1.431*time+.146*sin(time*.597)
  const breath=sin(cycle)+.133*sin(2*cycle-.39)
  const inhale=breath*free,exhale=lag*sin(cycle-.386)
  const roll=sin(stride-.28),lagged=sin(stride-.68)
  const foot=step*(cos(2*stride-.572)+.184*cos(4*stride+.053))
  const follow=lead*(cos(2*stride-.891)+.124*cos(4*stride-.303))
  const turn=turnX*free,tuck=turnY*free,stroke=sin(time*2.8)*afloat*free,water=afloat*free
  // Offset the recoveries. The sleeve follows the palm while the weight
  // of the hand settles, with no rotation applied to the player camera.
  const soft=contact&&!wall
  const settle=soft?sin(28*(u-.43))*smooth(.43,.494,u)*(1-smooth(.498,.737,u)):0
  const pulse=sin(1.643*cycle-.15)*free
  fist.position.x-=narrow*(4*free+5*run)
  fist.position.x+=step*(.57+.41*run)*roll-.19*inhale+.11*pulse+.87*turn-1.123*water+.17*settle
  fist.position.y+=foot*(.419+.381*run)+.253*inhale+.83*tuck-1.91*water-.55*stroke+(blade?.heavy?shock*(wall?3.52:6.05):0)
  fist.position.z+=.153*foot+.192*inhale+step*(.844+run*1.736)*lagged+1.66*water+shock*(blade?.heavy?4.1:2.36)
  guard.position.x-=.73*lead*lagged-.327*turnX*lag-1.43*water-1.4*stroke+.208*exhale
  guard.position.y+=.643*follow+.287*exhale+.58*turnY*lag-.92*water+.82*run*lagged
  guard.position.z-=(1.376+run*2.549)*lead*sin(stride-.409)+.27*exhale+2.43*water+2.93*stroke
  placeArm(fist,right,wristR,
   .012*foot+.007*inhale+.005*pulse+.078*shock-.017*settle,
   .008*inhale-.034*turn+.065*water+.011*step*roll,
   .027*lagged*step+.011*free*sin(cycle-.48)+.013*tuck+.059*water+(blade?.reverse?-.089:.095)*shock)
  // Shift the heel of the glove toward the sleeve on the diagonal grip.
  // The binding conforms to this socket while fingertips stay on the ribs.
  if((blade?.reverse||blade?.direction===-1||linked)&&!blade.heavy){
   const rollIn=blade.reverse?smooth(.04,.34,u)*(1-smooth(.58,.90,u)):blade.direction===-1?inwardTurn(lightPhase(u,blade.tempo)):0
   const pronation=(1-linked)*rollIn+linked*linkTurn
   heelShift.set(-1.4,-1.65,3.35).multiplyScalar(pronation)
  }
  placeArm(guard,left,wristL,.018*follow-.015*exhale-.016*turnY*lag,
   .038*lead*roll-.029*turnX*lag+.019*exhale,.023*exhale-.036*lead*lagged)
  // Ring and little fingers are independent of thumb and index. Slight
  // resting movement stops the open glove freezing between attacks.
  animation.flex(.039*lag*sin(cycle-.51)+.045*follow,.042*run+.036*shock+.038*pulse,
   0,.061*lag*sin(cycle+.26)+.039*lead*sin(stride+.612))


 }

 function pose(options,draw){
  pelt.visible=false;stain.visible=false
  performance(options,draw)
  present()
 }
 root.visible=false
 // Food and dressing also borrow this grip after a weapon switch.
 function release(){
  animation.sample('Slash',0)
  animation.flex(0,0)
 }
 return {root,pose,dress,release}
}

// Camera-space field equipment, in centimetres. Palms follow the objects,
// then elbows solve from the two wrist sockets. Use the weapon rig's sleeves,
// gloves, materials and knife.
import * as T from './lib/three.module.min.js'
import {equipmentHand} from './field-arms.js'
import {group,kit,surface,stencil} from './weapon.js'
import {seatWrist} from './sleeve-motion.js'
import {consumable,implementsById,provisions} from './hotbar.js'
import {makeFlask} from './field-bottle.js'
import {makeInjector} from './stim-injector.js'
import {playerRig} from './player-rig.js'

export const durations={ale:5.8,kit:1.48,water:3.15,coffee:2.75,ration:3.5,stew:4.1}
// Roast and porridge reuse animation timings but have their own held meshes.
const equipment=new Set(['ale',...Object.keys(implementsById),...Object.keys(provisions)])
const {sin,cos,PI,min,max,floor}=Math,q=PI/2,tau=2*PI
const s=(a,b,p)=>{const t=max(0,min(1,(p-a)/(b-a)));return t*t*(3-2*t)}
const mix=(a,b,u)=>a+(b-a)*u
const pulse=(a,b,c,d,x)=>s(a,b,x)*(1-s(c,d,x))
const ink=0x11171a,soft=0x21272a,metal=0x687477,rim=0xb4bcb9,brass=0xc18e48
const nylon=0x3b433e,orange=0xec8732,olive=0x606048
const V=(...p)=>new T.Vector3(...p)
function place(g,x,y,z,a=0,b=0,c=0){
 g.position.set(x,y,z)
 g.rotation.set(a,b,c,'YXZ')
 return g
}
function ring(k,x,y,z,r,width,color,flat=true,n=32){
 k.put(new T.TorusGeometry(r,width,6,n),x,y,z,color,0,flat?[q,0,0]:null)
}
function barrel(k,y,h,r,color,top=r,m=0){
 k.pin([0,y,0],[0,y+h,0],r,color,m,36,top)
}
function dot(k,x,y,z,r=.15){
 k.rod(x,y,z,r,.13,metal,0,10)
 k.rod(x,y,z+.072,r*.56,.05,ink,1,6)
}
// A reusable palm for round grips. The thenar pad nests against the near
// side, four independent finger chains follow the far side of the shell.
function roundPalm(g,r,side){
 const x=side*(r+1.53)
 g.wrist=V(x,-1.5,4.46)
 return [
  [x,-1.85,5.75,2.78,2.86],[...g.wrist.toArray(),3.34,2.89],
  [x,-.77,3.1,3.85,2.64],[x,-.37,1.67,4.21,2.04],
  [x-.25*side,-.06,.35,4.12,1.66],[x-.53*side,.05,-.83,3.8,1.32]
 ]
}
function wrap(parent,mats,r,side=-1,release=false){
 const g=group(parent,'Wrapped glove')
 g.userData.gripRadius=r-.045
 const openHand=equipmentHand(g,mats,roundPalm(g,r,side),[0,side,0],(digit,open)=>{
  for(let i=0;i<4;i++){
   const y=3.05-2*i,d=r+.9-.04*i
   const p=(u,dy=0)=>open?[side*(d-.2*u),y+dy,-d*.89*u]:[side*d*cos(u),y+dy,-d*sin(u)]
   digit([p(.01),p(.64),p(1.26,.03),p(1.79,-.08),p(2.18-.13*i,-.32),p(2.31-.12*i,-.43),p(2.38-.12*i,-.44)],1.04-.043*i)
  }
  const x=r+1.06,P=(u,y)=>open?[side*x*(.88-.46*u),y,x*(.435+.59*u)]:[side*x*cos(u),y,x*sin(u)]
  digit.thumb([P(.65,-.42),P(.98,.8),P(1.22,1.95),P(1.54,3.14),P(1.91,3.65),P(2.03,3.68),P(2.1,3.66)],1.22)
 },release)
 if(release)g.open=openHand
 return g
}
// Keep a single bottle in the room. The articulated hand follows its local
// grip in centimetres, and the sleeve bends back toward the seated elbow.
export function barHand(ale,eye){
 const {handMats:mats}=eye.userData
 const hold=group(ale,'First drink'),glove=wrap(hold,mats,3.07,-1,true)
 const {left}=playerRig(mats,hold)
 const arm=left.cuff,dir=V(),inv=new T.Quaternion(),shoulder=V()
 const reach=left.solve,axis=V(0,0,1)
 hold.visible=false
 return (time,cam)=>{
  hold.visible=time>4.95&&time<11.72
  if(!hold.visible)return
  const pick=s(4.95,5.79,time),drop=s(10.63,11.72,time)
  const close=pulse(5.68,5.91,10.54,10.79,time)
  const away=1-pick+drop,lift=4*away*(1-away)
  // The fingers open before the palm slides left so the glass never
  // passes through the knuckles. The heel stays under the lower finger.
  glove.open(1-close)
  place(glove,-23*away-2.3*(1-close),-15.42-31*away+19*lift,43*away+7*lift,-.36*away,.29*away,-.21*away)
  left.mount(hold)
  seatWrist(arm,glove)
  const raise=pulse(5.12,5.59,10.88,11.43,time)
  dir.set(cam.position.x-.263,cam.position.y-.54+.214*raise,cam.position.z+.075)
  dir.sub(ale.position).multiplyScalar(100).applyQuaternion(inv.copy(ale.quaternion).invert())
  shoulder.set(cam.position.x-.19,cam.position.y-.18,cam.position.z+.06)
  shoulder.sub(ale.position).multiplyScalar(100).applyQuaternion(inv)
  // Retain the seated elbow path that clears the edge of the counter.
  arm.quaternion.setFromUnitVectors(axis,dir.sub(arm.position).normalize())
  reach.follow(shoulder)
  left.bind(glove)
 }
}
// Fingertips meet at the object's local origin. During the cast the index
// and thumb separate first, then the last three fingers uncurl in sequence.
export function pinch(parent,mats,r){
 const g=group(parent,'Pinch grip')
 g.wrist=V(8.44,-3,4.81)
 g.open=equipmentHand(g,mats,[
  [8.84,-3.16,6.1,2.7,2.65],[...g.wrist.toArray(),3.02,2.92],
  [7.54,-2.66,3.15,3.66,3.04],[7.06,-2.2,1.49,4.01,2.36],
  [6.89,-2.18,.09,4.02,1.92],[6.52,-2.11,-1.14,3.75,1.57]
 ],[0,1,0],(digit,v)=>{
  const i=r+.84
  digit([[7.21,.51,-.31],[6.43,.89,-2.15],[4.42,1.06,-3.13-v*1.2],[2.11,.47+v*.85,-i-.88-v*2.46],[.21-v*.45,.14+v*2,-i-v*3.49],[-.45-.44*v,.06+v*2.23,-i+.14-v*3.8],[-.64-.42*v,v*2.42,-i+.18-v*4.15]],1.025)
  digit.thumb([[6.67,-2.81,3.06],[5.1,-1.68,3.63],[3.56,-.63+v,3.44],[1.87,-.37+2*v,i+.65+v],[.31,-.21+2.63*v,i+v*1.43],[-.26,-.17+2.75*v,i-.08+v*1.46],[-.44,-.16+2.8*v,i-.13+v*1.57]],1.167)
  for(let j=0;j<3;j++){
   const y=-1.51-1.83*j,x=2.53+.58*j,o=v*(1-.14*j)
   digit([[6.83,y,.22],[6.26,y,-2.19],[4.43,y,-3.06-o],[x+.29-o*1.65,y-.08,-2.54-3.16*o],[x-.26-o*2.8,y-.46,-.87-4.57*o],[x-.17-o*3.12,y-.49,-.15-5*o],[x-.13-o*3.17,y-.5,-.03-5*o]],1.056-j*.066)
  }
 })
 return g
}
function boltIn(hand,mats){
 const g=group(hand,'Threaded bolt'),k=kit(g,mats)
 barrel(k,-2.43,7.63,.58,metal)
 for(let i=0;i<15;i++){
  const y=-2.37+i*.261
  k.put(new T.TorusGeometry(.573,.109,5,13),0,y,0,i%4?0x909285:0x7b6b56,0,[q+.05,0,.12])
 }
 barrel(k,2.1,1.22,.61,0x35586d)
 barrel(k,3.3,.13,.606,0xdbb862)
 barrel(k,4.39,.16,1.17,0xa99566)
 barrel(k,4.55,.32,.84,rim)
 k.pin([0,4.87,0],[0,5.82,0],1.12,metal,0,6)
 k.pin([0,5.82,0],[0,6,0],1.12,rim,0,6,.92)
 k.pin([0,6,0],[0,6.02,0],.59,0x414849,0,6)
 k.finish()
 g.rotation.set(.2,.21,.49)
 return g
}
function echoRig(root,mats){
 const shell=group(root,'Echo receiver'),k=kit(shell,mats)
 const grip=place(wrap(shell,mats,2.72),0,-5.99,-.28)
 const hand=pinch(root,mats,.58),bolt=boltIn(hand,mats)
 k.box(0,-5.6,0,5.95,10.31,4.24,soft,.74,1)
 k.box(0,-5.6,1.56,5.65,9.91,1.25,olive,.49)
 for(let j=0;j<8;j++)k.box(0,-4.38-j*.66,2.19,4.64,.36,.21,0x353a32,.09,1)
 k.box(0,-10.57,0,6.14,1.08,4.53,ink,.31,1)
 k.box(0,2.42,0,10.21,12.62,4.63,soft,.93,1)
 k.box(0,2.59,.3,9.98,11.83,4.43,olive,.63)
 k.box(0,2.8,2,9.55,10.84,1.39,0x272e2d,.34)
 k.box(0,2.5,2.64,8.62,8.74,.53,0x52564a,.21)
 k.rod(0,2.53,2.93,4.27,.33,ink,1,44)
 k.rod(0,2.53,3.14,4.02,.07,0x081f1d,3,44)
 ring(k,0,2.53,3.12,4.06,.094,metal,false,40)
 ring(k,0,2.53,3.18,3.99,.04,brass,false,40)
 for(let j=0;j<16;j++){
  const a=j*PI/8
  k.box(4.14*sin(a),2.53+4.14*cos(a),3.14,.061,.25,.083,j%4===0?orange:rim,0,0,[0,0,-a])
 }
 for(const sign of [-1,1]){
  const x=sign*4.52
  k.box(x,2.49,.21,1.76,11.82,4.97,soft,.57,1)
  for(const y of [-1.67,6.71])dot(k,x,y,2.73,.198)
  for(const y of [6.13,5.81,5.49,5.17])k.box(x,y,2.713,.84,.169,.14,sign===-1?orange:0x424846,.044)
 }
 k.box(0,7.51,2.69,7.19,1.13,.13,ink,.05)
 stencil(shell,6.81,.97,0,7.51,2.79,[0,0,0],(c,w,h)=>{
  c.font='bold 215px monospace';c.fillStyle='#d0ccc1';c.fillText('ECHO',8,198,246)
  c.fillStyle='#eda34e';c.fillText('  RF · 04',260,198,244)
 })
 for(let i=0;i<8;i++)k.box(-1.76+.502*i,-2.19,2.72,.331,.34,.09,0x231e1b)
 const level=group(shell,'Signal strength')
 level.position.set(-1.93,-2.19,2.81)
 const led=kit(level,mats)
 for(let j=0;j<8;j++)led.box(.17+.502*j,0,0,.331,.297,.09,j===7?0xff7140:j<4?0x91e1a6:0xfdb652,0,3)
 led.finish()
 const scale=level.children[0].geometry
 for(const x of [-3.09,3.09]){
  k.rod(x,-2.14,2.84,.64,.87,ink)
  k.rod(x,-2.14,3.31,.48,.08,x>0?0xff8743:0x7bc4a2,3)
  k.pin([x,8.33,0],[x,9.41,0],1.21,metal)
  k.pin([x,9.41,0],[x,9.89,0],1.05,brass)
  k.pin([x,9.89,0],[x,11.19,0],1.14,soft,1,14)
  for(let j=0;j<12;j++)k.pin([x+sin(j*q/3),9.94,cos(j*q/3)],[x+sin(j*q/3),11.1,cos(j*q/3)],.21,0x333734,1,6)
 }
 k.pin([-3.09,11.19,0],[-3.09,17.7,0],.42,soft,1,12,.287)
 for(let i=0;i<8;i++)ring(k,-3.09,11.43+i*.28,0,.443,.084,metal,true,12)
 k.pin([-3.09,17.67,0],[-3.09,18.27,0],.34,orange)
 k.hose([[1.2,8.2,0],[1,10,-.43],[.24,10.83,-.83],[-1.49,10.56,-1.07],[-2.36,8.43,-1.12]],[.193,.17,.17,.17,.193],0x8a4224,1)
 k.finish()
 // Bind the detector simulation's sweep canvas directly. Updating this
 // texture requires neither a second radar simulation nor a render pass.
 const radar=document.querySelector?.('#resonator canvas')
 const screen=radar?new T.CanvasTexture(radar):surface((c,n)=>{
  c.strokeStyle='#65d9b1';c.lineWidth=2
  for(let i=1;i<=3;i++){c.beginPath();c.arc(n/2,n/2,39*i,0,tau);c.stroke()}
  c.fillStyle='#7ff2d8';c.fillRect(n/2-3,n/2-3,6,6)
 },256)
 screen.colorSpace=T.SRGBColorSpace
 screen.generateMipmaps=false;screen.minFilter=T.LinearFilter
 const plane=new T.Mesh(new T.PlaneGeometry(7.96,7.96),new T.MeshBasicMaterial({map:screen,transparent:true,depthWrite:false}))
 plane.position.set(0,2.53,3.23);shell.add(plane)
 let last=-Infinity
 return ({time,signal=0,throwPhase:p,aspect,lower,bob,step})=>{
  if(radar&&(time-last>=.05||time<last)){last=time;screen.needsUpdate=true}
  scale.setDrawRange(0,36*max(1,min(8,Math.ceil(8*signal))))
  const t=p??0,wind=pulse(0,.275,.275,.45,t),cast=pulse(.27,.49,.56,.85,t)
  const back=pulse(.54,.78,.78,.99,t)
  place(shell,-min(15.6,12.34*aspect)+.78*bob-1.2*wind,-10.93+.69*step+.19*sin(time*1.57)-lower-2.1*cast,-34.7+.27*step,
   -.32+.012*cos(1.72*time),.32+.03*bob,-.093+.07*wind+.019*sin(time))
  place(hand,min(14.46,10.6*aspect)+bob+9.83*wind-11.83*cast+10*back,-10.54+.64*step+.3*cos(time*1.62)+12.82*wind+5.2*cast-12.31*back-lower,
   -34.24+.29*step+13.9*wind-21.62*cast+8.1*back,.23+.68*wind-1.2*cast,-.31+.72*wind-.54*cast,-.11-.81*wind+.66*cast+.016*sin(time*1.7))
  bolt.visible=t<.43||t>.774
  hand.open(pulse(.362,.49,.659,.766,t))
  return [grip,hand]
 }
}

// A Porro chassis needs a different grasp from a canteen. Support each
// prism from the outside and below, with the index resting on focus.
function glassHand(parent,mats,side){
 const h=group(parent,side<0?'Support palm':'Focus palm')
 const pt=(x,y,z)=>[side*x,y,z]
 h.wrist=V(12.34*side,-4.98,4.72)
 h.userData.focusGrip=true
 h.focus=equipmentHand(h,mats,[
  [...pt(12.8,-5.81,5.52),2.68,2.51],[...h.wrist.toArray(),3.04,2.86],
  [...pt(11.51,-3.57,3.1),3.55,2.59],[...pt(10.89,-1.88,1.3),4.07,2.21],
  [...pt(10.75,.07,.1),4.08,1.78],[...pt(10.39,1.87,0),3.92,1.39]
 ],[0,0,side],(digit,u)=>{
  // Suede thumb is hooked below the lens, not across the sight line.
  digit.thumb([pt(10.98,-1.71,4.13),pt(9.47,-2.8,4.83),pt(8.16,-3.74,4.61),
   pt(6.36,-4.03,3.91),pt(4.43,-3.88,3.26),pt(3.99,-3.88,3.08),pt(3.76,-3.8,2.91)],1.18)
  for(let i=1;i<4;i++){
   const z=2.79-1.96*i+(side>0?-.42:.04),w=1.025-i*.061
   const end=[2.08,2.72,3.36,4.32][i]
   const y=i===3?3.5:4.1
   digit([pt(10.89,.86,z),pt(10.04,2.77,z+.22),pt(8.16,y,z+.34),pt(6.13,y+.17,z+.37),
    pt(end+.6,y-.16,z+.23),pt(end,y-.45,z+.12),pt(end-.15,y-.61,z+.09)],w)
  }
  const r=side>0,z=r?2.22:2.94,drop=r?.89:0
  digit([pt(10.75,.75,z),pt(9.91,2.64,z+.27),pt(8,4.03,z+.22),
   pt(5.25,4.28+.32*u,z-.45*u),pt(2.93,4.08-.27*u,z-1.23*u),
   pt(2.05,3.84-.48*u,z-1.34*u),pt(1.81,3.61-drop*u,z-1.36*u)],1.05)
 })
 return h
}
function glassRig(root,mats){
 const g=group(root,'K-6 field glasses'),k=kit(g,mats),grips=[]
 // The interpupillary bridge and eyecups face the viewer. The distal
 // objectives are set wider, as on a Porro-prism pair.
 for(const side of [-1,1]){
  const x=side*5.42,e=side*3.34
  grips.push(glassHand(g,mats,side))
  k.rod(x,0,-3.41,3.03,9.52,0x383c34,1,24)
  for(const z of [-8.1,-7.68,-7.1,-3.52,-2.9,-2.6]){
   k.rod(x,0,z,3.16,.31,soft,1,24)
  }
  k.box(x-.54*side,0,.52,7.19,6.4,6.8,soft,1.37,1)
  k.box(x-.54*side,0,2.6,7.09,6.26,3.62,olive,1.06)
  for(const dy of [-1,1])dot(k,x+side*1.59,dy*1.87,4.42,.18)
  k.box(x+side*1.03,1.08,4.42,1.54,.35,.1,0x171d1c,.042)
  for(let i=-3;i<=3;i++)k.box(x+side*(1.03+i*.2),1.08,4.5,.066,i%3===0?.29:.17,.04,i===0?orange:0x9c9d83,.013)
  k.rod(e,0,4.61,2.73,1.36,ink,1,32)
  k.rod(e,0,5.28,2.59,.24,metal)
  k.rod(e,0,5.67,2.53,.66,soft)
  k.rod(e,0,6.36,2.37,1.05,ink,1,32)
  for(let i=0;i<30;i++){
   const a=i*tau/30
   k.rod(e+2.496*cos(a),2.496*sin(a),5.77,.138,.56,0x404341,1,6)
  }
  ring(k,e,0,6.89,2.01,.44,soft,false)
  ring(k,e,0,6.93,1.59,.08,metal,false)
  k.rod(e,0,6.91,1.6,.057,0x273c4a,0,32)
  k.rod(e,0,6.95,1.43,.046,0x0c121c,3,32)
  k.oval(e-.45,.72,6.997,.88,.44,.025,0x273e50,3,[0,0,.4])
  k.oval(e-.54,.96,7.027,.42,.12,.017,0x87a094,3,[0,0,.56])
  k.oval(e-.81,.76,7.048,.149,.071,.019,0xe7f9e2,3,[0,0,.56])
  k.oval(e+.57,.94,7.026,.09,.081,.018,0x516a7e,3)
  k.oval(e-.17,-.095,6.997,.857,.827,.029,0x060d15,3)
  ring(k,e,0,6.972,1.27,.026,0x30585e,false)
  k.oval(e+.72,-.72,7,.39,.16,.02,0x696044,3,[0,0,.49])
  k.box(x+side*2.52,-.11,4.49,.94,1.27,.21,ink,.12)
  ring(k,x+side*2.52,-.17,4.79,.42,.12,metal,false,14)
  k.hose([[x+side*2.51,-.16,4.74],[x+side*2.82,-1.36,5.61],[x+side*3.04,-5.66,5.37],[x+side*3.38,-11,3.46],[x+side*3.72,-19,1.02]],[.24,.28,.195,.19,.18],soft,2)
 }
 k.box(0,0,.03,6,2.43,3.65,ink,.45)
 k.rod(0,0,-1.1,1.58,5.13,metal)
 k.rod(0,0,.68,1.71,2.74,ink)
 k.rod(0,0,2.12,1.41,.24,0x494d46)
 k.rod(0,0,2.31,.55,.13,ink,1,6)
 for(let i=0;i<24;i++)k.rod(1.68*sin(i*PI/12),1.68*cos(i*PI/12),.61,.156,2.32,0x474b42,1,6)
 // Raised, knurled focus wheel just below the right index fingertip.
 k.rod(0,.52,.43,1.91,2.31,soft,1,28)
 for(let i=0;i<24;i++)k.rod(1.91*sin(i*PI/12),.52+1.91*cos(i*PI/12),.43,.117,2.27,0x52514a,1,6)
 k.box(0,2.475,.88,.16,.11,1.43,orange)
 k.finish()
 stencil(g,4.42,1.56,-4.42,3.146,2.23,[-q,0,0],c=>{
  c.font='bold 138px monospace';c.fillStyle='#dbd3b8';c.fillText('6 × 42',12,118)
  c.font='bold 71px monospace';c.fillText('N° 470 • 04',16,215)
 })
 return ({zoom:z=0,lower,time,bob,step})=>{
  // Lift first, then bring eyecups to the brow, decelerating into contact.
  const v=s(.045,.795,z),t=s(.20,.85,z),u=1-v
  const sway=.55*bob+.14*sin(1.3*time),breath=.17*sin(time*1.67)
  const raise=sin(PI*v)
  place(g,(-1.41+sway)*u+.86*raise,(-11.04+step*.39+breath)*u+1.34*raise-lower,
   -37.45+25.91*t+(.35*step-.16*lower)*u,
   (.155+.013*step)*u-.09*raise-.009*lower,(-.19+.027*bob)*u+.092*raise,
   (-.083+.015*cos(1.78*time)-.018*bob)*u+.042*raise-.006*lower)
  grips[0].focus(.18+.13*v);grips[1].focus(.27+.73*s(.04,.64,z))
  g.visible=z<.794
  return grips
 }
}
// Cylindrical wrappers use a partial arch so the lettering follows the
// tin. Scuffs and crimp marks are baked once per food type.
function wrapper(g,id,r,y,h){
 const [title,band,paper,sub,lot]={
  coffee:['KAFFEE','#743b25','#d0b98d','SCHWARZ   •   250 ML','Nº7'],
  porridge:['GERSTE','#4b5a44','#deceaa','GERSTENBREI   /   325 g','Nr. 6'],
  roast:['KEILER','#713c2c','#d6bc83','RAUCHFLEISCH   •   160 g','B17'],
  stew:['EINTOPF','#762b20','#dec498','WILDSCHWEIN   /   325 g','Nr. 3'],
  ration:['RATION','#443e2c','#b6965d','ROGGENKEKS   •   80 g','M24']
 }[id]
 const map=surface((c,w,h)=>{
  c.fillStyle=paper;c.fillRect(0,0,w,h)
  c.fillStyle=band;c.fillRect(0,12,w,7);c.fillRect(0,h-19,w,7)
  c.fillRect(0,38,w,h*.45)
  c.fillStyle=paper
  c.beginPath();c.arc(78,108,47,0,tau);c.fill()
  c.fillStyle=band;c.textAlign='center';c.font='bold 46px monospace';c.fillText(lot,78,124,84)
  c.fillStyle=paper;c.font='bold 92px sans-serif';c.fillText(title,309,136,323)
  c.font='bold 33px monospace';c.fillStyle=band;c.fillText(sub,235,216,354)
  for(let j=0;j<22;j++)c.fillRect(429+j*3,169,j%4===1?2.4:1.1,54)
  let seed=682
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let j=0;j<3100;j++){
   c.fillStyle=j%2?'#efdbb85c':'#3725144b'
   c.fillRect(rand()*w,rand()*h,.66+rand()**7*14,.38+rand()**5*2.76)
  }
  for(let j=0;j<23;j++){
   const x=w*rand()
   c.fillStyle='#45221129';c.fillRect(x,0,rand()*4,h)
   c.fillStyle='#ebdcc141';c.fillRect(x+3,0,rand()*3,h)
  }
 },512,256)
 const shape=r?new T.CylinderGeometry(r,r,h,32,1,true,-1.265,2.53):new T.PlaneGeometry(9.56,h)
 const o=new T.Mesh(shape,new T.MeshPhongMaterial({map,specular:0x222222,shininess:9}))
 o.position.set(0,y,r?0:2.253);g.add(o)
}
// A returnable Steinie bottle. The whole animation pivots about the
// uncapped lip. The grip and thumb follow it in local coordinates.
export function raben(g){
 let seed=6136
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const atlas=(draw,w,h)=>{
  const m=surface(draw,w,h)
  m.magFilter=T.NearestFilter
  return m
 }
 // The amber heel, dark shoulders, rolled lip and inside of the mouth
 // form a single closed profile. Faceted highlights stand in for refraction.
 const profile=[[0,-22.64],[1.72,-22.68],[2.82,-22.92],[3.04,-22.68],[3.13,-22.36],[3.13,-21.85],[3.06,-21.67],
  [3.06,-10.36],[3.115,-10.18],[3.08,-9.88],[2.85,-9.23],[2.37,-8.55],[1.78,-7.87],
  [1.49,-7.13],[1.15,-2.32],[1.19,-1.81],[1.31,-1.67],[1.31,-1.39],[1.16,-1.31],
  [1.14,-.67],[1.29,-.54],[1.33,-.23],[1.22,-.047],[1.06,0],[.932,-.068],[.884,-.25],[.9,-2.4],[0,-2.74]]
 const geo=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),14,-PI)
 const tint=[],color=new T.Color()
 for(let j=0;j<geo.attributes.position.count;j++){
  const i=j%profile.length
  const coat=i>=25?0x0f0704:i===24?0x291108:[2,5,8,17,20,22].includes(i)?0xba6828:i>12?0x78401a:i>9?0x54220c:i===7?0x51200b:0x37150c
  color.setHex(coat)
  tint.push(color.r,color.g,color.b)
  geo.attributes.uv.setY(j,1+profile[i][1]/23)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(tint,3))
 const glaze=atlas((c,w,h)=>{
  c.fillStyle='#caac89';c.fillRect(0,0,w,h)
  for(let x=0;x<w;x++){
   const a=x/w*tau
   const shade=max(0,cos(7*a)+.67*sin(15*a)-.01)
   c.fillStyle='rgba(39,16,6,'+(.28*shade+.09*rand())+')'
   c.fillRect(x,0,1,h)
  }
  for(const x of [14,52,86,94,121]){
   c.fillStyle='#fff7de';c.fillRect(x,2,1,h-3)
   c.fillStyle='#fcbd7949';c.fillRect(x-2,0,7,h)
  }
  for(let i=0;i<470;i++){
   c.fillStyle=i%3?'#340e0833':'#ffd2a32f'
   c.fillRect(floor(rand()*w),floor(rand()*h),1,1+rand()*3)
  }
  // Each cold bead has a dark upper rim and a tiny reflected light.
  for(let i=0;i<132;i++){
   const x=rand()*w,y=12+rand()*108,r=.32+1.17*rand()**2
   c.fillStyle='#28150692';c.beginPath();c.ellipse(x,y,r,r*1.18,0,0,tau);c.fill()
   c.fillStyle='#feeac7da';c.fillRect(x-r*.54,y,r,r*.77)
   if(i%18===0){
    c.fillStyle='#ede0c63a';c.fillRect(x-.34,y-7,.7,6.2)
   }
  }
 },128,128)
 const bottle=new T.Mesh(geo,new T.MeshPhongMaterial({vertexColors:true,map:glaze,flatShading:true,specular:0x947559,shininess:45}))
 bottle.name='Braunglas'
 g.add(bottle)
 const paper='#e6ce91',black='#1c1e20',red='#942d18',gold='#cb8d34'
 const label=atlas((c,w,h)=>{
  c.fillStyle=paper;c.fillRect(0,0,w,h)
  const band=(y,d,col)=>{c.fillStyle=col;c.fillRect(0,y,w,d)}
  band(1,4,red);band(8,2,black);band(179,2,black);band(185,6,red)
  for(const dir of [-1,1]){
   // Two spines of barley on antique cream stock.
   c.save();c.translate(128,0);c.scale(dir,1)
   c.strokeStyle=gold;c.lineWidth=2
   c.beginPath();c.moveTo(53,81);c.lineTo(99,22);c.stroke()
   for(let i=0;i<6;i++){
    c.save();c.translate(62+i*6,69-i*8)
    c.fillStyle=gold
    c.beginPath();c.moveTo(0,0);c.lineTo(-4,-8);c.lineTo(1,-18);c.lineTo(2,-7);c.closePath();c.fill()
    c.beginPath();c.moveTo(0,0);c.lineTo(10,0);c.lineTo(19,-7);c.lineTo(9,-6);c.closePath();c.fill()
    c.restore()
   }
   c.restore()
  }
  c.fillStyle=red;c.beginPath();c.arc(128,51,35,0,tau);c.fill()
  // Woodcut raven in profile, with a small gold eye and broken wing.
  function cut(col,points){
   c.fillStyle=col;c.beginPath()
   for(const [x,y] of points)c.lineTo(x,y)
   c.closePath();c.fill()
  }
  cut(black,[[77,80],[104,56],[117,49],[123,30],[137,23],[150,27],[153,31],[171,35],[177,40],[153,39],[145,44],[147,60],[141,73],[129,80],[120,78],[126,84],[147,87],[107,87],[116,81],[113,73],[91,82],[99,75]])
  cut(gold,[[91,74],[120,52],[133,51],[118,57]])
  cut(gold,[[102,72],[127,58],[134,58],[119,65]])
  c.fillStyle=paper;c.fillRect(140,30,5,4)
  c.textAlign='center'
  c.fillStyle=black;c.font='900 49px serif';c.fillText('VIII HORN',128,128,205)
  c.fillStyle=red;c.font='bold 23px serif';c.fillText('H E L L E S',128,152,166)
  c.fillStyle=black;c.font='bold 14px monospace';c.fillText('0,33 L   ·   5,2 % vol.',128,172,207)
  for(let j=0;j<960;j++){
   c.fillStyle=j%2?'#421e1038':'#fff0c332'
   c.fillRect(floor(rand()*w),floor(rand()*h),1+rand()**8*6,1)
  }
 },256,192)
 const neck=atlas((c,w,h)=>{
  c.fillStyle=red;c.fillRect(0,0,w,h)
  c.fillStyle=gold;c.fillRect(0,1,w,3);c.fillRect(0,h-4,w,3)
  c.fillStyle=paper;c.textAlign='center';c.font='bold 17px serif';c.fillText('VIII HORN',w/2,22,56)
  for(const x of [18,w-18]){
   c.fillStyle=gold;c.beginPath();c.arc(x,16,3,0,tau);c.fill()
  }
 },128,32)
 function sheet(map,r,R,y,h,a){
  const shell=new T.CylinderGeometry(R,r,h,12,1,true,-a,2*a)
  const paper=new T.Mesh(shell,new T.MeshPhongMaterial({map,shininess:8,specular:0x171514,emissiveMap:map,emissive:0x65503b}))
  paper.position.y=y;g.add(paper)
 }
 sheet(label,3.105,3.105,-13.36,5.72,1.43)
 sheet(neck,1.41,1.29,-4.15,1.8,3.14)
}

// Shape-preserving tangents through time-stamped lip positions. The neck
// meets a fixed point under the eye before the forearm rolls the bottle.
function aleRig(root,mats){
 const g=group(root,'Horn Helles')
 raben(g)
 const grip=place(wrap(g,mats,3.07),0,-19.05,0,0,.012,.02)
 // seconds, camera-space position in cm, then pitch, yaw and roll
 const keys=[
  [0,-8.63,-2.26,-41.81,.055,.162,-.064],
  [.69,-8.46,-2.13,-41.79,.058,.17,-.067],
  [1.03,-8.97,-2.61,-42.26,.028,.13,-.037],
  [1.54,-6.71,3.27,-34.38,.29,.205,-.131],
  [1.83,-5.06,3.78,-27.97,.47,.232,-.157],
  [2.20,-2.5,-1.96,-13.24,.926,.21,-.18],
  [2.52,-.83,-6.51,-5.95,1.37,.16,-.141],
  [2.81,-.65,-6.17,-5.79,1.689,.144,-.109],
  [3.01,-.73,-6.48,-5.83,1.59,.155,-.126],
  [3.36,-.51,-6.02,-5.71,1.746,.13,-.102],
  [3.57,-.56,-6.29,-5.77,1.65,.135,-.11],
  [3.78,-.69,-6.57,-6.02,1.487,.139,-.146],
  [4.08,-2.71,-3.68,-15.8,.798,.174,-.179],
  [4.37,-5.77,1.01,-30.4,.321,.252,-.113],
  [4.78,-8.55,-2.11,-40.13,.09,.157,-.056],
  [5.09,-9.97,-4.72,-41.37,.077,.136,-.057],
  [5.66,-13.19,-31.73,-39.17,-.101,.137,-.099],
  [5.8,-13.51,-35.33,-39.51,-.116,.137,-.105]
 ]
 const move=motionTrack(keys)
 return ({consume:{phase}})=>{
  const t=durations.ale*min(1,max(0,phase))
  move(g,t)
  const breathing=1-pulse(2,2.48,3.83,4.31,t)
  g.position.x+=breathing*.089*sin(3.46*t)
  g.position.y+=breathing*.16*sin(t*2.85)
  g.rotation.y+=.005*sin(3.1*t)
  g.rotation.z+=.008*sin(2.36*t)
  return [grip,null]
 }
}
function motionTrack(keys){
 const slopes=keys.map((k,i)=>k.map((v,j)=>{
  if(!i||i===keys.length-1||!j)return 0
  const a=keys[i-1],b=keys[i+1],u=(v-a[j])/(k[0]-a[0]),w=(b[j]-v)/(b[0]-k[0])
  return u*w>0?2*u*w/(u+w):0
 }))
 return (g,time)=>{
  const t=min(keys.at(-1)[0],max(0,time))
  let i=0
  while(i<keys.length-2&&keys[i+1][0]<t)i++
  const a=keys[i],b=keys[i+1],dt=b[0]-a[0],u=(t-a[0])/dt
  function sample(j){
   return mix(a[j],b[j],u*u*(3-2*u))+u*(1-u)*dt*((1-u)*slopes[i][j]-u*slopes[i+1][j])
  }
  place(g,sample(1),sample(2),sample(3),sample(4),sample(5),sample(6))
 }
}

// A gloved right hand seats below the printed shoulder. The fingers follow
// the rubber, leaving the thumb web free of the wrist binding at full tilt.
function flaskGrip(bottle,mats){
 const hand=group(bottle,'Wrapped glove')
 hand.userData.gripRadius=4.03
 hand.userData.thumbWebRows=1
 hand.wrist=V(5.56,-1.63,7.84)
 equipmentHand(hand,mats,[
  [5.61,-1.83,9.08,2.78,2.86],[...hand.wrist.toArray(),3.34,2.89],
  [5.71,-.86,5.33,3.9,2.52],[5.85,-.38,2.93,4.23,2.08],
  [5.66,-.05,.88,4.14,1.69],[5.23,.05,-1.01,3.84,1.29]
 ],[0,1,0],digit=>{
  for(let i=0;i<4;i++){
   const y=3.07-2*i,d=5.128-.048*i
   const pad=(u,v=0)=>[d*cos(u),y+v,-d*sin(min(u,1.52))]
   const bend=i===0?.06:(i-1)*.119
   digit([pad(.17),pad(.59),pad(1.04),pad(1.48-bend*.45,-.08),
    pad(1.87-bend,-.26),pad(2.05-bend,-.35),pad(2.15-bend,-.39)],1.056-.047*i)
  }
  digit.thumb([[4.93,.22,3.21],[4.04,1.28,4.39],[2.74,2.04,4.86],
   [1.12,2.97,5.14],[-.24,3.34,5.06],[-1.62,3.39,4.78],[-2.41,3.31,4.27]],
   1.23,[0,1,0],[1.21,1.41,1.15])
 },false)
 return place(hand,3.00,-13.18,0,0,.12,0)
}

// Oppose the thumb and forefinger across the cap. Curl the other three
// toward the palm so they can pass the shoulder of the flask on the way up.
function lidGrip(root,mats){
 const hand=group(root,'Pinch grip')
 hand.userData.thumbWebRows=2
 hand.wrist=V(-9.43,-2.73,6.37)
 hand.open=equipmentHand(hand,mats,[
  [-9.91,-2.96,7.67,2.83,2.89],[...hand.wrist.toArray(),3.22,2.94],
  [-8.23,-2.2,4.13,3.91,2.6],[-7.25,-1.51,2.08,4.06,2.18],
  [-6.91,-1.54,.35,4.05,1.98],[-6.86,-1.78,-1.38,3.79,1.42]
 ],[0,-1,0],(digit,o)=>{
  digit([[-6.88,.97,-.61],[-5.96,1.16,-2.31],[-4.42,1.12,-3.61-.57*o],
   [-2.42-.47*o,.69+.22*o,-3.84-1.34*o],[-.65-.55*o,.28-.23*o,-3.24-2.32*o],
   [.36-.92*o,.1-.87*o,-2.91-2.42*o],[.81-1.18*o,.02-1.27*o,-2.83-2.28*o]],1.05)
  for(let j=0;j<3;j++){
   const y=-1.18-j*1.87,x=-4.24-.77*j,spread=o*(1.17-.127*j)
   digit([[-6.97,y,-.46],[-6.38,y,-2.29],[-5.17,y,-3.33-.72*spread],
    [x+.42+1.03*spread,y-.05,-2.56-1.8*spread],[x+.81+1.64*spread,y-.29,-.91-2.83*spread],
    [x+.56+1.97*spread,y-.41,-.05-3.31*spread],[x+.27+2.13*spread,y-.54,.41-3.6*spread]],1.01-.063*j)
  }
  digit.thumb([[-6.91,-1.78,3.38],[-5.52,-.88,3.92],[-3.94,-.28+.25*o,3.88+.96*o],
   [-2.26,.07+.44*o,3.52+1.82*o],[-.98,.15+.64*o,3.18+2.17*o],
   [-.07,.07+.83*o,3.06+2.45*o],[.46,.02+.87*o,2.98+2.64*o]],1.24,[0,1,0],[1.19,1.41,1.22])
 })
 return hand
}

function waterRig(root,mats){
 const {bottle,lid,setLevel,spray}=makeFlask(root,mats)
 const left=lidGrip(root,mats),right=flaskGrip(bottle,mats)
 // Track the lip, not the centre of the bottle. Once it meets the
 // lower lip, the heel rises twice around that nearly stationary point.
 const ready=[
  [0,10.44,3.74,-31.69,.195,-.216,.21],
  [.062,10.85,3.05,-32.83,.19,-.18,.226],
  [.173,3.78,5.72,-35.62,.111,.07,.038],
  [.208,3.61,5.55,-35.49,.096,.047,.014],
  [.30,3.45,5.93,-35.78,.079,-.694,-.054],
  [.345,4.26,5.09,-35.87,.18,-.56,-.082]
 ]
 const lower=[
  [.84,4.32,4.48,-35.54,.16,-.58,-.076],
  [.872,3.86,5.32,-35.22,.121,-.694,-.045],
  [.91,3.42,5.18,-35.47,.115,-.694,-.011],
  [.97,5.86,4.26,-34.67,.196,-.01,.13],
  [1,10.44,3.74,-31.69,.195,-.216,.21]
 ]
 const drink=motionTrack([...ready,
  [.391,4.77,4.86,-33.68,.295,-.261,-.039],
  [.448,2.57,3.76,-24.98,.626,-.11,.084],
  [.508,.84,-3.68,-10.14,1.185,-.081,.098],
  [.54,.31,-7.1,-5.54,1.485,-.057,.06],
  [.574,.24,-7.31,-5.46,1.72,-.048,.018],
  [.62,.34,-7.53,-5.77,1.556,-.09,.074],
  [.698,.22,-7.19,-5.55,1.766,-.119,.028],
  [.724,.27,-7.48,-5.81,1.603,-.084,.059],
  [.743,.56,-7.14,-6.08,1.48,-.082,.088],
  [.785,2.86,-1.11,-18.08,.817,-.144,.081],
  ...lower])
 // Lower the mouth to the water, roll the body to let the air escape,
 // and bring it up upright before tightening the cap.
 const dip=motionTrack([...ready,
  [.406,1.6,-1.38,-41.8,.22,.11,.27],
  [.49,-6.16,-23.6,-47.9,.51,.29,.6],
  [.555,-8.34,-32.22,-49.66,.66,.39,.79],
  [.638,-7.64,-31.62,-49.6,.6,.35,.84],
  [.687,-7.43,-28.84,-49,.52,.23,.7],
  [.746,-4.31,-9.39,-45.17,.3,.12,.43],
  [.799,2.54,1.34,-39.14,.07,-.39,.033],
  ...lower])
 const cap=motionTrack([
  [0,0,-.57,0,0,0,0],[.184,0,-.57,0,0,0,0],[.3,0,-.03,0,0,1.65,0],
  [.342,0,2.79,0,0,1.65,0],[.382,-4.68,2.58,-.17,.04,1.65,.09],
  [.431,-8.06,-1.42,-.47,.05,1.58,.85],
  [.49,-7.96,-4.32,-.35,.1,1.58,1.34],
  [.775,-8.16,-4.45,-.8,.11,1.58,1.32],
  [.832,-7.33,1.06,-.85,.036,1.59,.54],
  [.857,-3.56,2.62,-.27,0,1.63,.13],
  [.872,0,2.48,0,0,1.65,0],[.903,0,-.03,0,0,1.65,0],
  [.966,0,-.57,0,0,0,0],[1,0,-.57,0,0,0,0]
 ])
 const rotation=new T.Quaternion(),axis=V(0,1,0)
 return ({consume,time,bob,step,drop,water=2})=>{
  const {phase:p,refill,water:initial=water}=consume
  const sway=1-s(0,.166,p)+s(.969,1,p)
  const reach=pulse(.028,.18,.951,1,p)
  const clench=pulse(.137,.183,.373,.418,p)+pulse(.767,.809,.936,.955,p)
  const gulp=refill?0:pulse(.54,.57,.587,.627,p)+pulse(.66,.699,.717,.755,p)
  const path=refill?dip:drink
  path(bottle,p)
  spray(refill?p:0)
  bottle.position.x+=sway*(.43*bob+.15*sin(time*1.72))
  bottle.position.y+=sway*(.36*step+.21*sin(time*2.11))-drop+.109*gulp
  // Keep the cap below eye level and bring it to the waiting hand.
  bottle.position.y-=2.86*pulse(.078,.19,.34,.45,p)+4.67*pulse(.774,.849,.919,.987,p)
  bottle.rotation.z+=sway*(.014*bob+.015*sin(time*1.57))

  // The keeper swings briefly when released. Use the canteen as the
  // reference frame so the hand can retrieve the same cap on the return.
  cap(lid,p)
  lid.rotation.order='ZXY'
  const swing=pulse(.402,.486,.744,.827,p)
  lid.position.z+=swing*((refill?-1:2.8)+1.05*sin(43*p))
  lid.position.x-=swing*(.38+.47*sin(51*p))
  lid.rotation.z+=.2*swing*cos(46*p)
  lid.position.applyQuaternion(bottle.quaternion).add(bottle.position)
  lid.quaternion.premultiply(bottle.quaternion)
  const used=.45*s(.549,.602,p)+.55*s(.68,.742,p)
  const full=min(1,initial*.5)
  const level=refill?mix(full,1,s(.472,.743,p)):max(0,full-used*.5)
  setLevel(1-level,.22*sin(2*time)*sway+sin(55*p)*pulse(.32,.402,.87,.96,p),refill?0:used)

  // Release the stopper with two fingers, pull the hand aside while
  // drinking, and return to the swivel before the thread engages.
  const away=pulse(.374,.488,.733,.812,p)
  place(left,-19,-28,-25,.49,-.14,.14)
  rotation.setFromAxisAngle(axis,-.839).premultiply(lid.quaternion)
  left.position.lerp(lid.position,reach)
  const arc=sin(PI*reach)
  left.position.x-=6.84*arc
  left.position.y+=(p<.5?8:1.85)*arc
  left.position.z-=4.43*arc
  // Rest at the left hip independently of the hanging cap. Following
  // the rotating neck here would flip the loose forearm over the wrist.
  left.position.x=mix(left.position.x,-19.75,away)
  left.position.y=mix(left.position.y,-26.4,away)
  left.position.z=mix(left.position.z,-25.4,away)
  left.quaternion.slerp(rotation,reach*(1-away))
  left.rotateZ(-.45*reach*(1-away))
  left.rotateX((p<.5?-.32:.21)*arc)
  left.open(1-clench)
  return [left,right]
 }
}

function coffeeTin(g,mats){
 const k=kit(g,mats)
 barrel(k,-12.13,.56,2.52,rim,3.11)
 barrel(k,-11.57,10.58,3.11,0x623323)
 barrel(k,-.99,.61,3.11,metal,2.73)
 barrel(k,-.38,.3,2.73,rim)
 ring(k,0,0,0,2.66,.135,rim)
 ring(k,0,-11.89,0,2.76,.12,0x84888a)
 ring(k,0,-.04,0,2.26,.065,metal)
 k.oval(0,-.06,1.23,.89,.048,.88,metal)
 k.finish();wrapper(g,'coffee',3.14,-3.31,4.25)
 const tab=group(g,'Ring pull'),t=kit(tab,mats)
 t.box(0,0,.16,1.05,.135,.91,rim,.061)
 t.pin([0,0,0],[0,.2,0],.25,metal)
 t.put(new T.TorusGeometry(.59,.176,6,18),0,0,-.75,rim,0,[q,0,0],[1,1.35,1])
 t.finish()
 const hole=group(g,'Opened tab'),h=kit(hole,mats)
 h.oval(0,-.032,1.23,.86,.066,.85,0x17130e);h.finish()
 return {tab,hole}
}
function stewTin(g,mats,id){
 const barley=id==='porridge'
 const k=kit(g,mats)
 k.pin([0,-9.36,0],[0,-.21,0],4.51,metal,0,36,4.51,true)
 barrel(k,-9.39,.25,4.56,0x84948e)
 for(const y of [-8.9,-8.35,-7.8,-7.25,-6.7,-1.24,-.71,-.18])ring(k,0,y,0,4.49,.147,rim)
 ring(k,0,-.19,0,4.29,.21,rim)
 const stew=group(g,'Stew level'),stuff=kit(stew,mats)
 barrel(stuff,-.66,.12,4.47,barley?0xb19964:0x784021)
 const liner=new T.CylinderGeometry(4.43,4.43,9,36,1,true)
 liner.index.array.reverse();liner.computeVertexNormals()
 k.put(liner,0,-4.68,0,0x847355)
 for(let j=0;j<45;j++){
  const a=j*2.4,r=3.66*((j+.6)/45)**.5
  stuff.oval(r*cos(a),-.54+.07*sin(3*a),r*sin(a),.32+.45*(j%4)/3,.23,.43,(barley?[0xd1bb85,0xbfaa78,0x988652,0x6d693a,0xbea974]:[0x844121,0x954518,0xc68741,0x57371a,0x966332])[j%5],1,[0,a,0],7)
 }
 k.finish();stuff.finish();wrapper(g,id,4.54,-3.97,4.91)
 const lid=place(group(g,'Peeled lid'),0,-.18,-4),t=kit(lid,mats)
 t.pin([0,-.068,4],[0,.068,4],4.26,0xadaca0,0,40)
 for(const r of [1.48,2.3,3.53,4.07]){
  ring(t,0,.04,4,r,.084,metal)
  ring(t,0,-.04,4,r,.084,0x8b836d)
 }
 for(let j=0;j<16;j++){
  const a=2.4*j,r=3.41*((j+.6)/16)**.5
  t.oval(r*cos(a),-.084,4+r*sin(a),.083+.09*sin(j)**2,.039,.141+.26*cos(j)**2,0x995c28,1,[0,a,0],5)
 }
 lid.stew=stew
 t.finish()
 return lid
}

function fieldRation(g,mats,id){
 const k=kit(g,mats),foil=id==='roast'?0x6f513a:0x988150
 k.box(0,-7.76,0,10.91,13.92,4.41,foil,.84)
 k.box(0,-.64,0,10.71,1.2,4.38,0x927847,.43)
 k.box(0,-.05,0,9.91,.14,3.59,0x251c14,.059)
 for(const i of [-1,1]){
  k.box(5.67*i,-7.44,0,.84,14.41,.4,0x796641,.09)
  k.box(5.77*i,-7.44,.22,.082,14.33,.047,0xb69859)
 }
 for(let i=0;i<28;i++){
  k.box(-5.1+.38*i,-.14,2.15,.26,.28+.36*sin(i*23)**2,.11,0xad9d75,.02,0,[0,0,.55])
 }
 k.box(0,-14.78,0,12.19,.98,1.03,0x73603f,.16)
 for(let i=0;i<4;i++)k.box(0,-14.46-i*.19,.52,12.11,.07,.06,0xb6955b)
 for(let i=0;i<3;i++)k.box(-.34,-.38,-1.02+i*1.09,5.16,.47,.93,0xa36728,.13,1)
 k.finish();wrapper(g,id,0,-3.03,4.21)
 const seal=group(g,'Torn foil seam'),t=kit(seal,mats)
 t.box(0,.45,0,12.19,1.36,1.35,0x987947,.18)
 for(let j=0;j<4;j++)t.box(0,.47+j*.174,.691,12.08,.081,.047,0xbea467)
 for(const i of [-1,1])t.box(i*4.96,.11,.702,1.84,.19,.04,0x834025)
 t.finish()
 return seal
}
function cracker(parent,mats,roast){
 const root=group(parent,'Rye cracker'),end=group(root,'Bite'),c=kit(root,mats),e=kit(end,mats)
 if(roast){
  root.name='Smoked boar in rye'
  for(const [piece,y] of [[c,1],[e,4.8]]){
   piece.box(0,y,0,4.1,3.84,1.15,0xb58856,.42,1)
   for(let j=-1;j<=1;j++)piece.box(1.04*j,y,.55,.93,3.75,.26,j?0x843c24:0x9c5740,.09,1)
   piece.box(-1.58,y,.56,1.24,3.9,.49,0xc39154,.22,1)
  }
  c.finish();e.finish()
  return {root,end}
 }
 // An irregular fracture line is shared by the two pieces.
 for(let i=0;i<13;i++){
  const y=3.61+.42*sin(4*i)+.11*sin(13*i),x=-1.98+i*.33
  c.box(x,y/2-.74,0,.348,y+1.48,.572,0xc68d43)
  e.box(x,(y+6.11)/2,0,.348,6.13-y,.572,0xc68d43)
 }
 for(let j=0;j<9;j++)for(let i=0;i<5;i++){
  const k=j<6?c:e,x=i*.86-1.72,y=j*.82-1
  k.rod(x,y,.288,.105,.051,0x674323,1,7)
  if(!i||i===4)k.box(x*1.204,y,0,.36,.77,.58,0xb77530,.143,1)
  k.oval(x+.16,y-.28,.284,.114,.054,.034,0xebbb75,1,null,5)
 }
 c.finish();e.finish()
 return {root,end}
}
function foodRig(root,mats,id,knifeModel){
 const g=group(root,'Provision • '+id)
 const coffee=id==='coffee',stew=id==='stew'||id==='porridge',ration=id==='ration'||id==='roast'
 const grip=place(wrap(g,mats,coffee?3.14:stew?4.53:3.9),ration?-1.45:0,coffee?-8.07:stew?-6.62:-9.22,ration?-.79:0)
 const hand=stew?knifeModel.clone():pinch(root,mats,coffee?.53:.35)
 let lid,tab,hole,seal,biscuit,crumbs
 if(coffee)({tab,hole}=coffeeTin(g,mats))
 if(stew){
  lid=stewTin(g,mats,id)
  root.add(hand)
  hand.wrist=V(...hand.userData.socket)
  hand.getObjectByName('Wet bevel').visible=false
 }
 if(ration){
  seal=fieldRation(g,mats,id)
  biscuit=cracker(hand,mats,id==='roast')
  crumbs=group(root,'Crumbs')
  const dust=kit(crumbs,mats)
  for(let j=0;j<12;j++)dust.oval(1.34*sin(j*3.81),1.13*cos(j*1.7),1.19*sin(j),.032+.052*sin(j)**2,.054,.055,0xcf9348,1,[.32,j,.14],5)
  dust.finish()
 }
 const socket=V(),dir=V(),ax=V(),az=V(),up=V(0,1,0),mat=new T.Matrix4()
 const rot=new T.Quaternion(),euler=new T.Euler()
 function contact(x,y,z,a,b,c){
  socket.set(x,y,z).applyQuaternion(g.quaternion).add(g.position)
  rot.setFromEuler(euler.set(a,b,c,'YXZ')).premultiply(g.quaternion)
 }
 function reach(t){hand.position.lerp(socket,t);hand.quaternion.slerp(rot,t)}
 function openTin(p){
  const on=s(.154,.216,p),off=s(.47,.554,p),cut=s(.217,.482,p)
  const a=-1.28+cut*3.39,v=pulse(.217,.235,.449,.483,p)
  const jig=v*(.49*sin(p*103)+.12*sin(p*161))
  const lever=s(.453,.512,p)
  // The last uncut segment snaps. The metal flexes, then spins out
  // of frame under gravity before the rim reaches the mouth.
  const drop=max(0,(p-.515)*4.1)
  lid.visible=drop<.36
  place(lid,-33*drop,-.18+21*drop-344*drop*drop,-4-19*drop,-2.51*s(.461,.53,p)-8*drop,12*drop,6*drop)
  lid.stew.position.y=-3.79*s(.652,.703,p)-4.24*s(.741,.8,p)
  // Aim the real blade at the can's rolled rim. Roll is relative to
  // the cutting edge, so the wrist can lever the lid up at the end.
  socket.set(3.49*cos(a),7*(1-on)-.33-1.7*v+2.93*lever+.47*jig,3.49*sin(a)).applyQuaternion(g.quaternion).add(g.position)
  dir.set(-.85,-.19-.17*v+.037*jig+.24*lever,-.46+.095*cut).normalize()
  ax.crossVectors(dir,up).normalize();az.crossVectors(ax,dir)
  rot.setFromRotationMatrix(mat.makeBasis(ax,dir,az))
  rot.multiply(hand.quaternion.setFromAxisAngle(up,.37-.59*cut+.58*lever))
  socket.sub(dir.multiplyScalar(29.8)).addScaledVector(az,-.86)
  place(hand,29,-36,-14,.23,-.43,.76)
  reach(s(.037,.165,p)*(1-off))
 }
 function snack(p){
  const tear=s(.221,.347,p),lift=s(.418,.491,p)
  const bite1=pulse(.478,.568,.571,.644,p),bite2=pulse(.651,.76,.779,.884,p)
  const bite=bite1+bite2
  const pluck=pulse(.301,.395,.45,.504,p)
  // First pull the seal, release it, then reach back into the pouch.
  if(p<.301){
   contact(4.65+11.8*tear,.56+2.67*tear,.12+3.23*tear,-.11,.12,-.1+.38*tear)
   place(hand,25,-24,-21,.25,.16,-.65)
   reach(s(.091,.191,p))
   hand.open(.74*(1-s(.117,.19,p))+.72*s(.264,.304,p))
  }else{
   place(hand,9.4-2.5*bite,-7.7-1.8*bite,-28.22+18.87*bite,.43+.86*bite,-.47-.21*bite,.73+.36*bite)
   reach(pluck*(1-lift))
   contact(4.65+11.8*tear,.56+2.67*tear,.12+3.23*tear,-.11,.12,-.1+.38*tear)
   reach(1-s(.301,.37,p))
   hand.open(.71*(1-s(.379,.426,p))+.44*s(.786,.863,p))
   hand.position.y-=29*s(.857,.99,p)
  }
  seal.visible=tear<1
  place(seal,tear*11.83,tear*3.46-12*s(.284,.347,p),tear*3.1,0,0,.14*tear)
  biscuit.root.visible=p>.387&&p<.781
  biscuit.end.visible=p<.568
  const age=(p-(p<.76?.562:.76))*durations.ration
  crumbs.visible=age>0&&age<.197
  if(crumbs.visible){
   place(crumbs,.86+age*2.76,-4.16-342*age*age,-10.36-27*age,age*9,age*6,age*4)
   crumbs.scale.setScalar(.61+age*5)
  }
  place(biscuit.root,-1.58,-5.86*(1-s(.368,.431,p)),0,0,0,.09)
 }
 function drink(p){
  const pull=pulse(.178,.257,.27,.323,p)
  tab.rotation.x=.07+1.11*pull+.17*s(.229,.264,p)
  hole.visible=p>.231
  contact(0,1.42+pull,-1.12+.68*pull,.15,-.23,-.04)
  place(hand,21,-26,-21,-.17,.28,0)
  reach(pulse(.043,.167,.277,.397,p))
  hand.open(.57*(1-s(.102,.176,p)+s(.254,.353,p)))
 }
 return ({consume:{phase:p},bob,step,time,carry=0,drop=0})=>{
  const down=1-s(0,.139,p)+s(.875,1,p)
  const sip=stew?pulse(.535,.661,.791,.927,p):coffee?pulse(.321,.501,.695,.884,p):0
  const gulp=stew?pulse(.653,.69,.705,.73,p)+pulse(.724,.77,.785,.812,p):
   pulse(.498,.54,.554,.6,p)+pulse(.629,.68,.699,.74,p)
  const cut=stew?pulse(.195,.238,.45,.524,p):0
  const tug=ration?pulse(.196,.25,.279,.365,p):0
  const jig=.29*cut*sin(p*103)
  const lower=ration?11.1*s(.401,.526,p):0
  const x=-5.21+.46*bob+.69*sin(8*p)-tug*2.57+jig
  const a=coffee?.59:stew?.633:.218
  place(g,mix(x,-.94+.41*gulp,sip),mix(-3.57+.43*step+.27*sin(2*time)-lower+jig,-5.96+.32*gulp,sip)-down*33,
   mix((stew?-43.15:-36.96)+.32*step+(ration?-2.69:0),stew?-9.61:-7.71,sip),
   mix(a-.37*down+.01*jig,1.598+.134*gulp+.027,sip),.073+.027*cos(11*p),-.134-.105*tug+.021*sin(14*p)+.052*cut)
  // Settle the container below the reticle. Animate the object before
  // solving both wrists, keeping the glove planted on the grip.
  g.position.x-=carry*(5.25-.37*bob)
  g.position.y-=drop+carry*(4.9-.32*step)
  g.rotation.z+=carry*(.18+.018*bob+.02*sin(1.45*time))
  g.rotation.y+=carry*.16
  if(stew)openTin(p)
  else if(ration){
   contact(1.69,.65+2.8*s(.409,.445,p),.12,.109,-.243,.051)
   snack(p)
  }else drink(p)
  if(carry){
   hand.position.lerp(dir.set(21,(stew?-54:-29)+.41*step,-21),carry)
   hand.rotation.z+=carry*.28
  }
  hand.position.y-=drop
  hand.visible=!(stew&&carry===1)
  return [grip,hand]
 }
}

// Locate the inner forearm on the worn M01 sleeve, in cuff centimetres.
// Only the body profile changes the mesh. The wrist can move every frame.
const sleeveContacts=new WeakMap()
function injectionSite(cuff){
 const shape=cuff.children[0].geometry
 if(!sleeveContacts.has(shape)){
  const ray=new T.Ray(V(14,8.68,12.4),V(-1,-.62,0).normalize())
  const a=V(),b=V(),c=V(),hit=V(),site=V(),normal=V()
  const {position}=shape.attributes,index=shape.index
  const vertex=(out,i)=>out.fromBufferAttribute(position,index?index.getX(i):i)
  for(let i=0;i<(index||position).count;i+=3){
   if(ray.intersectTriangle(vertex(a,i),vertex(b,i+1),vertex(c,i+2),false,hit)&&hit.x>site.x){
    site.copy(hit)
    T.Triangle.getNormal(a,b,c,normal)
   }
  }
  sleeveContacts.set(shape,{site,normal})
 }
 return sleeveContacts.get(shape)
}

// Register the index just below the crown. Unlike a bottle grip, the
// thumb must be able to cross the axis above the end of the barrel.
function injectorGrip(palm,mats,{pen,thumb,stroke}){
 const hand=group(palm,'Wrapped glove'),r=1.38
 // Only the root is part of the cuff seam. The next rings articulate
 // independently as the thumb crosses the end of the injector.
 hand.userData.thumbWebRows=1
 hand.position.y=4.96
 hand.userData.gripRadius=r
 hand.userData.gripEnd=9.09*pen.scale.y-hand.position.y
 const top=thumb.position.y*pen.scale.y-hand.position.y
 // The shaft sits against the bent fingers. Keep the heel a palm
 // length behind them so the binding clears the moving thumb joint.
 hand.wrist=V(4.21,-1.87,7.35)
 const rows=[
  [4.34,-2.12,8.64,2.78,2.86],[...hand.wrist.toArray(),3.34,2.89],
  [3.65,-.98,5.47,3.85,2.64],[3.2,-.24,3.38,4.21,2.04],
  [2.75,-.06,1.12,4.12,1.66],[2.35,.05,-.83,3.8,1.32]
 ]
 const reach=equipmentHand(hand,mats,rows,[0,1,0],(digit,key)=>{
  for(let i=0;i<4;i++){
   const y=3.03-2*i,d=r+.96-.035*i
   const pad=(u,dy=0)=>[d*cos(u),y+dy,-d*sin(u)]
   const extend=(x,z)=>[x+.07*z*i,y+(.099*i-.14)*z,z*(1-.048*i)+.31*max(0,i-1)]
   digit(key===4?[extend(d,0),extend(d,-1.68),extend(2.11,-3.45),extend(1.5,-4.85),
    extend(.53,-5.88),extend(-.15,-6.27),extend(-.51,-6.36)]
    :[pad(.01),pad(.88),pad(1.68,.03),pad(2.38,-.1),pad(2.92-.12*i,-.27),
      pad(3.12-.13*i,-.38),pad(3.26-.14*i,-.45)],1.04-.043*i)
  }
  // Oppose the thumb across the barrel at rest. Roll over the rim and
  // flex at the knuckle to keep the pad planted for the entire stroke.
  const down=key===3?stroke*pen.scale.y:0,h=top+.73-down
  const base=[[2.62,.72,2.96],[1.65,2.02,3.23]]
  const rest=[[-.02,2.42,3.04],[-1.42,2.71,2.41],[-2.16,2.94,1.45],[-2.41,3.12,.5],[-2.42,3.18,-.16]]
  const raised=[[.41,3.31,3.18],[-.34,4.64,2.77],[-.91,5.51,1.83],[-1.22,5.68,.96],[-1.3,5.65,.51]]
  const push=[[.94,3.35-.21*down,3.05+.35*down],[.42,h-.64+.4*down,2.21+.34*down],
   [.04,h+.09,1.22],[-.15,h,.01],[-.24,h-.11,-.38]]
  const open=[[.38,2.96,3.85],[-.95,3.72,4.01],[-2.11,4.16,3.8],[-2.83,4.43,3.35],[-3.31,4.53,2.83]]
  digit.thumb([...base,...[rest,raised,push,push,open][key]],1.24,[1,0,0],[1.16,1.4,1.29,1.05])
 },4)
 hand.pose=(p,spent,release)=>{
  const lift=s(.11,.31,p),seat=s(.31,.451,p),away=s(.694,.77,p)
  const onButton=seat*(1-away)
  reach(lift-seat+away-release,onButton*(1-spent),onButton*spent,release)
 }
 return hand
}

function stimRig(root,mats){
 const injector=makeInjector(root,mats),{pen,tip,setDose}=injector
 const palm=group(root,'Injector grip')
 const right=injectorGrip(palm,mats,injector),left=group(root,'Wrapped glove')
 left.userData.thumbWebRows=2
 left.wrist=V(-2.42,-1.5,4.86)
 left.open=equipmentHand(left,mats,[
  [-2.42,-1.85,6.15,2.78,2.86],[...left.wrist.toArray(),3.34,2.89],
  [-2.42,-.77,3.32,3.85,2.64],[-2.42,-.37,1.67,4.21,2.04],
  [-2.17,-.06,.35,4.12,1.66],[-1.89,.05,-.83,3.8,1.32]
 ],[0,-1,0],(digit,open)=>{
  for(let i=0;i<4;i++){
   const y=3.08-2.04*i,d=1.9-.09*i
   const bend=u=>[ -d*cos(u),y-.084*u,-d*sin(u)]
   const reach=(x,z)=>[x-z*.099*i,y-z*(.091-.069*i),z*(1-.081*i)+.43*max(0,i-1)]
   digit(open?[reach(-2.05,-.35),reach(-2.13,-2.2),reach(-1.73,-4.1),
    reach(-.76,-5.53),reach(.51,-6.41),reach(1.29,-6.63),reach(1.73,-6.58)]
    :[bend(.04),bend(.98),bend(1.76),bend(2.62),bend(3.69),bend(4.24-.1*i),bend(4.74-.18*i)],1.08-.046*i)
  }
  digit.thumb(open?[[-2,0,2],[-.5,1,1.9],[1.3,1.7,1.65],[2.86,2.3,1.07],
   [4.12,2.59,.34],[4.68,2.72,-.25],[4.9,2.75,-.57]]
   :[[-2,0,2],[-.7,1.34,2.45],[.73,2.57,2.48],[2.05,3.07,1.98],
   [3.06,2.86,1.1],[3.36,2.58,.26],[3.47,2.36,-.1]],1.24)
 })
 const target=V(),offset=V(),axis=V(0,0,1)
 // The equipment pass has no shadow maps. Shade a small patch of the
 // cloth under the nose only while it is close enough to occlude light.
 const patch=new T.CircleGeometry(1.87,12)
 const colors=new Float32Array(4*patch.attributes.position.count)
 colors[3]=.88
 patch.setAttribute('color',new T.BufferAttribute(colors,4))
 const shadow=new T.Mesh(patch,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}))
 root.add(shadow)
 // The left hand drives the arm. Seat that wrist before finding the point
 // where the sliding guard stops, then solve the gripping hand from the pen.
 function pose({consume:{phase:p}}){
  const brace=pulse(0,.33,.793,.99,p),relax=s(.69,.81,p)
  const jolt=pulse(.494,.537,.542,.65,p)
  place(left,-14+10.8*brace-.42*jolt-1.8*relax,
   -29+37.5*brace-.59*jolt-.92*relax,
   -35-5*brace-.51*jolt,.43+.23*brace-.26*relax,-.91-.32*brace+.48*relax,.6-.39*brace-.49*relax)
  left.open(.51*(1-s(.03,.255,p))+.78*relax)
  return [left,right]
 }
 function seat(cuff,{consume:{phase:p},time,bob,step,drop}){
  const aim=s(.04,.36,p),rush=s(.39,.515,p),back=s(.705,.783,p)
  const press=pulse(.51,.549,.695,.727,p),spent=s(.558,.693,p)
  const release=s(.774,.861,p),cast=.824,fall=s(cast,1,p)
  const sway=1-aim,breath=sin(2.28*time)
  setDose(spent,press,pulse(.29,.355,.7,.759,p))
  place(palm,12.7+sway*(.38*bob+.11*breath),
   -6.97+sway*(.36*step+.25*breath),-32.4,
   .11+.09*aim-.15*back,-.39+.22*aim,-.22-.92*aim+.013*bob*sway+.38*back)
  const {site,normal}=injectionSite(cuff)
  target.copy(site).applyQuaternion(cuff.quaternion).add(cuff.position)
  shadow.material.opacity=pulse(.456,.511,.708,.747,p)
  shadow.visible=shadow.material.opacity>0
  if(shadow.visible){
   offset.copy(normal).applyQuaternion(cuff.quaternion)
   shadow.position.copy(target).addScaledVector(offset,.065)
   shadow.quaternion.setFromUnitVectors(axis,offset)
  }
  offset.copy(tip.position).multiply(pen.scale)
  offset.y-=8.25*(1-rush)
  target.sub(offset.applyQuaternion(palm.quaternion))
  target.lerp(offset.set(8.65,2.25,-30),back)
  target.lerp(offset.set(9,3,-31),1-s(.19,.365,p))
  palm.position.lerp(target,aim)
  palm.position.x+=2.6*sin(PI*aim)
  palm.position.y+=2.8*sin(PI*aim)+1.41*sin(PI*back)-drop
  palm.position.z+=1.5*sin(PI*aim)+1.1*sin(PI*back)

  // The wrist flick supplies the release velocity. Sample the follow-through
  // and ballistic flight from the same instant, including on a reverse seek.
  const dt=(p-cast)*durations.kit,flick=.068*durations.kit
  const arc=max(0,min(flick,dt+flick)),travel=arc*arc/(2*flick)
  const velocity=offset.set(-25,-45,-14)
  palm.position.addScaledVector(velocity,travel)
  palm.rotateZ(6.9*travel)
  right.rotation.y=1.14+.17*aim-.21*back+.28*release
  right.pose(p,spent,release)
  pen.position.copy(palm.position)
  pen.quaternion.copy(palm.quaternion)
  if(dt>0){
   pen.position.addScaledVector(velocity,dt)
   pen.position.y-=490.5*dt*dt
   pen.rotateZ(6.9*dt)
   pen.rotateX(2.8*dt)
   palm.position.addScaledVector(velocity,dt*(1-s(0,.115,dt)))
   palm.position.x+=9*fall
   palm.position.y-=36*fall
   palm.rotateZ(.39*sin(PI*fall))
   palm.rotateY(-.81*s(cast,.88,p))
  }
 }
 return Object.assign(pose,{seat})
}

export function makeTools(eye){
 const {handMats:mats,handKnife:knife}=eye.userData
 const unit=group(eye,'Field equipment'),cache=new Map()
 unit.scale.setScalar(.01);unit.visible=false
 const {left,right}=playerRig(mats,unit)
 const dir=V()
 function sleeveAt(limb,hand,elbow){
  limb.mount(unit)
  const arm=limb.cuff
  seatWrist(arm,hand)
  const glass=hand.focus!=null
  dir.set(glass?elbow*1.17:elbow,glass?-36:-29.1,1)
  if(active==='water')dir.y=min(dir.y,arm.position.y-18)
  limb.solve(dir)
  limb.bind(hand,true)
 }
 function build(id){
  if(!cache.has(id)){
   const root=group(unit,id);root.visible=false
   const pose=id==='ale'?aleRig(root,mats):id==='kit'?stimRig(root,mats):id==='water'?waterRig(root,mats):id==='echo'?echoRig(root,mats):id==='binoculars'?glassRig(root,mats):foodRig(root,mats,id,knife)
   cache.set(id,{pose,root})
  }
 }
 let active=null,draw=0,using=false
 function update(data={}){
  if(data.gear)mats.wear.update(data.gear,data.identity)
  const {tool,consume,dt=0,time=0,zoom=0,walk=0,stride=0}=data
  const id=consume?.item||consume?.id||tool
  const held=!consume&&consumable(id)
  if(id!==active){
   if(active)cache.get(active).root.visible=false
   active=null;unit.visible=false
   if(!equipment.has(id))return
   build(id)
   active=id;cache.get(id).root.visible=true;draw=0
  }
  if(!active)return
  if(held&&using&&id!=='water')draw=0
  using=!!consume
  unit.visible=id!=='binoculars'||zoom<.794
  draw=min(1,draw+dt*(id==='binoculars'?3.35:4.29))
  if(!unit.visible)return
  const bob=walk*sin(stride),step=walk*cos(2*stride)
  const lower=1-s(0,1,draw)
  const pose={...data,time,bob,step,lower:27*lower,aspect:eye.aspect}
  if(id==='kit'||id==='water'){
   pose.consume=consume||{phase:0}
   pose.drop=34*(held||consume?.held?lower:1-s(0,.19,consume.phase))
  }else if(held||consume?.held){
   // Blend into the normal use clip after its draw. Keep the original
   // clock for interaction, sound cues and the one inventory debit.
   const start=.139,u=consume?.phase||0
   pose.carry=1-s(0,start,u)
   pose.drop=34*lower*pose.carry
   pose.consume={phase:max(start,u)}
  }
  const animate=cache.get(id).pose
  const [a,b]=animate(pose)
  sleeveAt(left,a,-26.6)
  animate.seat?.(left.cuff,pose)
  if(b&&b.visible)sleeveAt(right,b,27.1)
  else right.cuff.visible=false
 }
 return {update,prime(){for(const id of equipment)build(id)}}
}

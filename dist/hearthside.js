import {minimumJerk} from './sector.js'
import {sweepWire} from './wire-contact.js'
import {stationRadius} from './log-seat.js'
import {fireRing} from './fire-ring.js'
import * as T from './lib/three.module.min.js'
import {batch} from './body-mesh.js'
import {ground} from './terrain.js'
import {campLight} from './hearth.js'
const {PI,cos,sin,abs,min,max,hypot}=Math
const material=new T.MeshLambertMaterial({vertexColors:true,flatShading:true})
const white=new T.MeshBasicMaterial({color:0xff5a1b})
const glow=new T.SphereGeometry(.007,5,3)
const fog=new T.MeshBasicMaterial({color:0xb6bbba,transparent:true,opacity:.165,depthWrite:false})
const steam=new T.IcosahedronGeometry(1,0)
const postModels=new Map()
const orientations=[2.36,-2.12,.45]
const wireMotion=new WeakMap()
const edges=[-1,1]
export function sentryGear(home,root,turn,land){
 const n=home.count,side=turn*PI/2
 home.seats=orientations.slice(0,n).map(a=>({
  x:home.x+stationRadius*sin(a+side),z:home.z+stationRadius*cos(a+side),angle:a+side+PI
 }))
 home.quarter=turn
 canWires(home,root,land)
 if(!postModels.has(n)){
  const mesh=fireRing(orientations.slice(0,n))
  mesh.add(campLight(null,null,0))
  postModels.set(n,mesh)
 }
 const watch=postModels.get(n).clone()
 watch.rotation.y=side
 root.add(watch)
}

// The terrain is sampled on 2 m triangles. Follow the grade beyond the
// level camp pad. Tin positions and contact traces use the same segments.
function canWires(home,parent,land){
 const {root,part,tube,rect,finish}=batch(material),j=part(root,'Tripwires')
 const tins=[]
 const near=land?.walls.filter(b=>Math.abs(b.x-home.x)<32+b.w/2&&Math.abs(b.z-home.z)<32+b.d/2)||[]
 const stems=[]
 const i=Math.floor(home.x/32),k=Math.floor(home.z/32)
 for(let a=i-1;a<=i+1;a++)for(let b=k-1;b<=k+1;b++){
  const g=land?.walls.trees?.get(a+b*2048)
  if(g)for(let n=0;n<g.length;n+=6)stems.push({x:g[n],z:g[n+1],w:g[n+3]*.6,d:g[n+3]*.6})
 }
 const obstacles=[...near,...stems]
 const base=ground(home.x,home.z)
 home.lines=[]
 for(const side of edges)for(const axial of [false,true]){
  // Try nearby grades when a line would run into a building, tree or pond.
  const start=Math.round((axial?home.x:home.z)/2)*2
  const centre=Math.round((axial?home.z:home.x)/2)*2
  let best=Infinity,line
  for(const offset of [18,20,16,22,14]){
   const fixed=start+side*offset
   let score=offset===14?16:0
   let points=[],run=[]
   for(let d=-12;d<=12;d+=2){
    const x=axial?fixed:centre+d,z=axial?centre+d:fixed
    const y=ground(x,z)
    // Only string up the longest dry stretch beside streams.
    if(y<-.065){run=[];continue}
    run.push({x,y,z})
    if(run.length>points.length)points=run
   }
   if(points.length<4)continue
   score+=(13-points.length)*3
   for(let m=1;m<points.length;m++)score+=abs(points[m].y-points[m-1].y)*.17
   const mid=points[0][axial?'z':'x']+points.length-1
   const half=points.length-1
   for(const o of obstacles){
    const dx=abs((axial?o.x:o.z)-fixed)-(axial?o.w:o.d)*.5
    const dz=abs((axial?o.z:o.x)-mid)-(axial?o.d:o.w)*.5
    if(dx<.38&&dz<half+.18)score+=dz<.4?18:2
   }
   if(score<best){line={axial,fixed,centre:mid,half,points};best=score}
   if(!score)break
  }
  if(!line)continue
  home.lines.push(line)
  const pts=line.points
  for(let n=0;n<pts.length;n++){
   const q=pts[n],x=q.x-home.x,z=q.z-home.z,y=q.y-base
   const short=n%2===1&&n+1<pts.length&&abs(q.y-(pts[n-1].y+pts[n+1].y)*.5)<.08
   q.wire=short?.357:.43
   if(!short){
    tube(j,0x614830,x,y+.293,z,.052,.783)
    tube(j,0xb59b6f,x,y+.666,z,.049,.056)
    tube(j,0xc78144,x,y+.51,z,.058,.059)
    tube(j,0x322c29,x,y+.423,z,.057,.063)
   }
   if(!n)continue
   const a=pts[n-1],delta=q.y+q.wire-a.y-a.wire
   const yaw=axial?-PI/2:0,tilt=-Math.atan2(2,delta)
   // Rotate a vertical prism around Z, then about Y onto the line.
   rect(j,0xa59e82,x-(axial?0:1),y+q.wire-delta*.5,z-(axial?1:0),.018,hypot(2,delta),.018,0,yaw,tilt)
   if(n%4===2)for(let h=0;h<3;h++){
    const f=.15+.057*h
    const u=x-(axial?0:2*f),v=z-(axial?2*f:0),w=y+q.wire-delta*f
    tins.push({x:u,y:w,z:v,line,style:(h+n+home.quarter)%3})
   }
  }
 }
 if(!home.lines.length){wireMotion.delete(home);return}
 // Append cans to the existing wire draw. Only the hit strand moves.
 const model=finish(data=>{for(const tin of tins)foodTin(data,tin)})
 parent.add(model)
 const position=j.children[0].geometry.attributes.position
 position.setUsage(T.DynamicDrawUsage)
 wireMotion.set(home,{position,tins,active:false})
 rearm(home)
}

// Hollow steel, folded lips, dark interior and torn paper labels. Each
// cross-section uses the same dent so the damage carries through the print.
const labels=[0x943e2a,0x4c6256,0x91714a]
function foodTin({verts,colors,index},tin){
 const {x,y,z,style,line}=tin
 const drop=.048+style*.013,r=.051-style*.002,h=.128+style*.007
 const shift=line.axial?2:0,ink=new T.Color()
 const start=tin.start=verts.length
 // Profile begins at the tie on the wire and folds back inside the rim.
 const rows=[[0,.095,0x676354],[drop,.095,0x574c38],[drop,1.05,0xb3aa91],
  [drop+.01,.97,0x777769],[drop+.027,.98,labels[style]],
  [drop+h-.038,1,labels[style]],[drop+h-.026,1,0xc3b78d],
  [drop+h-.009,.97,0x777c76],[drop+h,1.055,0xb3b2a0],
  [drop+h,.91,0x473e35],[drop+.063,.86,0x211f1a]]
 const sides=7
 for(let k=0;k<rows.length;k++)for(let i=0;i<sides;i++){
  const [d,radius,col]=rows[k],a=2*PI*i/sides+.43*style
  const torn=(i+style*2)%sides
  const width=r*radius*(torn===2&&k>=4&&k<=6?.82:1)
  const dent=k===5&&torn===1?-.031:0
  const u=verts.length/3,next=i===sides-1?u-i:u+1
  // Downward profile reverses winding relative to an upright loft.
  verts.push(x+width*cos(a),y-d-dent,z+width*sin(a))
  verts[u*3+shift]+=d*.024*(style-1)
  ink.setHex(k>=4&&k<=6&&torn===0?0x767468:k===7&&torn===2?0x6c3926:col)
  ink.multiplyScalar(.75+.18*sin(i*7+k+style))
  colors.push(ink.r,ink.g,ink.b)
  if(k)index.push(u-sides,next-sides,u,u,next-sides,next)
  if(k===rows.length-1&&i>0&&i<sides-1)index.push(u-i,u,next)
 }
 tin.rest=Float32Array.from(verts.slice(start))
}

export function shakeCans(home,elapsed){
 const motion=wireMotion.get(home)
 if(!motion?.active)return
 motion.active=false
 const {position,tins}=motion
 for(const tin of tins){
  const {x,y,z,start,rest,line,style}=tin
  const age=elapsed-line.struck,live=age>=0&&age<1.45
  if(!live&&!tin.moving)continue
  tin.moving=live
  if(live)motion.active=true
  const angle=live?line.sign*(.64-.05*style)*Math.exp(-3.5*age)*sin((14+style*2)*age):0
  const c=cos(angle),s=sin(angle),across=line.axial?0:2,base=line.axial?x:z
  for(let i=0;i<rest.length;i+=3){
   const a=rest[i+across]-base,b=rest[i+1]-y
   position.array[start+i+across]=base+c*a-s*b
   position.array[start+i+1]=y+c*b+s*a
  }
 }
 position.needsUpdate=true
}

export function rearm(home){
 for(const line of home.lines||[]){
  line.contacts=new WeakMap()
  line.struck=-Infinity
 }
 shakeCans(home,0)
}
export function ringWire(home,line,hit,at,sound,waking=false){
 line.struck=at;line.sign=hit.sign
 const motion=wireMotion.get(home)
 if(motion)motion.active=true
 const {x,z}=hit
 sound.cue('tinAlarm',waking?.85:.46,.93+.13*Math.random(),0,{x,y:ground(x,z)+.32,z})
}
export function perimeter(home,p,sound,prev=p,elapsed=p.elapsed){
 if(!home.lines||abs(p.x-home.x)>29||abs(p.z-home.z)>29)return false
 let alarm=false
 for(const l of home.lines){
  const u=(l.axial?p.x:p.z)-l.fixed,v=(l.axial?p.z:p.x)-l.centre
  const hit=sweepWire(l,prev,p,.139),t=hit?.t??1
  // Only player Y is a jump height. NPCs walk at terrain height.
  const y=p.elapsed===undefined?0:(prev.y||0)*(1-t)+(p.y||0)*t
  const contact=l.contacts.get(p)
  const outside=abs(u)>.24||abs(v)>l.half+.21
  // Sweep the boot path so a short stall cannot skip over the strand.
  if(hit&&y<.44){
   if(!contact?.held&&(!contact||elapsed-contact.last>.24)){
    l.contacts.set(p,{held:!outside,last:elapsed})
    ringWire(home,l,hit,elapsed,sound)
    alarm=true
   }else if(contact)contact.held=!outside
  }else if(outside&&contact)contact.held=false
 }
 return alarm
}
// Reverse the same weight transfer on interruption. The gesture can
// continue while standing at a halt without lowering the pelvis.
export function advanceRest(m,seat,dt,halt=false){
 const threat=m.target||m.hit||m.chase
 function step(value,want){
  return want?min(1,value+dt/1.09):max(0,value-dt/(threat?.58:.97))
 }
 // Let the boots turn into place before lowering onto a fixed log.
 const aligned=m.seat?.angle==null||cos(m.facing-m.seat.angle)>.982
 const a=m.restPhase=step(m.restPhase??m.rest??0,seat&&aligned&&!threat)
 const b=m.pausePhase=step(m.pausePhase??0,halt)
 m.rest=a*a*(3-2*a)
 m.pause=b*b*(3-2*b)
}
// The support hand retains the weapon. The other hand leaves the
// actual grip socket, goes to the belt and brings the prop to the mouth.
export function restHand(torso){
 const {root,part,tube,shape,drape,finish}=batch(material)
 const hand=part(root,'Camp glove'),cup=part(hand,'Enamel cup',.037,.017,.047)
 const smoke=part(hand,'Roll-up',.048,.041,.052)
 // The wrist stays inside the palm. A single knuckle fold curls onto
 // the cup wall, with the thumb low enough to pinch the roll-up.
 drape(hand,0x292b29,[
  [-.032,.023,.03,-.005,.014,0,.62],[-.021,.034,.052,-.006,.023,0,.86],
  [.004,.038,.059,-.008,.027,0,1.13],[.03,.036,.054,-.007,.028,0,1.09],
  [.042,.032,.043,.001,.018,0,.92],[.052,.024,.027,.008,.006,0,.75]
 ],.68,6)
 shape(hand,0x3b3935,.022,.009,.079,.031,.042,.018,0,-.35)
 shape(hand,0x4f493f,.028,.044,.009,.026,.015,.017,0,.14,-.19)
 tube(cup,0x45646a,.039,.005,0,.051,.111)
 tube(cup,0xd4c8aa,.039,.061,0,.053,.009)
 tube(cup,0x342119,.039,.066,0,.046,.004)
 tube(cup,0x333f3f,.039,-.05,0,.052,.008)
 tube(smoke,0xeccca3,0,0,-.01,.006,.088,PI/2)
 const cherry=new T.Mesh(glow,white);cherry.position.z=.035;smoke.add(cherry)
 const wisps=Array.from({length:4},()=>new T.Mesh(steam,fog))
 const glove=torso.getObjectByName('hand-1')
 finish();torso.add(root,...wisps)
 const head=torso.getObjectByName('mask'),lip=new T.Vector3(),offset=new T.Vector3()
 const grip={position:hand.position,weight:0},belt=new T.Vector3(-.291,.063,.212)
 function clear(){
  glove.visible=true
  root.visible=cup.visible=smoke.visible=false
  for(const o of wisps)o.visible=false
 }
 function pose(m,t,w){
  grip.weight=T.MathUtils.smoothstep(w,.042,.59)
  if(!grip.weight||m.hp<=0||m.death||m.searchProgress||m.tapeHand||m.reloadProgress){clear();return null}
  const held=T.MathUtils.smoothstep(w,.46,.77),reach=T.MathUtils.smoothstep(w,.52,1)
  const sip=m.index%2===0
  const f=t*(sip?.86:1.03)+(m.phase||0),u=(f%10+10)%10
  const ramp=(a,b)=>minimumJerk(a,b,u)
  const lift=reach*ramp(.4,1.84)*(1-ramp(3.68,5.42))
  const draw=reach*ramp(1.9,2.63)*(1-ramp(3.08,3.62))
  const arc=lift*(1-lift)*4
  root.visible=true;glove.visible=false
  cup.visible=sip&&held>0;smoke.visible=!sip&&held>0
  cup.scale.setScalar(held);smoke.scale.setScalar(held)
  if(head){
   head.rotation.x+=.075*lift-(sip?.192:.085)*draw+.039*reach*ramp(3.8,4.13)*(1-ramp(4.13,4.42))
   lip.set(0,-.062,.109).applyQuaternion(head.quaternion).add(head.position)
  }else lip.set(0,.665,.147)
  hand.rotation.set(sip?-.64*draw:.09*lift,-.16*arc,.1*arc-.06*lift)
  offset.set(sip?.076:.048,sip?.082:.041,sip?-.004:-.002).applyQuaternion(hand.quaternion)
  lip.sub(offset)
  hand.position.set(-.268,.137+.009*sin(1.63*f),.345).lerp(belt,1-held).lerp(lip,lift)
  hand.position.z+=arc*.083
  hand.position.x-=arc*.034
  cherry.scale.setScalar(.58+draw*.75)
  for(let i=0;i<4;i++){
   const o=wisps[i],v=(i*.25+t*.67)%1
   o.visible=!sip&&held>.96
   if(sip)continue
   o.position.set(.048,.041,.087).applyQuaternion(hand.quaternion).add(hand.position)
   o.position.x+=v*(.063*sin(f+v*2)+.058)
   o.position.y+=v*.36;o.position.z+=.072*v
   o.scale.setScalar((.01+.023*v)*(1+.26*draw)*sin(PI*v))
  }
  return grip
 }
 pose.clear=clear
 return pose
}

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
  x:home.x+1.91*sin(a+side),z:home.z+1.91*cos(a+side)
 }))
 home.quarter=turn
 canWires(home,root,land)
 if(!postModels.has(n)){
  const {part,root,shape,rect,tube,finish}=batch(material)
  const base=part(root,'Watch ring')
  for(let i=0;i<11;i++){
   const a=i*2*PI/11
   shape(base,i%2?0x635952:0x49443e,.61*sin(a),.083,.61*cos(a),.22,.15,.159,.12,a,.11*cos(i))
  }
  for(let i=0;i<6;i++){
   const a=i*PI/3
   // Lean split wood in from the stones, with the outer ends on the coals.
   const x=.312*sin(a),z=.312*cos(a)
   const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(-sin(a),.54,-cos(a)).normalize())
   const rot=new T.Euler().setFromQuaternion(q)
   tube(base,i%2?0x35221b:0x652d1b,x,.211,z,.065,.662,rot.x,rot.y,rot.z)
  }
  for(const a of orientations.slice(0,n)){
   const x=1.91*sin(a),z=1.91*cos(a)
   tube(base,0x4b382a,x,.195,z,.208,.93,0,a,PI/2)
   for(const dir of edges){
    tube(base,0xb38558,x+.465*dir*cos(a),.195,z-.465*dir*sin(a),.175,.022,0,a,PI/2)
    tube(base,0x71492e,x+.478*dir*cos(a),.195,z-.478*dir*sin(a),.087,.01,0,a,PI/2)
   }
   rect(base,0x473a32,x,.376,z,.7,.048,.265,0,a)
  }
  const mesh=finish()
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
export function perimeter(home,p,sound,prev=p,elapsed=p.elapsed){
 if(!home.lines||abs(p.x-home.x)>29||abs(p.z-home.z)>29)return false
 let alarm=false
 for(const l of home.lines){
  const u=(l.axial?p.x:p.z)-l.fixed,v=(l.axial?p.z:p.x)-l.centre
  const a=(l.axial?prev.x:prev.z)-l.fixed,b=(l.axial?prev.z:prev.x)-l.centre
  const t=a===u?1:min(1,max(0,a/(a-u))),along=b+(v-b)*t
  // Only player Y is a jump height. NPCs walk at terrain height.
  const y=p.elapsed===undefined?0:(prev.y||0)*(1-t)+(p.y||0)*t
  const contact=l.contacts.get(p)
  const outside=abs(u)>.24||abs(v)>l.half+.21
  // Sweep the boot path so a short stall cannot skip over the strand.
  if(abs(along)<=l.half+.12&&abs(a+(u-a)*t)<.139&&y<.44){
   if(!contact?.held&&(!contact||elapsed-contact.last>.24)){
    l.contacts.set(p,{held:!outside,last:elapsed})
    l.struck=elapsed
    l.sign=u>=a?1:-1
    const motion=wireMotion.get(home)
    if(motion)motion.active=true
    const x=l.axial?l.fixed:l.centre+along,z=l.axial?l.centre+along:l.fixed
    sound.cue('tinAlarm',.46,.93+.13*Math.random(),0,{x,y:ground(x,z)+.32,z})
    alarm=true
   }else if(contact)contact.held=!outside
  }else if(outside&&contact)contact.held=false
 }
 return alarm
}
// A second grip for the off hand. Keep the real rifle and trigger hand
// together while the wrist solver follows the cup or the cigarette.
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
 return (m,t,w)=>{
  const sip=m.index%2===0
  const f=t*(sip?.79:1.1)+m.phase
  const u=min(1,max(0,(sin(f)-.25)*1.9)),a=u*u*(3-2*u)
  root.visible=w>.2;glove.visible=!root.visible
  cup.visible=sip;smoke.visible=!sip
  hand.position.set(-.225+(sip?.134:.176)*a,.14+a*(sip?.467:.471),.361-(sip?.19:.222)*a)
  hand.rotation.set(sip?-.78*a:0,.05-.14*a,.13*a)
  for(let i=0;i<4;i++){
   const o=wisps[i],v=(i*.25+t*.81)%1
   o.visible=root.visible&&!sip
   o.position.copy(hand.position)
   o.position.x+=.039+v*(.071*sin(f)+.064)
   o.position.y+=.037+v*.39;o.position.z+=.091+.071*v
   o.scale.setScalar((.013+.032*v)*sin(PI*v))
  }
  return root.visible?hand.position:null
 }
}

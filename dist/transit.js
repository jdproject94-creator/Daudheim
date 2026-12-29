import {issueFor} from './field-issue.js'
import {gaitClips,gaitPose} from './patrol-clips.js'
import {torStairs} from './stair-profile.js'
import {monument} from './monument.js'
import {sanctuary} from './tor-profile.js'
// Ambient crossings run on simulation time, so reading a dossier or
// pausing the game freezes the transfer and its sound cues together.
import {rollName} from './names.js'
import * as T from './lib/three.module.min.js'
import {patrolModel} from './patrol.js'
import {inTor,safe,rng,ease,LIMIT} from './sector.js'
import {ground,water} from './terrain.js'
import {dist} from './movement.js'

const {sin,cos,PI,abs,min,max,hypot,atan2,exp,random}=Math
const cycle=3.6,gate=sanctuary.z+monument.entry,startZ=-5,pace=1.87
const ramp=(a,b,x)=>ease(a,b,x)
const colors=[0x91fbff,0xe8ffff,0x99c8ff,0xffdea4]

// Transparent effects share the same falloff, with a hard central seam for
// an optical streak. The soft outer aura never writes to the depth buffer.
function gradient(){
 const n=64,a=new Uint8Array(n*n*4)
 for(let i=0;i<n*n;i++){
  const u=(i%n-31.5)/32,v=((i>>6)-31.5)/32,r=u*u+v*v
  a.set([255,255,255,255*max(0,.47*exp(-r*4)+.53*exp(-r*25)-.01)],i*4)
 }
 const map=new T.DataTexture(a,n,n)
 map.magFilter=T.LinearFilter
 map.needsUpdate=true
 return map
}
export function crossing(identity={name:'Obelisk crossing',group:'Templates',team:3}){
 const root=new T.Group(),fx=new T.Group(),actor=patrolModel(3)
 root.name='Field Operative · crossing'
 root.add(actor.root,fx)
 const m={transit:true,stride:0,walk:0,death:0,duck:0,ready:0,recoil:0,phase:2,hit:0,pitch:0}
 const torso=actor.root.getObjectByName('torso')
 // Keep a private uniform on the traveller. Other Field Operatives share
 // their own immutable meshes, including those in the dialogue viewer.
 const edge={value:new T.Vector2(-1,0)},copies=new Map(),surfaces=[]
 let crossingActive=false,receiver
 function transitionFor(original){
  if(!copies.has(original)){
   const mat=original.clone()
   mat.studioSource=original
   mat.onBeforeCompile=s=>{
    original.onBeforeCompile(s)
    s.uniforms.transitEdge=edge
    s.fragmentShader='uniform vec2 transitEdge;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 crossingWorld=cameraPosition-vViewPosition*mat3(viewMatrix);
      vec3 cell=floor(crossingWorld*24.);
      float transitRim=clamp(1.-dot(normal,normalize(vViewPosition)),0.,1.);
      float chipT=fract(sin(dot(cell,vec3(5.58,21.13,10.37)))*153.23);
      float lip=(crossingWorld.y-transitEdge.x)+.17*(chipT-.5);
      if(lip<0.)discard;
      outgoingLight+=vec3(.41,1.,1.)*(1.-smoothstep(.005,.129,lip))*2.4;
      outgoingLight+=vec3(.15,.68,.8)*transitEdge.y*(.1+transitRim*.62+.18*chipT);
      #include <opaque_fragment>`)
   }
   mat.customProgramCacheKey=()=> 'operative-crossing-v3-'+original.customProgramCacheKey()
   copies.set(original,mat)
  }
  return copies.get(original)
 }
 // Bind the selected traveller before compiling the dissolve. A recycled
 // arrival must replace the subject of the transition, including their gear.
 function dress(row){
  for(const entry of surfaces)entry.mesh.material=entry.original
  surfaces.length=0
  crossingActive=false
  actor.dress({...row,team:3})
  actor.root.traverse(o=>{
   if(!o.isMesh||!o.material.isMeshLambertMaterial&&o.material.name!=='StK-47')return
   const entry={mesh:o,original:o.material,transition:transitionFor(o.material)}
   if(o.parent.name==='weapon'&&!o.name)receiver=entry
   surfaces.push(entry)
  })
  for(const [source,mat] of copies)if(!surfaces.some(e=>e.original===source)){
   mat.dispose()
   copies.delete(source)
  }
  return actor.head
 }
 dress(identity)
 const additive={transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}
 const light=new T.MeshBasicMaterial({...additive,color:0xb1f5ff})
 const corona=new T.MeshBasicMaterial({...additive,color:0x77d5f2})
 function solid(name,geometry,material){
  const mesh=new T.Mesh(geometry,material)
  mesh.name=name
  fx.add(mesh)
  return mesh
 }
 const map=gradient()
 function halo(color){
  const sprite=new T.Sprite(new T.SpriteMaterial({...additive,map,color}))
  fx.add(sprite)
  return sprite
 }
 const mist=halo(0x52cbe7),flare=halo(0xffefc5),ray=halo(0xc5ffff)
 const shadow=new T.Mesh(new T.PlaneGeometry(1.5,1.1),new T.MeshBasicMaterial({map,color:0x080b0b,transparent:true,opacity:.77,depthWrite:false}))
 shadow.rotation.x=-PI/2
 shadow.position.y=.036;root.add(shadow)
 // Split rings echo the narrow annulus at hand height on the obelisk.
 // Both sides of the silhouette catch the rising horizontal wave.
 const shock=solid('Shock front',new T.RingGeometry(.975,1,42),corona)
 const horizon=solid('Threshold',new T.RingGeometry(.91,1,40),light)
 const orbit=solid('Corona',new T.RingGeometry(.972,1,28,1,.9,4.88),corona)
 const core=solid('Fold',new T.OctahedronGeometry(1),light)
 const spindle=solid('Seam',new T.OctahedronGeometry(1),corona)
 shock.rotation.x=horizon.rotation.x=-PI/2
 const count=102,seed=rng(7683),parts=[],obj=new T.Object3D()
 const scatter=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(additive),count)
 scatter.name='Basalt splinters'
 scatter.instanceMatrix.setUsage(T.DynamicDrawUsage)
 scatter.frustumCulled=false
 fx.add(scatter)
 for(let i=0;i<count;i++){
  parts.push({a:seed()*PI*2,r:.43+seed()*1.42,y:seed(),s:.008+.027*seed(),lag:seed()*.25})
  scatter.setColorAt(i,new T.Color(colors[i%4]))
 }
 function set(t,walk,stride,transfer=-1,inbound=false,route){
  const active=transfer>=0&&transfer<cycle
  const age=inbound?cycle-transfer:transfer
  const u=active?ramp(.82,1.81,age):0
  const warm=active?ramp(.1,1.39,age)*(1-ramp(1.76,2.9,age)):0
  const flash=active?exp(-((age-1.74)**2)*39):0
  actor.root.visible=u<1
  actor.head.visible=u<.74
  fx.visible=active&&age<3.31
  // During the transfer retain the authored upright arrival and tape work.
  // Walkers use the same solved legs in Messel, at The Tor and on roads.
  m.poseNear=!active
  m.footGround=route?ground:null
  m.footStairs=route?.footStairs
  if(route){
   m.x=route.x;m.z=route.z;m.root=root;m.facing=route.angle
   m.travelX=route.travelX;m.travelZ=route.travelZ
   m.id=route.start
  }
  m.rifle=route?.rifle
  m.tapeHand=inbound
  m.stride=stride;m.walk=walk
  m.duck=inbound?warm*.85:0
  m.ready=inbound?.26+.46*warm:.14
  actor.pose(m,t)
  torso.rotation.x+=.11*warm
  actor.root.position.y=.17*warm
  shadow.material.opacity=.75*(1-u)
  shadow.visible=u<1
  // The seam clips in world space. Return the normal patrol materials
  // before handing off the rig, so a descent or fall can't meet it again.
  // The arrival pool may switch rifles in the same receiver mesh.
  if(receiver&&receiver.mesh.material!==receiver.original&&receiver.mesh.material!==receiver.transition){
   receiver.original=receiver.mesh.material
   receiver.transition=transitionFor(receiver.original)
   if(active)receiver.mesh.material=receiver.transition
  }
  if(active!==crossingActive){
   for(const s of surfaces)s.mesh.material=active?s.transition:s.original
   crossingActive=active
  }
  if(active)edge.value.set(root.position.y-.23+2.57*u,warm)
  if(!fx.visible)return
  const cut=-.06+2.23*u
  const strength=.63*warm+flash
  const spread=ramp(1.6,3.25,age)
  light.opacity=warm*.94
  corona.opacity=.4*warm+.57*flash+.32*sin(PI*spread)
  shock.position.y=.058
  shock.scale.setScalar(.63+.34*warm+1.65*spread)
  orbit.position.set(0,1.04,-.42)
  orbit.rotation.set(.21*sin(age*4),.53*sin(age*2),age*3.5)
  orbit.scale.setScalar(.22+.81*warm+.31*flash)
  horizon.position.y=max(.074,cut)
  horizon.scale.setScalar(.21+.59*warm+.37*flash)
  const y=1.08+.13*sin(age*4)
  core.position.set(0,y,0)
  core.scale.set(.069*flash+.009*warm,.43*warm+1.45*flash,.044*flash+.014*warm)
  spindle.position.copy(core.position)
  spindle.scale.set(.13*flash+.02*warm,.92*warm+1.63*flash,.081*flash+.03*warm)
  mist.position.copy(core.position)
  mist.scale.set(2.8+flash,4.6+2*flash,1)
  mist.material.opacity=.48*warm+.35*flash
  ray.position.set(0,y,.02)
  ray.scale.set(.35+1.11*flash,4.4+3*flash,1)
  ray.material.opacity=strength
  flare.position.set(0,y,.03)
  flare.scale.set(3.7+6.8*flash,.1+flash*.26,1)
  flare.material.opacity=.22*warm+1.05*flash
  // Gold and blue chips first fall inward. At the instant the contour
  // closes they reverse direction and spread in a rising spiral.
  for(let i=0;i<count;i++){
   const {a,r,y,s,lag}=parts[i]
   const rise=ramp(.12+lag,1.79,age),burst=ramp(1.61+lag,3.03+lag,age)
   const angle=a+2.2*rise+1.67*burst
   const radius=r*(1.08-.98*rise+.97*burst)
   const scale=s*(sin(PI*rise)+sin(PI*burst)+.27*warm)
   obj.position.set(sin(angle)*radius,.12+1.54*y+rise*(1-y)*.88+burst*(y-.28)*2.17,cos(angle)*radius)
   obj.rotation.set(.58*cos(a)+burst,a,.29*sin(a)+.95*burst)
   obj.scale.set(scale,scale*(i%3===0?6.3:2.2),scale)
   obj.updateMatrix();scatter.setMatrixAt(i,obj.matrix)
  }
  scatter.instanceMatrix.needsUpdate=true
 }
 return {root,set,body:actor.root,model:actor,shadow,dress}
}
export function crossingPreview(){
 const {root,set,model,shadow}=crossing()
 const m={poseNear:true,hit:0,recoil:0,death:0}
 const focus={at:[0,1.1,0],distance:7.2}
 return {root,yaw:-.37,groundY:0,views:{Departure:focus,Arrival:focus},dispose:model.dispose,clips:{Departure:cycle,Arrival:cycle,...gaitClips},pose(clip,t){
  if(typeof clip==='number'){t=clip%(2*cycle);clip=t>=cycle?'Arrival':'Departure';t%=cycle}
  if(gaitClips[clip]){
   set(0,0,0)
   shadow.visible=false
   model.pose(m,gaitPose(m,clip,t))
  }else set(t,0,t*7,t,clip==='Arrival')
 }}
}

export function transit(scene,phys,sound,ui,life,footStairs=torStairs){
 const clock=()=>145+random()*129
 let last=-Infinity,nextExit,nextEntry,outerAge=0
 // Register both rigs before the one-time recognition scan. Binding the
 // identity to the body hides it when only the residual corona is visible.
 function person(name,role){
  const info={name,role,faction:'Merc',gender:name==='Mira Klein'?1:0,group:'Crossings',team:3}
  const o=crossing(info)
  o.info=info
  if(!life||name==='Mira Klein'){
   o.body.userData.contact=o.info
  }
  o.root.visible=false
  scene.add(o.root)
  return {...o,footStairs,alive:false,crossing:true,human:true,ally:true}
 }
 const outbound=person('Mira Klein','Bound for Messel'),inbound=person('Jan Werner','New crossing')
 // Hand the very same body to the patrol simulation when the flash clears.
 // Reserve its slot before the one-time hit and identification lists are made.
 if(life)life.list.push(Object.assign(inbound,{arrival:true,human:true,road:true,team:3,active:false,hp:0,ally:true,phase:2,head:inbound.model.head}))

 function start(o,x,z,angle,t){
  Object.assign(o,{alive:true,x,z,angle,start:t,sounded:false,travel:0,turn:1,atGate:null})
  if(o===inbound){
   const gender=random()<.48?1:0
   Object.assign(o.info,{gender,name:rollName(gender,o.info.name),arrival:true})
   o.head=o.dress(o.info)
   o.serial=(o.serial||0)+1
   if(o.lite)o.lite.root.visible=false
   o.body.visible=o.shadow.visible=true
  }
  o.rifle=issueFor(o.serial||0)
  o.root.rotation.y=angle
  o.body.visible=o===outbound
  phys.crowd?.join(o)
 }
 function open(x,z){
  return abs(x)<LIMIT-1&&abs(z)<LIMIT-1&&!safe(x,z)&&!phys.blocked(x,z,.44)&&water(x,z)<.16
 }
 function landing(p,t){
  // Check the point itself, its sightline, and a few steps of walkable
  // terrain. Never materialise through the roof of a bunker or in a tree.
  for(let i=0;i<18;i++){
   const yaw=p.yaw+random()*.84-.42,d=14+random()*14
   const x=p.x-sin(yaw)*d,z=p.z-cos(yaw)*d
   if(!open(x,z)||phys.blocked(x,z,1.42)||!phys.clear(p,{x,z}))continue
   if(abs(atan2(ground(x,z)-ground(p.x,p.z)-.51,d)-p.pitch)>.45)continue
   const angle=yaw+PI+(random()<.5?1:-1)*(.61+random()*.68)
   let pass=true
   for(let r=.6;r<6;r+=.6)if(!open(x+r*sin(angle),z+r*cos(angle))){pass=false;break}
   if(!pass)continue
   start(inbound,x,z,angle,t)
   return true
  }
  return false
 }
 function draw(o,p,t,walk,phase,arrival){
  const obj=o.root,d=dist(p,o)
  obj.visible=d<139
  if(!obj.visible)return
  obj.position.set(o.x,ground(o.x,o.z),o.z)
  obj.rotation.y=o.angle
  o.set(t,walk,o.travel*(2*PI/1.3),phase,arrival,o)
  if(phase>=.56&&!o.sounded&&d<88){
   o.sounded=true
   const pan=(cos(p.yaw)*(o.x-p.x)-sin(p.yaw)*(o.z-p.z))/max(1,d)
   sound.cue('threshold',min(.68,12/(d+3)),arrival?1.18:.86,pan,o)
   if(d<39)ui.notify(arrival?'A Field Operative is crossing into Daudheim.':o.info.name+' is heading home to Messel.')
  }
 }
 function update(p,t){
  const now=p.elapsed
  if(now<last||now-last>24){
   outbound.alive=inbound.alive=false
   nextExit=now+5+random()*7
   nextEntry=58+random()*72;outerAge=0
  }
  const dt=min(.12,max(0,now-last))
  last=now
  outbound.root.visible=false
  if(!inbound.active)inbound.root.visible=false
  if(p.inMessel||p.opening||p.hp<=0)return
  if(inTor(p.x,p.z)&&now>=nextExit&&!outbound.alive){
   start(outbound,0,startZ,PI,now)
   nextExit=now+clock()
  }
  if(outbound.alive){
   const o=outbound
   let walk=0
   if(o.atGate===null){
    const fromX=o.x,fromZ=o.z,d=hypot(o.x,o.z-gate)
    const f=min(1,pace*dt/max(.001,d))
    phys.move(o,-o.x*f,(gate-o.z)*f,.31)
    const moved=hypot(o.x-fromX,o.z-fromZ)
    o.travelX=moved?(o.x-fromX)/moved:0
    o.travelZ=moved?(o.z-fromZ)/moved:0
    const prior=o.travel
    o.travel+=moved
    if(moved>0)sound.npcStep?.(o,prior*(2*PI/1.3),o.travel*(2*PI/1.3))
    walk=min(1,moved/max(.0001,pace*dt))*ramp(.02,.78,d)
    if(d<.065)o.atGate=now
   }
   const phase=o.atGate===null?-1:now-o.atGate
   if(phase>=cycle)o.alive=false
   else draw(o,p,t,walk,phase,false)
  }
  if(!safe(p.x,p.z)&&!p.scene){
   outerAge+=dt
   if(outerAge>=nextEntry&&!inbound.alive&&!inbound.active)nextEntry=outerAge+(landing(p,now)?clock():8)
  }
  if(inbound.alive){
   const o=inbound,age=now-o.start,d=dist(p,o)
   if(d>94||age>41&&d>42&&!phys.clear(p,o)){o.alive=false;return}
   if(life&&age>=cycle){
    o.alive=false
    o.set(t,0,0)
    o.shadow.position.y=.02
    life.receive(o,p,t)
    return
   }
   const speed=1.81*dt*ramp(cycle-.56,cycle+.4,age),previous=o.travel
   if(speed>0){
    for(const turn of [0,.55,-.55,1.14,-1.14,1.72,-1.72,2.48,PI]){
     const a=o.angle+turn*o.turn
     if(!open(o.x+.89*sin(a),o.z+.89*cos(a)))continue
     o.angle=a
     if(turn)o.turn=turn<0?-o.turn:o.turn
     break
    }
    const x=o.x+speed*sin(o.angle),z=o.z+speed*cos(o.angle)
    if(open(x,z)){
     const ox=o.x,oz=o.z
     phys.move(o,x-ox,z-oz,.31)
     o.travel+=hypot(o.x-ox,o.z-oz)
    }
   }
   if(o.travel>previous)sound.npcStep?.(o,previous*(2*PI/1.3),o.travel*(2*PI/1.3))
   draw(o,p,t,min(1,(o.travel-previous)/max(.0001,1.81*dt)),age,true)
  }
 }
 update.travellers=[outbound,inbound]
 return update
}

import {throughGate,steps} from './gate-walk.js'
import {sanctuary} from './tor-profile.js'
import {issueFor} from './field-issue.js'
import {gaitClips,gaitPose} from './patrol-clips.js'
import {torStairs} from './stair-profile.js'
import {passageSeconds as cycle} from './tor-return.js'
// Ambient crossings run on simulation time, so reading a dossier or
// pausing the game freezes the transfer and its sound cues together.
import {rollName} from './names.js'
import * as T from './lib/three.module.min.js'
import {patrolModel} from './patrol.js'
import {arrivalSmoke} from './arrival-smoke.js'
import {safe,ease,LIMIT} from './sector.js'
import {ground,water} from './terrain.js'
import {dist} from './movement.js'

const {sin,cos,PI,abs,min,max,hypot,atan2,exp,random}=Math
const ramp=(a,b,x)=>ease(a,b,x)
// The timer advances only in the field. A blocked landing still retries
// after eight seconds, and there is only one incoming patrol slot.
export function arrivalDelay(first,roll=random()){
 return 1.2*(first?58+72*roll:145+129*roll)
}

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
export function crossing(identity={name:'Obelisk crossing',group:'Templates',team:3},field=false){
 const root=new T.Group(),actor=patrolModel(3)
 root.name='Field Operative · crossing'
 root.add(actor.root)
 const m={transit:true,stride:0,walk:0,death:0,duck:0,ready:0,recoil:0,phase:2,hit:0,pitch:0}
 function dress(row){
  actor.dress({...row,team:3})
  return actor.head
 }
 dress(identity)
 // Register the incoming cloud with the initial scene upload. Neither
 // the Messel queue nor the departing rig needs a copy.
 const smoke=field?arrivalSmoke():null
 if(smoke)root.add(smoke)
 const map=gradient()
 const shadow=new T.Mesh(new T.PlaneGeometry(1.5,1.1),new T.MeshBasicMaterial({map,color:0x080b0b,transparent:true,opacity:.77,depthWrite:false}))
 shadow.rotation.x=-PI/2
 shadow.position.y=.036;root.add(shadow)
 function set(t,walk,stride,transfer=-1,inbound=false,route){
  // Only the open field needs a cloud. The physical arches have their
  // own veil. Keep the whole rig hidden until the smoke covers it.
  const active=!!smoke&&!route?.gate&&transfer>=0&&transfer<cycle
  const age=inbound?transfer:cycle-transfer
  if(active){
   smoke.material.uniforms.age.value=age
   smoke.material.uniforms.variation.value=(route?.serial||0)*7.19
   // The smoke stays where it formed as the operative steps out of it.
   if(route){
    smoke.position.set(route.landX-route.x,route.landY-root.position.y,route.landZ-route.z)
    smoke.position.applyAxisAngle(T.Object3D.DEFAULT_UP,-route.angle)
   }
  }
  if(smoke)smoke.visible=active
  actor.root.visible=!active||age>=1.24
  shadow.visible=actor.root.visible
  shadow.material.opacity=.75*(active?ramp(1.24,2.12,age):route?.gate?1-ramp(.0,.24,route.lift):1)
  if(!actor.root.visible)return
  m.poseNear=true
  m.footGround=route?(route.footGround||ground):null
  m.footStairs=route?.footStairs
  if(route){
   m.x=route.x;m.z=route.z;m.root=root;m.facing=route.angle
   m.travelX=route.travelX;m.travelZ=route.travelZ
   m.seek=!!route.seek
   m.id=route.start
  }
  m.rifle=route?.rifle
  m.tapeHand=inbound
  m.stride=stride;m.walk=walk
  m.duck=active?.29*(1-ramp(1.3,2.22,age)):0
  m.ready=inbound?.26:.14
  actor.pose(m,t)
 }
 return {root,set,body:actor.root,model:actor,shadow,dress}
}
export function crossingPreview(){
 const {root,set,model,shadow}=crossing(undefined,true)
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
 let last=-Infinity,passage,nextEntry,outerAge=0
 // Register both rigs before the one-time recognition scan. Binding the
 // identity to the body hides it when only the smoke is visible.
 function person(name,role,departing=false){
  const info={name,role,faction:'Merc',group:'Crossings',team:3}
  const o=crossing(info,!departing)
  o.info=info
  if(!life||departing){
   o.body.userData.contact=o.info
  }
  o.root.visible=false
  scene.add(o.root)
  return {...o,footStairs,alive:false,crossing:true,human:true,ally:true}
 }
 const outbound=person('Field Operative','Bound for Messel',true),inbound=person('Jan Werner','New crossing')
 // Hand the very same body to the patrol simulation when the smoke clears.
 // Reserve its slot before the one-time hit and identification lists are made.
 if(life)life.list.push(Object.assign(inbound,{arrival:true,human:true,road:true,team:3,active:false,hp:0,ally:true,phase:2,head:inbound.model.head}))

 function start(o,x,z,angle,t){
  Object.assign(o,{alive:true,x,z,angle,start:t,sounded:false,travel:0,turn:1})
  if(o===inbound){
   o.landX=x;o.landY=ground(x,z);o.landZ=z
   o.travelX=o.travelZ=0
   const gender=random()<.48?1:0
   Object.assign(o.info,{gender,name:rollName(gender,o.info.name),arrival:true})
   o.head=o.dress(o.info)
   o.serial=(o.serial||0)+1
   if(o.lite)o.lite.root.visible=false
   o.shadow.visible=true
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
   if(phys.crowd?.neighbor({r:.34,y:ground(x,z),h:1.8},x,z,0,0))continue
   if(abs(atan2(ground(x,z)-ground(p.x,p.z)-.51,d)-p.pitch)>.45)continue
   const angle=yaw+PI+(random()<.5?1:-1)*(.61+random()*.68)
   let pass=true
   let y=ground(x,z)
   for(let r=.6;r<6;r+=.6){
    const u=x+r*sin(angle),v=z+r*cos(angle),h=ground(u,v)
    if(!open(u,v)||abs(h-y)>.36){pass=false;break}
    y=h
   }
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
  obj.position.set(o.x,ground(o.x,o.z)+(o.lift||0),o.z)
  obj.rotation.y=o.angle
  o.set(t,walk,o.travel*(2*PI/1.3),phase,arrival,o)
  if(phase>=(arrival?.12:.96)&&!o.sounded&&d<88){
   o.sounded=true
   const pan=(cos(p.yaw)*(o.x-p.x)-sin(p.yaw)*(o.z-p.z))/max(1,d)
   // The sound belongs to the opening, even after the walker moves on.
   if(arrival)sound.cue('hazeField',min(.52,9/(d+3)),.96+.02*(o.serial%5),pan,{x:o.landX,y:o.landY+1.1,z:o.landZ})
   else sound.cue('hazeOut',min(.4,9/(d+3)),.97,pan,{x:0,y:ground(0,sanctuary.z)+1.9,z:sanctuary.z+2.3})
   if(d<39)ui.notify(arrival?'A Field Operative is crossing into Daudheim.':o.info.name+' is heading home to Messel.')
  }
 }
 function update(p,t){
  update.wake=0
  const now=p.elapsed
  if(now<last||now-last>24||p.inMessel){
   outbound.alive=inbound.alive=false
   passage=null
   nextEntry=arrivalDelay(true);outerAge=0
  }
  const dt=min(.12,max(0,now-last))
  last=now
  outbound.root.visible=false
  if(!inbound.active)inbound.root.visible=false
  if(p.inMessel||p.opening||p.hp<=0)return
  // Only the road simulation can transfer an operative. The private
  // stair rig takes the last live position, face, kit and rifle.
  const event=p.life?.passage,phase=event?now-event.at:-1
  if(phase>=0&&phase<cycle){
   if(event!==passage){
    passage=event
    Object.assign(outbound.info,{name:event.name,group:event.group,detail:event.detail})
    outbound.head=outbound.dress(outbound.info)
    start(outbound,event.x,event.z,event.angle,event.at)
    outbound.rifle=event.rifle
    outbound.sounded=phase>1.06
   }
   const v=throughGate(event.z-sanctuary.z,phase)
   const o=outbound,weight=ramp(0,.85,phase)
   const prev=o.travel
   o.x=event.x*(1-weight);o.z=sanctuary.z+v.d
   o.angle=event.angle+atan2(sin(PI-event.angle),cos(PI-event.angle))*weight
   o.gate=true;o.lift=v.lift;o.travel=v.travel;o.travelX=0;o.travelZ=-1
   update.wake=v.wake
   if(!v.hidden){
    o.alive=true
    if(v.travel>prev&&v.travel-prev<.35){
     const stride=PI*(steps.edge-v.d)/steps.run
     sound.npcStep?.(o,stride-PI*(v.travel-prev)/steps.run,stride)
    }
    draw(o,p,t,v.walk,phase,false)
   }else o.alive=o.body.visible=false
  }else outbound.alive=false
  if(!safe(p.x,p.z)&&!p.scene){
   outerAge+=dt
   if(outerAge>=nextEntry&&!inbound.alive&&!inbound.active)nextEntry=outerAge+(landing(p,now)?arrivalDelay(false):8)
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
   const speed=1.51*dt*ramp(1.78,2.57,age)*(1-ramp(3.18,cycle,age)),previous=o.travel
   if(speed>0){
    const ox=o.x,oz=o.z
    for(const turn of [0,.55,-.55,1.14,-1.14,1.72,-1.72,2.48,PI]){
     const a=o.angle+turn*o.turn
     if(!open(o.x+.89*sin(a),o.z+.89*cos(a)))continue
     o.angle=a
     if(turn)o.turn=turn<0?-o.turn:o.turn
     break
    }
    const x=o.x+speed*sin(o.angle),z=o.z+speed*cos(o.angle)
    if(open(x,z)){
     phys.move(o,x-ox,z-oz,.31)
     o.travel+=hypot(o.x-ox,o.z-oz)
    }
    o.travelX=o.x-ox;o.travelZ=o.z-oz
   }
   if(o.travel>previous)sound.npcStep?.(o,previous*(2*PI/1.3),o.travel*(2*PI/1.3))
   draw(o,p,t,min(1,(o.travel-previous)/max(.0001,1.51*dt)),age,true)
  }
 }
 update.travellers=[outbound,inbound]
 return update
}

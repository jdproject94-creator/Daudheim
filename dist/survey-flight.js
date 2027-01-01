import {tracerPool,muzzleJet,ignite} from './discharge.js'
import * as T from './lib/three.module.min.js'
import {retrieval} from './road-news.js'
import {batch} from './body-mesh.js'
import {ground,water} from './terrain.js'
import {magazine} from './ballistics.js'
import {safe} from './sector.js'
import {stone} from './crossing.js'
const {cos,sin,min,max,PI,random,hypot}=Math
const tar=0x1c272c,steel=0x515d61,light=0xd9ddd2,blue=0x347b8d
const shell=new T.MeshLambertMaterial({vertexColors:true,flatShading:true})
const led=new T.MeshBasicMaterial({color:0xff6449})
const V=(...a)=>new T.Vector3(...a)
export function scoutDrone(){
 const {root,part,rect,tube,shape,finish}=batch(shell)
 const body=part(root,'Altland • Luchs'),gimbal=part(root,'Optical pod',0,-.135,.18)
 rect(body,tar,0,.006,0,.305,.129,.546)
 shape(body,light,0,.059,0,.205,.108,.294)
 rect(body,blue,0,.141,0,.109,.031,.24)
 const rotors=[]
 for(const s of [-1,1]){
  rect(body,steel,s*.162,.003,0,.04,.097,.296)
  tube(body,tar,s*.21,-.166,0,.016,.482,PI/2)
  for(const q of [-1,1]){
   const x=s*.432,z=q*.336
   rect(body,steel,x*.56,.009,z*.56,.072,.057,.525,0,s*q*.909)
   tube(body,tar,x,.041,z,.078,.134)
   tube(body,q>0?blue:0xe08c37,x,.071,z,.079,.031)
   rect(body,steel,s*.188,-.086,q*.14,.028,.171,.024,0,0,s*.254)
   // Retain a visible bearing between the motor cap and rotating blades.
   tube(body,steel,x,.126,z,.028,.054)
   const blade=part(root,'rotor',x,.136,z)
   rect(blade,tar,0,0,0,.514,.01,.039)
   for(const n of [-1,1])rect(blade,light,n*.236,0,0,.045,.011,.04)
   rotors.push(blade)
  }
 }
 shape(gimbal,steel,0,0,0,.121,.104,.12)
 tube(gimbal,tar,0,0,.087,.071,.115,PI/2)
 tube(gimbal,blue,0,0,.146,.054,.014,PI/2)
 tube(gimbal,0x99e6de,0,0,.155,.021,.007,PI/2)
 const rec=new T.Mesh(new T.BoxGeometry(.023,.017,.017),led)
 gimbal.add(rec);rec.position.set(.082,.031,.079)
 const amber=0xd9983a,claws=[]
 // Twin rails and articulated, inward-curling tines. The upper links
 // telescope down before the three knuckles on each pad close on the rock.
 for(const s of [-1,1]){
  rect(body,light,s*.185,.049,0,.038,.034,.276)
  rect(body,amber,s*.207,.042,-.052,.01,.044,.129)
  tube(body,steel,s*.108,-.107,-.056,.047,.16)
  const slide=part(root,'Extraction rail',s*.108,-.131,-.056)
  tube(slide,steel,0,-.158,0,.032,.345)
  tube(slide,amber,0,-.293,0,.039,.046)
  const palm=part(root,'Gripper',s*.108,-.165,-.056)
  tube(palm,tar,0,0,0,.046,.183,PI/2)
  rect(palm,amber,s*.063,-.072,0,.067,.218,.107,0,0,s*.76)
  for(const dz of [-.076,0,.076]){
   rect(palm,steel,s*.139,-.23,dz,.04,.19,.04,0,0,s*.12)
   rect(palm,amber,s*.097,-.348,dz,.044,.129,.04,0,0,-s*.94)
   rect(palm,tar,s*.043,-.393,dz,.048,.04,.04)
  }
  claws.push({s,slide,palm})
 }
 // Front shutter lifts as the telescoping barrel emerges above the optics.
 const cap=part(root,'Shutter',0,.09,.28)
 rect(cap,steel,0,-.049,.01,.136,.11,.024)
 rect(cap,amber,0,-.049,.024,.102,.027,.003)
 const barrel=part(root,'Security barrel',0,.037,.25)
 tube(barrel,steel,0,0,.081,.045,.189,PI/2)
 tube(barrel,tar,0,0,.231,.027,.183,PI/2)
 tube(barrel,amber,0,0,.281,.034,.033,PI/2)
 tube(barrel,steel,0,0,.346,.042,.091,PI/2)
 tube(barrel,tar,0,0,.393,.027,.009,PI/2)
 const flash=muzzleJet(barrel)
 flash.position.z=.3975
 const cargo=new T.Mesh(new T.IcosahedronGeometry(.149),new T.MeshBasicMaterial({color:0x80e6ff}))
 cargo.visible=false;root.add(cargo)
 finish()
 function spin(t,filming=true){
  for(let j=0;j<4;j++)rotors[j].rotation.y=(j===1||j===2?-1:1)*t*127+j*.42
  rec.visible=filming&&sin(t*6.6)>.06
 }
 function deploy(down,closed,armed){
  for(const {s,slide,palm} of claws){
   slide.scale.y=.13+.87*down
   palm.position.y=-.131-.333*slide.scale.y
   palm.rotation.z=s*((1-closed)*((1-down)*1.29+down*.37)-.166*closed)
  }
  cargo.position.set(0,-.131-.333*claws[0].slide.scale.y-.256,-.056)
  cap.rotation.x=-1.57*min(1,armed*3)
  barrel.visible=armed>.29;barrel.scale.z=max(.02,(armed-.29)/.71)
 }
 deploy(0,0,0)
 return {root,spin,gimbal,rotors,barrel,flash,cargo,deploy}
}

const clamp=x=>min(1,max(0,x))
function smooth(a,b,x){const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}

// Reuse the rifle's swept projectile pool. The player proxy follows
// crouching and jumping, with armour applied to the actual impact region.
function countermeasure(scene,phys,sound,d,strikes,waterFX){
 const torso=V(),forward=V(0,0,-1)
 const ray=new T.Ray(),sphere=new T.Sphere(),hit=V(),muzzle=V(),initial=V()
 const pose={position:V(),quaternion:new T.Quaternion()}
 const gun={velocity:373,drag:.004,pen:17,dmg:14}
 let p
 const pilot={active:true,type:'player',human:true,hp:1,root:{visible:true,position:V()},
  head:{getWorldPosition(out){return out.copy(pilot.root.position).addScaledVector(up,1.57-.57*(p.stance||0))}}}
 const up=V(0,1,0)
 const trail=tracerPool(scene,2)
 let heat=0,air=0
 function test(center,radius){
  sphere.set(center,radius)
  return ray.intersectSphere(sphere,hit)?hit.distanceTo(ray.origin):Infinity
 }
 function hurt(m,damage,title){
  if(p.hurt>.4||p.hp<=0||safe(p.x,p.z))return
  const head=title==='Headshot'
  // Retain the equipped plate result but limit the compact round
  // to a smaller critical multiplier than a full-power rifle.
  if(head)damage*=1.4/3.3
  const before=p.hp
  p.hp=max(0,p.hp-max(1,Math.round(damage*(1-.004*(p.armor||0)))))
  p.hurt=.51;p.shake=max(p.shake||0,.027)
  p.shotFrom={x:initial.x,z:initial.z,damage:before-p.hp}
  sound.hurt(p,before-p.hp,'shot')
 }
 const rounds=magazine(phys,[pilot],ray,test,(distance,blood,head,hit)=>{
  strikes?.surface(ray,distance,hit,.72,blood||hit.kind==='plate')
 },hurt,(ray,length)=>waterFX?.crossing?.(ray,length))
 function tick(player,dt){
  if(!d.active&&air<=0)return
  p=pilot.player=player
  pilot.root.position.set(p.x,ground(p.x,p.z)+(p.y||0)+(p.floatY||0),p.z)
  torso.copy(pilot.root.position).addScaledVector(up,1.16-.44*(p.stance||0))
  heat-=dt
  trail.advance(dt)
  ignite(d.flash,.044-heat,air,.68)
  if(air>0){
   for(let rest=dt;rest>0;rest-=.017)rounds.update(min(.017,rest))
   air-=dt
  }
 }
 function fire(){
  if(safe(p.x,p.z)||p.hp<=0)return false
  d.barrel.getWorldPosition(muzzle)
  ray.origin.copy(muzzle);ray.direction.subVectors(torso,muzzle)
  const len=ray.direction.length()
  if(len>36||len<.1)return false
  ray.direction.normalize()
  if(phys.trace(ray,len)<len-.01)return false
  // Look through the muzzle socket, so a tree between the aircraft
  // and the barrel cannot be shot through from the other side.
  initial.copy(muzzle)
  d.barrel.lookAt(torso)
  d.flash.getWorldPosition(pose.position)
  pose.quaternion.setFromUnitVectors(forward,ray.direction)
  rounds.fire(gun,.049+.035*(p.sprint||0),pose)
  trail.emit(pose.position,ray.direction,pose.position.distanceTo(torso),gun.velocity,.021)
  air=.65;heat=.044;ignite(d.flash,0,air,.68)
  sound.cue('pm',min(.34,4/(len+4)),1.17,0,muzzle)
  return true
 }
 return {tick,fire,clear(){rounds.clear();trail.clear();air=heat=0;d.flash.visible=false}}
}

function wreck(scene){
 const shards=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),32)
 const fire=new T.Mesh(new T.IcosahedronGeometry(1),new T.MeshBasicMaterial({color:0xffbd60,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 const temp=new T.Object3D(),base=V()
 const speeds=Array.from({length:32},(_,i)=>{
  shards.setColorAt(i,new T.Color([0xffc252,0xff8b39,0x493531,0xa5b3b5][i%4]))
  return V(random()-.5,random()-.14,random()-.5).multiplyScalar(6.52)
 })
 shards.visible=fire.visible=false;shards.frustumCulled=false;scene.add(shards,fire)
 let life=0
 function update(dt){
  if(life<=0)return
  life=max(0,life-dt);const t=1.17-life
  fire.visible=t<.32;shards.visible=life>0
  fire.scale.setScalar(.19+1.08*smooth(0,.35,t));fire.material.opacity=1-smooth(.07,.32,t)
  speeds.forEach((v,i)=>{
   temp.position.copy(base).addScaledVector(v,t)
   temp.position.y-=4.9*t*t
   temp.rotation.set(t*8,i*3+t*12,t*6)
   temp.scale.set(.049,.034,.147).multiplyScalar(clamp(life*2))
   temp.updateMatrix()
   shards.setMatrixAt(i,temp.matrix)
  })
  shards.instanceMatrix.needsUpdate=true
 }
 return {update,blast(pos){fire.position.copy(pos);base.copy(pos);life=1.17;update(0)}}
}

// One airframe in the local sector at a time. Persist the flight and the
// keys reserved on launch, never THREE objects, even halfway through a grab.
export function surveyFlight(scene,land,sound,ui){
 const d=scoutDrone(),fx=wreck(scene)
 const {root,gimbal,cargo,spin,deploy}=d
 const info={drone:true,name:'Luchs',faction:'Altland',role:'Government retrieval drone',
  detail:'Collects common surface artifacts. It fires if you take one first.',hostile:false}
 Object.assign(d,{drone:true,type:'drone',head:gimbal,info,name:'Luchs',radius:.32})
 scene.add(root)
 const aim=V(),pos=V(),goal=V()
 let weapon,phys,hum=0,check=0
 function bind(collision,strikes){phys=collision;weapon=countermeasure(scene,phys,sound,d,strikes,land.waterFX)}
 function reset(){
  root.visible=d.active=cargo.visible=false
  d.hp=0;hum=check=0
  weapon?.clear();fx.update(2)
 }
 reset()
 function phase(m,mode){
  m.phase=mode;m.age=0;m.ax=m.x;m.ay=m.y;m.az=m.z
 }
 function retire(state){
  state.mission=null
  d.active=root.visible=cargo.visible=false
 }
 function depart(m,yaw){
  // Plan from the actual pickup point. Keeping this leg in the saved
  // mission also lets the player intercept it beyond the original Wunder.
  phase(m,'leave')
  if(!m.loaded){m.angle+=PI*.91;return}
  const dx=stone.x-m.x,dz=stone.z-m.z,length=hypot(dx,dz)
  m.angle=Math.atan2(dx,dz)
  m.turn=Math.atan2(sin(m.angle-yaw),cos(m.angle-yaw))
  // Survey the ridge line once. Clear the local canopy vertically before
  // accelerating into the climb, then descend into the Obelisk's upper face.
  m.cruise=max(m.ay+23,ground(stone.x,stone.z)+24)
  for(let i=2;i<length;i+=2){
   const u=i/length
   m.cruise=max(m.cruise,ground(m.x+dx*u,m.z+dz*u)+24)
  }
 }
 function defend(p,m){
  m.takeoff=m.phase==='retrieve'?smooth(1.46,4.07,m.age):0
  m.cool=1.73;m.burst=0
  phase(m,'attack')
  ui?.notify?.('The Luchs is turning its gun on you.')
  sound.cue('clip',.097,1.26,0,root.position)
 }
 function strike(actor,damage,p){
  const state=p.cacheState?.luchs,m=state?.mission
  if(!m||actor!==d||!d.active)return false
  d.hp=m.hp=max(0,m.hp-damage)
  if(d.hp<=0){
   if(m.loaded){
    // Restore the common pocket rather than minting a second inventory item.
    p.harvest[m.key]=0;state.surface=m.key
    retrieval(p,land.fields[m.key].artifact.id,'lost')
   }
   fx.blast(root.position)
   sound.cue('pound',.36,1.17,0,root.position.clone())
   ui?.notify?.('Luchs destroyed')
   retire(state)
   return true
  }
  if(!m.loaded&&m.phase!=='attack'&&m.phase!=='leave')defend(p,m)
  return false
 }
 function choose(p,s){
  let closest=68,f
  for(const field of land.fields){
   if(!field.core||!field.artifact||!['spark','heart','lens'].includes(field.artifact.id))continue
   const key=field.artifact.key
   if(s.seen[key]||p.harvest[key]>p.elapsed)continue
   if(p.event?.id==='bloom'&&hypot(p.event.x-field.x,p.event.z-field.z)<1)continue
   const c=field.core,r=hypot(p.x-c.x,p.z-c.z)
   if(r>closest||p.scanning&&r<13||safe(c.x,c.z))continue
   if(phys?.blocked(c.x,c.z,.6,5.4,.7))continue
   f=field;closest=r
  }
  if(!f)return
  const key=f.artifact.key,c=f.core
  s.seen[key]=true
  s.next=p.elapsed+165+random()*140
  const m=s.mission={key,hp:64,angle:random()*2*PI,stamp:p.elapsed,phase:'approach',age:0,
    x:c.x,y:c.y+5.6,z:c.z}
  return m
 }
 function update(p,t,dt,relay){
  if(dt<=0||p.opening||p.scene||!(p.hp>0))return
  fx.update(dt)
  const state=p.cacheState.luchs??={seen:{},next:p.elapsed+78+random()*82}
  let m=state.mission
  weapon?.tick(p,dt)
  if(p.hp<=0)return
  if(!m){
   if(state.next>p.elapsed||check>p.elapsed)return
   check=p.elapsed+6
   if(land.indoors?.(p.x,p.z)||safe(p.x,p.z))return
   m=choose(p,state)
   if(!m)return
  }
  const field=land.fields[m.key],a=field?.artifact,c=field?.core
  if(!c||!a||a.key!==m.key||p.elapsed-m.stamp>20||!m.loaded&&hypot(p.x-c.x,p.z-c.z)>113){
   retire(state);return
  }
  // Older saves have an arbitrary exit heading. Turn from that position
  // without snapping back to the artifact or repeating its harvest.
  if(m.loaded&&m.cruise==null)depart(m,m.angle)
  m.stamp=p.elapsed
  if(m.phase!=='attack'&&m.phase!=='leave'&&p.harvest[m.key]>p.elapsed)defend(p,m)
  m.age+=dt
  const age=m.age,mode=m.phase
  const x=c.x,y=c.y,z=c.z,angle=m.angle
  let grab=0,hold=0,gun=0,bank=0,tilt=0,yaw=PI+angle
  pos.set(x,y+5.6+.089*sin(t*2.07),z)
  aim.set(x,y+.75,z)
  info.hostile=mode==='attack'
  cargo.visible=!!m.loaded
  if(mode==='approach'){
   const q=(1-clamp(age/6))**2
   pos.x+=sin(angle)*q*52;pos.z+=cos(angle)*q*52
   pos.y=max(pos.y+27*q,ground(pos.x,pos.z)+4.7+19*q)
   tilt=-.12*q;bank=.11*sin(q*PI)
   info.state='Inbound'
   if(age>=6-1e-7){
    relay?.(pos,field)
    phase(m,'hover')
   }
  }else if(mode==='hover'){
   info.state='Survey · '+max(0,Math.ceil(10-age))+' s'
   yaw+=.22*sin(PI*age/5)
   if(age>=10-1e-7){
    state.surface=m.key
    phase(m,'retrieve')
   }
  }else if(mode==='retrieve'){
   // First slide over the clear collection pocket, then lower the
   // tines. The stone is free to take until both claws have closed.
   const u=smooth(0,3.35,age),w=smooth(2.12,4.56,age)
   const height=ground(a.x,a.z)+water(a.x,a.z)+.81+.102*sin((t+a.x)*2.79)
   aim.set(a.x,height,a.z)
   goal.copy(aim);goal.y+=.72
   pos.set(m.ax+(goal.x-m.ax)*u,m.ay+(goal.y-m.ay)*w,m.az+(goal.z-m.az)*u)
   pos.y=max(pos.y,ground(pos.x,pos.z)+1.31)
   grab=smooth(1.46,4.07,age);hold=smooth(4.56,5.16,age)
   info.state='Picking up the artifact'
   if(age>=5.16){
    p.harvest[m.key]=p.elapsed+1440
    retrieval(p,a.id,'drone')
    if(p.find===a)p.find=null
    if(p.event?.id==='bloom'&&hypot(p.event.x-field.x,p.event.z-field.z)<1){p.event=null;if(p.chosen==='event')p.chosen=''}
    state.surface=null
    m.loaded=cargo.visible=true
    sound.cue('clip',.071,.91,0,pos)
    m.x=pos.x;m.y=pos.y;m.z=pos.z
    depart(m,yaw)
   }
  }else if(mode==='attack'){
   info.state='Hostile'
   aim.set(p.x,ground(p.x,p.z)+(p.y||0)+(p.floatY||0)+1.16-.44*(p.stance||0),p.z)
   gun=smooth(0,1.16,age)
   grab=m.takeoff*(1-smooth(0,.73,age))
   // Back out of the pickup before aiming. Move along the edge of the
   // field instead of following the player through walls and settlements.
   const u=smooth(0,1.54,age)
   pos.set(m.ax+(x-m.ax)*u,m.ay+(pos.y-m.ay)*u,m.az+(z-m.az)*u)
   const a=age*.92+angle
   pos.x+=u*1.1*sin(a);pos.z+=u*1.1*cos(a)
   if(phys?.blocked(pos.x,pos.z,.5,pos.y-ground(pos.x,pos.z)-.32,.69)){pos.x=x;pos.z=z}
   yaw=Math.atan2(aim.x-pos.x,aim.z-pos.z)
   tilt=Math.atan2(pos.y-aim.y,hypot(aim.x-pos.x,aim.z-pos.z))
   if(age>21||hypot(pos.x-p.x,pos.z-p.z)>45||safe(p.x,p.z))depart(m,yaw)
  }else if(m.loaded){
   info.state='Returning to the Obelisk'
   const dx=stone.x-m.ax,dz=stone.z-m.az,length=hypot(dx,dz)
   if(length<=1.5){retire(state);return}
   // Integrate a 2 s acceleration ramp, 17 m/s cruise and matching brake.
   // The last metre is inside the tapered stone, hidden from all sides.
   const distance=length-1.5,ramp=min(2,Math.sqrt(distance/8.5))
   const speed=8.5*ramp,brake=distance/speed,u=max(0,age-2.7)
   if(u>=brake+ramp){retire(state);return}
   const travel=u<ramp?4.25*u*u:u>brake?distance-4.25*(brake+ramp-u)**2:speed*(u-ramp*.5)
   const progress=travel/length,remaining=length-travel
   const lift=min(m.cruise,m.ay+23)
   const climb=m.ay+(lift-m.ay)*smooth(0,3,age)+(m.cruise-lift)*smooth(2.1,6.8,age)
   aim.set(stone.x,ground(stone.x,stone.z)+22,stone.z)
   const descent=(m.cruise-aim.y)*(1-smooth(2,69,remaining))*smooth(0,1,progress)
   pos.set(m.ax+dx*progress,climb-descent,m.az+dz*progress)
   pos.y=max(pos.y,ground(pos.x,pos.z)+1.35)
   const turn=smooth(.22,2.65,age)
   yaw=angle-m.turn*(1-turn)
   bank=-.19*sin(turn*PI)*m.turn/PI
   tilt=.21*sin(PI*clamp(u/ramp))-.16*sin(PI*clamp((u-brake)/ramp))
   grab=1-.63*smooth(.19,1.86,age);hold=1
  }else{
   if(age>=9){retire(state);return}
   info.state='Departing'
   const depart=smooth(.8,9,age)
   pos.set(m.ax+sin(angle)*depart*94,m.ay+smooth(0,3.2,age)*15+depart*24,m.az+cos(angle)*depart*94)
   pos.y=max(pos.y,ground(pos.x,pos.z)+1.36)
   yaw=angle;bank=-.18*sin(depart*PI)
  }
  if(cargo.visible)cargo.material.color.set([0x60edff,0xff8956,0xcb9cff][field.variant])
  d.active=root.visible=true
  d.hp=m.hp;d.x=m.x=pos.x;d.y=m.y=pos.y;d.z=m.z=pos.z
  root.position.copy(pos);root.rotation.set(tilt,yaw,bank,'YXZ')
  if(gun)gimbal.rotation.set(0,0,0)
  else gimbal.lookAt(aim)
  deploy(grab,hold,gun);spin(t,mode==='hover'||mode==='attack')
  if(mode==='attack'&&m.phase===mode&&weapon){
   m.cool-=dt
   if(m.cool<=0){
    if(weapon.fire()){
     m.burst=(m.burst+1)%2
     m.cool=m.burst?.22:1.64+random()*.58
    }else m.cool=.15
   }
  }
  const range=hypot(p.x-pos.x,p.z-pos.z,ground(p.x,p.z)+1.6-pos.y)
  if(range<30&&hum<t){
   sound.cue('luchs',.032*(1-range/30),1+.03*sin(t),0,root.position)
   hum=t+1.35
  }
 }
 return {reset,update,bind,drone:d,strike}
}

import {beginLoad} from './ward-field.js'
import {stowPhase} from './sword-timing.js'
import {playerTrail} from './discharge.js'
import {claimBounty} from './bounties.js'
import {capture} from './recorder.js'
import {recoil} from './handling.js'
import {base,spec} from './rig.js'
import {magazine} from './ballistics.js'
import * as T from './lib/three.module.min.js'
import {cuesFor} from './forge-rig.js'
import {clamp,dist} from './movement.js'
import {recordWound} from './predation.js'
import {use} from './gear.js'
import {guns,gunSound} from './arsenal.js'
import {xp,finances} from './orders.js'
const {max,random}=Math

export function createCombat({
  runtime,sound,ui,trace,lab,scene,cam,stories,phys,cover,dynamics,enemies,
  hostiles,deer,smallGame,wild,world,life,signs,actions,targets,sparks,wakes,populate,
  V
}){
 function select(g){
  const p=runtime.p
  if(p.fall||p.skin||p.consume)return
  if(p.gear[g]&&(p.gun!==g||p.tool)){
   if(p.tool)actions.stow(p)
   if(p.blade&&p.blade.phase<(p.blade.sword?stowPhase:.6)){p.blade.nextWeapon=g;return}
   p.blade=p.queuedCut=runtime.knifeTail=null;p.gun=g;p.bowDraw=0;p.delay=.23;p.reload=p.kick=0
   if(p.wardQueued||p.wardLoad)p.wardQueued=p.wardLoad=null
   if(g==='knife')sound.drawKnife()
   else if(base(p.gear[g])==='stk47')sound.cue('stk-equip',.20)
   else if(base(p.gear[g])==='val')sound.cue('talon-equip')
   else sound.click()
  }else if(!p.gear[g])ui.notify('Empty weapon slot')
 }
 function holster(){
  const p=runtime.p
  if(p.fall||p.skin||p.consume||p.scene||p.opening||p.swap||p.blade)return false
  if(p.tool)actions.stow(p)
  p.gun=p.tool=null;p.blade=p.queuedCut=runtime.knifeTail=null;p.bowDraw=0
  p.reload=p.kick=p.ads=0;p.wardQueued=p.wardLoad=null
  return true
 }
 function equipPacked(id){
  const p=runtime.p
  if(p.blade||!p.bag.includes(id)||!(id==='knife'||id==='zweihander'||guns[id]))return false
  const prior=p.gun
  if(p.tool)actions.stow(p)
  if(!use(p,id))return false
  // use() chooses the physical socket. Draw the new serial even when
  // the old weapon occupied that same socket.
  const slot=p.gun
  p.gun=prior===slot?null:prior
  select(slot)
  return true
 }
 function heal(){
  const p=runtime.p
  if(p.fall||p.consume||p.skin||p.scene||p.opening)return
  if(!actions.consume(p,'kit'))ui.notify(p.hp>=p.maxHP?'Already at full health':'No trauma kits')
 }
 function reload(){
  const p=runtime.p
  if(p.fall||p.tool||p.consume)return
  const id=p.gear[p.gun],g=spec(p,id)
  if(p.skin||!g||p.blade||p.reload||p.mag[id]>=g.cap)return
  if(!p[g.ammo]){ui.notify('No reserve ammunition');return}
  if(base(id)==='wardbore'){beginLoad(p,id,g);return}
  p.reload=p.reloadTime=g.reload/p.handling
  if(base(id)==='bow')sound.cue('nock',.31)
  else if(base(id)!=='val'&&base(id)!=='pm'&&!cuesFor(base(id)))sound.reload(p.gun)
 }
 const shot=new T.Ray(),hitpoint=V(),dir=V(),head=V(),body=V(),sph=new T.Sphere()
 function test(center,r){
  sph.center.copy(center);sph.radius=r
  return shot.intersectSphere(sph,hitpoint)?hitpoint.distanceTo(shot.origin):Infinity
 }
 function impact(l,blood,critical=false,contact,gun){
  if(contact&&gun.ammo!=='arrows'){
   const scale=gun.pellets>1?.6:clamp(Math.sqrt(gun.velocity/650),.68,1.18)
   runtime.strikes.surface(shot,l,contact,scale)
   return
  }
  // Knife and bow retain their own foley. No bullet sound on a blade tap.
  shot.at(max(0,l-.045),hitpoint)
  sparks.burst(hitpoint,shot.direction,blood?'flesh':'wood',critical,null,.55)
 }
 const emitter=new T.Mesh(new T.SphereGeometry(.012,8,6),new T.MeshBasicMaterial({color:0xff3016,transparent:true,depthWrite:false}))
 const lightRay=new T.Ray()
 scene.add(emitter)
 function laser(id){
  const p=runtime.p
  emitter.visible=false
  if(runtime.iso?.active||cover.lift>.04||!p.mounts[id]?.rail||p.blade||p.scene||p.consume||p.tool||p.skin||p.reload||p.opening||p.sprint>.45)return
  lightRay.origin.copy(cam.position);lightRay.direction.set(0,0,-1).applyQuaternion((runtime.free?.ray(cam)??cam).quaternion)
  const reach=phys.trace(lightRay,62)
  if(reach>=62)return
  emitter.visible=true;lightRay.at(max(.15,reach-.034),emitter.position)
  emitter.scale.setScalar(1+reach*.088);emitter.material.opacity=.96-.005*reach
 }
 const outgoing=playerTrail(scene)
 const rounds=magazine(phys,[...targets,stories.flight.drone,signs.stag],shot,test,impact,damage,(ray,d,vel,salvo)=>{outgoing.sweep(ray,d,vel,salvo);wakes.sweep(ray,d);dynamics?.sweep(ray,d,vel,salvo)})
 runtime.shotWeapon=null
 function fire(){
  const p=runtime.p
  const id=p.gear[p.gun],g=spec(p,id)
  if(!g||g.safe||p.blade||p.delay>0||p.reload||base(id)==='wardbore'&&p.wardCycle>.12)return
  if(!p.mag[id]){sound.empty(base(id));p.delay=.21;reload();return}
  const bow=g.ammo==='arrows'
  if(!bow&&!cover.ready(ui.notify))return
  p.mag[id]--;p.delay=g.delay
  if(base(id)==='wardbore'){p.wardShot=id;p.wardCycle=1}
  runtime.shotWeapon=id
  if(bow)sound.cue('loose',.48,.96+random()*.1)
  else gunSound(sound,base(id),p.mounts[id])
  const spread=(1-p.ads)*(.002+p.walk*.009)*g.spread+p.kick*.009*g.recoil
  // Share the same impulse group for all pellets from one trigger pull.
  const salvo={}
  if(!bow&&g.pellets===1)outgoing.start(salvo)
  const projectile=bow?{...g,velocity:g.velocity*(.58+.42*p.bowDraw),dmg:g.dmg*(.35+.65*p.bowDraw)}:g
  for(let i=0;i<g.pellets;i++)rounds.fire(projectile,spread+(g.pellets>1?.061:0),runtime.free?.ray(cam)??cam,salvo)
  hostiles.alert(p,g.range);life.alert(p,g.range);wild.alert(p,g.range);deer.alert(p,g.range);smallGame.alert(p,g.range)
  for(const m of enemies)if(m.active&&m.hp>0&&dist(m,p)<g.range)m.chase=true
  trace?.beforeShot(p)
  recoil(p,g,lab.state.kick)
  trace?.afterShot(p)
 }
 function damage(m,points,title,melee=false,blocked=false,ammo){
  const p=runtime.p
  if(m.human&&m.hp<=0)return
  if(!m.human)recordWound(m,melee,ammo)
  if(m.drone){
   p.hit=.16;p.plated=blocked
   stories.flight.strike(m,points,p)
   p.red=m.hp<=0
   return
  }
  const stealth=!m.chase&&p.stance>.5
  if(stealth)points*=melee?3.5:1.28
  if(melee)points*=(1+p.edgeBonus*.01)*(1+p.climate.effects.melee*.01)
  const v=shot.direction
  m.impact={x:v.x,y:v.y,z:v.z,strength:clamp(Math.sqrt(points/53),.6,2.2),head:title==='Headshot'}
  m.retaliate=null
  if(m.road)life.strike(m,points,p)
  else if(m.type==='hare')smallGame.strike(m,points,p)
  else if(m.type==='deer')deer.strike(m,points,p)
  else if(m.wild)wild.strike(m,points,p)
  else if(m.human)hostiles.strike(m,points,p)
  else{m.chase=true;m.hit=1;m.hp-=points}
  p.hit=.2;p.red=m.hp<=0;p.plated=blocked
  if(m.hp>0)return
  if(!m.human&&!m.wild){m.down=runtime.t;m.slot.until=runtime.t+270}
  const gain=(m.xp||{zealot:85,outlaw:45,hollow:35,boar:25,dog:15}[m.type]||15)+(stealth&&m.type!=='hare'?10:0)
  p.kills++;if(!m.ally&&!m.passive)capture(p,'kill')
  ui.notify((stealth?'Silent kill':title)+'    +'+gain+' XP')
  if(p.job?.type===m.type&&p.job.done<p.job.count){
   if(++p.job.done===p.job.count)ui.notify('That’s the last one. Collect your pay from Metzger.')
  }
  if(melee&&!m.passive&&!m.ally&&p.side?.id==='oath'&&p.side.done<2&&++p.side.done===2)ui.notify('You’ve kept your oath. Go back to Yrsa.')
  if(p.side?.id==='hunt'&&m.type==='outlaw'&&p.side.done<2){
   if(++p.side.done===2)ui.notify('The road is clear. Return to your contact.')
  }
  world.drop(p,m);xp(p,gain,ui,sound);if(m.type!=='hare'&&random()<.28)ui.say?.('kill')
  if(m.human&&m.record?.bounty)claimBounty(p,m,finances)
  populate()
 }
 return {select,holster,equipPacked,heal,reload,shot,dir,body,impact,emitter,laser,
  outgoing,rounds,fire,damage}
}

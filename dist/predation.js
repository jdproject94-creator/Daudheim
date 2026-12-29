import {dist} from './movement.js'
import {water} from './terrain.js'
import {resetHunt} from './packhunt.js'

// One bullet is enough to damage meat, even if a later arrow ends the hunt.
export function recordWound(m,melee,ammo){
 if(!melee&&ammo!=='arrows')m.shot=true
 m.cleanKill=!m.shot&&(melee||ammo==='arrows')
}

// Humans and beasts share the normal damage paths, including offscreen
// records. A slot is valid only for one generation of the pooled actor.
export function predation(hostiles,life,world,phys,locals=[]){
 const crews=[hostiles.list,life.list,locals]
 function engage(m,p){
  if(!m.active||m.hp<=0||m.attack||m.wind||m.leap||m.rush)return
  if(m.seekAt>p.elapsed&&m.seekAt-p.elapsed<.4)return
  m.seekAt=p.elapsed+.19+Math.random()*.1
  const current=m.retaliate
  let victim=null,range=Math.min(31,(m.range||23)*Math.min(1,.033/p.climate.fog))
  if(m.chase&&!current)range=Math.min(range,dist(m,p)*.85)
  for(const list of crews)for(const q of list){
   if(!q.active||q.hp<=0||Math.abs(m.x-q.x)>range)continue
   const d=dist(q,m)
   if(d>=range||m.type==='pike'&&water(q.x,q.z)<.095||!hostiles.sees(q,m,p))continue
   range=d;victim=q
  }
  if(!victim)return
  const q=victim,serial=q.serial
  if(current?.attacker===q&&current.serial===serial){current.until=p.elapsed+5;return}
  if(m.type==='hollow')resetHunt(m)
  m.chase=true
  m.retaliate={attacker:q,serial,until:p.elapsed+5,hurt(amount){
   if(!q.active||q.hp<=0||q.serial!==serial||!phys.clear(m,q))return
   if((q.local?q:q.road?life:hostiles).strike(q,amount,p,m)){
    const d=Math.max(.01,dist(m,q))
    q.impact={x:(q.x-m.x)/d,y:.1,z:(q.z-m.z)/d,strength:.78}
    world.drop(p,q)
   }
  }}
 }
 return engage
}

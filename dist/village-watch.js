import {scanContacts} from './contact-choice.js'
import {dist} from './movement.js'
import {ground} from './terrain.js'

// The four armed walkers have authored routes, independent of the road
// squad pool. Keep that locomotion and use the squad ballistics and loot.
export function villageWatch(walkers,hostiles,world){
 function reset(){
  for(const m of walkers){
   const info=m.root.userData.contact,field=info.faction==='Merc'
   Object.assign(m,{local:true,team:field?3:8,serial:(m.serial||0)+1,model:{root:m.root,flash:m.flash},name:info.name,
    type:'outrider',rifle:'stk47',hp:140,record:null,hit:0,recoil:0,
    ready:0,pitch:0,scan:0,target:null,cool:.5,dir:1,burst:0,volleys:0,strike})
  }
 }
 function strike(m,points,p){
  if(!m.active||m.hp<=0||!m.record)return false
  m.hp=m.record.hp=Math.max(0,m.hp-points)
  m.hit=1
  if(!m.hp){m.record.due=p.elapsed+720;m.active=false;m.target=null}
  return m.hp===0
 }
 function update(p,t,dt,beasts,wild){
  if(!p.life)return
  const records=p.life.watch??={}
  for(const m of walkers){
   const key='local-'+m.name
   let r=records[key]??={hp:140}
   if(!r.hp&&p.elapsed>=r.due&&Math.hypot(p.x,p.z)>84)r=records[key]={hp:140}
   if(r!==m.record){m.serial++;m.record=r;m.hp=r.hp;m.target=null}
   if(!m.hp||!m.active)continue
   m.cool-=dt;m.scan-=dt
   m.hit=Math.max(0,m.hit-4*dt);m.recoil=Math.max(0,m.recoil-6*dt)
   if(m.scan<=0){
    m.scan=.22
    const scan=scanContacts(m,t,Math.min(27,.87/p.climate.fog))
    for(const group of [beasts,wild])for(const q of group){
     if(!q.active||q.hp<=0||q!==scan.lock&&Math.abs(q.x-m.x)>scan.best)continue
     const d=dist(q,m)
     if(scan.test(q,d))scan.see(q,d,hostiles.sees(m,q,p))
    }
    m.target=scan.pick(m)
   }
   const q=m.target
   if(!q?.active||q.hp<=0)m.target=null
   m.ready+=((m.target?1:0)-m.ready)*Math.min(1,dt*9)
   if(!m.target){m.pitch*=1-Math.min(1,dt*9);continue}
   const d=dist(m,q)
   m.pitch=Math.atan2(ground(m.x,m.z)+1.35-ground(q.x,q.z)-(q.height||1)*.6,d)
   const facing=Math.cos(m.facing-Math.atan2(q.x-m.x,q.z-m.z))
   if(m.cool<=0&&m.ready>.84&&facing>.985&&hostiles.sees(m,q,p))hostiles.fire(m,q,p,t,world.drop)
  }
 }
 update.reset=reset
 return update
}

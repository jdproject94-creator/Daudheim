import {waitToSearch} from './individuals.js'
import {reportLoot} from './bounties.js'
// Only possessions belong to the persistent roster. A streamed actor may
// be reassigned, so a search also has to match its original owner.
import {dist,daySeconds} from './sector.js'
import {cartridge,hasStudy} from './survey-cartridge.js'
import {ground} from './terrain.js'
const owner=m=>m.road?m.record:m.data
const pending=new WeakMap()
const eligible=([id])=>id!=='heart'&&id!=='locket'&&id!=='eye'&&id!==cartridge
// Keep a recording on its carrier long enough for a search to reach it.
// The usual cap can evict that body again once the cartridge is gone.
export function addRemains(p,body){
 if(hasStudy(body.list))body.until=Math.max(body.until,body.born+2*daySeconds)
 p.drops.unshift(body)
 if(p.drops.length>75){
  const oldest=p.drops.findLastIndex(d=>!hasStudy(d.list)&&!(d.muninnData&&!d.dataRecovered))
  if(oldest>0)p.drops.splice(oldest,1)
 }
 return body
}
export function emptyPack(record,list){
 if(record?.cargo){list.push(...record.cargo);delete record.cargo}
 if(record?.salvage?.length)list.push(...record.salvage.splice(0))
}
export function claim(m,body,p){
 if(m.guard&&m.s?.tor)return
 const record=owner(m)
 if(!record||!body?.list.some(eligible)||!m.hp)return
 let queue=pending.get(m)
 if(queue?.record!==record)pending.set(m,queue={record,jobs:[]})
 if(queue.jobs.length<5)queue.jobs.push({body,until:p.elapsed+50,progress:0,best:Infinity})
}
export function scavenge(m,p,dt,phys,combat,sound,t=p.elapsed){
 const previous=m.searching
 const active=search(m,p,dt,phys,combat,sound,t)
 m.searching=active
 if(previous&&!active){
  m.think=0
  if(!m.target&&!m.battle?.plan&&!m.chase)m.move=0
 }
 return active
}
function search(m,p,dt,phys,combat,sound,t){
 m.searchProgress=0
 const queue=pending.get(m)
 if(!queue)return false
 const {jobs,record}=queue,j=jobs[0]
 if(!j||owner(m)!==record||!m.hp){pending.delete(m);return false}
 const d=j.body,r=dist(m,d)
 if(j.until<p.elapsed||!p.drops.includes(d)||m.guard&&dist(m.s,d)>(m.s.wire?12:21)||
    !j.taken&&(!d.list.some(eligible)||record.salvage?.length>=8)){
  jobs.shift();m.think=0;return false
 }
 if(p.emission||m.hit||m.chase||m.target?.hp>0||m.battle?.plan||m.home?.gate||m.s?.order?.until>p.elapsed||waitToSearch(record.mind,p.elapsed)){
  if(j.taken)jobs.shift()
  j.progress=0;j.last=p.elapsed;return false
 }
 if(m.road&&!m.guard)m.s.brake=Math.max(m.s.brake,.65)
 m.relax=false;m.cover=0;m.angle=Math.atan2(d.x-m.x,d.z-m.z)
 if(r>.78){
  if(r<j.best-.17){j.best=r;j.last=p.elapsed}
  if(p.elapsed-j.last>4){jobs.shift();m.think=0;return false}
  combat.steer(m,d.x-m.x,d.z-m.z,t)
  m.move=Math.min(2.64,(r-.63)*5)
  return true
 }
 m.move=0
 if(Math.abs(ground(d.x,d.z)-ground(m.x,m.z))>.68||!phys.clear(m,d)){
  jobs.shift();m.think=0;return false
 }
 if(Math.cos(m.facing-m.angle)<.93||m.rest>.02)return true
 m.ready=m.walk=0
 j.progress+=dt/3.3
 m.searchProgress=Math.min(1,j.progress)
 if(!j.taken&&j.progress>=.7){
  const pack=record.salvage??=[]
  const before=pack.length
  for(let n=0;n<2&&pack.length<8;n++){
   const i=d.list.findIndex(eligible)
   if(i<0)break
   pack.push(...d.list.splice(i,1))
  }
  if(pack.length>before)reportLoot(p,m,d)
  if(!d.list.length){
   if(d.signal===p.chosen)p.chosen=''
   d.searched=true;d.until=Math.min(d.until,p.elapsed+90)
  }
  j.taken=true
  if(dist(m,p)<10)sound.cue('cloth',.14,.9,0,m)
 }
 if(j.progress>=1){jobs.shift();m.think=0}
 return true
}

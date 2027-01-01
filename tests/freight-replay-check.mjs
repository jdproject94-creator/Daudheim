import {startLife,advanceLife} from '../dist/roadlife.js'
import {rng} from '../dist/sector.js'
import {hourSeconds} from '../dist/world-clock.js'
const worlds=Number(process.argv[2]||1)
for(let w=1;w<=worlds;w++){
 const random=Math.random;Math.random=rng(w*104729)
 const p={x:0,z:0,elapsed:0,drops:[],factions:{v:1,states:{},raids:[]}}
 startLife(p);Math.random=random
 const L=p.life, seen=new Set()
 for(let t=4;t<=60*hourSeconds;t+=4){
  if(t===6*hourSeconds)for(const b of Object.values(L.bases))if(b.owner===7)b.cut=36*hourSeconds
  p.elapsed+=4;advanceLife(p,4,true)
  for(const s of L.squads){
   let kind=s.resupply?'resupply/'+s.to:s.stolenFreight?'stolen/'+(s.sortie?.kind||'road'):null
   if(!kind)continue
   const id=s.id+'/'+s.shift+'/'+kind
   if(seen.has(id))continue;seen.add(id)
   console.log(JSON.stringify({w,t,id:s.id,unit:s.unit,kind,hp:s.hp,from:s.from,to:s.to,cargo:s.cargo,stolen:s.stolenFreight,resupply:s.resupply,desperation:s.desperation,home:s.supplyHome,loss:L.freightLost,orum:L.freightLossOrum}))
  }
 }
 console.log(JSON.stringify({w,loss:L.freightLost,orum:L.freightLossOrum,replaced:L.freightReplaced,stolenDelivered:L.stolenDelivered}))
}

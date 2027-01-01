// Paired normal and cut-supply outcomes. Usage: node tests/npc-needs-soak.mjs 3
import {startLife,advanceLife} from '../dist/roadlife.js'
import {rng} from '../dist/sector.js'
import {daySeconds,hourSeconds} from '../dist/world-clock.js'
import {chooseAmbush} from '../dist/convoy-risk.js'
const worlds=Number(process.argv[2]||3),rows=[]
const modes=process.argv[3]?[process.argv[3]]:['normal','cutoff']
for(const mode of modes)for(let world=1;world<=worlds;world++){
 const orig=Math.random;Math.random=rng(world*104729)
 const p={x:0,z:0,elapsed:0,drops:[],factions:{v:1,states:{},raids:[]}}
 startLife(p);Math.random=orig
 const r={mode,world,n:0,sev:0,mod:0,miss:0,events:0,ever:0,cohorts:0,checks:0,preferred:0,baseline:0,extra:0,encounters:0,desperateEncounters:0},prior=new Map(),previousEncounter=new Map(),cohorts=new Set(),ever=new Set()
 for(let t=4;t<=daySeconds*2;t+=4){
  if(mode==='cutoff'&&t===6*hourSeconds)
   for(const b of Object.values(p.life.bases))if(b.owner===7)b.cut=36*hourSeconds
  p.elapsed+=4;advanceLife(p,4,true)
  if(t<6*hourSeconds)continue
  for(const s of p.life.squads)if(s.team===7&&s.hp){
   const k=s.id+'/'+s.shift,desp=s.desperation>0;cohorts.add(k)
   if(desp){ever.add(k);if(!prior.get(k))r.events++}
   prior.set(k,desp)
   const encounter=s.sortie?.kind==='intercept'?s.ambush:null
   if(encounter!=null&&previousEncounter.get(k)!==encounter){r.encounters++;if(desp)r.desperateEncounters++}
   previousEncounter.set(k,encounter)
   // Compare decisions against exactly the same virtual world state.
   if(desp&&t%16===0&&!s.sortie&&!s.wait&&!(s.combat>p.life.at)&&s.order?.kind!=='recover'){
    r.checks++
    const preferred=chooseAmbush(p.life,s),saved=s.desperation
    s.desperation=0
    const baseline=chooseAmbush(p.life,s)
    s.desperation=saved
    if(preferred)r.preferred++
    if(baseline)r.baseline++
    if(preferred&&!baseline)r.extra++
   }
   if(t%hourSeconds)continue
   r.n++;if(desp)r.sev++;if(s.hungry||s.thirsty)r.miss++
   if(s.members.some(q=>q.hp&&q.mind?.needs&&((s.hungry||!s.pack.ration)&&q.mind.needs.hunger<=60||(s.thirsty||!s.pack.water)&&q.mind.needs.thirst<=60)))r.mod++
  }
 }
 r.cohorts=cohorts.size;r.ever=ever.size
 r.reserves=Object.values(p.life.stores).filter(d=>d.wolfReserve).length
 console.log(JSON.stringify(r));rows.push(r)
}
for(const mode of modes){
 const sum=rows.filter(r=>r.mode===mode).reduce((acc,r)=>{for(const k of ['n','sev','mod','miss','events','cohorts','ever','checks','preferred','baseline','extra','encounters','desperateEncounters'])acc[k]=(acc[k]||0)+r[k];return acc},{})
 console.log(mode,JSON.stringify({...sum,severePercent:100*sum.sev/sum.n,moderatePct:100*sum.mod/sum.n,missedPct:100*sum.miss/sum.n}))
}

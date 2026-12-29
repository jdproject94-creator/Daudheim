// Run with node tests/crowd-bench.mjs. Compare only movement and contact
// indexing on open ground. Excludes AI, pose, UI, and renderer costs.
import {collision} from '../dist/movement.js'
import {ground} from '../dist/terrain.js'
import {Crowd} from '../dist/crowd.js'
const phys=collision([])
function measure(count,mode){
 const bodies=Array.from({length:count},(_,i)=>({
  x:11+2.01*(i%24),z:2.01*Math.floor(i/24),active:true,human:true,hp:90,move:1
 }))
 const crowd=phys.crowd=mode==='grid'?new Crowd(phys.blocked,ground):null
 function tick(dx){
  if(crowd){crowd.begin();for(const a of bodies)crowd.join(a)}
  let hits=0
  for(const a of bodies){
   if(mode==='scan'){
    // Lower bound on an all-pairs check. Only tests horizontal endpoint
    // occupancy. Omits height tests, continuous contact and response.
    for(const b of bodies){
     if(a===b)continue
     const x=a.x+dx-b.x,z=a.z-b.z
     if(x*x+z*z<.646**2)hits++
    }
   }
   phys.move(a,dx,0,.31)
  }
  if(hits)throw Error('Unexpected contact in open-ground baseline')
 }
 for(let i=0;i<120;i++)tick(i%2?.02:-.02)
 const samples=[]
 for(let run=0;run<7;run++){
  const begin=performance.now()
  for(let i=0;i<160;i++)tick(i%2?.02:-.02)
  samples.push((performance.now()-begin)/160)
 }
 return +samples.sort((a,b)=>a-b)[3].toFixed(4)
}
console.table([24,112,512].map(agents=>({agents,
 walls_ms:measure(agents,'walls'),walls_and_scan_ms:measure(agents,'scan'),walls_and_grid_ms:measure(agents,'grid')
})))

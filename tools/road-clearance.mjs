// Offline only. Use the game's own construction and collision code so changes
// to a lab, parapet or vehicle appear in both route baking and verification.
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {Scene} from '../dist/lib/three.module.min.js'
import {regions,inTor} from '../dist/sector.js'
import {campSites} from '../dist/camp-sites.js'
import {paths} from '../dist/routes.js'
import {exits} from '../dist/camp-routes.js'
import {buildVillage} from '../dist/village.js'
import {stairProfile} from '../dist/stair-profile.js'
import {bastions,bastionClearings} from '../dist/bastion.js'
import {trestles} from '../dist/river-works.js'
import {forest} from '../dist/forest.js'
import {monoliths} from '../dist/land.js'
import {expedition} from '../dist/expedition.js'
import {wreckWalls} from '../dist/caches.js'
import {hunting} from '../dist/hunting.js'
import {collision} from '../dist/movement.js'
import {ground} from '../dist/terrain.js'

// The geometry generators also paint atlases. Supply their backing buffers
// and discard draw calls. No WebGL context or browser required.
function headless(build){
 const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
 const ctx=new Proxy({createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
  createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,measureText:()=>({width:20})
 },{get:(o,k)=>o[k]??(()=>{})})
 const globals={document:{createElement:()=>({getContext:()=>ctx})},Path2D:class {}}
 const backup=Object.getOwnPropertyDescriptors(globalThis)
 try{
  Object.assign(globalThis,globals)
  return build()
 }finally{
  for(const key of Object.keys(globals)){
   if(backup[key])Object.defineProperty(globalThis,key,backup[key])
   else delete globalThis[key]
  }
 }
}

function buildWorld(vegetation,groups){
 const scene=new Scene(),world=regions(),footStairs=stairProfile()
 const {ruins,fields}=world
 const {rooms,walls,lights}=buildVillage(scene,ruins,null,footStairs,true)
 const mark=type=>groups?.push([type,walls.length])
 mark('structure')
 bastions(scene,walls)
 mark('bastion')
 trestles(scene,walls,footStairs)
 mark('bridge')
 // Trees, blast remnants and moraine stones reserve already-baked paths.
 // Omit the entire route-dependent layer while planning a new network.
 if(vegetation){
  forest(scene,walls,rooms.concat(bastionClearings,ruins.filter(r=>r.outfit)),false)
  mark('forest')
 }
 monoliths(scene,walls,{},fields)
 mark('rift')
 const land={...world,footStairs,walls,rooms,lights,features:[],addRoom:r=>rooms.push(r)}
 expedition(scene,land,{cue(){}},{notify(){}})
 mark('field site')
 wreckWalls(land)
 mark('landmark or wreck')
 hunting(scene,land)
 mark('hunting stand')
 if(groups)groups.land=land
 return walls
}

export function fieldSurvey(){
 const groups=[],walls=headless(()=>buildWorld(true,groups))
 return {land:groups.land,phys:collision(walls)}
}

export function staticClearance({vegetation=false}={}){
 return collision(headless(()=>buildWorld(vegetation)))
}

// Check a standing player down the aisle and through each doorway. Run
// before the route audit so stale broad-phase doors also break that audit.
function entrances(doors,phys){
 const closed={},failures=[]
 function inspect(shut){
  for(const d of doors.entries){
   const {x,z,room}=d,u=Math.round(Math.sin(d.frame.rotation.y)),v=Math.round(Math.cos(d.frame.rotation.y))
   const at=(s,w=0)=>({x:x+u*s+v*w,z:z+v*s-u*w})
   const fault=reason=>failures.push(room.name+' at '+d.key+' · '+reason)
   if(!shut){
    if(closed[d.key])fault('duplicate save key')
    closed[d.key]=1
    for(const w of [-.14,0,.14])for(let i=-23;i<=16;i++){
     const q=at(i/10,w)
     if(phys.blocked(q.x,q.z,.315,0,1.77)){fault('approach at '+i/10+' m');break}
    }
   }else if(!phys.blocked(x,z,.315))fault('walkable while shut')
   if(phys.clear(at(1),at(-1))===shut)fault(shut?'visible while shut':'blind while open')
  }
 }
 const p={x:Infinity,z:Infinity}
 inspect(false)
 doors.reset({...p,cacheState:{closedFlaps:closed}})
 inspect(true)
 doors.reset(p)
 console.log(doors.entries.length+' entrances, '+failures.length+' faults')
 if(failures.length){console.error(failures.join('\n'));process.exitCode=1}
}

async function audit(){
 const groups=[],walls=headless(()=>buildWorld(true,groups)),phys=collision(walls)
 entrances(groups.land.tentDoors,phys)
 const radius=.34,spacing=.1
 let failures=0,count=0,samples=0
 // Only look up the source of an obstruction on a failing sample. The pass
 // condition always uses the compact live index including packed trunks.
 function source(x,z){
  const y=ground(x,z)
  const i=walls.findIndex(w=>{
   const dx=Math.max(0,Math.abs(w.x-x)-w.w/2),dz=Math.max(0,Math.abs(w.z-z)-w.d/2)
   if(dx*dx+dz*dz>=radius*radius)return false
   const bottom=ground(w.x,w.z)+w.y
   return bottom<y+1.8&&bottom+w.h>y+.07
  })
  if(i<0)return 'tree'
  const w=walls[i]
  return (w.remnant||groups.find(([,end])=>end>i)[0])+' @ '+pair(w.x,w.z)
 }
 const pair=(x,z)=>x.toFixed(2)+', '+z.toFixed(2)
 function check(label,path){
  count++
  if(path.length<4||path.length%2||!path.every(Number.isFinite))throw Error('Invalid path '+label)
  let last=false
  for(let i=2;i<path.length;i+=2){
   const x=path[i-2],z=path[i-1],dx=path[i]-x,dz=path[i+1]-z
   const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/spacing))
   for(let j=i===2?0:1;j<=steps;j++){
    const u=x+dx*j/steps,v=z+dz*j/steps
    if(inTor(u,v)){last=false;continue}
    samples++
    const hit=phys.blocked(u,v,radius)
    if(hit&&!last){
     failures++
     console.error(label+' blocked at '+pair(u,v)+' ('+source(u,v)+')')
    }
    last=hit
   }
  }
 }
 for(const [a,b,path] of paths)check(a+' → '+b,path)
 for(const h of campSites){
  const lanes=exits[h.id]
  if(lanes?.length!==2)throw Error('Missing branches for '+h.id)
  for(const lane of lanes)check(h.id+' → '+lane.from+'/'+lane.to,
   [h.x,h.z+2.6,...lane.path.flatMap(p=>[p.x,p.z])])
 }
 const branches=count-paths.length
 const {roadblocks}=await import('../dist/blockade-routes.js')
 for(const h of campSites){
  const lanes=roadblocks[h.id]
  if(!lanes?.length)throw Error('Missing watch route for '+h.id)
  for(const lane of lanes)check(h.id+' → blockade on '+lane.from+'/'+lane.to,
   [h.x,h.z+2.6,...lane.path.flatMap(p=>[p.x,p.z])])
 }
 const blockades=count-branches-paths.length
 const {surveys,stations}=await import('../dist/mimir-routes.js')
 for(const [lab,trips] of Object.entries(surveys)){
  for(const trip of trips)check(lab+' → '+trip.label,trip.line)
  for(const seat of stations[lab])check(lab+' standby',[...trips[0].line.slice(0,2),...seat])
 }
 console.log('Outside The Tor: '+paths.length+' links, '+branches+' camp exits, '+
  blockades+' roadblock routes, '+(count-blockades-branches-paths.length)+' lab approaches and stations, '+samples+
  ' samples at ≤'+spacing+' m, '+radius+' m clearance radius, '+failures+' obstructed stretches.')
 if(failures)process.exitCode=1
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await audit()

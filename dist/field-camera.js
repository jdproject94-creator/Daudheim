import {sighting} from './footage-sight.js'
import {capture,recording} from './recorder.js'
import {ground} from './terrain.js'
import {safe} from './sector.js'

const weather={'Blodrain':'blood','Niflmist':'wind',Ashfall:'ash',Thunderstorm:'storm','Valley fog':'fog'}

// Check rendered subjects, not spawns, radio announcements or compass pins.
// Mesh pools reuse each body for multiple animals. Reset exposure when a
// slot changes animal or a tape is replaced.
export function fieldCamera(cam,phys){
 const observed=new WeakMap(),point={x:0,y:0,z:0}
 let last=null,front=null,seconds=0,previous=-Infinity
 function watch(obj,p,dt,kind,id,position,range){
  let view=observed.get(obj)
  if(!view||view.id!==id||view.roll!==p.recorder){
   view={id,roll:p.recorder,film:sighting(kind,id,.22),at:-1}
   observed.set(obj,view)
  }
  if(view.at!==previous)view.film(p,dt,cam,phys,null,range)
  view.at=p.elapsed
  view.film(p,dt,cam,phys,position,range)
 }
 return function observe(p,dt,indoors,animals,drone){
  if(!recording(p)||dt<=0){seconds=0;previous=-Infinity;return}
  if(last!==p.recorder){seconds=0;last=p.recorder}
  const sky=p.climate
  const kind=weather[sky.weather]
  // Film a few seconds outdoors, while moving through the field. Sleeping,
  // standing at the crossing or watching a weather change indoors doesn't pay.
  if(kind!==front){front=kind;seconds=0}
  if(!indoors&&!safe(p.x,p.z)&&p.pitch>-.86){
   if(kind&&!last.counts[kind]&&p.gait>.14){
    seconds+=Math.min(dt,.18)
    if(seconds>=3){capture(p,kind,sky.stormIndex);seconds=0}
   }
   if(p.emission?.left<=16&&!last.counts.emission)capture(p,'emission',sky.stormIndex)
  }else seconds=0
  const range=Math.min(76,(1.45+1.9*(p.viewZoom||0))/Math.max(.01,sky.fog))
  const air=p.cacheState.air
  if(air&&!air.claimedBy&&Math.hypot(air.x-p.x,air.z-p.z)<100){
   point.x=air.x;point.y=ground(air.x,air.z)+1.4;point.z=air.z
   watch(air,p,dt,'flare',air.id,point,range*1.3)
  }
  const task=p.cacheState.luchs?.mission
  if(task?.phase==='retrieve'&&drone.active&&drone.root.visible)
   watch(task,p,dt,'drone',task.key,drone.root.position,range)
  previous=p.elapsed
 }
}

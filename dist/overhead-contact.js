// An overhead contact is selected in screen space, against the projected
// body, rather than by the first-person reticle or the character's facing.
// Keep this presentation picker separate from the physical aim and hit rules.
import {Vector3,Ray,MathUtils} from './lib/three.module.min.js'
import {ground} from './terrain.js'
import {postureDrop} from './posture.js'
import {searchHeight} from './search-pose.js'

const {clamp}=MathUtils,{hypot,max,min,abs}=Math
const visible=root=>{
 for(let node=root;node;node=node.parent)if(!node.visible)return false
 return true
}
const recordKey=m=>m?.record?.mind?.key??m?.serial??m?.info?.name
const friendly=c=>!c.hostile&&!c.drone&&!c.undr

export function overheadRecognition(staff,actors,fields,phys,screened){
 const foot=new Vector3(),low=new Vector3(),high=new Vector3(),ray=new Ray()
 let held=null,heldKey
 const dynamic=new Map(actors.filter(m=>m.root).map(m=>[m.root,m]))
 const hits=[],near=[]
 function reset(){held=null;heldKey=undefined}
 function pick(p,view,pointer,eye,limit,canSee,aiming=false){
  // Measure in vertical view units, with a minimum readable cursor tolerance
  // at wide zoom. Horizontal units are scaled to the same screen pixels.
  const span=max(.1,view.top-view.bottom),aspect=(view.right-view.left)/span
  // While aiming, acquire closer to the projected body than ordinary
  // inspection. The wider release edge keeps small camera/pointer shifts
  // from rapidly toggling a single visible contact.
  const radius=aiming?clamp(.82/span,.034,.18):clamp(1.12/span,.044,.24)
  const releaseRadius=1.42,switchMargin=.29
  const px=pointer.x*aspect,py=pointer.y
  hits.length=near.length=0
  function score(at,bottom,top,r){
   low.copy(at);low.y+=bottom;low.project(view)
   high.copy(at);high.y+=top;high.project(view)
   const x=low.x*aspect,y=low.y,dx=high.x*aspect-x,dy=high.y-y
   const u=clamp(((px-x)*dx+(py-y)*dy)/max(1e-9,dx*dx+dy*dy),0,1)
   const miss=hypot(px-x-u*dx,py-y-u*dy)/r
   const depth=low.z+(high.z-low.z)*u
   return {miss,depth,onscreen:Math.abs((low.x+high.x)*.5)<=1.03&&max(low.y,high.y)>=-1.03&&min(low.y,high.y)<=1.03}
  }
  function candidate(at,c,m,node){
   const root=m?.root||node,who=m||node
   const distance=hypot(at.x-p.x,at.z-p.z)
   if(distance>limit)return
   const drop=m?.human?postureDrop(m.duck,m.walk)+.43*(m.rest||0)+searchHeight(m.searchProgress):0
   const bottom=c.drone?0:.14,top=c.drone?0:c.seated?.93:max(.42,1.68-drop)
   const keyboard=!aiming&&distance<3.05&&friendly(c)
   const {miss,depth,onscreen}=score(at,bottom,top,c.drone?radius*1.22:radius)
   if(depth< -1.01||depth>1.01)return
   const key=recordKey(m)??c.name,sticky=root===held&&key===heldKey
   if(miss>(sticky?releaseRadius:1)&&!(keyboard&&onscreen))return
   const choice={root,who,key,c,m,x:at.x,y:at.y,z:at.z,distance,
    score:miss+.025*(depth+1),depth,drop,miss,sticky}
   if(onscreen&&keyboard)near.push(choice)
   if(miss<=(sticky?releaseRadius:1))hits.push(choice)
  }
  for(const obj of staff){
   const c=obj.userData.contact
   if(!c||c.asleep||!visible(obj))continue
   let owner=obj
   while(owner&&!dynamic.has(owner))owner=owner.parent
   const active=dynamic.get(owner)
   if(active?.active&&active.hp>0&&active.human)continue
   obj.getWorldPosition(foot);foot.y+=c.seatLift||0
   candidate(foot,c,null,obj)
  }
  function find(m){
   if(!m.active||m.hp<=0||!m.root||!visible(m.root)||
      abs(p.x-m.x)>limit+1||abs(p.z-m.z)>limit+1)return
   if(m.drone){
    m.root.getWorldPosition(foot)
    candidate(foot,{...m.info,drone:true},m)
   }else if(m.human){
    // Dynamic travellers retain their actual pooled record and serial.
    m.root.getWorldPosition(foot)
    candidate(foot,m.info||{name:m.name||(m.elite?'Votary':'Rifleman'),faction:m.faction,role:m.elite?'Shrine guard':'Outlaw',hostile:true},m)
   }
  }
  for(const m of actors)find(m)
  if(p.viewZoom&&p.scouts)for(const m of p.scouts)find(m)
  function clear(q){
   // The hover and the reachable action may share a candidate. Cache
   // its physical sight result only for this pick, never across frames.
   if(q.clear!==undefined)return q.clear
   return q.clear=!!trace(q)
  }
  function trace(q){
   if(canSee)return canSee(p,q.who,eye)
   ray.origin.copy(eye);ray.direction.set(q.x,q.y+(q.c.drone?0:q.c.seated?.83:1.48-q.drop),q.z).sub(eye)
   const len=ray.direction.length(),margin=q.c.seated?.52:q.c.name==='Emil'?.41:q.c.place?.32:.025
   if(len<=margin)return true
   ray.direction.multiplyScalar(1/len)
   return phys.trace(ray,len-margin)>=len-margin&&!screened(ray,len-.025)
  }
  // Try only the few best candidates under the cursor. Never trace every
  // actor each frame. If a wall occludes one, an exposed neighbour can win.
  hits.sort((a,b)=>a.score-b.score||a.depth-b.depth)
  const locked=hits.find(q=>q.sticky)
  const open=hits.filter(q=>!q.sticky&&q.miss<=1)
  // A decisive move wins immediately. Around overlapping bodies switch
  // only when the new candidate is meaningfully closer; an invalid or
  // physically covered held contact never persists. Keep the same
  // maximum of three hover visibility probes.
  const prefer=locked&&(!open.length||open[0].score+switchMargin>=locked.score)
  const ordered=locked?(prefer?[locked,...open.slice(0,2)]:[...open.slice(0,2),locked]):open.slice(0,3)
  let choice=ordered.find(clear),nearby=false
  // Inspection and interaction are independent. Explicitly pointing at a
  // reachable friendly still takes precedence, but a distant tooltip does
  // not steal the action prompt from a visible nearby friendly.
  function nearest(){
   near.sort((a,b)=>a.distance-b.distance||a.score-b.score)
   return near.slice(0,3).find(clear)
  }
  function labelFor(q,nearby){
   const {c,m,x,y,z,distance,drop}=q
   high.set(x,y+(c.drone?.6:c.seated?1.12:max(.7,1.84-drop)),z).project(view)
   const screen=abs(high.x)<.96&&abs(high.y)<.94?{x:50+50*high.x,y:50-50*high.y}:null
   return {...c,range:Math.round(distance),distance,actor:m??undefined,nearby,screen,aimHover:aiming,
    point:{x,y:y-ground(x,z),z}}
  }
  function interactionFor(q,nearby){
   return q?{...labelFor(q,nearby),subject:q.who}:null
  }
  if(!choice){
   // Preserve the ability to inspect Wunders independently of humans.
   let anomaly,range=Infinity
   for(const {core:c} of fields){
    if(!c)continue
    const d=hypot(c.x-p.x,c.z-p.z)
    if(d>min(limit,74)||d>=range)continue
    foot.set(c.x,c.y,c.z)
    const u=score(foot,0,c.height,max(radius,2*c.radius/span))
    if(u.depth< -1||u.depth>1||u.miss>1)continue
    ray.origin.copy(eye);ray.direction.set(c.x,c.y+.25,c.z).sub(eye)
    const len=ray.direction.length()
    ray.direction.multiplyScalar(1/max(.001,len))
    if(phys.trace(ray,len)<len-.36||screened(ray,len-.37))continue
    anomaly=c;range=d
   }
   if(anomaly){
    reset()
    return {subject:null,label:{name:anomaly.name,faction:'Wunder',undr:true,role:anomaly.hint,range:Math.round(range),reach:anomaly.peak.toFixed(1),moving:!!anomaly.drift},interaction:interactionFor(nearest(),true)}
   }
   // A short approach gives a conversation target without pixel hunting.
   // Never select a hostile, hidden or off-screen person for this fallback.
   choice=nearest();nearby=!!choice
  }
  if(!choice){reset();return {subject:null,label:null,interaction:null}}
  const {root,key,c,distance,who}=choice
  // Proximity is not a sticky cursor lock, so deliberate pointing wins.
  held=nearby?null:root;heldKey=key
  const label=labelFor(choice,nearby)
  const eligible=friendly(c)&&distance<3.75
  const interaction=eligible?{...label,subject:who}:interactionFor(nearest(),true)
  return {subject:who,label,interaction}
 }
 return {pick,reset}
}

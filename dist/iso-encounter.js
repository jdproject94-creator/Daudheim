// Camera-aware presentation of hostile encounters. Keep the original world
// sight, hearing, faction and memory rules; only reject new player awareness
// where the isometric camera cannot present a contact to the player.
import {Vector3} from './lib/three.module.min.js'
import {ground} from './terrain.js'

const views=new WeakMap()
const pnt=new Vector3()
const close=3.4,edge=1.03
const base=m=>ground(m.x,m.z)+(m.lift||0)
const identity=m=>m.record??m.data??m

function viewFor(p){
 let view=views.get(p)
 if(!view){view={seen:new WeakMap(),senses:new WeakMap(),checks:new WeakMap()};views.set(p,view)}
 return view
}
export function encounterView(p,camera){
 if(!camera?.isOrthographicCamera){const view=views.get(p);if(view?.camera){view.camera=null;view.senses=new WeakMap();view.checks=new WeakMap()}return}
 viewFor(p).camera=camera
}

// Use the body rather than a tiny point at the feet: an exposed head or
// shoulder counts at a screen boundary, and the current pan/tilt/zoom are
// already incorporated in the real projection matrices.
export function encounterInView(camera,m){
 const y=base(m)
 for(const height of [.48,1.39,1.8]){
  pnt.set(m.x,y+height,m.z).project(camera)
  if(Math.abs(pnt.x)<=edge&&Math.abs(pnt.y)<=edge&&pnt.z>=-1&&pnt.z<=1)return true
 }
 return false
}
function known(p,m,view){
 const seen=view.seen.get(m)
 if(m.target===p)return true
 if(!seen||seen.identity!==identity(m)||seen.serial!==m.serial)return false
 if(seen.until>p.elapsed)return true
 // Camera movement never clears acquired awareness. Only natural loss of
 // interest or retirement of the pooled actor can reopen a fresh encounter.
 if(!m.chase&&(m.suspect??0)<=.15){view.seen.delete(m);return false}
 return true
}
export function encounterReadable(p,m){
 const view=views.get(p)
 if(!view?.camera||known(p,m,view))return true
 return Math.hypot(m.x-p.x,m.z-p.z)<=close||encounterInView(view.camera,m)
}
export function retainEncounter(p,m,provoked=false){
 viewFor(p).seen.set(m,{identity:identity(m),serial:m.serial,until:provoked?p.elapsed+6:0})
 // Being struck or hearing an alert must not create a "spotted" warning.
 if(!provoked)confirmAwareness(p,m)
}

// The sense records only the direction at the last confirmed view of the
// player. It is not a marker on the actor's position (and never names it).
const retainFor=1.9,pulseFor=.82
const sameActor=(state,m)=>state&&state.identity===identity(m)&&state.serial===m.serial
export function confirmAwareness(p,m){
 const view=views.get(p)
 if(!view?.camera||!m.active||m.hp<=0||m.ally)return false
 const now=p.elapsed,dx=m.x-p.x,dz=m.z-p.z,dist=Math.hypot(dx,dz)
 if(!Number.isFinite(now)||dist<.001)return false
 let state=view.senses.get(m)
 if(!sameActor(state,m)||now<state.last||now-state.last>=retainFor){
  state={identity:identity(m),serial:m.serial,first:now}
  view.senses.set(m,state)
 }
 Object.assign(state,{last:now,dx:dx/dist,dz:dz/dist,distance:dist,x:m.x,z:m.z})
 return true
}

// Monsters may begin chasing through a noise cue, a pack call, or immediate
// proximity. A warning for the player still requires a confirmed clear view.
// Reuse a known result from the normal detection test; otherwise check at
// bounded intervals only in the isometric mode and only during pursuit.
export function monsterAwareness(p,m,clear,confirmed){
 const view=views.get(p)
 if(!view?.camera||!m.active||m.hp<=0||!m.chase||m.retaliate)return false
 const old=view.checks.get(m),now=p.elapsed
 if(confirmed===undefined&&sameActor(old,m)&&now>=old.at&&now-old.at<.38)return false
 view.checks.set(m,{identity:identity(m),serial:m.serial,at:now})
 return (confirmed??clear(m,p))?confirmAwareness(p,m):false
}

// Project the last confirmed ground bearing against the horizontal axes of
// the active camera. Eight sectors convey only broad direction, consistently
// through zoom, pan and the panoramic tilt. Never follow a hidden actor.
export function awarenessCue(p,m){
 const view=views.get(p),state=view?.senses.get(m),now=p.elapsed
 if(!view?.camera||!sameActor(state,m)||!m.active||m.hp<=0||m.ally)return null
 const gap=now-state.last
 const residual=m.human&&m.chase&&known(p,m,view)&&!encounterInView(view.camera,state)
 const duration=residual?3.2:retainFor
 if(gap<0||gap>=duration)return null
 const e=view.camera.matrixWorld.elements
 const right=Math.hypot(e[0],e[2])||1,forward=Math.hypot(e[8],e[10])||1
 const x=(state.dx*e[0]+state.dz*e[2])/right,y=(state.dx*e[8]+state.dz*e[10])/forward
 const sector=(Math.round(Math.atan2(y,x)*4/Math.PI)+8)%8,angle=sector*Math.PI/4
 const c=Math.cos(angle),s=Math.sin(angle),ratio=Math.max(Math.abs(c),Math.abs(s))
 const age=now-state.first,fresh=age>=0&&age<pulseFor
 const life=Math.max(0,Math.min(1,(duration-gap)/(duration-.45)))
 const pulse=fresh?[1,.62,.94,.72][Math.min(3,Math.floor(age/.205))]:.66
 return {x:50+40*c/ratio,y:50+32*s/ratio,sector,angle,distance:state.distance,fresh,opacity:pulse*life,age}
}

export function offscreenEncounter(p,m){
 const view=views.get(p)
 const state=view?.senses.get(m)
 return view?.camera&&sameActor(state,m)&&!encounterInView(view.camera,state)?awarenessCue(p,m):null
}

// Eight native pixel masks. Rotate the individual pixels, not the artwork,
// so even diagonals retain square edges at any browser zoom.
const masks=Array.from({length:8},(_,sector)=>{
 const angle=sector*Math.PI/4,c=Math.cos(angle),s=Math.sin(angle),pixels=new Set()
 for(const [u,v] of [[-2,-4],[-1,-3],[0,-2],[1,-1],[2,0],[1,1],[0,2],[-1,3],[-2,4],[-4,-2],[-3,-1],[-2,0],[-3,1],[-4,2],[-4,-5],[-4,5]]){
  const x=6+Math.round(u*c-v*s),y=6+Math.round(u*s+v*c)
  pixels.add('M'+x+' '+y+'h1v1h-1Z')
 }
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 13 13" shape-rendering="crispEdges"><path fill="#efd1a4" d="'+[...pixels].join(' ')+'"/></svg>'
 return 'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")'
})

export function encounterHud(){
 let nodes=[],last=-Infinity
 function hide(){for(const n of nodes)n.hidden=true}
 return (p,camera,actors)=>{
  if(!camera?.isOrthographicCamera){last=-Infinity;hide();return}
  if(p.elapsed-last<.09&&p.elapsed>=last)return
  last=p.elapsed
  const hud=globalThis.document?.getElementById?.('hud')
  if(!hud)return
  const cues=[]
  for(const m of actors){const cue=awarenessCue(p,m);if(cue)cues.push(cue)}
  cues.sort((a,b)=>Number(b.fresh)-Number(a.fresh)||a.distance-b.distance)
  const chosen=[]
  for(const cue of cues){
   if(chosen.some(c=>Math.hypot(c.x-cue.x,c.y-cue.y)<18))continue
   chosen.push(cue);if(chosen.length===2)break
  }
  while(nodes.length<chosen.length){
   const n=document.createElement('span'),arrow=document.createElement('i'),caption=document.createElement('small')
   n.className='iso-encounter';n.setAttribute('aria-hidden','true')
   arrow.className='iso-encounter-arrow';caption.textContent='SPOTTED'
   n.append(arrow,caption);hud.append(n);nodes.push(n)
  }
  nodes.forEach((n,i)=>{
   const cue=chosen[i];n.hidden=!cue
   if(!cue)return
   n.style.left=cue.x+'%';n.style.top=cue.y+'%'
   n.style.opacity=cue.opacity
   n.children[0].style.backgroundImage=masks[cue.sector]
   n.children[1].hidden=!cue.fresh
  })
 }
}

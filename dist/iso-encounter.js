// Camera-aware presentation of hostile encounters. Keep the original world
// sight, hearing, faction and memory rules; only reject new player awareness
// where the isometric camera cannot present a contact to the player.
import {Vector3} from './lib/three.module.min.js'
import {ground} from './terrain.js'

const views=new WeakMap()
const pnt=new Vector3(),sample=new Vector3()
const close=3.4,edge=1.03
const base=m=>ground(m.x,m.z)+(m.lift||0)
const identity=m=>m.record??m.data??m

function viewFor(p){
 let view=views.get(p)
 if(!view){view={seen:new WeakMap()};views.set(p,view)}
 return view
}
export function encounterView(p,camera){
 if(!camera?.isOrthographicCamera){const view=views.get(p);if(view)view.camera=null;return}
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
}

// A plain, non-targeting encounter cue, shown only for an established
// hostile NPC outside the frame; no name, health, range or unexplored contact.
export function offscreenEncounter(p,m){
 const view=views.get(p)
 if(!view?.camera||!m.human||!m.active||m.hp<=0||m.ally||!m.chase||!known(p,m,view)||encounterInView(view.camera,m))return null
 sample.set(m.x,base(m)+1.25,m.z).project(view.camera)
 let x=sample.x,y=-sample.y
 if(Math.abs(x)<.01&&Math.abs(y)<.01)y=-1
 const ratio=Math.max(Math.abs(x),Math.abs(y))
 // Occupy the edge, leaving the outer margin clear for other HUD controls.
 return {x:50+43*x/ratio,y:50+38*y/ratio,angle:Math.atan2(y,x),distance:(m.x-p.x)**2+(m.z-p.z)**2}
}

export function encounterHud(){
 let nodes=[],last=-Infinity
 // The DOM is constructed only in isometric play. A fixture without a HUD
 // (a headless simulation, or the title screen) remains fully supported.
 function hide(){for(const n of nodes)n.hidden=true}
 return (p,camera,actors)=>{
  if(!camera?.isOrthographicCamera){last=-Infinity;hide();return}
  if(p.elapsed-last<.09&&p.elapsed>=last)return
  last=p.elapsed
  const hud=globalThis.document?.getElementById?.('hud')
  if(!hud)return
  const cues=[]
  for(const m of actors){const cue=offscreenEncounter(p,m);if(cue)cues.push(cue)}
  cues.sort((a,b)=>a.distance-b.distance)
  const chosen=[]
  for(const cue of cues){
   if(chosen.some(c=>Math.hypot(c.x-cue.x,c.y-cue.y)<18))continue
   chosen.push(cue);if(chosen.length===2)break
  }
  while(nodes.length<chosen.length){
   const n=document.createElement('span'),arrow=document.createElement('i'),caption=document.createElement('small')
   n.className='iso-encounter';n.setAttribute('aria-hidden','true')
   arrow.className='iso-encounter-arrow';caption.textContent='CONTACT'
   n.append(arrow,caption);hud.append(n);nodes.push(n)
  }
  nodes.forEach((n,i)=>{
   const cue=chosen[i];n.hidden=!cue
   if(!cue)return
   n.style.left=cue.x+'%';n.style.top=cue.y+'%'
   n.style.setProperty('--direction',cue.angle+'rad')
  })
 }
}

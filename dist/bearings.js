import {threshold} from './atlas.js'

// Use the same angular pitch as the engraved scale above the markers.
// Nearby bodies behind the player are grouped at each outside edge.
const {min,max,hypot,atan2,abs,PI}=Math
const pitch=3.1/15
export function bearings(p,casualties,yaw,limit=48){
 const marks=[]
 function plot(o){
  const dx=o.x-p.x,dz=p.z-o.z,r=hypot(dx,dz)
  if(r>80)return
  const d=r<.45?0:((atan2(dx,dz)*180/PI-yaw+540)%360)-180
  const edge=d>limit?1:d< -limit?-1:0
  const angle=edge?edge*limit:d
  marks.push({angle,r,edge})
 }
 for(const o of p.drops||[])if(o.list?.length&&o.until>p.elapsed)plot(o)
 const ledger=p.cacheState?.ledger
 if(ledger)for(const o of casualties||[])if(ledger[o.id]?.list?.length!==0)plot(o)
 marks.sort((a,b)=>a.r-b.r)
 const visible=[]
 for(const m of marks){
  if(visible.some(n=>abs(n.angle-m.angle)<5.8))continue
  visible.push(m)
  if(visible.length===10)break
 }
 return visible
}
export function compassLoot(el){
 const nodes=[]
 let needle
 if(el.parentElement){
  needle=document.createElement('i')
  needle.className='returnNeedle'
  needle.setAttribute('role','img')
  needle.setAttribute('aria-label','Messel Obelisk')
  needle.hidden=true
  el.parentElement.appendChild(needle)
 }
 let extent=48,width=0,height=0
 return (p,casualties,yaw)=>{
  if(width!==innerWidth||height!==innerHeight){
   // The first draw of a loaded save happens while the HUD is still hidden.
   // Never cache a zero-width reading, including on a paused resize.
   const span=el.clientWidth
   if(!span)return
   width=innerWidth;height=innerHeight
   const size=parseFloat(getComputedStyle(el).fontSize)||14
   extent=max(12,(span/size*.413-.38)/pitch)
  }
  // A cyan stone marks the return crossing when looking towards The Tor.
  // Respect the compass edge and leave the tracked destination on its own row.
  const nearby=bearings(p,casualties,yaw,extent)
  let toward=Infinity
  if(needle){
   const x=threshold.x-p.x,z=p.z-threshold.z,r=hypot(x,z)
   if(!p.inMessel&&r<110&&r>3.4){
    const a=((atan2(x,z)*180/PI-yaw+540)%360)-180
    if(abs(a)<=extent){
     toward=a
     needle.style.left='calc(50% + '+(a*pitch).toFixed(3)+'em)'
     needle.style.opacity=min(1,(110-r)/17).toFixed(2)
    }
   }
   needle.hidden=!Number.isFinite(toward)||nearby.some(m=>abs(m.angle-toward)<4.8)
  }
  for(let i=0;i<nearby.length;i++){
   if(!nodes[i]){
    const elMark=document.createElement('span')
    elMark.textContent='×'
    el.appendChild(elMark);nodes.push(elMark)
   }
   const node=nodes[i],m=nearby[i]
   node.hidden=false
   node.style.left='calc(50% + '+(m.angle*pitch).toFixed(3)+'em)'
   node.style.opacity=(1-.46*m.r/80).toFixed(2)
   node.className=m.edge>0?'right':m.edge<0?'left':m.r<8?'near':''
  }
  for(let i=nearby.length;i<nodes.length;i++)nodes[i].hidden=true
 }
}

/* Camera-up in map coordinates; the operative may face another direction.
   Convert world bearings to screen angles without inheriting player yaw. */
const wrapAngle=a=>((a%360)+360)%360
export function overheadBearing(cameraYaw,playerYaw,position,guide=null){
 const heading=wrapAngle(-cameraYaw*180/PI)
 const facing=wrapAngle(-playerYaw*180/PI-heading)
 const waypoint=guide?wrapAngle(atan2(guide.x-position.x,position.z-guide.z)*180/PI-heading):null
 const label=['N','NE','E','SE','S','SW','W','NW'][Math.round(heading/45)%8]
 return {heading,facing,waypoint,label:label+' '+String(Math.round(heading)%360).padStart(3,'0')+'°'}
}

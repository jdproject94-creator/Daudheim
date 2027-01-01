// The control, viewmodel and equipment study all use the same normalized clock.
// Handling mass for carry and cut inertia.
export const swordKg=3.2
export const swingDuration=1.38,commit=.1856/swingDuration,contact=.61
// Peak air displacement just ahead of the edge crossing.
export const swishPhase=contact-.18/swingDuration
export const stowPhase=contact+.1
export const riseTime=.18,lowerTime=.16,recoilTime=.22
export const cutNames=['Descending','Backhand','Rising','Overhead']
export const swingClips={...Object.fromEntries(cutNames.map(name=>[name,swingDuration])),
 Thrust:swingDuration,Block:1,Rebound:swingDuration}
export function swordStudy(clip,phase){
 if(clip==='Block')return {
  guard:Math.min(1,phase/riseTime,(1-phase)/lowerTime),
  kickGuard:phase<contact?0:Math.max(0,1-(phase-contact)/recoilTime)
 }
 if(!Object.hasOwn(swingClips,clip))return {}
 return {blade:{sword:true,phase,cut:Math.max(0,cutNames.indexOf(clip)),
  heavy:clip==='Thrust',impact:clip==='Rebound'&&phase>=contact?1:0}}
}

// Animation clock, seconds after the shot. No state on a shared mesh.
export const stkStroke=8.45,stkBrassTime=.024
function ease(age,a,b){
 const t=Math.min(1,Math.max(0,(age-a)/(b-a)))
 return t*t*(3-2*t)
}
export const stkTravel=age=>ease(age,0,stkBrassTime)*(1-ease(age,.033,.083))
export const stkPress=age=>-.20*(1-ease(age,.032,.081))
export const stkCaseSocket=[2.36,1.81,-12.28]
export const stkModes=['AUTO','SEMI','SAFE']
export function stkMode(p,id){
 const mode=p.stkModes?.[id]
 return stkModes.includes(mode)?mode:'AUTO'
}
export function cycleStkMode(p,id){
 const modes=p.stkModes??={}
 return modes[id]=stkModes[(stkModes.indexOf(stkMode(p,id))+1)%stkModes.length]
}

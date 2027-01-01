// The inventory counts individual cigarettes. Only the shop bundles them.
export const packSize=20,burnTime=90
export const remaining=p=>Math.max(0,Math.min(burnTime,(p.smokeUntil||0)-(p.elapsed||0)))
export function ignition(p,land,phys,nearFire,clearance){
 if(p.lighter>0)return 'lighter'
 if(p.inMessel||p.afloat>.55||Math.abs(p.y||0)>1.3)return
 const source={}
 if(nearFire(p,source,2.2)&&phys.clear?.(p,source)!==false)return 'campfire'
 for(const {core} of land.fields||[]){
  if(core?.kind===1&&clearance(core,p.x,p.z)<=1.6&&phys.clear?.(p,core)!==false)return 'kiln'
 }
}
export function light(p){
 if(!(p.cigarettes>0)||remaining(p)||p.fall||p.hp<=0)return false
 p.flickPending=false
 p.cigarettes--
 p.chainSmoke=(p.elapsed||0)<(p.nextFullSmoke||0)
 p.nextFullSmoke=(p.elapsed||0)+burnTime+180
 p.smokeUntil=(p.elapsed||0)+burnTime
 return true
}

export function beginFlick(p,input){
 if(!p.flickPending||p.tool||p.consume||p.scene||p.opening||p.skin||p.swap||p.fall||
    p.reload||p.blade||p.bowDraw||p.delay||p.kick||input.aim||input.fire||input.tap||
    input.heavy||input.run||p.ads>=.08||p.hp<=0)return
 p.flickPending=false
 p.consume={item:'cigarettes',id:'discard',phase:0,discard:true}
}

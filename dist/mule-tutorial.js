import {inFrame} from './footage-sight.js'

const key='daudheim.muleRead'

// Keep the character flag for portable saves. Also remember the sighting across
// expeditions and older checkpoints on this browser, even if saving is blocked.
export function muleTutorial(phys,flare,models,storage=()=>globalThis.localStorage){
 let seen=false,current,held=0
 const lid={x:0,y:0,z:0}
 function remember(state){
  seen=state.muleRead=true
  try{storage()?.setItem(key,'1')}catch{}
 }
 function alreadyRead(){
  try{return storage()?.getItem(key)==='1'}catch{return false}
 }
 function reset(p,known=false){
  current=null;held=0
  const state=p.cacheState
  if(seen||known||state.muleRead)remember(state)
  else if(alreadyRead())seen=state.muleRead=true
 }
 function visible(p,view,drop){
  const optics=p.opticZoom>.65
  // Require the signal itself or the case. A tip of smoke above a roof
  // and a journal marker through a hill aren't enough to identify a drop.
  if(flare.visible&&inFrame(view,phys,flare.position,154,.96,optics))return true
  const mesh=models.get(drop.id)
  if(!mesh?.visible)return false
  lid.x=mesh.position.x;lid.y=mesh.position.y+.48;lid.z=mesh.position.z
  return inFrame(view,phys,lid,131,.96,optics)
 }
 function observe(p,dt,view,playing){
  const state=p.cacheState,drop=state?.air
  if(drop!==current){current=drop;held=0}
  if(seen||state?.muleRead||!drop||!playing||dt<=0||p.hp<=0||p.inMessel||p.opening||
     p.study||p.scene||p.swap||p.consume||p.skin||p.fall||drop.claimedBy||
     p.elapsed>=drop.until||state.ledger?.[drop.id]?.list?.length===0||!visible(p,view,drop)){
   held=0
   return false
  }
  held+=Math.min(.08,dt)
  if(held+1e-8<.14)return false
  // Another tab may have shown it since this expedition began.
  if(alreadyRead()){seen=state.muleRead=true;return false}
  remember(state)
  return true
 }
 return {reset,observe}
}

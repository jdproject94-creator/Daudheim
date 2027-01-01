import {dist} from './movement.js'
import {receive} from './orders.js'

export function createLoot({
  runtime,sound,ui,land,world,actions,guide,fall
}){
 function inspect(){
  const p=runtime.p
  if(p.opening||p.scene||p.skin||p.blade||p.consume)return
  if(p.focus?.what==='frog'){
   if(land.shallows.catch(p)){receive(p,'frog');ui.notify('Caught a marsh frog');ui.checkpoint?.()}
   p.focus=null;return
  }
  const f=world.focus(p,runtime.iso?.active?runtime.iso.cursor:null)
  if(!f)return
  if(f.what==='drop'&&!f.obj.human&&f.obj.type!=='shambler'&&!f.obj.skinned){
   if(p.gear.knife!=='knife'){ui.notify('Equip the FM-500 to skin');return}
   if(p.tool)actions.stow(p)
   p.skin={f,age:0,duration:2.65}
   p.reload=p.ads=p.sprint=0;p.queuedCut=null;sound.drawKnife()
   return
  }
  const v=world.open(p,f)
  if(!p.hp){fall();return}
  guide();return v
 }
 function takeLoot(v,i){
  const ok=world.take(runtime.p,v,i)
  if(ok)guide()
  return ok
 }
 function skin(dt){
  const p=runtime.p
  const s=p.skin,prev=s.age/s.duration
  s.age+=dt
  const u=s.age/s.duration
  for(const cut of [.35,.64])if(prev<cut&&u>=cut){sound.slash(false);sound.cue('stab',.28,.74+cut*.4)}
  if(p.hurt>.48||dist(p,s.f.obj)>2.7){p.skin=null;ui.notify('Skinning interrupted');return}
  if(u>=1){
   p.skin=null
   const view=world.open(p,s.f)
   guide();ui.onLoot?.(view)
  }
 }
 return {inspect,takeLoot,skin}
}

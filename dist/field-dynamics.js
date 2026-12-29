// Cosmetic bodies never gate loading, firing or movement. The local bundle
// contains the WASM bytes and reuses the game's existing Three instance.
export function fieldDynamics(scene,walls,bar,ground){
 let active,disposed=false
 const ready=import('./lib/dynamics.js')
  .then(({createDynamics})=>createDynamics(scene,walls,bar,ground))
  .then(d=>{if(disposed)d.dispose();else active=d;return !disposed})
  .catch(error=>{console.warn('Field dynamics unavailable',error);return false})
 return {
  ready,
  sweep:(ray,length,velocity,salvo)=>active?.sweep(ray,length,velocity,salvo),
  eject(cam,gun,offset){if(!active)return false;active.eject(cam,gun,offset);return true},
  update:(dt,p)=>active?.update(dt,p),
  reset:()=>active?.reset(),
  dispose(){disposed=true;active?.dispose();active=undefined}
 }
}

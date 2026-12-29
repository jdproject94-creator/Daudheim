// Only the hotkey dispatcher runs during normal play. All panels have separate
// module graphs. Never write a tuning multiplier to a save or player config.
const args=new URLSearchParams(globalThis.location?.search)
export const physicsEnabled=args.get('physics')==='1'
export const authorMode=args.get('tools')==='1'
export function fieldTools(renderer,print,notify){
 const state={pace:1,kick:1,fog:1,key:1}
 let surface
 let playing=true,stats,controls,profile=false,tune=false,loadingPerf,loadingTools
 const inspect=async()=> (await import('./lib/spector.js')).capture(renderer.domElement)
 function tuning(){
  if(!authorMode)return
  tune=!tune
  if(tune&&document.pointerLockElement)document.exitPointerLock()
  if(controls){controls.show(tune);return}
  loadingTools??=import('./lib/tuning.js').then(({panel})=>{
   controls=panel(state,print.status,inspect,tuning,surface,print.uniforms);controls.show(tune)
  }).catch(e=>{console.warn(e);loadingTools=null;tune=false;notify('Could not open the tuning panel')})
 }
 function performancePanel(){
  profile=!profile
  if(stats){stats.show(playing&&profile);return}
  loadingPerf??=import('./lib/performance.js').then(({monitor})=>{
   stats=monitor(renderer);stats.show(playing&&profile)
  }).catch(e=>{console.warn(e);profile=false;loadingPerf=null;notify('Performance panel unavailable')})
 }
 function guard(method){
  try{stats[method]()}catch(error){profile=false;stats.show(false);console.warn('Profiler disabled',error)}
 }
 return {state,attachWater(u){surface=u},tuning,performancePanel,isEditing:()=>tune,
  setPlaying(next){
   if(playing===next)return
   playing=next
   if(!playing&&tune)tuning()
   if(profile)stats?.show(playing)
  },
  begin(){if(profile&&stats)guard('begin')},
  end(){if(profile&&stats)guard('end');if(tune)controls?.update()}}
}

import {ashPrint} from './ash-print.js'

// The v48 path does not even fetch the optional rendering libraries. Keep the
// print and its render targets alive when options change or a driver fails.
export function fieldLight(renderer,cfg,soft=false){
 let selected,active,pending,create,parallel,closed=false,label='Compat'
 const print=ashPrint(renderer,cfg,{render,soft,enabled:()=>!!active})
 function stop(){
  active?.dispose()
  active=null
  parallel=undefined
 }
 function fail(error){
  stop()
  label='Compat · effects unavailable'
  console.warn('Using the original ash print',error)
 }
 function select(value){
  selected=value
  stop()
  if(value!=='balanced'&&value!=='high'){label='Compat';return}
  if(soft||!renderer.extensions.has('EXT_color_buffer_float')){
   label=soft?'Compat · software':'Compat · float targets unavailable'
   return
  }
  label='Lighting loading'
  pending??=import('./lib/atmosphere.js')
  const request=pending
  return request.then(({atmosphere})=>{
   if(!closed&&selected===value&&!active){
    create=atmosphere
    active=create(renderer,value)
   }
  }).catch(error=>{
   if(pending===request)pending=null
   if(!closed&&selected===value)fail(error)
  })
 }
 function render(scene,camera,world,day,finish){
  if(!active||world.width<2||world.height<2)return false
  const xr=renderer.xr.enabled,clear=renderer.autoClear
  try{
   // N8AO compiles the projection into its depth and normal reconstruction.
   // Reusing a perspective variant collapses orthographic positions onto
   // the middle clip plane and paints a dark band across level ground.
   const next=!!camera.isOrthographicCamera
   if(parallel!==undefined&&parallel!==next){
    stop()
    active=create(renderer,selected)
   }
   parallel=next
   label=active.render(scene,camera,world,day,finish)
   return true
  }catch(error){
   fail(error)
   return false
  }finally{
   renderer.xr.enabled=xr;renderer.autoClear=clear
  }
 }
 return {
  uniforms:print.uniforms,prepareMaterial:print.prepareMaterial,resize:print.resize,warm:print.warm,
  prepare(){return select(cfg.lighting??'compat')},
  draw(scene,camera,hands,eye,day,sweep,runtime){
   if(closed)return
   const mode=cfg.lighting??'compat'
   if(mode!==selected)select(mode)
   print.draw(scene,camera,hands,eye,day,sweep,runtime)
  },
  setQuality(value){
   if(closed)return
   cfg.lighting=value
   if(selected!==value)select(value)
  },
  status:()=>label,
  dispose(){
   if(closed)return
   closed=true;stop();print.dispose()
  }
 }
}

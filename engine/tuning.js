import {Pane} from 'tweakpane'

export function panel(state,status,inspect,close,water,grade) {
 const root=document.createElement('aside')
 root.dataset.instrument='tuning'
 root.style.cssText='position:fixed;top:12px;right:12px;z-index:5000;width:min(315px,94vw);max-height:92vh;overflow:auto;pointer-events:auto;--tp-font-family:monospace;--tp-base-background-color:rgba(19,26,26,.96);--tp-base-border-radius:3px;--tp-base-unit-size:26px;--tp-label-foreground-color:#e8e1cd;--tp-monitor-foreground-color:#d2b98d;--tp-base-font-size:13px'
 document.body.appendChild(root)
 const pane=new Pane({container:root,title:'Daudheim  /  F4'})
 const defaults={...state}
 const rows=[['pace','Movement',.6,1.4],['kick','Recoil',0,2],['fog','Fog density',.5,1.6],['key','Sunlight',.4,2]]
 for(const [name,label,min,max] of rows)pane.addBinding(state,name,{label,min,max,step:.01})
 pane.addButton({title:'Reset tuning'}).on('click',()=>{Object.assign(state,defaults);pane.refresh()})
 if(water&&grade){
  const folder=pane.addFolder({title:'Water and light',expanded:false})
  const resets=[]
  function slider(u,label,min,max,step=.01){
   const value=u.value
   folder.addBinding(u,'value',{label,min,max,step})
   resets.push(()=>{u.value=value})
  }
  slider(water.uWaterLevel,'Level (m)',-1.5,.35)
  for(const [u,label] of [[water.uShallowColor,'Shallows'],[water.uDeepColor,'Deep water']]){
   const value=u.value.clone(),holder={rgb:{r:value.r,g:value.g,b:value.b}}
   folder.addBinding(holder,'rgb',{label,color:{type:'float'}}).on('change',({value:v})=>u.value.setRGB(v.r,v.g,v.b))
   resets.push(()=>{u.value.copy(value);Object.assign(holder.rgb,{r:value.r,g:value.g,b:value.b})})
  }
  slider(water.uWaveScale,'Waves',0,2)
  slider(water.uPixelSnap,'Texels / m',0,80,1)
  slider(water.uFoamIntensity,'Foam',0,2)
  slider(water.uDensity,'Absorption',.15,4)
  slider(grade.uVolumetricIntensity,'Scattering',0,2)
  slider(grade.uWarmth,'Warmth',0,1.8)
  slider(grade.uContrast,'Contrast',0,.95)
  folder.addButton({title:'Reset water and light'}).on('click',()=>{for(const reset of resets)reset();pane.refresh()})
 }
 const result={mode:status(),capture:'Ready'}
 pane.addBinding(result,'mode',{label:'Lighting',readonly:true})
 pane.addBinding(result,'capture',{label:'Frame capture',readonly:true})
 const button=pane.addButton({title:'Inspect next frame in Spector.js'})
 button.on('click',async()=>{
  if(button.disabled)return
  button.disabled=true; result.capture='Waiting for render';pane.refresh()
  try{await inspect();result.capture='Captured'}
  catch(e){console.warn('Spector capture',e);result.capture='Capture failed'}
  finally{button.disabled=false;pane.refresh()}
 })
 pane.addButton({title:'Close panel  ·  F4'}).on('click',close)
 return {
  show(on){root.hidden=!on;root.style.display=on?'':'none';if(on)pane.refresh()},
  update(){if(result.mode!==status()){result.mode=status();pane.refresh()}}
 }
}

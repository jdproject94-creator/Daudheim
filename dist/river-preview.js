import {fieldLoop} from './field-loop.js'
import {expedition} from './expedition.js'
import {views as entries,patrolViews} from './field-views.js'
import {FieldScene} from './field-scene.js'
// A save-free field study. The canvas, materials and light slots follow play.
import * as T from './lib/three.module.min.js'
import {ground} from './terrain.js'
import {landscapeSteps} from './land.js'
import {loadSteps} from './loading-steps.js'
import {assetStage,presented} from './asset-stage.js'
import {conditions} from './sector.js'
import {fieldLight} from './field-light.js'
import {waterContact} from './field-contact.js'
import {makeBeast} from './actors.js'
import {walkLength} from './stray-motion.js'

const by=id=>document.getElementById(id)
const named=new URLSearchParams(location.search).get('reach')
const views=entries.concat(patrolViews)
const selected=views.findIndex(q=>q.id===named)
const picker=by('reach')
for(const {name,id} of entries)picker.add(new Option(name,id))
const shelters=document.createElement('optgroup')
shelters.label='Patrol shelters'
for(const {name,id} of patrolViews)shelters.append(new Option(name,id))
picker.append(shelters)
function notice(text){
 by('load').hidden=text==null
 by('message').textContent=text||''
 by('retry').hidden=true
}
function fail(message,error){
 if(error)console.error(error)
 notice(message)
 by('retry').hidden=false
}
function stills(){
 document.body.classList.add('stills')
 by('hint').textContent='Still view · WebGL 2 is unavailable in this browser'
 const plate=by('plate')
 function select(shot){
  picker.value=shot.id
  by('where').textContent=shot.name
  plate.alt=shot.name+' · field photograph'
  plate.onerror=()=>fail('This view could not be loaded.')
  plate.src='./survey/'+shot.id+'.jpg'+new URL(import.meta.url).search
  by('again').href='./river.html?reach='+shot.id
 }
 picker.onchange=()=>select(views.find(q=>q.id===picker.value))
 select(views[selected]||views[0])
 notice(null)
}
async function start(){
 const canvas=by('view')
 const gl=canvas.getContext('webgl2',{antialias:false,alpha:false})
 if(!gl)return stills()
 const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:false})
 const info=gl.getExtension('WEBGL_debug_renderer_info')
 const soft=/swiftshader|llvmpipe|lavapipe|software|virgl/i.test(info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'')
 renderer.autoClear=false
 const loop=fieldLoop({canvas,gl,soft,draw,size,presented,notice,fail,
  restore(){land.illumination.restore()}})
 function progress(value,label){
  if(!loop.lost)notice(label+'  ·  '+Math.round(value)+'%')
  return new Promise(done=>requestAnimationFrame(()=>setTimeout(done,0)))
 }
 const scene=new FieldScene(),cam=new T.PerspectiveCamera(64,1,.045,192)
 const config={lighting:'compat',exposure:100,water:'depth',softWobble:true,coldPrint:false}
 const land=await loadSteps(landscapeSteps(scene,cam,soft),(label,i)=>progress(4+i*4,label))
 const exhibits=expedition(scene,land,{},{}),observer={lore:[],opening:true}
 exhibits.reset()
 const print=fieldLight(renderer,config,soft)
 await progress(53,'Preparing the riverbank')
 land.shelterMap.bind()
 const dog={...makeBeast('dog'),type:'dog'},actors=[[dog]]
 const contact=waterContact(land.waterFX,actors)
 scene.add(dog.root)
 land.coatProps();land.illumination.bind(renderer,actors)
 const buttons=document.querySelectorAll('[data-view]')
 const cameras=[[490,1.71,-206,507,.69,-195],[503,-.55,-205,507,-.53,-196],[.48,1.62,8,4.2,1.98,22]]
 for(const shot of views){
  const {x,z,h,dx,dz,drop}=shot,y=ground(x,z)+h
  cameras.push([x,y,z,x+dx*10,y-10*drop,z+dz*10])
 }
 picker.onchange=()=>select(views.findIndex(q=>q.id===picker.value)+3)
 const on=id=>by(id).getAttribute('aria-pressed')==='true'
 let view=0,climate,drag,clock=0,stride=0
 function link(){
  const play=document.querySelector('header a')
  play.hidden=!!views[view-3]?.observe
  if(play.hidden){
   play.removeAttribute('href')
   return
  }
  const query=new URLSearchParams({weather:on('rain')?'rain':'clear'})
  if(view<2)query.set('bank','1')
  if(view>=3)query.set('reach',views[view-3].id)
  if(on('night'))query.set('night','1')
  if(on('lamp'))query.set('torch','1')
  if(config.water==='terrain')query.set('shore','terrain')
  play.href='./?'+query
 }
 function weather(){climate=conditions(on('night')?1778:420,on('rain')?980:488);link()}
 function select(n){
  view=n
  const [x,y,z,a,b,c]=cameras[view]
  cam.position.set(x,y,z);cam.rotation.order='YXZ';cam.lookAt(a,b,c)
  const shot=views[n-3]
  by('where').textContent=shot?.name||['Riverbank','Below the surface','The Tor'][n]
  picker.value=shot?.id||''
  picker.classList.toggle('selected',!!shot)
  for(const button of buttons)button.setAttribute('aria-pressed',Number(button.dataset.view)===n)
  by('hint').textContent=shot?.observe?'Drag to look around · Inside the alarm wire · Survey only':shot?'Drag to look around · Play here opens an unsaved field visit':n===0?'Drag to look around · Tap the water for ripples':n===1?'Drag to look around · Try the torch':'Drag to look around · Toggle night to see lantern shadows'
  by('mode').style.display=n?'none':''
  by('rain').disabled=n===1
  link()
  land.waterFX.reset()
 }
 for(const button of buttons)button.onclick=()=>select(Number(button.dataset.view))
 for(const id of ['rain','night','lamp'])by(id).onclick=()=>{
  by(id).setAttribute('aria-pressed',!on(id));weather()
 }
 by('mode').onclick=()=>{
  config.water=config.water==='depth'?'terrain':'depth'
  link()
  by('mode').textContent=config.water==='depth'?'Depth · Scene':'Depth · Terrain'
 }
 const pointer=new T.Vector2(),ray=new T.Raycaster()
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:cam.rotation.y,pitch:cam.rotation.x}
 }
 canvas.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  cam.rotation.set(T.MathUtils.clamp(drag.pitch+(e.clientY-drag.y)*.004,-1.49,1.49),
   drag.yaw+(e.clientX-drag.x)*.004,0,'YXZ')
 }
 canvas.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return
  if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6){
   pointer.set(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight)
   cam.updateMatrixWorld(true);ray.setFromCamera(pointer,cam)
   contact.sweep(ray.ray,cam.far)
  }
  drag=null
 }
 canvas.onpointercancel=()=>{drag=null}
 function size(){
  cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
  const s=Math.min(devicePixelRatio||1,(soft?288:800)/innerHeight,(soft?512:1460)/innerWidth)
  const w=Math.max(2,Math.round(innerWidth*s)),h=Math.max(2,Math.round(innerHeight*s))
  renderer.setSize(w,h,false);print.resize(w,h)
 }
 function draw(dt){
  clock+=dt
  const t=clock+35,angle=.45*clock
  dog.root.visible=view<2
  if(dog.root.visible){
   const x=494+1.19*Math.cos(angle),z=-202+2.06*Math.sin(angle)
   const dx=-1.19*Math.sin(angle),dz=2.06*Math.cos(angle)
   dog.root.position.set(x,ground(x,z),z);dog.root.rotation.y=Math.atan2(dx,dz)
   stride=(stride+dt*.45*Math.hypot(dx,dz)/walkLength)%1
   dog.pose({time:t,stride,walk:.42})
  }
  observer.x=cam.position.x;observer.z=cam.position.z;observer.climate=climate
  exhibits.update(observer,t,0)
  cam.updateMatrixWorld(true);land.update(t,0,on('lamp'),false,climate)
  land.illumination.update(t);contact.update(t,cam.position)
  print.draw(scene,cam,null,null,climate.light)
 }
 select(selected<0?0:selected+3);weather()
 if(!soft&&!loop.lost){
  // r172's asynchronous compiler keeps polling old programs after a
  // context reset. Yield between short batches the viewer can abandon.
  const assets=assetStage(renderer,72,print.prepareMaterial,{allowParallel:false})
  assets.collect(scene)
  try{
   await assets.run(scene,cam,null,null,(f,label)=>progress(60+32*f,label))
  }catch(e){
   // Interrupted precompilation is optional. The first visible draw will
   // re-upload all active geometry, textures and post targets on demand.
   if(!loop.lost)throw e
  }
 }
 await progress(94,'Preparing the view')
 loop.start()
}
try{await start()}catch(e){console.error(e.stack);fail(e.message)}

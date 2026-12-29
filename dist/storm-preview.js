// Standalone, silent replay. Same world, storm, optics and rider as gameplay.
// No run, save system, combat simulation or player state is loaded.
import * as T from './lib/three.module.min.js'
import {landscape} from './land.js'
import {ashPrint} from './ash-print.js'
import {stormRider} from './storm-rider.js'
import {conditions} from './sector.js'
import {ground} from './terrain.js'
import {obelisk} from './obelisk.js'
import {stone} from './crossing.js'

const by=id=>document.getElementById(id)
function start(){
 const renderer=new T.WebGLRenderer({canvas:by('view'),antialias:false})
 renderer.autoClear=false
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(75,1,.045,192)
 const print=ashPrint(renderer,{exposure:100}),land=landscape(scene,cam,true)
 const monument=obelisk(scene,stone.x,stone.z)
 monument.root.position.y=ground(stone.x,stone.z)
 const state={elapsed:1310,climate:conditions(1310),pitch:.68,cacheState:{}}
 cam.position.set(0,1.67+ground(0,9),9)
 cam.rotation.set(state.pitch,.101,0,'YXZ')
 const rider=stormRider(scene,cam,null,()=>0)
 const pause=by('pause'),again=by('again')
 let playing=true,last=0,clock=0,cycle=0,dirty=true
 function resize(){
  cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
  const scale=Math.min(devicePixelRatio||1,536/innerHeight,1060/innerWidth)
  const w=Math.max(2,Math.round(innerWidth*scale)),h=Math.max(2,Math.round(innerHeight*scale))
  renderer.setSize(w,h,false);print.resize(w,h)
  dirty=true
 }
 function toggle(){
  playing=!playing;pause.textContent=playing?'Pause':'Resume';last=0
 }
 function replay(){
  if(!playing)toggle()
  cycle=0;last=0;state.cacheState={};rider.reset()
 }
 function draw(now){
  const dt=playing&&!document.hidden&&last?Math.min(.065,(now-last)/1000):0
  last=now
  if(dt||dirty){
   clock+=dt;cycle+=dt
   if(cycle>=5.7)replay()
   const t=655+clock
   land.update(t,0,false,false,state.climate)
   monument.update(t,0,state.climate.light)
   if(cycle>=.55)rider.update(state,t,dt,false)
   print.draw(scene,cam,null,null,state.climate.light)
   dirty=false
   by('load').hidden=true;pause.disabled=again.disabled=false
  }
  requestAnimationFrame(draw)
 }
 pause.onclick=toggle;again.onclick=replay
 window.addEventListener('keydown',e=>{
  if(e.target!==document.body||e.repeat)return
  if(e.code==='Space'){e.preventDefault();toggle()}
  if(e.code==='KeyR')replay()
 })
 window.addEventListener('resize',resize)
 resize();requestAnimationFrame(draw)
}
try{start()}catch(error){
 by('load').textContent='This preview needs WebGL 2. Enable hardware acceleration and reload.'
 console.error(error)
}

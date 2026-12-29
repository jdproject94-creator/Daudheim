// Live weather study using the same terrain, lighting and particles as play.
import * as T from './lib/three.module.min.js'
import {landscape} from './land.js'
import {ashPrint} from './ash-print.js'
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
 const times=[48,1997,1312],views=['Main road','Rooftops','Woodland','Boot tracks']
 let clearing=false,started=0,caption=''
 let phase=0,view=0,lit=false,playing=true,clock=0,last=0,dirty=true
 function resize(){
  cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
  const scale=Math.min(devicePixelRatio||1,580/innerHeight,1100/innerWidth)
  const w=Math.max(2,Math.round(innerWidth*scale)),h=Math.max(2,Math.round(innerHeight*scale))
  renderer.setSize(w,h,false);print.resize(w,h);dirty=true
 }
 function frame(now){
  if(playing&&last&&!document.hidden)clock+=Math.min(.12,(now-last)/1000)
  last=now
  if(playing||dirty){
   const t=48+clock,climate=conditions(2*times[phase])
   climate.flurry=conditions(t).flurry
   if(clearing){
    // Compress the tail of the same weather front while holding the sun still.
    const w=conditions(2*Math.min(226,67+9*(clock-started)))
    for(const k of ['ashfall','ash','wind','cloud','fog','erosion','weather'])climate[k]=w[k]
    climate.powder*=Math.min(1,w.powder/conditions(134).powder)
   }
   const [x,z,yaw,pitch]=[[.6,9,.014,.116],[.4,8,-1.02,.31],[7,80,-.84,.03],[.25,8,.09,-.93]][view]
   cam.position.set(x,ground(x,z)+1.65,z)
   cam.rotation.set(pitch,yaw+.067*Math.sin(.14*clock),0,'YXZ')
   land.update(t,0,lit,false,climate)
   monument.update(t,0,climate.light)
   print.draw(scene,cam,null,null,climate.light)
   const label=(clearing?(climate.powder>.002?'Clearing':'After ashfall'):'Ashfall')+'  ·  '+views[view]+'  /  '+climate.clock
   if(caption!==label){caption=label;by('label').textContent=label}
   if(dirty){
    by('load').hidden=true
    for(const b of document.querySelectorAll('button'))b.disabled=false
    dirty=false
   }
  }
  requestAnimationFrame(frame)
 }
 by('pause').onclick=()=>{playing=!playing;by('pause').textContent=playing?'Pause':'Resume';last=0}
 by('torch').onclick=()=>{lit=!lit;by('torch').setAttribute('aria-pressed',String(lit));dirty=true}
 by('clear').onclick=()=>{
  clearing=!clearing;started=clock;dirty=true
  by('clear').setAttribute('aria-pressed',String(clearing))
  by('clear').textContent=clearing?'Restore ashfall':'Clear skies'
  if(!playing)by('pause').click()
 }
 by('time').onclick=()=>{phase=(phase+1)%times.length;dirty=true}
 by('viewpoint').onclick=()=>{
  view=(view+1)%views.length;dirty=true
  land.clearTracks()
  if(view===3)for(let i=0;i<6;i++)
   land.footfall({x:0,z:7.6-i*.73,yaw:0,climate:conditions(2*times[phase])},clock+44+i*.6,.73,false,false)
 }
 window.addEventListener('resize',resize)
 resize();requestAnimationFrame(frame)
}
try{start()}catch(error){
 by('load').textContent='This preview needs WebGL 2. Enable hardware acceleration and reload.'
 console.error(error)
}

import * as T from '../../dist/lib/three.module.min.js'
import {landscapeSteps} from '../../dist/land.js'
import {conditions} from '../../dist/sector.js'
import {ashPrint} from '../../dist/ash-print.js'
import {hallDoors} from '../../dist/hall-doors.js'
import {torGates} from '../../dist/tor-gates.js'
import {ground} from '../../dist/terrain.js'
import {collision} from '../../dist/movement.js'

const $=name=>document.getElementById(name)
const scene=new T.Scene(),cam=new T.PerspectiveCamera(68,16/9,.045,384)
const r=new T.WebGLRenderer({canvas:$('world'),antialias:false})
const p={x:0,z:49.7,yaw:1,pitch:0},day=conditions(480),keys=new Set()
const points=[
 ['Gate',.12,49.7,.8,.035],['Street',3.22,44.6,1.03,.045],['Entrance',-3.46,36,1.571,0],
 ['Counter',-9.27,36.63,3.14,-.032],['Receiving',-20.76,48.24,0,.015],['Warehouse',-29.8,36,-1.571,.018],
 ['Hearth',-19.27,36.48,-2.46,-.07],['West',-35.8,36,-1.57,.21]]
const jump=i=>{
 const [,x,z,yaw,pitch]=points[i];Object.assign(p,{x,z,yaw,pitch})
 document.querySelectorAll('button').forEach((b,j)=>b.classList.toggle('active',j===i))
}
points.forEach(([name],i)=>{
 const b=document.createElement('button');b.textContent=(i+1)+'  '+name;b.onclick=()=>jump(i);$('places').append(b)
})
jump(1)
function stepLoop(){
 const generator=landscapeSteps(scene,cam,true,true)
 function next(){
  const {value,done}=generator.next()
  if(done)return ready(value)
  $('stage').textContent=value||'Building scene'
  requestAnimationFrame(next)
 }
 next()
}
function ready(land){
 const sound={cue(){}}
 hallDoors(scene,land,sound);torGates(scene,land.walls,sound)
 const phys=collision(land.walls),doors=land.freight
 const print=ashPrint(r,{softWobble:true,wobbleLines:540})
 function resize(){
  cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
  r.setSize(innerWidth,innerHeight,false);print.resize(Math.round(540*cam.aspect),540)
 }
 resize();window.onresize=resize
 let drag=false
 window.addEventListener('keydown',e=>{
  if(e.repeat)return
  keys.add(e.code)
  if(e.code==='KeyF')p.focus?.use()
  if(/^Digit[1-8]$/.test(e.code))jump(+e.key-1)
 })
 window.onkeyup=e=>keys.delete(e.code)
 window.onblur=()=>{keys.clear();drag=false}
 $('world').onpointerdown=e=>{drag=true;e.target.setPointerCapture(e.pointerId)}
 window.onpointerup=()=>drag=false
 window.onpointermove=e=>{if(drag){p.yaw-=e.movementX*.004;p.pitch-=e.movementY*.004}}
 let previous=0
 const key=k=>Number(keys.has(k))
 function update(ms){
  const dt=Math.min(.065,(ms-previous)/1000)
  previous=ms
  p.yaw+=(key('ArrowLeft')-key('ArrowRight'))*dt*1.69
  p.pitch=T.MathUtils.clamp(p.pitch+(key('ArrowUp')-key('ArrowDown'))*dt,-1.36,1.36)
  const f=key('KeyW')-key('KeyS'),u=key('KeyD')-key('KeyA'),s=Math.sin(p.yaw),c=Math.cos(p.yaw)
  const distance=dt*(key('ShiftLeft')?4.9:2.73)/Math.max(1,Math.hypot(f,u))
  const dx=(u*c-f*s)*distance,dz=(-u*s-f*c)*distance
  if(p.x+dx> -38&&p.x+dx<7.6&&p.z+dz>28.45&&p.z+dz<51.65)phys.player.move(p,dx,dz)
  p.focus=null;doors.update(p,dt,[],sound);doors.focus(p)
  $('use').textContent=p.focus?'F   '+p.focus.text:''
  cam.position.set(p.x,ground(p.x,p.z)+1.66,p.z)
  cam.rotation.set(p.pitch,p.yaw,0,'YXZ')
  land.update(ms*.001,0,false,false,day)
  print.draw(scene,cam,null,null,day.light)
  $('loading').hidden=true
  requestAnimationFrame(update)
 }
 requestAnimationFrame(update)
}
requestAnimationFrame(stepLoop)

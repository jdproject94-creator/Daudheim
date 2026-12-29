import * as T from '../dist/lib/three.module.min.js'
import {catalog} from '../dist/m01-catalog.mjs'
import {kitFor,houses} from '../dist/wardrobe.js'
import {fitting,clips} from '../dist/m01-motion.mjs'
import {stairStage} from '../dist/stair-stage.js'
import {gaitClips} from '../dist/patrol-clips.js'
import {guns,stkTactical} from '../dist/arsenal.js'

const $=s=>document.getElementById(s),main=$('stage'),canvas=$('frame')
const controls={},value=k=>+controls[k].value
function menu(key,title,rows,i,parent='kit'){
 if(!controls[key]){
  const label=document.createElement('label')
  label.textContent=title
  const input=document.createElement('select')
  input.id=key;controls[key]=input
  label.append(input);$(parent).append(label)
  input.onchange=()=>refresh(key)
 }
 const node=controls[key]
 node.replaceChildren(...rows.map((name,index)=>new Option(name,index)))
 node.value=i
}
const weapons=['stk47','val','pm']
menu('team','Outfit',houses.map(q=>q[0]),3)
menu('gender','Build',catalog.gender,0)
function gear(){
 const row=houses[value('team')]
 for(const [n,label,key] of [[4,'Body','body'],[5,'Head','hat'],[6,'Backpack','pack']]){
  menu(key,label,n===4?row[n].split('|'):['None',...row[n].split('|')],n===4?0:n===5?0:1)
 }
}
gear()
menu('gun','Weapon',weapons.map(k=>guns[k].name),0)
for(const [key,label,i] of [['face','Face',1],['hair','Hair',2],['hairColor','Color',1],['beard','Beard',5],['mustache','Mustache',6],['eyes','Eyes',2]])menu(key,label,catalog[key],i,'groom')
menu('clip','Motion',clips.map(x=>({Partial:'Tactical reload',Transition:'Detail transition',Sit:'Sit down & rise'}[x]||x)),1,'transport')
menu('speed','Speed',['¼×','½×','1×'],2,'transport')
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,30)
const render=new T.WebGLRenderer({canvas,alpha:true,antialias:false,powerPreference:'high-performance'})
const sun=new T.DirectionalLight(0xffe1c3,2.37),rim=new T.DirectionalLight(0xb4e2f6,1.84)
sun.position.set(-2,3,3);rim.position.set(1,2,-3)
scene.add(new T.HemisphereLight(0xe9f6ff,0xaca5a1,1.87),sun,rim)
const grid=new T.GridHelper(6,48,0x63848d,0x47626a),stairs=stairStage()
grid.material.transparent=true;grid.material.opacity=.32
scene.add(grid,stairs.mesh)
const shade=new T.Mesh(new T.CircleGeometry(.48,28),new T.MeshBasicMaterial({color:0x081317,transparent:true,opacity:.35,depthWrite:false}))
shade.rotation.x=-Math.PI/2;shade.scale.y=.63;shade.position.y=.002
scene.add(shade)
let actor,gun,u=.12,yaw=-.48,tilt=.055,zoom=1,focus='Body',playing=true,dirty=true
const ruler=$('phase'),play=$('play')
function refresh(k){
 dirty=true
 if(k==='team')gear()
 if(k==='clip'){u=0;return}
 if(k==='speed')return
 if(!actor||k==='gun'||k==='team'){
  if(actor){actor.dispose();actor.root.removeFromParent()}
  gun=weapons[value('gun')]
  actor=fitting(value('team'),gun)
  scene.add(actor.root)
 }
 const g=value('gender')
 if(k==='gender')menu('hair','Hair',g?catalog.womenHair:catalog.hair,g?7:2,'groom')
 for(const key of ['beard','mustache'])controls[key].disabled=!!g
 const preset={}
 for(const key of ['face','hair','beard','mustache','eyes','hairColor'])preset[key]=g&&controls[key].disabled?0:value(key)
 const kit=kitFor(value('team'),value('body')+1,value('hat'),value('pack'))
 actor.wear(kit,g,preset)
 $('info').textContent=kit.helmet?'Remove headgear to inspect hair and face.':''
}
refresh()
function toggle(state){
 playing=state;play.textContent=playing?'Pause':'Play'
}
play.onclick=()=>toggle(!playing)
ruler.oninput=()=>{toggle(false);u=+ruler.value/1000;dirty=true}
const target=new T.Vector3()
function view(x){
 focus=x;zoom=1;tilt=x==='Feet'?.29:.055
 for(const b of document.querySelectorAll('[data-view]'))b.classList.toggle('chosen',b.dataset.view===x)
 dirty=true
}
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>view(b.dataset.view)
$('rotate').onclick=()=>{yaw+=Math.PI;dirty=true}
$('reset').onclick=()=>{yaw=-.48;view('Body')}
$('inspect').onclick=()=>{
 controls.hat.value=0;controls.clip.value=0;u=.1;refresh('hat');view('Face');yaw=-.38;toggle(false)
}
let start
canvas.onpointerdown=e=>{start=[e.clientX,e.clientY,yaw,tilt];canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{
 if(!start)return
 yaw=start[2]-(e.clientX-start[0])*.012
 tilt=T.MathUtils.clamp(start[3]+(e.clientY-start[1])*.009,-1.42,1.42)
 dirty=true
}
canvas.onlostpointercapture=()=>{start=null}
canvas.onwheel=e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom*Math.exp(.001*e.deltaY),.28,2.2);dirty=true}
window.addEventListener('keydown',e=>{
 if(e.target.matches('input,select,button'))return
 if(e.code==='Space'){e.preventDefault();toggle(!playing)}
 if(['ArrowRight','ArrowLeft'].includes(e.code)){toggle(false);u=T.MathUtils.clamp(u+(e.code==='ArrowRight'?.01:-.01),0,1);dirty=true}
})
let ar=1
function resize(){
 const w=main.clientWidth,h=main.clientHeight
 ar=w/Math.max(h,1)
 render.setPixelRatio(Math.min(1.5,devicePixelRatio));render.setSize(w,h,false);dirty=true
}
window.addEventListener('resize',resize);resize()
let last=0
function draw(t){
 const dt=Math.min(.06,(t-last)*.001);last=t
 if(!playing&&!dirty)return
 dirty=false
 const clip=clips[value('clip')],seconds=gaitClips[clip]||({Reload:guns[gun].reload,Partial:gun==='stk47'?stkTactical:guns[gun].reload,Fire:1.8,Hit:1.1,Search:3.4}[clip]||4)
 if(playing)u=(u+dt*[.25,.5,1][value('speed')]/seconds)%1
 ruler.value=Math.round(1000*u);$('time').textContent=(seconds*u).toFixed(2)+' / '+seconds.toFixed(2)+' s'
 actor.pose(clip,u)
 shade.visible=grid.visible=!stairs.update(clip,u*seconds)
 actor.model.head.getWorldPosition(target)
 let span=.475,width=.4
 if(focus==='Body'){target.set(0,.905,.068);span=2.13;width=1.59}
 if(focus==='Kit'){target.y-=.245;span=1.06;width=1.06}
 if(focus==='Feet'){target.set(0,.26,0);span=.85;width=1.23}
 if(focus==='Face')target.y-=.018
 const r=Math.max(span,width/ar)*zoom*.5
 camera.top=r;camera.bottom=-r;camera.left=-ar*r;camera.right=ar*r;camera.updateProjectionMatrix()
 camera.position.set(Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt)).multiplyScalar(5).add(target)
 camera.lookAt(target)
 render.render(scene,camera)
}
draw(0);render.setAnimationLoop(draw)
$('boot').remove()

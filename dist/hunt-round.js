import {lodgeMark} from './hunt-layout.js'
import {shelter} from './hunt-shelter.js'
import {Group,Vector3} from './lib/three.module.min.js'
// The fixtures and the hand contacts share local frames. Each working
// position faces back towards the item from its accessible side.
const {PI,sin,cos,atan2,hypot,min,max,abs}=Math
export const fixtures=[
 ['meat',-6.12,4.86,.57],['dry',-7,1.6,1.31],['hide',5.83,3.92,-.84],
 ['cook',2.68,6.54,-1.78],['tools',2.15,3.17,0]
]
function work(task,u,v,seconds){
 const [,x,z,a]=fixtures.find(f=>f[0]===task)
 return {task,seconds,x:x+u*cos(a)+v*sin(a),z:z+v*cos(a)-u*sin(a),yaw:a+PI}
}
const via=(x,z)=>({x,z})
const hearth=work('cook',0,1.02,9.6),frame=work('hide',0,.74,13.7)
const rib=work('meat',-.42,.84,6.3),salt=work('dry',0,.79,8.35)
const rest={x:1.64,z:5.24,yaw:-.28,task:'idle',seconds:4.6}
const corner=[via(-3.7,4.21),via(-4.33,3.55),via(-4.78,2.52)]
const path=[rest,hearth,via(-3.37,5.64),rib,via(-3.37,5.64),...corner,
 salt,...corner.slice().reverse(),via(.74,5.06),frame]
const angle=a=>atan2(sin(a),cos(a))
const toward=(v,t,d)=>v+max(-d,min(d,t-v))

// The same utensil is visible at rest and in hand. The park transform is
// relative to the stance, not to an independently placed tripod.
function restLadle(zone,model,room){
 const mount=new Group(),ladle=model.clone()
 ladle.visible=true;ladle.scale.setScalar(1)
 const p=lodgeMark(room,hearth)
 mount.position.set(p.x,0,p.z)
 mount.rotation.y=p.yaw
 ladle.position.set(-.214,1.165,.651)
 ladle.quaternion.setFromUnitVectors(new Vector3(0,1,0),new Vector3(.124,-.425,.324).normalize())
 mount.add(ladle);zone.add(mount)
 return ladle
}
const workLabel={cook:'Tending kettle',meat:'Checking meat',dry:'Checking drying rack',hide:'Scraping hide'}
export function hunterRound(man,room,door){
 const {root}=man,pos=root.position
 const tool=root.getObjectByName('Ladle')
 const parked=tool&&restLadle(root.parent,tool,room)
 const act={task:'idle',work:0,walk:0,phase:0,stride:0}
 const home=door&&shelter(root,room,door,act)
 door?.watch(root)
 let index,player,phys,sound,actors,hold,speed,last,clock,turn,tilt
 const route=path.map(p=>lodgeMark(room,p))
 const spot=p=>pos.set(p.x,0,p.z)
 function begin(p,world,audio,others){
  home?.reset()
  player=p;phys=world;sound=audio;actors=others
  hold=speed=clock=turn=tilt=index=0;last=undefined
  // A restored player may be standing precisely on the usual starting mark.
  if(p&&!p.inMessel&&hypot(p.x-route[0].x,p.z-route[0].z)<.72)index=1
  const target=route[index]
  spot(target);root.rotation.y=target.yaw
  Object.assign(act,{task:target.task,work:0,walk:0,phase:0,stride:0})
 }
 function standingInWay(x,z){
  if(!player)return false
  if(!player.inMessel&&hypot(player.x-x,player.z-z)<.68)return true
  if(phys?.blocked(x,z,.31))return true
  return actors?.some(m=>(m.active&&m.hp>0||m.crossing&&m.alive)&&abs(m.x-x)<1.6&&hypot(m.x-x,m.z-z)<.34+(m.radius||.34))
 }
 function face(yaw,dt){
  const delta=angle(yaw-root.rotation.y)
  root.rotation.y+=toward(0,delta,dt*3.47)
  return abs(delta)
 }
 function step(dt){
  const mark=hold>0?undefined:home?.next(dt,face,standingInWay,sound)
  if(mark===null){
   speed=clock=index=0
   act.walk=toward(act.walk,0,dt*6.8)
   return
  }
  const target=mark||route[index],dx=target.x-pos.x,dz=target.z-pos.z
  const d=hypot(dx,dz)
  if(hold>0){
   speed=0;hold=max(0,hold-dt)
   act.work=toward(act.work,0,dt*2.62)
   if(!act.work&&!act.sit&&player)face(atan2(player.x-pos.x,player.z-pos.z),dt)
  }else if(d<.0001&&!target.task){
   // Carry momentum through bends without planting both feet at a waypoint.
   if(!mark)index=(index+1)%path.length
   else if(target.yaw===undefined||face(target.yaw,dt)<.025)home.reached()
   else speed=0
  }else if(d<.0001){
   speed=0
   if(face(target.yaw,dt)<.025){
    clock+=dt
    act.task=target.task
    act.phase=clock
    const remaining=target.seconds-clock
    const reach=target.task==='cook'?.76:.51
    act.work=target.task==='idle'?0:toward(act.work,remaining>reach+.08?1:0,dt/reach)
    if(clock>=target.seconds){
     index=(index+1)%path.length
     clock=act.work=act.phase=0;act.task='idle'
    }
   }
  }else{
   let bearing=atan2(dx,dz),pace=min(1.005,Math.sqrt(4.6*d))
   if(!mark&&!target.task){
    const next=route[index+1],bend=angle(atan2(next.x-target.x,next.z-target.z)-bearing)
    const lead=max(0,1-d/.55)
    bearing+=.47*bend*lead
    pace=1.005-min(.46,abs(bend)*.38)*lead
   }
   const error=face(bearing,dt)
   const limit=pace*max(0,min(1,(1.14-error)*2))
   speed=toward(speed,limit,dt*3.89)
   const dist=min(d,dt*speed)
   if(dist>0){
    const x=pos.x+dx*dist/d,z=pos.z+dz*dist/d
    if(standingInWay(x,z))speed=0
    else{
     const from=act.stride
     act.stride+=dist
     pos.set(x,0,z)
     sound?.npcStep?.(pos,from*(2*PI/1.1),act.stride*(2*PI/1.1))
    }
   }
  }
  act.walk=toward(act.walk,min(1,speed),dt*6.8)
 }
 function update(t,cam,night=false,rain=0){
  const dt=last===undefined?0:min(.16,max(0,t-last))
  last=t
  home?.climate(dt,night,rain,player)
  if(!root.visible){if(parked)parked.visible=true;return}
  const count=Math.ceil(dt*60)
  for(let i=0;i<count;i++)step(dt/count)
  const dx=cam.x-pos.x,dz=cam.z-pos.z,r=hypot(dx,dz)
  const yaw=angle(atan2(dx,dz)-root.rotation.y)
  const attend=(1-act.work)*(1-act.walk)*max(0,min(1,5.4-r,(1.52-abs(yaw))*2))
  turn=toward(turn,yaw*attend,dt*2.3)
  tilt=toward(tilt,atan2(cam.y-1.66,r)*attend,dt*1.4)
  const contact=root.userData.contact
  if(contact){
   contact.asleep=act.lie>.05
   contact.activity=act.latch>.05?'Using door':act.walk>.08?'Walking':act.sit>.5?'Seated':
    act.work>.05?workLabel[act.task]:hold>0?'Talking':'Standing'
  }
  man.update(t,dt,turn,tilt,act)
  if(parked)parked.visible=!tool.visible
 }
 begin()
 return {begin,update,greet(){hold=2.74}}
}

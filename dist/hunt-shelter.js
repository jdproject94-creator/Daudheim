import {lodgePoint,lodgeLocal,lodgeMark} from './hunt-layout.js'
// Local marks in the lodge. The bed faces south, with an aisle to its east.
export const bunk={x:-2.84,z:-1.48}
const mark=(x,z,yaw,open)=>({x,z,yaw,open})
const outer=mark(1.17,3.666,-2.15,true),inner=mark(.32,2.58,.23,false)
const crossing=[mark(.42,4.56),mark(.06,3.94),mark(.06,3.1)]
const aisle=mark(-.8,.43),edge=mark(bunk.x+1.15,bunk.z,Math.PI/2)
const settle=t=>t*t*(3-2*t)
const clamp=t=>Math.min(1,Math.max(0,t))
const entering=[mark(1.49,5.2),outer,...crossing,inner,aisle,edge]
const leaving=[aisle,{...inner,open:true},...crossing.slice().reverse(),{...outer,open:false},entering[0]]
const outside={inMessel:true}

export function shelter(root,room,door,act){
 const pos=root.position
 let mode,route,i,wait,bed,night,wet,fresh,hidden,release
 function reset(){
  mode='yard';wet=night=false;fresh=true;hidden=release=wait=bed=0
  act.sit=act.lie=act.latch=0
 }
 function travel(next,marks){
  mode=next;route=marks.map(p=>({...lodgeMark(room,p),localZ:p.z}));i=wait=release=0
 }
 function enter(){
  const {x,z}=lodgeLocal(room,pos.x,pos.z)
  const retreat=[]
  // Only the drying rack is behind the long rack. Retrace its west aisle.
  if(x < -3.5 && z<4.44){
   if(z<2.52)retreat.push(mark(-4.78,2.52))
   if(z<3.55)retreat.push(mark(-4.33,3.55))
   retreat.push(mark(-3.7,4.21),mark(-3.37,5.64))
  }else if(x< -3.37)retreat.push(mark(-3.37,5.64))
  travel('in',retreat.concat(entering))
 }
 function recline(){
  const sit=act.sit=settle(clamp(bed/1.35)),lie=act.lie=settle(clamp((bed-1.95)/2.55))
  const p=lodgePoint(room,edge.x-.73*sit-.42*lie-.094*settle(clamp((lie-.32)/.68)),edge.z)
  pos.set(p.x,0,p.z)
  root.rotation.y=(room.yaw||0)+(1-settle(clamp((bed-1.95)/2.05)))*Math.PI/2
  act.task=lie===1?'sleep':sit===1?'shelter':'idle'
 }
 function climate(dt,dark,rain,player){
  if(!player)door.update(outside,dt,[],null)
  night=!!dark
  wet=rain>(wet?.005:.025)
  if(!root.visible){
   hidden+=dt
   // Do not leave a crossing unfinished if the player leaves the district.
   if(hidden>=30&&(mode==='in'||mode==='out'))door.request(0)
   return
  }
  // Long absences and fresh checkpoints start in the appropriate place.
  // Short losses of visibility keep the current step and door motion.
  if(fresh||hidden>30){
   if(night||wet){
    mode='bed';bed=night?4.5:1.35
    act.walk=act.work=act.latch=0;recline()
   }else if(!fresh&&mode!=='yard'){
    mode='yard';act.latch=act.sit=act.lie=bed=0
    const p=lodgePoint(room,1.64,5.24)
    pos.set(p.x,0,p.z);root.rotation.y=(room.yaw||0)-.28
   }
   fresh=false
  }
  hidden=0
 }
 function next(dt,face,blocked,sound){
  if(mode==='yard'){
   if(!night&&!wet)return
   if(act.work>0){
    act.work=Math.max(0,act.work-dt*1.38)
    return null
   }
   act.task='idle';act.phase=0
   enter()
  }
  if(mode==='bed'){
   const goal=night?4.5:wet?1.35:0
   // Never stand up through a visitor in the narrow bedside aisle.
   const p=lodgePoint(room,edge.x,edge.z)
   const occupied=goal===0&&blocked(p.x,p.z)
   const to=occupied?Math.min(bed,1.35):goal
   bed+=Math.max(-dt,Math.min(dt,to-bed))
   recline()
   if(!bed&&!occupied&&!goal)travel('out',leaving)
   return null
  }
  const target=route[i]
  if(target.open===undefined||Math.hypot(target.x-pos.x,target.z-pos.z)>.0001){
   // A visitor may reverse the door during the crossing.
   if(release)door.request(1,sound)
   return target
  }
  if(face(target.yaw,dt)>.025)return null
  wait+=dt
  const goal=+target.open
  if(wait>.32)door.request(goal,sound)
  act.pull=!goal&&target.localZ<3
  const receive=!goal&&!act.pull
  act.latch=Math.sin(Math.PI*clamp((wait-(receive?.69:0))/.83))
  if(wait>(receive?1.53:.88)&&door.amount===goal){i++;wait=act.latch=0;release=goal}
  return null
 }
 function reached(){
  if(++i===route.length){
   if(mode==='in'){mode='bed';bed=0;recline()}
   else mode='yard'
  }
 }
 reset()
 return {reset,climate,next,reached}
}

import {calendarAt} from './world-clock.js'
import * as T from './lib/three.module.min.js'
import {ease,hourSeconds,rng} from './sector.js'
import {stone} from './crossing.js'
import {ground} from './terrain.js'
import {patrolTravel} from './patrol-motion.js'
import {regulars,hornPatron,stoolExit} from './horn-patrol.js'
import {watchingSouth} from './tor-camera.js'

const {PI,atan2,sin,cos,hypot,min,max}=Math
const shift=4*hourSeconds,period=2*shift
const point=(x,z)=>({x,z})
// Give the three stools separate approaches. The east seat can only be
// reached around the north end of the bench, clear of the supply crate.
const chairs=[
 [[4.24,19.57],[4.16,20.68],[2.39,20.7]],
 [[5.48,16.94],[5.44,15.69],[2.28,15.57]],
 [[3.01,18.24],[2.31,18.23]]
].map(row=>row.map(([x,z])=>point(x,z)))
const lane=[.79,0,-.84]
const gate=lane.map((x,i)=>point(x,52+i*.53))
const door=stone.z+stone.d*.5
const routes=chairs.map((row,i)=>({
 in:[point(lane[i],36),point(lane[i],24),point(2.21,i===0?21.5:row.at(-1).z),...row.slice().reverse()],
 out:[...row,point(1.99,min(13.5,row.at(-1).z-2)),...[1,-25,-48,-70,door+.48].map(z=>point(lane[i],z))]
}))

function shuffle(list,random){
 for(let i=list.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1))
  ;[list[i],list[j]]=[list[j],list[i]]
 }
 return list
}
export function drawParty(random,previous=[],pool=regulars){
 const candidates=shuffle(pool.filter(c=>!previous.includes(c.name)),random),chosen=[]
 for(const c of candidates){
  if(chosen.some(o=>o.face===c.face||o.hair===c.hair||o.name===c.name))continue
  chosen.push(c)
  if(chosen.length===3)return chosen
 }
 throw new Error('The Ninth Horn needs three distinct returning operatives')
}

// Never create part of a party while a friend is still visible on either
// camera. Padded volumes also cover a head or shoulder on the screen edge.
const frustum=new T.Frustum(),vp=new T.Matrix4(),volume=new T.Sphere(new T.Vector3(),1.34)
export function gateClear(p,cam,t,phys){
 if(!cam||watchingSouth(cam.position,t))return false
 cam.updateMatrixWorld()
 frustum.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
 for(const a of gate){
  if(hypot(p.x-a.x,p.z-a.z)<27||phys.blocked(a.x,a.z,.33))return false
  const y=ground(a.x,a.z)
  volume.center.set(a.x,y+.92,a.z)
  if(frustum.intersectsSphere(volume))return false
  if(phys.crowd?.neighbor({r:.34,y,h:1.8},a.x,a.z,0,0))return false
 }
 return true
}

const fields=['name','mode','x','z','facing','stride','walk','step','since','delay','from','fromX','fromZ','travelX','travelZ']
const turn=(a,b,f)=>a+atan2(sin(b-a),cos(b-a))*f
const transfer=1.68

export function courtyard(scene,seats,phys,footStairs,sound){
 // Keep the registered object references stable across rotations and saves.
 const walkers=seats.map((seat,i)=>({
  ...hornPatron(scene,i,seat),i,seat,human:true,hp:100,ally:true,move:1,
  footGround:ground,footStairs,ready:0,duck:0,active:false
 }))
 let state,last
 function assign(m,s){
  const profile=regulars.find(a=>a.name===s.name)
  Object.assign(m,s,{profile,id:s.name})
  m.dress(profile)
  m.root.visible=s.mode!=='away'
  m.active=s.mode==='in'||s.mode==='out'
 }
 function party(initial,now){
  const random=rng(state.seed^Math.imul(state.round+1,0x9e3779b1))
  const group=drawParty(random,state.party.map(s=>s.name))
  const delays=shuffle([random()*.65,2.1+random()*2,5+random()*2.8],random)
  state.party=walkers.map((m,i)=>{
   const {x,z}=initial?m.seat:gate[i]
   const s={name:group[i].name,x,z,mode:initial?'sit':'in',since:now,delay:delays[i],step:0,
    facing:initial?m.seat.angle:PI,stride:i*1.93,walk:0,travelX:0,travelZ:0}
   assign(m,s)
   return s
  })
 }
 function reset(p){
  last=calendarAt(p)
  const saved=p.courtyard
  if(saved?.party?.length===3&&saved.party.every(s=>regulars.some(c=>c.name===s.name))){
   state=p.courtyard=structuredClone(saved)
   walkers.forEach((m,i)=>assign(m,state.party[i]))
  }else{
   const round=Math.floor(last/period)
   state=p.courtyard={seed:Math.floor(Math.random()*4294967296),round,start:round*period,party:[]}
   party(true,round*period)
   if(last%period>=shift)for(const m of walkers)hide(m)
  }
  for(const m of walkers)draw(m,last,last)
 }
 function hide(m){
  m.mode='away';m.active=m.root.visible=false
 }
 function next(m,mode,now){
  // The rise already ends at the first outgoing waypoint.
  m.mode=mode;m.step=mode==='out'?1:0;m.since=now;m.active=mode==='in'||mode==='out'
  if(mode==='sit'){
   m.x=m.seat.x;m.z=m.seat.z;m.facing=m.seat.angle
   m.walk=m.travelX=m.travelZ=0
  }
  if(mode==='lower'){m.from=m.facing;m.fromX=m.x;m.fromZ=m.z}
 }
 function travel(m,now,dt,p){
  const oldX=m.x,oldZ=m.z,prior=m.stride
  if(m.mode==='cross'){
   // Deliberately enter the solid face. Wait until the whole body is
   // inside the stone before returning this actor to the pool.
   m.z-=dt*m.profile.pace
   if(m.z<door-1.58)hide(m)
  }else{
   const path=routes[m.i][m.mode],goal=path[m.step]
   const to=phys.route(m,goal),dx=to.x-m.x,dz=to.z-m.z,d=hypot(dx,dz)
   // Decelerate before tight bends. Steer the actual body along the turn
   // so a new waypoint cannot flip the feet sideways in a single tick.
   const facing=atan2(dx,dz)
   const yaw=atan2(sin(facing-m.facing),cos(facing-m.facing))
   m.facing+=max(-4*dt,min(4*dt,yaw*min(1,dt*9)))
   const end=m.step===path.length-1
   let slow=end&&m.mode==='in'?min(1,d*2.1):1
   if(!end&&d<.94){
    const next=path[m.step+1],bend=atan2(next.x-goal.x,next.z-goal.z)-facing
    slow=1-.62*(1-ease(.24,.94,d))*(1-ease(.38,1,cos(bend)))
   }
   m.turning=slow<.99||Math.abs(yaw)>.06
   const pace=m.profile.pace*ease(0,.52,now-m.since)*slow*max(.15,cos(facing-m.facing))
   const step=min(pace*dt,d)
   m.stepLeft=max(0,d-step)
   phys.move(m,sin(m.facing)*step,cos(m.facing)*step,.31)
   if(hypot(goal.x-m.x,goal.z-m.z)<(end?.068:.26)){
    if(!end)m.step++
    else if(m.mode==='in')next(m,'lower',now)
    else{
     next(m,'cross',now)
     const dist=hypot(p.x-m.x,p.z-m.z)
     if(dist<44)sound?.cue('hazeOut',min(.38,7/(dist+3)),.98,0,{x:0,y:m.root.position.y+1.8,z:door})
    }
   }
  }
  patrolTravel(m,oldX,oldZ,dt)
  // The crowd solver can shove a shoulder sideways while passing. Limit
  // that deflection at the feet without changing resolved stride length.
  if(m.travelX||m.travelZ){
   const direction=turn(m.facing,atan2(m.travelX,m.travelZ),.12)
   m.travelX=sin(direction);m.travelZ=cos(direction)
  }
  if(m.walk>.28)sound?.npcStep?.(m,prior)
 }
 function draw(m,now,t){
  const age=now-m.since,seat=m.seat,mode=m.mode
  let sit=mode==='sit'?1:0,u=0
  if(mode==='rise'||mode==='lower'){
   u=mode==='lower'?1-age/transfer:age/transfer
   sit=1-ease(.08,.75,u)
   const slide=ease(.565,1,u),start=mode==='lower'?point(m.fromX,m.fromZ):chairs[m.i][0]
   // Shift forward, step to the open side, then pivot clear of the stool.
   // The incoming actor follows the same arc back from its actual stop.
   const exit=stoolExit[m.i]
   const side=exit.x*ease(.09,.576,u),lean=exit.z*ease(.08,.49,u)
   const c=cos(seat.angle),s=sin(seat.angle)
   m.x=seat.x+(side*c+lean*s)*(1-slide)+(start.x-seat.x)*slide
   m.z=seat.z+(-side*s+lean*c)*(1-slide)+(start.z-seat.z)*slide
   const goal=chairs[m.i][1]
   m.facing=turn(seat.angle,mode==='lower'?m.from:atan2(goal.x-start.x,goal.z-start.z),ease(.36,1,u))
   m.walk=m.travelX=m.travelZ=0
  }
  const c=m.root.userData.contact
  c.activity=mode==='rise'?'Standing up':mode==='lower'?'Sitting down':mode==='in'?'Heading to the Horn':
   mode==='out'?'Heading to crossing':mode==='cross'?'Crossing to Altland':'Seated'
  c.enRoute=mode==='in'?'Just in from the field. We’re stopping at the Horn before we go back to Altland.':
   mode==='out'||mode==='cross'?'We’re heading through to Altland. Walk with me if you like.':null
  c.where=c.enRoute?'The Tor':'The Ninth Horn'
  if(mode!=='away'){
   m.phase=t*1.21+m.i*2.2
   m.root.position.set(m.x,ground(m.x,m.z),m.z);m.root.rotation.y=m.facing
   const rest=mode==='sit'?ease(0,1,age)*ease(0,1,state.start+shift+m.delay-now):0
   m.pose(m,sit,t,rest,u)
  }
  const saved=state.party[m.i]
  for(const key of fields)saved[key]=m[key]
 }
 function update(p,cam,t){
  const now=calendarAt(p),dt=min(.16,max(0,now-last)),skip=now-last>=hourSeconds-.001
  last=now
  const elapsed=now-state.start,missed=Math.floor(elapsed/period)
  if(skip&&elapsed>=shift)for(const m of walkers)hide(m)
  if(missed>0&&elapsed%period<shift&&walkers.every(m=>m.mode==='away')&&gateClear(p,cam,t,phys)){
   // A watched gate delays the whole next shift. A late party gets its
   // full stay instead of walking straight through an empty-window boundary.
   state.round+=missed
   state.start=now
   party(false,now)
  }
  for(const m of walkers){
   if(m.mode==='sit'&&now>=state.start+shift+m.delay)next(m,'rise',now)
   if(m.mode==='rise'||m.mode==='lower'){
    if(now-m.since>=transfer)next(m,m.mode==='rise'?'out':'sit',now)
   }
   if(dt&&(m.active||m.mode==='cross'))travel(m,now,dt,p)
   draw(m,now,t)
  }
 }
 return {walkers,reset,update}
}

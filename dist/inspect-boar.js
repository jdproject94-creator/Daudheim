import {boarGore as gore,boarRam as ram,boarGait as gait,boarSteps} from './boar-combat.js'
import {stageGait,stairClips} from './patrol-clips.js'
const angles={'3/4':.93,Front:0,Left:Math.PI/2,Back:Math.PI,Right:-Math.PI/2}
const clips={Idle:6,Walk:gait.walk/gait.pace,Gallop:gait.run/gait.chase,
 'Tusk toss':gore.duration,'Charge':ram.duration,...stairClips,Flinch:.46}
const markers={
 'Tusk toss':[['Coil',.275],['Gore',gore.contact],['Toss',.59],['Recovery',gore.land]],
 Charge:[['Brace',.165],['Lunge',ram.launch+.846*gait.run/(ram.duration*ram.speed)],['Impact',ram.impact+.028],['Trample',.914]],
 Walk:[['Contact',0],['Passing',.25],['Extend',.50],['Recovery',.75]],
 Gallop:[['Gather',.21],['Drive',.53],['Airborne',.846],['Land',1]]
}
function camera(clip,angle){
 const toss=clip==='Tusk toss',yaw=angles[angle],side=Math.abs(Math.sin(yaw))
 const distance=(toss?4.56:4.41)-side*.39
 return {at:[0,toss?.84:.713,toss?.2:.118],distance,aspect:(3.34+2.55*side)/distance,yaw,pitch:angle==='3/4'?.104:.053}
}
const chargeStride=f=>Math.max(0,Math.min(f,ram.impact)-ram.launch)*ram.duration*ram.speed/gait.run
export function inspectBoar(model){
 function pose(clip,t){
  const f=t/clips[clip],m={time:t}
  if(stairClips[clip]){
   stageGait(m,clip,f)
   m.root={position:{y:m.footGround(m.x,m.z)}}
   m.walk=1;m.stride=4*Math.PI*f
  }else if(clip==='Walk'||clip==='Gallop'){
   m.run=Number(clip==='Gallop');m.walk=1;m.stride=2*Math.PI*f
  }else if(clip==='Tusk toss'||clip==='Charge'){
   m.boarAttack=clip==='Charge'?'ram':'gore'
   m.attack=f;m.chase=true
   if(clip==='Charge'){
    m.stride=2*Math.PI*chargeStride(f)
    m.walk=m.run=Number(f>=ram.launch&&f<ram.impact)
   }
  }else if(clip==='Flinch')m.hit=Math.sin(f*Math.PI)
  model.pose(m)
 }
 function audition(sound,clip,duration,from,to){
  const a=from/duration,b=to/duration
  if(clip==='Walk'||clip==='Gallop'||stairClips[clip]){
   const n=stairClips[clip]?2:1
   boarSteps(sound,null,(a||-1e-5)*n,(b+(b<a?1:0))*n,clip==='Gallop'?1:0)
  }else if(clip==='Tusk toss'){
   if(!a)sound.boar('gore')
   if(a<gore.land&&b>=gore.land)sound.boar('step')
  }else if(clip==='Charge'){
   if(!a)sound.boar('charge')
   boarSteps(sound,null,chargeStride(a),chargeStride(b),2)
   if(a<ram.impact&&b>=ram.impact)sound.boar('impact')
  }else if(clip==='Idle'){
   if(!a||b<a||a<.56&&b>=.56)sound.boar('grunt')
  }else if(!a)sound.boar('hurt')
 }
 return {root:model.root,clips,pose,markers,camera,angles:Object.keys(angles),views:{},groundY:0,
  rest:{'Tusk toss':.83,Charge:1.26,Flinch:1.2},audition,dispose:model.dispose}
}

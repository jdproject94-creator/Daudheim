import {hareEntry} from './inspect-hare.js'
import {inspectBoar} from './inspect-boar.js'
import {reviewStray} from './inspect-stray.js'
import {stairClips,stageGait} from './patrol-clips.js'
import {wildModel} from './wildsigns.js'
import {monsterRig,crowRig} from './monsterrigs.js'
import {makeHollow} from './hollow.js'
import {makeBeast} from './actors.js'
import {barrowStride,attacks,barrowGroan,prepareBarrows,attackSounds} from './barrows.js'
import {bestial} from './wildlife.js'
import {runSpeed} from './stray-pack.js'
import {gallopLength,walkLength,biteRate} from './stray-motion.js'
const {sin,PI,max}=Math, tau=2*PI

// Supply the production rigs with the same normalized actions as their AI.
// Keep translation in place so the camera can follow a complete cycle.
function creature(type,variant=0){
 if(type==='boar')return inspectBoar(makeBeast(type))
 const barrow=type==='shambler'
 const dog=type==='dog',fish=type==='pike',elk=type==='brute',boss=type==='behemoth',wild=bestial[type]
 const model=wild?monsterRig(type,variant):type==='hollow'?makeHollow(109):makeBeast(type)
 const speed=wild?wild.speed*(barrow?barrowStride:boss?2.1:elk?2.68:3.68):9
 const strike=dog?biteRate:!wild?1.4:boss?.72:barrow?1/attacks[variant].duration:fish?2.17:1.62
 const clips=dog?{Idle:5,Walk:walkLength/.71,Gallop:gallopLength/runSpeed,Bite:1/biteRate}:
  barrow?{Idle:5,Shamble:tau/speed,Groan:barrowGroan,Attack:1/strike}:
  fish?{Swim:tau/5,Pursuit:tau/13,Bite:1/strike}:{Idle:5,Walk:tau/speed,Attack:1/strike}
 if(elk)clips.Charge=2.46
 if(type==='lurker')clips.Pounce=1.55
 if(type==='hollow')clips.Cloak=3
 if(boss)clips.Heave=1/.77
 if(!fish)Object.assign(clips,stairClips)
 if(!fish)clips.Flinch=.45
 function pose(clip,t){
  const f=t/clips[clip],m={time:t,stride:0,walk:0,chase:false,death:0,attack:0,hit:0,wind:0,rush:0,leap:0,heave:0,distance:1,rain:1,shimmer:0}
  if(stairClips[clip]){
   stageGait(m,clip,f)
   m.root={position:{y:m.footGround(m.x,m.z)}}
   m.chase=!dog;m.walk=dog?.42:1;m.stride=dog?f:2*tau*f
  }
  switch(clip){
   case 'Groan':m.moan=1-f;m.chase=true;break
   case 'Shamble':case 'Walk':case 'Gallop':m.chase=clip!=='Walk'||!dog;m.walk=m.chase?1:.42;m.stride=dog?f:tau*f;break
   case 'Pursuit':m.chase=true;break
   case 'Attack':case 'Bite':m.attack=f;m.chase=true;break
   case 'Charge':case 'Pounce':{
    const lead=elk?1.46:.67
    if(t<lead)m.wind=t/lead
    else{m.rush=max(0,1-(t-lead)/(clips[clip]-lead));m.walk=1;m.stride=(t-lead)*(elk?13.8*2.68:12*3.68);if(!elk)m.leap=sin(PI*m.rush)}
    break
   }
   case 'Heave':m.heave=sin(PI*f);break
   case 'Cloak':m.shimmer=sin(PI*f);break
   case 'Flinch':m.hit=sin(PI*f);break
  }
  model.root.position.y=fish?.282*sin(PI*m.attack):m.leap*.79
  model.pose(m,t)
 }
 return {root:model.root,pose,clips,dispose:model.dispose,yaw:barrow?.62:type==='hollow'?.48:1.08,
  ...(dog?reviewStray():barrow?reviewBarrow(variant):null)}
}
function crow(){
 const {group:root,bird,flush,dispose}=crowRig()
 const angles={'3/4':1,Front:0,Left:PI/2,Back:PI,Right:-PI/2}
 let nextCall=0,lastClip
 return {root,clips:{Roost:tau/2.5,Flight:tau/29},dispose,views:{},angles:Object.keys(angles),
  camera(clip,angle){
   const flight=clip==='Flight',yaw=angles[angle]
   return {yaw,pitch:flight?.23:.115,at:[0,flight?.012:.043,0],
    distance:flight?2.35:1.04,aspect:flight?.97:.63+.5*Math.abs(sin(yaw))}
  },
  pose(clip,t){
   const flying=clip==='Flight'
   bird(0,0,.017*sin(t*6),0,flying?0:.11*sin(t*2.5),flying?.96*sin(29*t)+.19:.06,.12*sin(t*3),-.137,!flying)
   flush()
  },
  audition(sound,clip,duration,from,to,now){
   // One alarm per phrase, never one per 217 ms wingbeat.
   if(clip!==lastClip||from===0||now>=nextCall){
    const flight=clip==='Flight'
    sound.crow(null,flight?.52:.4,1,flight)
    nextCall=now+(flight?4100:3300)
    lastClip=clip
   }
  }
 }}
const species=[
 ['hollow','Watch for a shimmer between the trees.','Hollow'],['brute','Lowers its antlers before a charge.'],

 ['barrow-sword','Rust eats away at its sword and mail.','Barrow · Swordsman',1],
 ['barrow-spear','A burial hood and a leaf-bladed spear','Barrow · Spearman',2],
 ['static','A bite that leaves a lingering shock.'],
 ['lurker','Leaps out of the fog.'],['behemoth','Haunts the deep water of the marsh.'],['pike','Waits below the surface for a footstep.'],
 ['dog','Circles wide when the pack gives chase.','Corpse Hound'],['boar','Charges head down. Up close, it hooks its tusks under you.','Wild Boar'],['crow','One cry sets the whole flock aloft.','Crow']
]
export const fauna=species.map(([id,detail,name,variant])=>({id,name:name||bestial[id].name,detail,
 keywords:variant!=null?'Barrows Viking undead corpse':'',
 group:variant!=null||bestial[id]||id==='hollow'?'Monsters':'Wildlife',
 create:variant!=null?async()=>{await prepareBarrows();return creature('shambler',variant)}:id==='crow'?crow:()=>creature(id)}))

for(const [id,name,detail] of [['stag','The white stag','Black antlers crumble to dust as you approach.'],['gnome','Heinzelmann','A red cap slips behind a tree.'],['fossil','Suspended horse','A fossil caught halfway through a stride.']]){
 fauna.push({id,name,detail,group:'Wildlife',create(){
  const {root,pose}=wildModel(id)
  if(id==='gnome'){
   const m={}
   return {root,yaw:1.02,clips:{Run:8*Math.PI/17.6,...stairClips},pose(clip,t){
    stageGait(m,clip,t/(stairClips[clip]||1))
    pose(t,m)
   }}
  }
  if(id==='stag'){
   const m={walk:1,root:{position:{y:0}}}
   return {root,yaw:1.02,clips:{Walk:4/.85,...stairClips},pose(clip,t){
    if(!stairClips[clip])return pose(t)
    stageGait(m,clip,t/stairClips[clip])
    m.root.position.y=m.footGround(m.x,m.z)
    pose(t,null,0,m)
   }}
  }
  return {root,yaw:1.02,pose:(clip,t)=>pose(t)}
 }})
}

function reviewBarrow(variant){
 const spear=variant===2,p=attacks[variant]
 const angles={'3/4':-.49,Front:0,Left:Math.PI/2,Back:Math.PI,Right:-Math.PI/2}
 const frames=spear?[['Ready',.145],['Drawback',.263],['Lunge',.392],['Thrust',p.hit],['Overreach',.65],['Withdrawal',.78]]:
  [['Ready',0],['Wind-up',.28],['Lunge',.39],['Cleave',p.hit],['Follow-through',.69],['Recovery',.82]]
 let next=0,previous
 return {audition(sound,clip,duration,from,to,now){
   if(clip==='Attack')attackSounds(sound,p,from/duration,to/duration)
   else if((from===0||to<from)&&(previous!==clip||now>=next)){
    sound.barrow(clip==='Flinch'?'hurt':'groan',null,1,variant)
    next=now+2600
   }
   previous=clip
  },angles:Object.keys(angles),views:{},groundY:0,markers:{Attack:frames},rest:{Attack:p.cool,Flinch:1.18,Groan:1.3},
  camera(clip,angle){
   const attack=clip==='Attack'
   if(stairClips[clip])return {yaw:angles[angle],pitch:.19}
   return {at:[0,attack?1.11:spear?1.155:.887,attack?.53:.086],yaw:angles[angle],pitch:.067,
    distance:attack?5.08:spear?5.06:3.89,aspect:attack?1.24:clip==='Shamble'?1:.66}
  }
 }
}

fauna.push({id:'red-deer',name:'Red Deer',group:'Wildlife',keywords:'Rothirsch stag venison',
 detail:'Grazes at the edge of the woods.',
 async create(){
  const {prepareDeer,redDeer}=await import('./red-deer.js')
  const {grazeAt,walkLength,runLength,walkSteps,runSteps}=await import('./deer-motion.js')
  await prepareDeer()
  const {root,pose,dispose}=redDeer(),angles={'3/4':-1.08,Front:0,Left:PI/2,Back:PI,Right:-PI/2}
  const clips={Idle:5.8,Walk:walkLength/.91,Run:runLength/8.4,Graze:7.4,Call:5,...stairClips}
  return {root,clips,dispose,angles:Object.keys(angles),groundY:0,views:{},
   audition(sound,clip,duration,from,to){
    const crossed=x=>from>to?x>from||x<=to:from<x&&x<=to
    if(clip==='Call'&&crossed(.06))sound.deer('call')
    if(clip==='Idle'&&crossed(1.6))sound.deer('breath')
    if(clip==='Graze'){
     if(crossed(1.59))sound.deer('breath')
     if(crossed(2.47)||crossed(3.88)||crossed(5.27))sound.deer('bite')
    }
    if(clip==='Run'||clip==='Walk'){
     const run=clip==='Run'
     for(const contact of run?runSteps:walkSteps)
      if(crossed(contact*duration))sound.deer('step',null,run?1:.53)
    }
   },
   markers:{
    Walk:[['Contact',0],['Stride',.16],['Passing',.33],['Rise',.45],['Contact II',.5],['Passing II',.83]],
    Run:[['Reach',.055],['Strike',.16],['Drive',.29],['Push-off',.61],['Gather',.73],['Bound',.926]],
    Graze:[['Alert',0],['Lower',.18],['Sniff',.29],['Bite',.46],['Chew',.66],['Recover',.86]]
   },
   camera(clip,angle){
    if(stairClips[clip])return {yaw:angles[angle],pitch:.18}
    return {at:[0,1.075,clip==='Graze'?.315:.16],yaw:angles[angle],pitch:.062,distance:4.92,aspect:1.11}
   },
   pose(clip,t){
    const f=t/clips[clip],run=clip==='Run'
    const m={stride:f,call:clip==='Call'?Math.min(1,t/3.28):0,walk:clip==='Walk'||run||stairClips[clip]?1:0,run:+run,graze:clip==='Graze'?grazeAt(f):0}
    if(stairClips[clip]){stageGait(m,clip,f);m.root={position:{y:m.footGround(m.x,m.z)}}}
    pose(m,t)
   }
  }
 }
})

fauna.push(hareEntry)

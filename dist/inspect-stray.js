import {biteCues,pawCues} from './stray-audio.js'

// Phase markers in the playable attack. Strike shows the open jaw before
// closure and land shows the weight settling onto both forelegs.
const biteFrames=[
 ['Ready',0],['Wind-up',.15],['Leap',.38],['Strike',.488],['Land',.745],['Recovery',.787]
]
const angles={'3/4':-1.02,Front:0,Left:Math.PI/2,Back:Math.PI,Right:-Math.PI/2}
const cues={
 Idle:['growl',3600],Walk:['pant',1800],Gallop:['bark',2200],
 'Stairs up':['pant',1800],'Stairs down':['pant',1800],
 Flinch:['hurt',1300],Death:['death',1900]
}

// Keep the framing fixed across takeoff, full extension and landing.
// Scale the horizontal clearance with yaw to avoid shrinking front views
// to the full side-on span of the leap on a portrait screen.
function dogCamera(clip,angle){
 if(angle==='3/4'&&clip==='Stairs up')return {yaw:-1.90,pitch:.306}
 if(angle==='3/4'&&clip==='Stairs down')return {yaw:-1.18,pitch:.18}
 const yaw=angles[angle],side=Math.abs(Math.sin(yaw))
 const bite=clip==='Bite',staticPose=clip==='Idle'||clip==='Flinch'
 const distance=bite?3.3-.42*side:staticPose?2.33-.20*side:2.65-.19*side
 const width=bite?1.42+3.09*side:staticPose?1.12+1.82*side:2.13+1.09*side
 const at=bite?[0,.51,.305]:[0,.397,-.014]
 return {at,distance,aspect:width/distance,yaw,pitch:angle==='3/4'?.096:.058}
}

export function reviewStray(){
 let previous,nextVoice=0
 return {
  angles:Object.keys(angles),camera:dogCamera,views:{},groundY:0,
  markers:{Bite:biteFrames},
  // Simulate the wait between lunges without changing the attack timeline.
  rest:{Bite:.83,Flinch:1.1},
  audition(sound,clip,duration,from,to,now){
   const stairs=clip==='Stairs up'||clip==='Stairs down'
   if(stairs||clip==='Walk'||clip==='Gallop'){
    pawCues(sound,null,from?from/duration:-1e-6,to/duration+(to<from?1:0),clip==='Gallop',stairs?'wood':'dirt')
   }
   if(clip==='Bite'){
    biteCues(sound,from===0?-.01:from/duration,to/duration)
   }else if((!from||to<from)&&(previous!==clip||now>=nextVoice)){
    const [id,delay]=cues[clip]
    sound.stray(id)
    nextVoice=now+delay
   }
   previous=clip
  }
 }
}

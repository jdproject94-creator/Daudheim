// Attack events are read-only. Damage, targets and reach belong to combat.
import {biteHit,biteRate,pawPhases} from './stray-motion.js'
import {takes} from './stray-takes.js'

// Pass the unwrapped interval so the leading paw sounds at phase zero.
export function pawCues(sound,actor,from,to,run,surface){
 if(!(to>from)||actor&&(actor.attack||actor.hp<=0))return
 const phases=run?pawPhases.run:pawPhases.walk
 for(let i=0;i<4;i++){
  const phase=phases[i]
  if(Math.floor(from-phase)<Math.floor(to-phase)){
   const weight=run?gallopWeight[i]:i%2?.66:.51
   sound.stray('paw',actor,weight,surface)
  }
 }
}

// Align the transients in the recordings, including their short lead-ins.
const gallopWeight=[.54,1,.82,.62]
const snapAt=biteHit-.043*biteRate,landAt=.695-.014*biteRate
export function biteCues(sound,from,to,actor=null){
 if(from<0&&to>=0)sound.stray('windup',actor)
 if(from<snapAt&&to>=snapAt)sound.stray('snap',actor)
 if(from<landAt&&to>=landAt)sound.stray('land',actor)
}

// Observe existing game signals before the hit and death timers advance.
// This covers both player and NPC damage without duplicating combat logic.
export function strayPresence(sound,m,d){
 if(m.hp<=0){
  if(!m.death)sound.stray('death',m)
 }else if(m.hit===1)sound.stray('hurt',m)
 else if(d<9&&!m.attack&&!m.hit&&(!m.chase||m.cry>0)){
  sound.stray(m.walk>.2?'pant':'growl',m)
 }
}

const level={growl:.31,bark:.39,windup:.42,snap:.43,land:.36,hurt:.36,death:.36,pant:.29}
export async function loadStray(ctx,bank,play,surfaceAt=()=>undefined){
 const url=new URL('./stray.wav',import.meta.url)
 url.search=new URL(import.meta.url).search
 const response=await fetch(url)
 if(!response.ok)throw Error('Stray '+response.status)
 const strip=await ctx.decodeAudioData(await response.arrayBuffer())
 if(strip.numberOfChannels!==1)throw Error('Expected a mono stray sound bank')
 const next={}
 for(const [id,rows] of Object.entries(takes)){
  next[id]=0
  for(const [at,duration] of rows){
   if(at<0||!(duration>0)||(at+duration)*strip.sampleRate>strip.length+1)throw Error('Invalid stray take '+id)
  }
 }
 // Play directly from the decoded strip. No copies or per-actor buffers.
 bank.set('stray',strip)
 const active=new Set(),steps=new Set()
 let nextBreath=0
 function stop(actor=null){
  for(const voice of steps)if(!actor||voice.actor===actor){
   steps.delete(voice)
   voice.fade()
  }
  stopVoice(actor)
 }
 function stopVoice(actor){
  for(const voice of active)if(!actor||voice.actor===actor){
   active.delete(voice)
   voice.fade()
  }
 }
 function foot(id,actor,listener,weight,surface){
  let gain=.33*weight
  if(actor){
   if(!listener||steps.size>=7)return
   const d=Math.hypot(actor.x-listener.position.x,actor.z-listener.position.z)
   if(!(d<17))return
   gain*=Math.min(1,(17-d)/13)/Math.sqrt(1+.19*steps.size)
   surface=surface??surfaceAt(actor)
  }
  if(surface==='water'||surface==='mud')id='squelch'
  else if(surface==='wood'||surface==='stone'||surface==='metal'||surface==='gravel')id='claw'
  else if(surface==='powder'||surface==='grass')gain*=.78
  const [at,duration]=takes[id][next[id]]
  next[id]=(next[id]+1)%takes[id].length
  const v={actor,at,duration,ended:()=>steps.delete(v)}
  const point=actor?{x:actor.x,y:(actor.root?.position.y??0)+.04,z:actor.z}:null
  v.fade=play('stray',gain,.93+Math.random()*.13,0,false,0,point,false,false,0,v)
  if(v.fade)steps.add(v)
 }
 function cue(id,actor,listener,weight=1,surface){
  if(id==='paw'||id==='claw'||id==='squelch')return foot(id,actor,listener,weight,surface)
  if(!Object.hasOwn(takes,id))return
  const now=ctx.currentTime,breath=id==='pant'||id==='growl'
  let gain=level[id]
  if(actor){
   if(!listener||breath&&now<nextBreath)return
   const d=Math.hypot(actor.x-listener.position.x,actor.z-listener.position.z)
   const range=breath?9:25
   if(!(d<range))return
   gain*=Math.min(1,(range-d)/(range*.55))
   // Only one dog breathes or growls in the foreground at a time.
   nextBreath=now+(breath?2.4:1.14)
   for(const voice of active)if(voice.actor===actor){
    if(breath||voice.id==='death'||id==='hurt'&&voice.id==='hurt')return
    if(id==='bark'&&voice.id!=='pant'&&voice.id!=='growl')return
   }
   // Let the paw impact overlap the end of the bite.
   if(id==='death')stop(actor)
   else if(id!=='land')stopVoice(actor)
  }
  const [at,duration]=takes[id][next[id]]
  next[id]=(next[id]+1)%takes[id].length
  const voice={actor,id,at,duration,ended:()=>active.delete(voice)}
  voice.fade=play('stray',gain,1,0,false,0,actor,false,false,0,voice)
  if(voice.fade)active.add(voice)
 }
 return {cue,stop}
}

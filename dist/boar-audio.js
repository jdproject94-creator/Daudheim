// One mono source for gameplay and the model viewer. Position, filtering,
// occlusion and reflections are applied by the world mixer after selection.
import {takes} from './boar-takes.js'

const levels={grunt:.23,warn:.36,charge:.44,gore:.41,hurt:.32,death:.34,step:.18,impact:.34}
const ranges={grunt:15,warn:36,charge:46,gore:30,hurt:32,death:39,step:20,impact:29}
export async function loadBoar(ctx,bank,play){
 const response=await fetch(new URL('./boar.wav',import.meta.url))
 if(!response.ok)throw Error('Boar audio '+response.status)
 const strip=await ctx.decodeAudioData(await response.arrayBuffer())
 if(strip.numberOfChannels!==1)throw Error('Expected mono boar audio')
 for(const [id,rows] of Object.entries(takes)){
  for(const [at,duration] of rows){
   if(at<0||!(duration>0)||(at+duration)*strip.sampleRate>strip.length+1)throw Error('Invalid boar take '+id)
  }
 }
 // 'boar' is still the synthesis key used by the Brute and Behemoth.
 bank.set('wild-boar',strip)
 const active=new Set(),next={}
 let quietUntil=0
 function stop(actor=null){
  if(!actor)quietUntil=0
  for(const v of active)if(!actor||v.actor===actor){
   active.delete(v)
   v.fade()
  }
 }
 function cue(id,actor,listener,intensity=1){
  if(!Object.hasOwn(takes,id)||!(intensity>0))return
  const noise=id==='step'||id==='impact',now=ctx.currentTime
  let gain=levels[id]*intensity,point=actor
  if(actor){
   if(!listener||id==='grunt'&&now<quietUntil)return
   const d=Math.hypot(actor.x-listener.position.x,actor.z-listener.position.z)
   if(!(d<ranges[id]))return
   gain*=Math.min(1,(1-d/ranges[id])*1.85)
   // Freeze the contact in the dirt. A cry follows the living animal.
   if(noise)point={x:actor.x,z:actor.z,y:(actor.root?.position?.y??actor.base??0)+.07}
  }
  // Keep footfalls audible beneath the voice. Don't cut a warning off
  // with a background grunt, or start a new squeal on every bullet.
  for(const v of active)if(v.actor===actor&&!v.noise){
   if(v.id==='death'||id==='grunt'||id==='warn'&&v.id!=='grunt'||id==='hurt'&&v.id==='hurt')return
   if(!noise){active.delete(v);v.fade()}
  }
  if(actor&&!noise)quietUntil=now+(id==='grunt'?2.1:1.5)
  const rows=takes[id],i=next[id]||0,[at,duration]=rows[i]
  next[id]=(i+1)%rows.length
  // The two attack clips carry timed accents at release and contact.
  // Preserve their timing; vary rate only on the unsynchronised cues.
  const rate=id==='charge'||id==='gore'?1:1+(Math.random()-.5)*(id==='step'?.16:.086)
  const v={id,actor,noise,at,duration,ended:()=>active.delete(v)}
  v.fade=play('wild-boar',gain,rate,0,false,0,point,false,false,0,v)
  if(v.fade)active.add(v)
 }
 return {cue,stop}
}

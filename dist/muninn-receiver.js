import {calls} from './muninn-calls.js'

// Each burst includes the radio noise. Leave the channel quiet between
// transmissions and schedule just one source ahead on the audio clock.
export function muninnReceiver(ctx,output,random=Math.random){
 let enabled=false,loading=false,strip,voice
 const remaining=new Set(),recent=[]
 const hold=Math.min(calls.length-1,Math.ceil(calls.length/3))
 async function load(){
  loading=true
  try{
   const url=new URL('./muninn-radio.mp3',import.meta.url)
   url.search=new URL(import.meta.url).search
   const response=await fetch(url)
   if(!response.ok)return
   strip=await ctx.decodeAudioData(await response.arrayBuffer())
  }catch{return} // Leave the reports readable offline. Retry on the next visit.
  finally{loading=false}
  if(enabled)group(.08)
 }
 function heard(index){
  remaining.delete(index)
  recent.push(index)
  if(recent.length>hold)recent.shift()
 }
 function group(delay){
  // About half the calls stand alone. A second reply is uncommon.
  const draw=random()
  play(delay,draw<.52?0:draw<.9?1:2)
 }
 function play(delay,replies,previous){
  if(ctx.state==='closed')return
  if(!remaining.size)for(const i of calls.keys())remaining.add(i)
  // Keep the end of the previous shuffle out of the next few draws,
  // including when the listener leaves and comes back between calls.
  const eligible=[...remaining].filter(i=>!recent.includes(i))
  // A second operator should answer. End the exchange if only the
  // original speaker remains, without drawing from the next shuffle.
  const pool=previous===undefined?eligible:eligible.filter(i=>calls[i][2]!==previous)
  if(!pool.length)return group(4+7*random())
  const index=pool[Math.floor(random()*pool.length)]
  const [offset,duration,operator]=calls[index],at=ctx.currentTime+delay
  const src=ctx.createBufferSource(),level=ctx.createGain()
  src.buffer=strip
  level.gain.value=.215+random()*.065
  src.connect(level).connect(output)
  voice={src,level,at,index}
  src.onended=()=>{
   src.disconnect();level.disconnect()
   if(voice?.src!==src)return
   voice=null
   heard(index)
   if(replies)play(.32+.93*random()**1.3,replies-1,operator)
   else group(4+7*random())
  }
  src.start(at,offset,duration)
 }
 return on=>{
  if(enabled===on||!calls.length)return
  enabled=on
  if(on){
   if(strip)group(.08)
   else if(!loading)load()
  }else if(voice){
   const {src,level,at,index}=voice,now=ctx.currentTime
   voice=null
   // A queued call stopped during the gap has never been heard.
   if(now<at){src.stop(now);return}
   heard(index)
   level.gain.setTargetAtTime(0,now,.009)
   src.stop(now+.05)
  }
 }
}

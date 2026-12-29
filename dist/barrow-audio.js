import {takes} from './barrow-takes.js'
const levels={hurt:.34,groan:.30,effort:.39,death:.37,swing:.32,thrust:.38}
export async function loadBarrows(ctx,bank,play){
 const response=await fetch(new URL('./barrow70.wav',import.meta.url).href+new URL(import.meta.url).search)
 if(!response.ok)throw Error('Barrow sounds '+response.status)
 const strip=await ctx.decodeAudioData(await response.arrayBuffer())
 const cursor={}
 for(const [name,clips] of Object.entries(takes)){
  cursor[name]=0
  for(const [start,length] of clips)if(start<0||length<=0||start+length>strip.duration)throw Error('Invalid Barrow cue '+name)
 }
 bank.set('barrow70',strip)
 const voices=new Set()
 function stop(actor){
  for(const voice of voices)if(!actor||actor===voice.actor){
   voices.delete(voice);voice.fade()
  }
 }
 function cue(id,actor,variant,rate){
  const clips=takes[id]
  if(!clips)return
  const weapon=id==='swing'||id==='thrust',range=weapon?12:34
  const distance=actor?.distance||0
  if(distance>=range)return
  // Weapon Foley overlaps the effort. A hit can interrupt a call, but
  // a burst cannot continually restart the flinch or cut off a death.
  if(!weapon)for(const v of voices){
   if(v.actor!==actor||v.weapon)continue
   if(v.id==='death'||id==='groan'||v.id==='hurt'&&id==='hurt')return
   voices.delete(v);v.fade()
  }
  const [at,duration]=clips[cursor[id]++%clips.length]
  const v={id,actor,weapon,at,duration,ended:()=>voices.delete(v)}
  const gain=levels[id]*Math.min(1,6/(distance+2),(range-distance)/6)
  const pitch=weapon?1:rate*(variant===2?1.065:.91)*(cursor[id]%2?.977:1.025)
  v.fade=play('barrow70',gain,pitch,0,false,0,actor,false,false,0,v)
  if(v.fade)voices.add(v)
  return duration/pitch
 }
 return {cue,stop}
}

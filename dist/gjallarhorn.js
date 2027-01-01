import {warningDuration,damageWindow,emissionIn} from './sector.js'

// The single recording includes the crack at 60 s and eight seconds of decay
// after the final damage window. Keep the old emergency cue warning-only.
const decay=8

// Load just before the warning. A delayed decode, save restore or unpause
// joins the current call at its campaign offset, never at the opening note.
export function gjallarhorn(ctx,output,fallback){
 let buffer,request,voice,ringBuffer,ringRequest,retry=0
 function stop(){
  if(!voice)return
  const {source,level}=voice
  level.gain.setTargetAtTime(0,ctx.currentTime,.012)
  voice.ring?.gain.setTargetAtTime(0,ctx.currentTime,.012)
  voice.tone?.stop(ctx.currentTime+.07)
  source.stop(ctx.currentTime+.07)
  voice=null
 }
 function load(file){
  const url=new URL(file,import.meta.url)
  url.search=new URL(import.meta.url).search
  return fetch(url).then(response=>{
   if(!response.ok)throw Error('Missing event audio')
   return response.arrayBuffer()
  }).then(bytes=>ctx.decodeAudioData(bytes))
 }
 function prime(){
  if(!ringBuffer&&!ringRequest)ringRequest=load('./sky-ring.wav')
   .then(decoded=>{ringBuffer=decoded}).catch(()=>{}).finally(()=>{ringRequest=null})
  request=load('./gjallarhorn.mp3').then(decoded=>{buffer=decoded})
   .catch(()=>{retry=ctx.currentTime+10}).finally(()=>{request=null})
 }
 function update(p){
  const left=emissionIn(p.elapsed),t=ctx.currentTime
  if(p.inMessel||!(left> -decay&&left<=warningDuration+30)){
   stop();buffer=null
   return
  }
  if(!buffer&&!request&&t>=retry)prime()
  if(left>warningDuration){stop();return}
  const offset=warningDuration-left
  if(voice&&(Math.abs(t-voice.start-offset)>.32||voice.backup&&buffer))stop()
  if(!buffer&&left<=damageWindow){stop();return}
  if(!voice){
   const backup=!buffer
   if(backup&&request&&offset<.45)return
   const source=ctx.createBufferSource(),level=ctx.createGain()
   source.buffer=buffer||fallback()
   source.loop=backup
   level.gain.value=0
   source.connect(level).connect(output)
   source.start(t,backup?0:offset,backup?left-damageWindow:left+decay)
   voice={source,level,start:t-offset,backup}
  }
  // One looping voice per event. A second glance raises the same voice
  // rather than stacking tones. Fade both paths on a pause or a seek.
  const burn=p.fall||voice.backup?0:p.skyBurn||0
  const base=p.emission?.sheltered ? .31 : .64
  if(burn&&ringBuffer&&!voice.ring){
   const tone=voice.tone=ctx.createBufferSource()
   tone.buffer=ringBuffer
   tone.loop=true
   tone.loopStart=1
   tone.loopEnd=5.5
   voice.ring=ctx.createGain()
   voice.ring.gain.value=0
   tone.connect(voice.ring).connect(output)
   tone.start(t)
  }
  const ring=.104*burn
  if(voice.ring&&voice.resonance!==ring){
   voice.resonance=ring
   voice.ring.gain.setTargetAtTime(ring,t,.075)
  }
  const volume=base*(1-.66*burn)
  if(voice.volume!==volume){
   voice.volume=volume
   voice.level.gain.setTargetAtTime(volume,t,.09)
  }
 }
 return {update,stop}
}

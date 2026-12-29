import {kbpDuration,kbpTactical,kbpEvents} from './kbp-cycle.js'

// One 48 kHz mono strip from art/kbp-mix.py. Offsets in milliseconds also
// survive AudioContext's resampling on mobile and at 44.1 kHz.
export const kbpCuts={
 shot:[[0,610],[938,610],[1876,610],[2490,610]],
 quiet:[[614,320],[1552,320]],
 release:[[3104,115],[4842,115]],
 extract:[[3223,581],[4961,581]],
 insert:[[3808,214],[5546,214]],
 seat:[[4026,246],[5764,246]],
 rack:[[4276,203],[6014,203]],
 releaseSlide:[[4483,86],[6221,86]],
 close:[[4573,265],[6311,265]]
}
const contacts=Object.entries(kbpEvents)
const levels={shot:.95,quiet:.64,release:.138,extract:.126,insert:.125,seat:.26,rack:.174,releaseSlide:.152,close:.275}
const fallback={release:'release',extract:'pouch',insert:'reach',seat:'seat',rack:'pull',releaseSlide:'release',close:'snap'}

// The arm animation stays authoritative. No timer survives an interrupted
// reload. Preserve the spacing of contacts crossing on the same slow frame.
export function playKbpReload(before,now,duration,play,empty=true){
 const length=empty?kbpDuration:kbpTactical
 let first
 for(const [name,at] of contacts){
  if(!empty&&at>kbpEvents.seat)continue
  const phase=at/length
  if(before<phase&&phase<=now){
   first??=phase
   play(name,Math.min(.075,(phase-first)*duration))
  }
 }
}

export function kbpAudio(bank,play){
 const active=new Set(),previous=Object.create(null)
 let loading
 async function load(ctx){
  const response=await fetch(new URL('./kbp9.wav'+new URL(import.meta.url).search,import.meta.url))
  if(!response.ok)throw Error('KBP-9 audio '+response.status)
  const audio=await ctx.decodeAudioData(await response.arrayBuffer())
  for(const cuts of Object.values(kbpCuts))for(const [start,ms] of cuts){
   if((start+ms)*audio.sampleRate/1000>audio.length+1)throw Error('Truncated KBP-9 audio')
  }
  bank.set('kbp9',audio)
 }
 function prime(ctx){
  if(!ctx?.decodeAudioData)return Promise.reject(Error('Audio unavailable'))
  return loading??=load(ctx).catch(error=>{loading=null;throw error})
 }
 function stop(){
  for(const take of active)take.fade()
  active.clear()
 }
 function playCut(id,delay,level=1,rate=1,pan=0,point=null){
  if(!bank.has('kbp9'))return false
  const cuts=kbpCuts[id]
  const n=previous[id]===undefined?Math.floor(Math.random()*cuts.length):
   (previous[id]+1+Math.floor(Math.random()*(cuts.length-1)))%cuts.length
  previous[id]=n
  const [at,ms]=cuts[n]
  const take={at:at/1000,duration:ms/1000,ended:()=>active.delete(take)}
  take.fade=play('kbp9',level*levels[id],rate*(.988+Math.random()*.024),pan,false,0,point,false,false,delay,take)
  if(take.fade)active.add(take)
  return true
 }
 function shot(muzzle,level=1,rate=1,pan=0,point=null){
  if(muzzle==='brake'){level*=1.08;rate*=1.06}
  if(muzzle==='prong'){level*=.95;rate*=.94}
  return playCut(muzzle==='tube'?'quiet':'shot',0,level,rate,pan,point)
 }
 function contact(id,delay){
  const pan=id==='extract'?-.21:id==='insert'?-.14:-.06
  if(!playCut(id,delay,1,1,pan))
   play('mechanism-'+fallback[id],levels[id]*.78,1.18,pan,false,0,null,false,false,delay)
 }
 function reload(before,now,duration,empty=true){
  playKbpReload(before,now,duration,contact,empty)
 }
 return {shot,reload,prime,stop}
}

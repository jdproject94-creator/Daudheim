import {wunderNames} from './wunder-names.js'

// The panner supplies the remaining inverse-distance loss. Keep a useful
// warning at 40 m and ease the last 12 m to zero without a cut at the rim.
export const wunderRange=60
export function wunderGain(d){
 const tail=Math.max(0,Math.min(1,(wunderRange-d)/12))
 return tail*tail*(3-2*tail)/(1+Math.max(0,d-5)/26)
}

// Each mono row is a continuous field, a discharge and an impact. Use
// absolute sample offsets so resampling to 44.1 kHz never accumulates drift.
const slices=[['drone',0,6],['surge',6,7.625],['wunderHit',7.625,8.25]]
export function splitWunders(ctx,bank,strip){
 const rate=strip.sampleRate,pcm=strip.getChannelData(0)
 if(strip.numberOfChannels!==1||Math.abs(pcm.length-rate*8.25*wunderNames.length)>1)
  throw Error('Invalid Wunder recording bank')
 const ready=new Map()
 for(let i=0;i<wunderNames.length;i++)for(const [id,a,b] of slices){
  const start=Math.round((i*8.25+a)*rate),end=Math.round((i*8.25+b)*rate)
  const clip=ctx.createBuffer(1,end-start,rate)
  clip.getChannelData(0).set(pcm.subarray(start,end))
  ready.set(id+':'+i,clip)
 }
 for(const [key,clip] of ready)bank.set(key,clip)
}
export async function loadWunders(ctx,bank){
 const url=new URL('./wunders.wav',import.meta.url)
 url.search=new URL(import.meta.url).search
 const response=await fetch(url)
 if(!response.ok)throw Error('Wunder recordings unavailable')
 splitWunders(ctx,bank,await ctx.decodeAudioData(await response.arrayBuffer()))
}

// Separate bank so the other seven fields and all contact cues retain
// their offsets. The original electrical field remains the offline fallback.
const coronaSeconds=6,reportSeconds=.8,reportCount=4
export async function loadBlitz(ctx,bank){
 const url=new URL('./blitz.wav',import.meta.url)
 url.search=new URL(import.meta.url).search
 const response=await fetch(url)
 if(!response.ok)throw Error('Missing Blitz thunder')
 const strip=await ctx.decodeAudioData(await response.arrayBuffer())
 const rate=strip.sampleRate
 if(strip.numberOfChannels!==1||Math.abs(strip.length-(coronaSeconds+reportCount*reportSeconds)*rate)>1)
  throw Error('Invalid Blitz thunder bank')
 const pcm=strip.getChannelData(0)
 for(let i=-1;i<reportCount;i++){
  const start=i<0?0:Math.round((coronaSeconds+i*reportSeconds)*rate)
  const end=Math.round((coronaSeconds+(i+1)*reportSeconds)*rate)
  const clip=ctx.createBuffer(1,end-start,rate)
  clip.getChannelData(0).set(pcm.subarray(start,end))
  bank.set(i<0?'drone:blitz':'surge:blitz'+i,clip)
 }
}

// Do not replay old strikes on arrival, after sleep or on a long frame.
// A return stroke belongs to the same thunder report. Freeze each source
// at its contact point so the tail doesn't travel with the cloud.
export function thunderStrike(e,c,range,near,play){
 const hit=c.blitz
 if(!hit||e.lastStrike===hit.id)return
 e.lastStrike=hit.id
 if(hit.age>.19||near<=.012)return
 const point={x:c.x+hit.dx,y:hit.yGround+1.75,z:c.z+hit.dz}
 const delay=Math.max(0,range/343-hit.age)
 const pitch=.96+.067*Math.sin(hit.seed*.76)
 const tails=e.tails??=new Set()
 const take={at:0,duration:reportSeconds,ended(){tails.delete(take)}}
 take.stop=play('surge:blitz'+(hit.seed&3),.54*near*hit.power,pitch,0,false,0,point,false,false,delay,take)
 if(take.stop)tails.add(take)
}

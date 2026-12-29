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

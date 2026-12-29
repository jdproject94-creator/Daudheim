// Close-miked canvas, stopper, water and swallow takes. Milliseconds on
// one 48 kHz master. Slice after decoding at the device's actual rate.
export const cuts=[
 ['grip0',480],['grip1',410],['loosen0',640],['loosen1',610],
 ['tilt0',550],['tilt1',580],['sip0',310],['sip1',330],
 ['gulp0',390],['gulp1',420],['lower0',520],['lower1',610],
 ['seal0',470],['seal1',460],['dip0',990],['dip1',990],['pour0',1850]
]
export function splitCanteen(ctx,bank,strip){
 const rate=strip.sampleRate,pcm=strip.getChannelData(0)
 const frames=Math.round(rate*cuts.reduce((n,[,length])=>n+length,0)/1000)
 if(pcm.length+1<frames)throw Error('Short canteen recording')
 let ms=0
 for(const [key,length] of cuts){
  const start=Math.round(rate*ms/1000),end=Math.round(rate*(ms+=length)/1000)
  const part=ctx.createBuffer(1,end-start,rate)
  part.getChannelData(0).set(pcm.subarray(start,end))
  bank.set('canteen:'+key,part)
 }
}
export async function loadCanteen(ctx,bank){
 const url=new URL('./field/canteen.wav',import.meta.url)
 url.search=new URL(import.meta.url).search
 const response=await fetch(url)
 if(!response.ok)throw Error('Missing canteen recordings')
 splitCanteen(ctx,bank,await ctx.decodeAudioData(await response.arrayBuffer()))
}

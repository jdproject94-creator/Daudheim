// Times are integer milliseconds in the master. Round the absolute
// boundaries so splitting at 44.1 kHz never accumulates a frame of drift.
export function splitStrip(ctx,bank,strip,cuts,kind){
 const rate=strip.sampleRate,pcm=strip.getChannelData(0)
 const frames=Math.round(rate*cuts.reduce((n,[,length])=>n+length,0)/1000)
 if(pcm.length+1<frames)throw Error('Short '+kind+' recording')
 let ms=0
 for(const [key,length] of cuts){
  const start=Math.round(rate*ms/1000),end=Math.round(rate*(ms+=length)/1000)
  const part=ctx.createBuffer(1,end-start,rate)
  part.getChannelData(0).set(pcm.subarray(start,end))
  bank.set(kind+':'+key,part)
 }
}

export async function loadStrip(ctx,bank,source,kind,cuts){
 const url=new URL('./field/'+kind+'.wav',source)
 url.search=new URL(source).search
 const response=await fetch(url)
 if(!response.ok)throw Error('Missing '+kind+' recordings')
 splitStrip(ctx,bank,await ctx.decodeAudioData(await response.arrayBuffer()),cuts,kind)
}

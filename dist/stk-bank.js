// Start and length in milliseconds. Four milliseconds of silence separate cuts.
// Browser resampling preserves these timestamps, including at 44.1 and 48 kHz.
export const slices={
 'report:stk0':[0,940],
 'report:stkfar0':[944,1150],
 'report:stk1':[2098,940],
 'report:stkfar1':[3042,1150],
 'report:stk2':[4196,940],
 'report:stkfar2':[5140,1150],
 'stk-release':[6294,221],
 'stk-scrape':[6519,310],
 'stk-reach':[6833,236],
 'stk-pouch':[7073,460],
 'stk-seat':[7537,164],
 'stk-slap':[7705,345],
 'stk-pull':[8054,171],
 'stk-snap':[8229,385],
}
export async function loadStK(ctx,bank){
 const response=await fetch(new URL('./stk47.wav',import.meta.url))
 if(!response.ok)throw Error('StK-47 '+response.status)
 const data=await ctx.decodeAudioData(await response.arrayBuffer())
 for(const [key,[at,ms]] of Object.entries(slices)){
  const start=Math.round(data.sampleRate*at/1000),count=Math.round(data.sampleRate*ms/1000)
  const clip=ctx.createBuffer(1,count,data.sampleRate)
  clip.getChannelData(0).set(data.getChannelData(0).subarray(start,start+count))
  bank.set(key,clip)
 }
}

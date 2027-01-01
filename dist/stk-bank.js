// Start and length in milliseconds. Four milliseconds of silence separate cuts.
// Browser resampling preserves these timestamps, including at 44.1 and 48 kHz.
export const slices={
 'report:stk0':[0,1120],
 'report:stkfar0':[1124,1310],
 'report:stk1':[2438,1120],
 'report:stkfar1':[3562,1310],
 'report:stk2':[4876,1120],
 'report:stkfar2':[6000,1310],
 'stk-release':[7314,190],
 'stk-scrape':[7508,337],
 'stk-reach':[7849,300],
 'stk-pouch':[8153,460],
 'stk-seat':[8617,225],
 'stk-slap':[8846,286],
 'stk-pull':[9136,189],
 'stk-snap':[9329,339],
 'stk-selector':[9672,223],
 'stk-dry':[9899,182],
 'stk-equip':[10085,590],
}
export async function loadStK(ctx,bank){
 const url=new URL('./stk47.wav',import.meta.url)
 url.search=new URL(import.meta.url).search
 const response=await fetch(url)
 if(!response.ok)throw Error('StK-47 '+response.status)
 const data=await ctx.decodeAudioData(await response.arrayBuffer())
 for(const [key,[at,ms]] of Object.entries(slices)){
  const start=Math.round(data.sampleRate*at/1000),count=Math.round(data.sampleRate*ms/1000)
  const clip=ctx.createBuffer(1,count,data.sampleRate)
  clip.getChannelData(0).set(data.getChannelData(0).subarray(start,start+count))
  bank.set(key,clip)
 }
}

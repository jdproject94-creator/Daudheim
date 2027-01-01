// Loaded on entering the world or playing a sample in the sound archive.
// Boots use 400 ms per cut. Leave the full 600 ms for each crow.
const groups=['wood','stone','metal','gravel','dirt','grass','mud','powder','water','snow','ice','cinder','wet','crow']
const levels={forest:.091,wind:.149,inn:.17,night:.127,rain:.235,water:.17}

export function splitContacts(ctx,bank,strip){
 const data=strip.getChannelData(0),boot=Math.round(.4*strip.sampleRate)
 const call=Math.round(.6*strip.sampleRate),boots=groups.length-1
 if(data.length<5*(boots*boot+call))throw Error('Incomplete field recordings')
 groups.forEach((id,n)=>{
  // Keep the previous two takes off the table, including across bag resets.
  const keys=[],width=id==='crow'?call:boot
  for(let i=0;i<5;i++){
   const part=ctx.createBuffer(1,width,strip.sampleRate),start=n*5*boot+i*width
   part.getChannelData(0).set(data.subarray(start,start+width))
   keys.push('sole:'+id+i)
   bank.set(keys[i],part)
  }
  let left=keys.length,first=true
  bank.set('takes:'+id,()=>{
   if(!left){left=keys.length;first=false}
   const i=Math.floor(Math.random()*(first?left:Math.min(left,3))),take=keys[i]
   keys.splice(i,1);keys.push(take)
   left--
   return take
  })
 })
}

// Cut past possible MP3 padding. Play the tail against the head, in place.
// At loopEnd the next sample is the first sample of the tail at loopStart.
export function loopBounds(buffer){
 const sr=buffer.sampleRate,start=Math.round(.08*sr),fade=Math.round(1.6*sr)
 const end=buffer.length-start-fade
 if(end<=start+fade)throw Error('Short ambient loop')
 for(let j=0;j<buffer.numberOfChannels;j++){
  const data=buffer.getChannelData(j)
  for(let i=0;i<fade;i++){
   const angle=i/(fade-1)*Math.PI*.5
   data[start+i]=data[end+i]*Math.cos(angle)+data[start+i]*Math.sin(angle)
  }
 }
 return [start/sr,end/sr]
}

function layer(ctx,buffer,out,id){
 const [start,end]=loopBounds(buffer)
 // A shut room takes the edge off the wind while the gust continues
 // outside. Keep the same playhead across the doorway.
 let voice,target=0,muffled=false
 const air=id==='wind'?ctx.createBiquadFilter():null
 if(air){
  air.type='lowpass';air.Q.value=-3;air.frequency.value=10500
  air.connect(out)
 }
 return function set(value,preview,indoors){
  if(air&&indoors!==muffled){
   muffled=indoors
   air.frequency.setTargetAtTime(indoors?730:10500,ctx.currentTime,indoors?.09:.21)
  }
  const next=value<.001?0:value
  if(target===next||next&&target&&Math.abs(target-next)<.0008)return
  target=next
  const now=ctx.currentTime
  if(!voice){
   if(!target)return
   const src=ctx.createBufferSource(),gain=ctx.createGain()
   src.buffer=buffer;src.loop=true;src.loopStart=start;src.loopEnd=end
   gain.gain.value=0
   src.connect(gain).connect(air||out)
   src.onended=()=>{src.disconnect();gain.disconnect()}
   src.start(now,start+(end-start)*Math.random())
   voice={src,gain}
  }
  const fade=preview?.045:next?.34:.18
  voice.gain.gain.setTargetAtTime(next,now,fade)
  if(!next){
   voice.src.stop(now+7*fade)
   voice=null
  }
 }
}

function fieldDecoder(ctx,rate=24000){
 let decoder=ctx
 try{if(globalThis.OfflineAudioContext)decoder=new OfflineAudioContext(2,1,rate)}catch{}
 async function decode(file){
  const url=new URL('./field/'+file,import.meta.url)
  if(file==='steps.wav'||file==='strikes.wav'||file==='chatter.mp3'||file==='wind.mp3'||file==='forest.mp3')url.search=new URL(import.meta.url).search
  const res=await fetch(url)
  if(!res.ok)throw Error(file+' '+res.status)
  return decoder.decodeAudioData(await res.arrayBuffer())
 }
 return decode
}

// Whole field exchanges, in milliseconds. A mono strip stays at the field
// decoder's 24 kHz. Select offsets without allocating per-call PCM buffers.
export const chatterLengths=[1950,3970,4360,3330,4620,3340,3080,8220,5180]
// Soften each exchange's last breath independently. The decoded mono strip
// is shared by all perches; touch only the tail once at load, not per voice.
export function softenChatterTails(buffer,pool){
 const data=buffer.getChannelData(0),sr=buffer.sampleRate
 for(const {at,duration} of pool){
  const start=Math.round(at*sr),end=Math.min(data.length,Math.round((at+duration)*sr))
  const fade=Math.min(end-start,Math.round(.52*sr))
  for(let i=0;i<fade;i++){
   const x=i/Math.max(1,fade-1)
   data[end-fade+i]*=.5+.5*Math.cos(Math.PI*x)
  }
 }
}
export async function loadChatter(ctx,bank,decode=fieldDecoder(ctx)){
 const buffer=await decode('chatter.mp3')
 let ms=0
 const pool=chatterLengths.map(length=>{
  const at=ms/1000
  ms+=length
  return {at,duration:length/1000}
 })
 if(buffer.numberOfChannels!==1||!(buffer.duration>=ms/1000-.01))throw Error('Invalid canopy recording')
 softenChatterTails(buffer,pool)
 bank.set('chatter',buffer)
 // Shuffle without replacement. Keep the last three exchanges out of the
 // first draw of the next pass, including after the player changes regions.
 let left=pool.length,first=true
 bank.set('takes:chatter',()=>{
  if(!left){left=pool.length;first=false}
  const i=Math.floor(Math.random()*(first?left:Math.min(left,pool.length-3)))
  const [take]=pool.splice(i,1)
  pool.push(take);left--
  return take
 })
}

// The viewer needs the same contact strip without loading six ambient beds.
const strips=new WeakMap()
export function loadContacts(ctx,bank,decode=fieldDecoder(ctx)){
 if(!strips.has(bank)){
  const loading=decode('steps.wav').then(buf=>splitContacts(ctx,bank,buf))
   .catch(error=>{strips.delete(bank);throw error})
  strips.set(bank,loading)
 }
 return strips.get(bank)
}

export async function loadField(ctx,bank,out){
 const decode=fieldDecoder(ctx),layers={}
 // A missing rain file must not disable the footfalls or the forest.
 const loads=[loadContacts(ctx,bank,decode),decode('tin-wire.wav').then(buf=>bank.set('tinAlarm',buf))]
 for(const id of Object.keys(levels)){
  loads.push(decode((id==='water'?'waterbed':id)+'.mp3').then(buf=>{
   layers[id]=layer(ctx,buf,out,id)
  }))
 }
 const results=await Promise.allSettled(loads)
 const errors=results.filter(r=>r.status==='rejected')
 for(const {reason} of errors)console.warn('Missing field audio',reason)
 return {
  complete:!errors.length,
  wind:!!layers.wind,forest:!!layers.forest,rain:!!layers.rain,
  set(mix,preview,indoors=false){
   for(const id in layers)layers[id]((mix[id]||0)*(preview?.51:levels[id]),preview,indoors)
  }
 }
}

// Three takes per surface. Keep the original sample rate and leave room
// for falling debris without padding every soft strike to the longest tail.
export const strikeMs={wood:740,stone:960,metal:860,plate:430,earth:670,mud:880,gravel:870,water:1100,powder:540,ice:990,glass:1100,cloth:490}
export const strikeKinds=Object.keys(strikeMs)
export async function loadStrikes(ctx,bank,decode=fieldDecoder(ctx,48000)){
 if(bank.has('strike:wood0'))return
 const strip=await decode('strikes.wav'),data=strip.getChannelData(0)
 const frame=ms=>Math.round(ms*strip.sampleRate/1000)
 const total=Object.values(strikeMs).reduce((sum,ms)=>sum+3*ms,0)
 if(strip.numberOfChannels!==1||Math.abs(data.length-frame(total))>1)throw Error('Invalid impact bank')
 let at=0
 for(const id of strikeKinds){
  for(let i=0;i<3;i++){
   const start=frame(at)
   at+=strikeMs[id]
   const clip=ctx.createBuffer(1,frame(at)-start,strip.sampleRate)
   clip.getChannelData(0).set(data.subarray(start,frame(at)))
   bank.set('strike:'+id+i,clip)
  }
 }
}

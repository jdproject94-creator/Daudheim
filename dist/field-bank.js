// Loaded on entering the world or playing a sample in the sound archive.
// Each group occupies three seconds in the shared mono strip.
const groups=['wood','stone','metal','gravel','dirt','grass','mud','powder','water','crow']
const levels={forest:.155,wind:.14,inn:.17,night:.127,rain:.235,water:.17}

export function splitContacts(ctx,bank,strip){
 const width=Math.round(.6*strip.sampleRate),data=strip.getChannelData(0)
 if(data.length<width*50)throw Error('Incomplete field recordings')
 groups.forEach((id,n)=>{
  // Keep the previous two takes off the table, including across bag resets.
  const keys=[]
  for(let i=0;i<5;i++){
   const part=ctx.createBuffer(1,width,strip.sampleRate),start=(n*5+i)*width
   part.getChannelData(0).set(data.subarray(start,start+width))
   keys.push('sole:'+id+i)
   bank.set(keys[i],part)
  }
  bank.set('takes:'+id,()=>{
   const i=Math.floor(Math.random()*3),take=keys[i]
   keys.splice(i,1);keys.push(take)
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

function layer(ctx,buffer,out){
 const [start,end]=loopBounds(buffer)
 let voice,target=0
 return function set(value,preview){
  const next=value<.001?0:value
  if(target===next||next&&target&&Math.abs(target-next)<.0008)return
  target=next
  const now=ctx.currentTime
  if(!voice){
   if(!target)return
   const src=ctx.createBufferSource(),gain=ctx.createGain()
   src.buffer=buffer;src.loop=true;src.loopStart=start;src.loopEnd=end
   gain.gain.value=0
   src.connect(gain).connect(out)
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

function fieldDecoder(ctx){
 let decoder=ctx
 try{if(globalThis.OfflineAudioContext)decoder=new OfflineAudioContext(2,1,24000)}catch{}
 async function decode(file){
  const res=await fetch(new URL('./field/'+file,import.meta.url))
  if(!res.ok)throw Error(file+' '+res.status)
  return decoder.decodeAudioData(await res.arrayBuffer())
 }
 return decode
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
   layers[id]=layer(ctx,buf,out)
  }))
 }
 const results=await Promise.allSettled(loads)
 const errors=results.filter(r=>r.status==='rejected')
 for(const {reason} of errors)console.warn('Missing field audio',reason)
 return {
  complete:!errors.length,
  weather:!!(layers.rain&&layers.wind),
  set(mix,preview){
   for(const id in layers)layers[id]((mix[id]||0)*(preview?.51:levels[id]),preview)
  }
 }
}

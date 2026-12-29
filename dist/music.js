// One score for title and field. All positions and fades use the audio clock.
export const tracks=[
 {id:'tor',title:'Tor at Twilight'},
 {id:'birch',title:'Birch Smoke'},
 {id:'messel',title:'Below Messel'},
 {id:'iron',title:'Reed Iron'},
 {id:'ferry',title:'Ferry Road'},
 {id:'afterlight',title:'Afterlight'}
]
const cues=new Set(tracks.map(t=>t.id)),places=new Set(['tor','birch','messel'])
const overlap=8,preload=24,halfPi=Math.PI*.5
export function makePlaylist(ctx,output,bed,announce,menu=false,random=Math.random){
 let decoder=ctx
 // A 160-second stereo cue occupies about 29 MiB at this rate. Keep only
 // the playing buffer and its next phrase or outgoing transition in memory.
 try{if(globalThis.OfflineAudioContext)decoder=new OfflineAudioContext(2,1,24000)}catch{ /* Use the live context if necessary. */ }
 let current=null,tail=null,pending=null,ready=null,last='',announced=null
 let mood='tor',candidate=mood,since=0,manual=false
 const failed=new Set()
 function show(id){
  if(id!==announced){announced=id;announce(id)}
 }
 let rotation=[],changes=0
 function successor(){
  const playing=current?.id||last
  if(manual&&mood!==playing&&!failed.has(mood))return mood
  const eligible=id=>id!==playing&&!failed.has(id)
  if(!rotation.some(eligible)){
   rotation=[...cues].filter(eligible)
   for(let i=rotation.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1)),swap=rotation[i]
    rotation[i]=rotation[j];rotation[j]=swap
   }
  }
  return rotation.find(eligible)
 }
 function discard(){
  pending?.abort.abort()
  pending=ready=null
 }
 function finish(voice){
  if(tail===voice)tail=null
  voice.src.onended=null
  voice.src.disconnect()
  voice.channel.disconnect()
  if(voice!==current)return
  last=voice.id
  current=null
  bed.gain.setTargetAtTime(1,ctx.currentTime,.9)
  tick()
 }
 function transition(seconds,pause=false){
  const {id,buffer}=ready,now=ctx.currentTime,previous=current
  ready=null
  // A late decode or a slow frame may leave less than the nominal overlap.
  if(previous&&previous.end>now)seconds=Math.min(seconds,previous.end-now)
  seconds=Math.max(.01,Math.min(seconds,buffer.duration/2))
  const src=ctx.createBufferSource(),channel=ctx.createGain()
  src.buffer=buffer
  src.connect(channel).connect(output)
  rotation=rotation.filter(cue=>cue!==id)
  const start=pause&&previous?now+seconds+1.6:now
  const voice={src,channel,id,start,end:start+buffer.duration,fade:seconds}
  if(previous)last=previous.id
  current=voice
  src.onended=()=>finish(voice)
  const fade=channel.gain
  fade.setValueAtTime(0,start)
  if(tail&&tail.stop>now){
   // Retire an interrupted blend from its actual level, without a click.
   const gain=tail.channel.gain,stop=Math.min(tail.stop,now+.16)
   const angle=halfPi*(now-tail.fadeStart)/(tail.stop-tail.fadeStart)
   gain.cancelScheduledValues(now)
   gain.setValueAtTime(tail.from*Math.cos(angle),now)
   gain.linearRampToValueAtTime(0,stop)
   tail.src.stop(stop)
  }
  tail=previous
  if(previous){
   const out=previous.channel.gain
   previous.from=Math.sin(halfPi*Math.max(0,Math.min(1,(now-previous.start)/previous.fade)))
   previous.fadeStart=now
   previous.stop=now+seconds
   out.cancelScheduledValues(now)
   out.setValueAtTime(previous.from,now)
   previous.src.stop(previous.stop)
  }
  // Equal-power ramps work independently of rendering and timer frequency.
  for(let i=1;i<=24;i++){
   const angle=halfPi*i/24,t=now+seconds*i/24
   fade.linearRampToValueAtTime(Math.sin(angle),start+seconds*i/24)
   if(previous)previous.channel.gain.linearRampToValueAtTime(previous.from*Math.cos(angle),t)
  }
  bed.gain.setTargetAtTime(0,now,.58)
  src.start(start)
  show(id)
 }
 async function load(id,immediate=false,fade=1.65){
  const request={id,immediate,fade,abort:new AbortController()}
  pending=request
  try{
   const response=await fetch(new URL('./music/'+id+'.mp3',import.meta.url),{signal:request.abort.signal})
   if(!response.ok)throw Error('Audio unavailable')
   const bytes=await response.arrayBuffer()
   if(request!==pending)return
   const buffer=await decoder.decodeAudioData(bytes)
   if(request!==pending||ctx.state==='closed')return
   pending=null
   ready={id,buffer}
  }catch{
   if(request!==pending)return
   pending=null
   failed.add(id)
   if(request.immediate)manual=false
   // Restore the selector if the chosen file failed to decode.
   if(request.immediate&&current)announce(current.id)
   tick()
   return
  }
  if(request.immediate)transition(current?request.fade:menu?.28:1.35)
  else tick()
 }
 function choose(id,fade=1.65,user=true){
  if(!cues.has(id)||ctx.state==='closed')return
  manual=user
  if(user)failed.clear()
  if(id===current?.id){
   if(pending?.immediate)discard()
   if((ready||pending)&&successor()!==(ready||pending).id)discard()
   return
  }
  if(ready?.id===id){transition(fade);return}
  if(pending?.id===id){pending.immediate=true;pending.fade=fade;return}
  discard()
  if(!failed.has(id))load(id,true,fade)
 }
 function follow(next){
  if(menu||!places.has(next))return
  const now=ctx.currentTime
  if(candidate!==next){candidate=next;since=now}
  if(mood===candidate||now-since<(next==='messel'?3:6))return
  if(!manual&&current&&now-current.start<16&&next!=='messel')return
  mood=candidate
  if(manual){
   if(!pending?.immediate&&(ready||pending)?.id!==successor())discard()
   return
  }
  // Settlement transitions still take precedence over the shuffled bag.
  if(current?.id===mood&&last&&last!==mood&&!failed.has(last)){
   rotation=[last,...rotation.filter(c=>c!==last)]
  }
  choose(mood,7,false)
 }
 function tick(){
  if(ctx.state==='closed'){clearInterval(timer);discard();return}
  if(ctx.state==='suspended'||pending)return
  const left=current?current.end-ctx.currentTime:0
  if(ready&&left<=overlap){
   manual=false
   transition(current&&left>0?left:overlap,++changes%3===0)
  }else if(!ready&&left<=preload){
   const id=successor()
   if(id)load(id)
   else if(!current)show('')
  }
 }
 function setMenu(enabled){
  if(menu===enabled)return
  menu=enabled
  candidate=mood='tor'
  // The Tor is shared with gameplay. Keep a running (or still decoding)
  // performance intact when leaving the title, including manual selections.
  if(!menu)return
  failed.clear()
  choose('tor',2.8,false)
 }
 const timer=setInterval(tick,400)
 load('tor',true)
 return {choose,setMenu,follow}
}

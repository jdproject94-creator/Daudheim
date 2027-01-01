import test from 'node:test'
import assert from 'node:assert/strict'
import {loopBounds,strikeMs} from '../dist/field-bank.js'
import {soundscape,combatClips} from '../dist/sound.js'

function clip(length,rate,channels=1){
 const arrays=Array.from({length:channels},()=>new Float32Array(length))
 return {getChannelData:i=>arrays[i],sampleRate:rate,numberOfChannels:channels,length}
}
test('both channels wrap from the last played frame to its true successor through the loop splice',()=>{
 const b=clip(480000,24000,2)
 const a=b.getChannelData(0),r=b.getChannelData(1)
 for(let i=0;i<a.length;i++){a[i]=Math.sin(i*.017);r[i]=Math.cos(i*.013)}
 const [begin,end]=loopBounds(b).map(t=>Math.round(t*b.sampleRate))
 for(const channel of [a,r]){
  assert.equal(channel[begin],channel[end])
  assert.ok(Math.abs(channel[begin]-channel[end-1])<.018)
  assert.ok(Math.abs(channel[begin+38400]-channel[begin+38399])<.018)
 }
})

function node(){
 const param=()=>({value:0,setTargetAtTime(v){this.value=v},setValueAtTime(v){this.value=v},linearRampToValueAtTime(v){this.value=v},cancelScheduledValues(){}})
 return {connect(n){this.target=n;return n},disconnect(){},gain:param(),frequency:param(),Q:param(),delayTime:param(),
  playbackRate:param(),pan:param(),threshold:param(),knee:param(),attack:param(),ratio:param(),release:param()}
}

test('field audio graph routes real contact events, gains, calls, stops and location changes',async t=>{
 const fired=[],downloads=[]
 let clock
 const old={AudioContext:globalThis.AudioContext,fetch:globalThis.fetch}
 t.after(()=>{Object.assign(globalThis,old)})
 class Context{
  constructor(){clock=this}
  state='running';currentTime=10
  resume(){}
  createGain=node;createDelay=node;createBiquadFilter=node;createStereoPanner=node;createDynamicsCompressor=node
  createBuffer(n,len,rate){return clip(len,rate,n)}
  async decodeAudioData(name){
   if(name==='strikes.wav'){
    const strip=clip(Object.values(strikeMs).reduce((a,b)=>a+b*3,0),1000)
    let ms=0,id=100
    for(const length of Object.values(strikeMs))for(let i=0;i<3;i++){
     strip.getChannelData(0)[ms]=id++
     ms+=length
    }
    return strip
   }
   if(name!=='steps.wav')return {...clip(5000,1000,2),name}
   const strip=clip(30000,1000)
   for(let i=0;i<70;i++)strip.getChannelData(0)[400*i+200*Math.max(0,i-65)]=i
   return strip
  }
  createBufferSource(){
   return {...node(),start(at,offset){
    this.at=at;this.offset=offset;this.slot=this.buffer.getChannelData(0)[0]
    fired.push(this)
   },stop(at){this.stopAt=at}}
  }
 }
 globalThis.AudioContext=Context
 globalThis.fetch=async url=>{
  const name=url.pathname.split('/').at(-1)
  downloads.push(name)
  return {ok:true,arrayBuffer:()=>name}
 }
 const s=soundscape(undefined,undefined,true)
 s.scene('audition')
 s.unlock()
 assert.equal(downloads.length,0)
 s.impact({x:1,y:1,z:2},'metal')
 assert.equal(fired.length,0,'no substituted footsteps before the recording loads')
 await s.primeCrow()
 assert.deepEqual(downloads,['steps.wav'])
 await Promise.all([s.primeField(),s.primeField()])
 assert.equal(downloads.length,9)
 assert.equal(downloads.filter(name=>name==='strikes.wav').length,1)
 const spot={x:1,y:1,z:2}
 s.impact(spot,'metal');s.impact(spot,'metal');s.impact(spot,'wood')
 assert.equal(fired.length,2)
 assert.ok(fired[0].slot>=106&&fired[0].slot<109&&fired[1].slot>=100&&fired[1].slot<103)
 s.impact({...spot,x:7},'metal')
 assert.notEqual(fired[2].slot,fired[0].slot)
 fired.length=0
 assert.equal(s.kill,undefined)
 assert.equal(downloads.filter(name=>name==='tin-wire.wav').length,1)
 s.cue('tinAlarm',.46)
 assert.equal(fired.pop().buffer.name,'tin-wire.wav')
 s.habitat({night:1})
 const loop=fired.pop()
 assert.ok(loop.loop&&loop.buffer.name==='night.mp3'&&loop.offset>=loop.loopStart&&loop.offset<loop.loopEnd)
 s.habitat({night:.5})
 assert.equal(fired.length,0)
 s.habitat({})
 assert.ok(loop.stopAt>10&&loop.target.gain.value===0)
 s.step(false,.7,false,false,'wood')
 assert.ok(fired.at(-1).slot<5,'bridge takes precedence over depth')
 const level=fired.at(-1).target.gain.value
 s.step(false,0,true,false,'wood')
 assert.ok(fired.at(-1).target.gain.value<level*.5)
 s.step(true,0,false,false,'wood')
 assert.ok(fired.at(-1).target.gain.value>level)
 fired.length=0
 for(let i=0;i<50;i++)s.step(false,0,false,false,'grass')
 for(let i=2;i<fired.length;i++){
  assert.ok(fired[i].slot>=25&&fired[i].slot<30)
  assert.equal(new Set(fired.slice(i-2,i+1).map(x=>x.slot)).size,3)
 }
 fired.length=0
 s.crow(null,.2,1,false)
 assert.ok(fired.length===1&&fired[0].slot>=65)
 s.cue('crow',.52)
 assert.ok(fired.length===4&&fired[3].at>fired[2].at&&fired[2].at>10)
 assert.ok(fired[1].target.gain.value>fired[0].target.gain.value)
 s.stopCrow()
 assert.ok(fired.every(source=>Object.hasOwn(source,'stopAt')),'stop both sounding and queued alarm calls')
 const camera={position:{x:0,y:1.6,z:0},rotation:{x:0,y:0,z:0}}
 // Establish a listener before entering play to avoid weapons and terrain.
 s.listen({climate:{}},camera,false,0,null,{},()=> 'metal')
 s.scene('play')
 fired.length=0
 s.viewSignal('in');s.viewSignal('out')
 assert.equal(fired.length,2)
 assert.ok(fired[0].buffer.length>3000&&fired[1].buffer.length>fired[0].buffer.length)
 assert.equal(fired[0].target.gain.value,.135)
 assert.equal(fired[1].target.gain.value,.115)
 assert.equal(fired[0].target.target,fired[1].target.target)
 for(const sound of fired){
  const pcm=sound.buffer.getChannelData(0)
  assert.ok(pcm.some(v=>v>.1)&&pcm.some(v=>v<-.1))
  assert.ok(Math.abs(pcm[0])<.01&&Math.abs(pcm.at(-1))<.01)
 }
 s.volume(0);s.viewSignal('in');assert.equal(fired.length,2)
 s.volume(.82);fired.length=0
 s.impact({x:0,y:1.6,z:-34.3},'stone')
 assert.equal(fired.length,1)
 assert.ok(Math.abs(fired[0].at-clock.currentTime-.1)<1e-6)
 assert.ok(Math.abs(fired[0].playbackRate.value-1)<=.012)
 const impactBus=fired[0].target.target.target.target
 fired.length=0
 const npc={x:1,z:2,stride:1.7}
 s.npcStep(npc,1.7)
 s.npcStep({...npc,z:25},1)
 assert.equal(fired.length,0)
 s.npcStep(npc,1)
 assert.ok(fired.length===1&&fired[0].slot>=10&&fired[0].slot<15)
 s.habitat({wind:.65,rain:.44})
 const wind=fired.find(o=>o.loop&&o.buffer.name==='wind.mp3')
 const rain=fired.find(o=>o.loop&&o.buffer.name==='rain.mp3')
 const world=rain.target.target
 assert.equal(impactBus,world)
 assert.equal(wind.target.target.target,world)
 const before=[wind.target.gain.value,rain.target.gain.value,world.gain.value]
 s.scene('radio')
 await new Promise(resolve=>setImmediate(resolve))
 assert.ok(fired.some(o=>o.buffer.name==='muninn-radio.mp3'))
 assert.deepEqual([wind.target.gain.value,rain.target.gain.value,world.gain.value],before)
 assert.equal(wind.stopAt,undefined);assert.equal(rain.stopAt,undefined)
 fired.length=0
 clock.currentTime+=.2
 s.npcStep({...npc,x:2},1)
 assert.ok(fired.some(o=>o.slot>=10&&o.slot<15),'a new patrol step during a transmission')
 s.cue('tinAlarm',.46,1,0,{x:1,z:2})
 assert.equal(fired.at(-1).buffer.name,'tin-wire.wav')
 const count=fired.length
 s.cue('pm',.4,1,0,{x:4,z:4,rifle:'rifle'})
 assert.ok(fired.length>count,'a nearby shot still starts on the effects bus')
 s.scene('play')
 assert.equal(wind.stopAt,undefined);assert.equal(rain.stopAt,undefined)
 fired.length=0
 s.scene('pause')
 s.step(false,0,false,false,'stone')
 assert.equal(fired.length,0)
})

test('deployment batches synthesis, reuses existing cues and never starts an idle queue',async t=>{
 let buffers=0,idle=0
 const old={AudioContext:globalThis.AudioContext,fetch:globalThis.fetch,
  setInterval:globalThis.setInterval,requestIdleCallback:globalThis.requestIdleCallback}
 t.after(()=>Object.assign(globalThis,old))
 globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(0)})
 globalThis.setInterval=()=>0
 globalThis.requestIdleCallback=()=>idle++
 globalThis.AudioContext=class{
  state='running';currentTime=10
  resume(){}
  createGain=node;createDelay=node;createBiquadFilter=node;createStereoPanner=node;createDynamicsCompressor=node
  createBuffer(n,len,rate){buffers++;return clip(len,rate,n)}
  createBufferSource(){return {...node(),start(){},stop(){}}}
  createOscillator(){return this.createBufferSource()}
  async decodeAudioData(){return {...clip(20,10),duration:2}}
 }
 const s=soundscape(),progress=[]
 await s.prepareClips(value=>assert.equal(value,1))
 assert.equal(buffers,0)
 s.unlock()
 assert.ok(s.running())
 assert.equal(idle,0)
 const title=buffers
 s.cue('cloth')
 assert.equal(buffers,title+1)
 await s.prepareClips(async value=>{
  if(!value)assert.equal(buffers,title+1)
  if(progress.length)assert.ok(value>progress.at(-1))
  const before=buffers
  await Promise.resolve()
  assert.equal(buffers,before)
  progress.push(value)
 })
 assert.equal(progress[0],0)
 assert.equal(progress.at(-1),1)
 const warmed=buffers
 // Of the combat clips, only gateRoll is decoded during the first yield.
 // The four door clips also arrive decoded. Each Wunder adds two synth buffers.
 const synthesized=combatClips.filter(key=>key!=='gateRoll').length
 assert.equal(warmed-title,synthesized+22+2*wunderNames.length)
 for(const key of combatClips)s.cue(key)
 for(const rifle of ['stk47','pm','val','eiger','grom','wraith'])s.shot(rifle)
 s.hurt();s.stab();s.slash();s.slash(true);s.empty();s.death()
 s.cue('mg50',.5,1,0,{x:1,y:1,z:1})
 s.cue('obelisk')
 s.cue('boar')
 s.cue('coverShift')
 await s.prepareClips(value=>assert.equal(value,1))
 assert.equal(buffers,warmed,'no new combat buffers after loading')
})

import {readFileSync} from 'node:fs'
import {wunderNames} from '../dist/wunder-names.js'
import {splitWunders,wunderGain,wunderRange} from '../dist/wunder-audio.js'

function wunderStrip(){
 const bytes=readFileSync(new URL('../dist/wunders.wav',import.meta.url))
 assert.equal(bytes.toString('ascii',36,40),'data')
 assert.equal(bytes.readUInt16LE(22),1)
 assert.equal(bytes.readUInt16LE(34),16)
 const rate=bytes.readUInt32LE(24),strip=clip((bytes.length-44)/2,rate)
 const out=strip.getChannelData(0)
 for(let i=0;i<out.length;i++)out[i]=bytes.readInt16LE(44+2*i)/32768
 return strip
}

test('every Wunder has distinct continuous, surge and contact recordings, with quiet joins',()=>{
 const bank=new Map(),ctx={createBuffer:(n,len,r)=>clip(len,r,n)}
 splitWunders(ctx,bank,wunderStrip())
 assert.equal(bank.size,wunderNames.length*3)
 const seen=new Set()
 for(const [key,b] of bank){
  const a=b.getChannelData(0)
  let energy=0,peak=0
  for(const v of a){energy+=v*v;peak=Math.max(peak,Math.abs(v))}
  assert.ok(peak<.94&&Math.sqrt(energy/a.length)>.09,key)
  if(key.startsWith('drone:'))assert.ok(Math.abs(a[0]-a.at(-1))<.005,key)
  else assert.ok(!a[0]&&!a.at(-1),key)
  const signature=a.slice(2400,2450).join()
  assert.ok(!seen.has(signature),key)
  seen.add(signature)
 }
 const invalid=new Map([['drone:0','fallback']])
 assert.throws(()=>splitWunders(ctx,invalid,clip(88,48000)),/Invalid Wunder/)
 assert.equal(invalid.get('drone:0'),'fallback')
 for(const r of [44100,48000]){
  const slots=new Map()
  splitWunders(ctx,slots,clip(66*r,r))
  assert.equal([...slots.values()].reduce((n,a)=>n+a.length,0),66*r)
 }
})

test('field listener keeps each regional score through danger and returns to the regular score on exit',async t=>{
 const old={AudioContext:globalThis.AudioContext,fetch:globalThis.fetch,setInterval:globalThis.setInterval}
 t.after(()=>Object.assign(globalThis,old))
 const heard=[],flush=()=>new Promise(resolve=>setImmediate(resolve))
 let ctx
 globalThis.setInterval=()=>0
 globalThis.fetch=url=>url.pathname?.includes('/music/')?
  Promise.resolve({ok:true,arrayBuffer:async()=>url.pathname}):new Promise(()=>{})
 globalThis.AudioContext=class{
  constructor(){ctx=this}
  state='running';currentTime=0
  resume(){}
  createGain=node;createDelay=node;createBiquadFilter=node;createStereoPanner=node;createDynamicsCompressor=node
  createBuffer(n,len,r){return {...clip(len,r,n),duration:len/r}}
  createBufferSource(){return {...node(),start(){},stop(){}}}
  createOscillator(){return this.createBufferSource()}
  async decodeAudioData(path){return {duration:path.endsWith('/skardaz.mp3')?156:158}}
 }
 const s=soundscape(id=>heard.push(id))
 s.unlock()
 await flush()
 s.scene('play')
 const p={x:0,z:-1330,climate:{light:1,pale:1}}
 const cam={position:{x:0,y:1.6,z:p.z},rotation:{x:0,y:0,z:0}}
 async function move(time,z){
  ctx.currentTime=time
  p.z=cam.position.z=z
  s.listen(p,cam)
  await flush()
 }
 await move(1,-1330);await move(16,-1330)
 await move(17,-1331);await move(17.6,-1340)
 p.climate={light:0,storm:1}
 await move(18,-1440);await move(27,-1440)
 assert.deepEqual(heard,['tor','birch','drift'])
 await move(28,-1329);await move(28.6,-1329)
 assert.deepEqual(heard,['tor','birch','drift','messel'])
 await move(40,-1400);await move(40.6,-1400)
 p.inMessel=true
 await move(50,-1400);await move(50.6,-1400)
 assert.deepEqual(heard.slice(-2),['drift','messel'])
 p.inMessel=false
 p.x=cam.position.x=135
 // Approach from Sulfur Fields and enter the part of the rift north of the district.
 await move(55,1290);await move(56,1290)
 assert.equal(heard.at(-1),'messel')
 await move(57,1300);await move(57.6,1301)
 assert.equal(heard.at(-1),'skardaz')
 p.climate={light:1,ashfall:1,cinder:.8}
 await move(58,1392);await move(66,1490)
 assert.deepEqual(heard.slice(-2),['messel','skardaz'])
 p.climate={light:1}
 await move(67,1295);await move(67.6,1295)
 assert.deepEqual(heard.slice(-2),['skardaz','birch'])
})

test('distant Wunders track the nearest two cores, swap in decoded audio and gate pulsed surges',async t=>{
 const old={AudioContext:globalThis.AudioContext,fetch:globalThis.fetch,setInterval:globalThis.setInterval}
 t.after(()=>Object.assign(globalThis,old))
 const fired=[],strip=wunderStrip()
 let ctx,release
 const incoming=new Promise(resolve=>{release=resolve})
 globalThis.fetch=async url=>({ok:true,arrayBuffer:async()=>url.pathname})
 globalThis.setInterval=()=>0
 globalThis.AudioContext=class{
  constructor(){ctx=this}
  state='running';currentTime=10
  resume(){}
  createGain=node;createDelay=node;createBiquadFilter=node;createStereoPanner=node;createDynamicsCompressor=node
  createPanner(){return {...node(),setPosition(x,y,z){this.xyz=[x,y,z]}}}
  createBuffer(n,len,r){return {...clip(len,r,n),duration:len/r}}
  createBufferSource(){return {...node(),start(at,offset){this.offset=offset;fired.push(this)},stop(at){this.stopAt=at}}}
  createOscillator(){return this.createBufferSource()}
  async decodeAudioData(name){return name.endsWith('/wunders.wav')?incoming:clip(100,100)}
 }
 const s=soundscape()
 s.unlock()
 await new Promise(resolve=>setImmediate(resolve))
 // Avoid loading unrelated wildlife and weapon banks in the graph fixture.
 ctx.decodeAudioData=undefined
 s.scene('play')
 fired.length=0
 const cam={position:{x:0,y:1.6,z:0},rotation:{x:0,y:0,z:0}}
 const player={x:0,z:0,climate:{}}
 const field=(kind,x)=>({range:x,core:{key:kind,kind,x,y:1,z:0,pulse:0,warn:0}})
 const a=field(6,41),b=field(7,47),c=field(3,53)
 const tick=(fields,scan=false,clear=true)=>{
  ctx.currentTime+=.11
  s.fields(fields,scan)
  s.listen(player,cam,false,0,{clear:()=>clear})
 }
 tick([])
 tick([field(0,wunderRange),field(2,100)])
 assert.equal(fired.length,0)
 tick([c,a,b])
 assert.deepEqual(fired.map(x=>x.buffer.duration),[2,2])
 release(strip)
 await new Promise(resolve=>setImmediate(resolve))
 tick([b,c,a])
 assert.ok(fired.slice(0,2).every(x=>x.stopAt>ctx.currentTime))
 const loops=fired.slice(2)
 assert.deepEqual(loops.map(x=>x.buffer.duration),[6,6])
 const g=loops[0].target,filter=g.target,panner=filter.target
 assert.equal(panner.xyz[0],41)
 const initial=g.gain.value
 assert.ok(Math.abs(initial-.112*.33*wunderGain(41))<1e-6&&panner.rolloffFactor===.10)
 tick([a,b],true)
 assert.ok(Math.abs(g.gain.value-initial*.62)<1e-6)
 tick([a,b],false,false)
 assert.ok(g.gain.value<initial*.5&&filter.frequency.value===1370)
 a.core.x=a.range=15;a.core.warn=1
 tick([a,b])
 assert.ok(g.gain.value>initial*2&&panner.xyz[0]===15)
 assert.equal(fired.length,4)
 for(const f of [a,b]){
  ctx.currentTime+=1
  f.core.warn=0;f.core.pulse=.43
  tick([a,b])
  assert.equal(fired.at(-1).buffer.duration,1.625)
  assert.ok(Math.abs(fired.at(-1).target.gain.value-.222*wunderGain(f.range))<1e-6)
  tick([a,b])
 }
 assert.equal(fired.length,6)
 s.cue('wunderHit:7',.21,1,0,b.core)
 assert.equal(fired.at(-1).buffer.duration,.625)
 assert.ok(Math.abs(fired.at(-1).target.gain.value-.21*.794)<1e-6)
 s.cue('wunderHit:0',.24,1)
 assert.ok(Math.abs(fired.at(-1).target.gain.value-.24*.794)<1e-6)
 tick([c,b])
 assert.ok(loops[0].stopAt&&!loops[1].stopAt)
 // A Blitz swaps from the fallback on arrival. Suppress the retrace and
 // fade both the storm bed and the still audible thunder on departure.
 ctx.decodeAudioData=async name=>name.endsWith('/blitz.wav')?clip(920,100):clip(100,100)
 const storm=field(0,18)
 storm.core.pulse=1
 storm.core.blitz={id:33,seed:5,age:.01,power:1,dx:-2,dz:1,yGround:4}
 tick([storm])
 const fallback=fired.at(-1)
 await new Promise(resolve=>setImmediate(resolve))
 tick([storm],true)
 const [bed,report]=fired.slice(-2)
 assert.ok(fallback.stopAt&&bed.loop)
 assert.equal(report.buffer.duration,.8)
 assert.ok(Math.abs(report.target.gain.value-.54*wunderGain(18)*.62)<1e-6)
 assert.deepEqual(report.target.target.target.xyz,[16,5.75-cam.position.y,1])
 tick([storm])
 assert.equal(fired.at(-1),report)
 tick([])
 assert.ok(bed.stopAt&&report.stopAt)
 s.scene('pause')
 assert.ok(fired.filter(x=>x.loop).every(x=>x.stopAt))
 assert.equal(wunderGain(60),0)
 for(let d=1;d<=60;d++)assert.ok(wunderGain(d)<=wunderGain(d-1))
})

test('both shop doors use decoded mono movement and contact samples with interruptible rails',async t=>{
 const old={AudioContext:globalThis.AudioContext,fetch:globalThis.fetch,setInterval:globalThis.setInterval}
 t.after(()=>Object.assign(globalThis,old))
 const fired=[],loaded=[]
 globalThis.setInterval=()=>0
 globalThis.fetch=async url=>({ok:url.pathname.includes('/tor-hall'),arrayBuffer:()=>url})
 globalThis.AudioContext=class{
  state='running';currentTime=10
  resume(){}
  createGain=node;createDelay=node;createBiquadFilter=node;createStereoPanner=node;createDynamicsCompressor=node
  createBuffer(n,len,r){return clip(len,r,n)}
  createOscillator(){return this.createBufferSource()}
  createBufferSource(){return {...node(),start(){fired.push(this)},stop(at){this.stopAt=at}}}
  async decodeAudioData(url){
   const bytes=readFileSync(url)
   const name=url.pathname.split('/').at(-1)
   loaded.push(name)
   return {name,bytes}
  }
 }
 const s=soundscape()
 s.unlock()
 await new Promise(resolve=>setImmediate(resolve))
 for(const key of ['hallSlide','hallReturn','hallBump','hallStop']){
  const stop=s.cue(key,.3,1,0,{x:1,y:1,z:2})
  const source=fired.at(-1),{name,bytes}=source.buffer
  assert.equal(name,'tor-'+key+'.wav')
  assert.equal(loaded.filter(k=>k===name).length,1)
  assert.equal(bytes.toString('ascii',36,40),'data')
  assert.equal(bytes.readUInt16LE(22),1)
  assert.equal(bytes.readUInt16LE(34),16)
  const rate=bytes.readUInt32LE(24),samples=new Int16Array(bytes.buffer,bytes.byteOffset+44,(bytes.length-44)/2)
  assert.ok(samples.every(v=>Math.abs(v)<30000))
  assert.ok(samples.slice(0,rate*.04).some(v=>Math.abs(v)>1000))
  assert.ok(Math.abs(samples.at(-1))<20)
  if(key==='hallSlide'||key==='hallReturn'){
   assert.ok(Math.abs(samples.length/rate-.78)<.036)
   stop()
   assert.ok(source.stopAt>10&&source.stopAt<10.11)
  }else assert.equal(stop,undefined)
 }
})

test('Player reactions stay on the effects bus, respect mute and pause, and follow the current identity',async t=>{
 const old={AudioContext:globalThis.AudioContext,fetch:globalThis.fetch,setInterval:globalThis.setInterval}
 t.after(()=>Object.assign(globalThis,old))
 const voices=[]
 let requests=0
 const strip={numberOfChannels:1,duration:(readFileSync(new URL('../dist/player-hurt.wav',import.meta.url)).length-44)/96000}
 globalThis.setInterval=()=>0
 globalThis.fetch=async url=>{
  // Leave unrelated field and music requests pending.
  if(!url.pathname?.endsWith('/player-hurt.wav'))return new Promise(()=>{})
  requests++
  return {ok:true,arrayBuffer:async()=>strip}
 }
 globalThis.AudioContext=class{
  state='running';currentTime=10
  resume(){}
  createGain=node;createDelay=node;createBiquadFilter=node;createStereoPanner=node;createDynamicsCompressor=node
  createBuffer(n,len,rate){return clip(len,rate,n)}
  createOscillator(){return this.createBufferSource()}
  createBufferSource(){
   return {...node(),start(at,offset,duration){
    if(this.buffer===strip)voices.push({source:this,at,offset,duration})
   },stop(){this.stopped=true}}
  }
  async decodeAudioData(value){return value}
 }
 const sound=soundscape()
 sound.unlock()
 sound.scene('play')
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(requests,1)
 const p={identity:{gender:1},hp:60}
 sound.hurt(p,12,'shot')
 assert.equal(voices.length,2)
 const [impact,voice]=voices
 assert.ok(impact.offset>=7.947&&voice.offset>=11.57&&voice.offset<12.845)
 assert.equal(voice.at,10.085)
 assert.equal(voice.source.target.target,impact.source.target.target)
 sound.scene('pause')
 assert.equal(voice.source.stopped,true)
 sound.hurt(p,12,'shot')
 sound.scene('play')
 sound.volume(0)
 sound.hurt(p,12,'shot')
 assert.equal(voices.length,2)
 sound.volume(.82)
 p.identity.gender=0
 sound.hurt(p,12,'shot')
 assert.equal(voices.length,4)
 assert.ok(voices[3].offset>=9.059&&voices[3].offset<10.207)
 assert.equal(requests,1)
})

test('Coffee contacts alternate only when heard, independently of the canteen',async t=>{
 const old={AudioContext:globalThis.AudioContext,fetch:globalThis.fetch,setInterval:globalThis.setInterval}
 t.after(()=>Object.assign(globalThis,old))
 const records=[],downloads=[]
 globalThis.setInterval=()=>0
 globalThis.fetch=async url=>{
  if(!/\/(coffee|canteen)\.wav$/.test(url.pathname))return new Promise(()=>{})
  const wav=readFileSync(url)
  assert.equal(wav.readUInt32LE(24),48000)
  assert.equal(wav.readUInt16LE(22),1)
  assert.equal(wav.readUInt16LE(34),16)
  const offset=wav.indexOf('data',36)+8
  const data=Float32Array.from({length:(wav.length-offset)/2},(_,i)=>wav.readInt16LE(offset+2*i)/32768)
  downloads.push(url.pathname)
  return {ok:true,arrayBuffer:async()=>({sampleRate:48000,getChannelData:()=>data})}
 }
 globalThis.AudioContext=class{
  state='running';currentTime=10
  resume(){}
  createGain=node;createDelay=node;createBiquadFilter=node;createStereoPanner=node;createDynamicsCompressor=node
  createBuffer(n,len,rate){return clip(len,rate,n)}
  createOscillator(){return this.createBufferSource()}
  createBufferSource(){return {...node(),start(){records.push(this.buffer)},stop(){}}}
  async decodeAudioData(data){return data}
 }
 const sound=soundscape()
 sound.unlock();sound.scene('play')
 const play=(id='coffee',phase=1,previous=0)=>{
  records.length=0
  sound.consume(id,phase,previous)
  return records.slice()
 }
 assert.equal(play().length,6) // Cold start, still decoding.
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(downloads.length,2)
 const partial=play('coffee',.32)
 assert.equal(partial.length,2)
 assert.equal(play('coffee',.32,.32).length,0)
 const first=play(),water=play('water'),second=play()
 assert.equal(first.length,6)
 assert.equal(new Set([...first,...second,...water]).size,12+water.length)
 for(let i=0;i<2;i++)assert.equal(partial[i],second[i])
 for(let i=0;i<6;i++){
  assert.notDeepEqual(first[i].getChannelData(0),second[i].getChannelData(0))
  for(const take of [first[i],second[i]]){
   const data=take.getChannelData(0)
   assert.equal(data[0],0);assert.equal(data.at(-1),0)
   let peak=0
   for(let j=1;j<data.length;j++)if(Math.abs(data[j])>Math.abs(data[peak]))peak=j
   assert.ok(Math.abs(data[peak])>.6&&Math.abs(data[peak])<.94)
   if(i===1)assert.ok(Math.abs(peak/take.sampleRate-.18)<.012)
  }
 }
 const third=play()
 first.forEach((b,i)=>assert.equal(b,third[i]))
})

test('positional woodland phrases fade on alarm, mute and pause, and never queue while hidden',async t=>{
 const old={AudioContext:globalThis.AudioContext,fetch:globalThis.fetch,setInterval:globalThis.setInterval}
 const original=Object.getOwnPropertyDescriptor(globalThis,'document')
 t.after(()=>{
  Object.assign(globalThis,old)
  if(original)Object.defineProperty(globalThis,'document',original)
  else delete globalThis.document
 })
 const recording={...clip(38050,1000),duration:38.05},starts=[]
 let requests=0
 globalThis.document={hidden:false}
 globalThis.setInterval=()=>0
 globalThis.fetch=async url=>{
  if(!url.pathname?.endsWith('/field/chatter.mp3'))return new Promise(()=>{})
  requests++
  return {ok:true,arrayBuffer:async()=>recording}
 }
 globalThis.AudioContext=class{
  state='running';currentTime=5
  resume(){}
  createGain=node;createDelay=node;createBiquadFilter=node;createStereoPanner=node;createDynamicsCompressor=node
  createBuffer(n,len,rate){return clip(len,rate,n)}
  createOscillator(){return this.createBufferSource()}
  createBufferSource(){
   return {...node(),start(at,offset,duration){
    if(this.buffer===recording)starts.push({source:this,offset,duration})
   },stop(t){this.stopAt=t}}
  }
  async decodeAudioData(value){return value}
 }
 const sound=soundscape()
 sound.unlock()
 assert.equal(requests,0)
 sound.scene('play')
 await import('../dist/field-bank.js')
 await new Promise(resolve=>setImmediate(resolve))
 sound.listen({x:-320,z:384,climate:{}},{position:{x:-320,y:1.67,z:384},rotation:{x:0,y:0,z:0}})
 const play=()=>sound.chatter({x:-296,y:8,z:384},.17)
 play()
 assert.equal(starts.length,1)
 const first=starts[0].source
 assert.equal(first.loop,false)
 assert.ok(first.target.target.target.pan.value>.9)
 sound.cue('crow',.52)
 assert.ok(first.stopAt>5&&first.stopAt<5.4)
 play()
 first.onended()
 sound.volume(0)
 assert.ok(starts[1].source.stopAt>5)
 play();sound.volume(.6);play()
 sound.scene('pause')
 assert.ok(starts[2].source.stopAt>5)
 play();sound.scene('play')
 globalThis.document.hidden=true;play()
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(starts.length,3)
 assert.equal(requests,1)
})

test('wind retains its position across a doorway and the canopy fades independently',async t=>{
 const {loadField}=await import('../dist/field-bank.js')
 const old=globalThis.fetch,started=[]
 t.after(()=>{globalThis.fetch=old})
 globalThis.fetch=async url=>({ok:true,arrayBuffer:async()=>url.pathname.split('/').at(-1)})
 const ctx={currentTime:1,createGain:node,createBiquadFilter:node,
  createBuffer:(n,len,r)=>clip(len,r,n),
  async decodeAudioData(name){
   return name==='steps.wav'?clip(30000,1000):{...clip(5000,1000,2),name}
  },
  createBufferSource(){
   return {...node(),start(){started.push(this)},stop(at){this.end=at}}
  }}
 const out=node(),field=await loadField(ctx,new Map(),out)
 field.set({wind:.6,forest:.7},false,false)
 const wind=started.find(n=>n.buffer.name==='wind.mp3')
 const trees=started.find(n=>n.buffer.name==='forest.mp3')
 const filter=wind.target.target,level=wind.target.gain.value
 assert.equal(filter.type,'lowpass')
 assert.equal(filter.target,out)
 assert.equal(trees.target.target,out)
 assert.ok(wind.loop&&trees.loop&&filter.frequency.value>8000)
 ctx.currentTime=5
 field.set({wind:.12},false,true)
 assert.ok(filter.frequency.value<800&&wind.target.gain.value<level)
 assert.ok(trees.end>5&&!wind.end)
 field.set({wind:.12},false,false)
 assert.ok(filter.frequency.value>8000)
 assert.equal(started.length,2)
 field.set({},false)
 assert.ok(wind.end>5)
})

for(const spatial of [true,false])test('isometric '+(spatial?'3D':'stereo')+' audio follows screen bearings at the physical operative, not the view boom',async t=>{
 const old={AudioContext:globalThis.AudioContext,fetch:globalThis.fetch}
 t.after(()=>Object.assign(globalThis,old))
 let clock
 const started=[],traces=[]
 class Context{
  state='running';currentTime=10
  constructor(){clock=this}
  resume(){}
  createGain=node;createDelay=node;createBiquadFilter=node;createStereoPanner=node;createDynamicsCompressor=node
  createBuffer(n,len,rate){return clip(len,rate,n)}
  async decodeAudioData(name){
   if(name==='steps.wav')return clip(30000,1000)
   return clip(12000,1000)
  }
  createBufferSource(){return {...node(),start(){started.push(this)},stop(){}}}
 }
 if(spatial)Context.prototype.createPanner=()=>({...node(),positionX:node().pan,positionY:node().pan,positionZ:node().pan})
 globalThis.AudioContext=Context
 globalThis.fetch=async url=>({ok:true,arrayBuffer:async()=>new URL(url).pathname.split('/').at(-1)})
 const s=soundscape(undefined,undefined,true)
 s.unlock()
 await s.primeCrow()
 await s.primeDeer()
 s.scene('play')
 const p={x:1000,z:1000,climate:{}}
 const eye={position:{x:1000.42,y:4.5,z:1000.18},rotation:{x:-.3,y:Math.PI,z:.12}}
 const overhead={isOrthographicCamera:true,userData:{fieldOverhead:true},position:{x:1060,y:77,z:1080},rotation:{x:-.85,y:0,z:0}}
 let clear=true
 const phys={clear(a,b){traces.push([a.x,a.y,a.z]);return clear}}
 const listen=(camera)=>s.listen(p,eye,false,0,phys,{},()=> 'grass',camera)
 const position=source=>source.target.target.target
 const x=source=>spatial?position(source).positionX.value:position(source).pan.value
 const z=source=>position(source).positionZ?.value
 const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b)
 listen(overhead)
 // A step at screen-right is still right when the actor looks left; its
 // acoustic position and cover trace use the operative, not the high camera.
 const npc={x:1006,z:1000,stride:2,base:3}
 s.npcStep(npc,1)
 assert.equal(started.length,1)
 const step=started[0],volume=step.target.gain.value
 close(x(step),spatial?6:1)
 if(spatial){
  close(position(step).positionY.value,3.085-4.5)
  assert.equal(position(step).distanceModel,'inverse')
  assert.equal(position(step).refDistance,6)
 }
 assert.deepEqual(traces.at(-1),[1000,4.5,1000])
 // Axes and gain are stable through camera panning, scenic pitch and
 // player aim/turn changes. The source is neither respawned nor re-timed.
 overhead.position={x:970,y:32,z:950}
 overhead.rotation.x=-.17
 eye.rotation={x:1.2,y:-Math.PI*.5,z:-.2}
 clock.currentTime+=.2;listen(overhead)
 close(x(step),spatial?6:1)
 close(step.target.gain.value,volume)
 assert.equal(started.length,1)
 // Q/E camera rotation takes the world-fixed source across the screen.
 overhead.rotation.y=Math.PI*.5
 clock.currentTime+=.2;listen(overhead)
 close(x(step),0)
 if(spatial)close(z(step),6)
 overhead.rotation.y=Math.PI
 clock.currentTime+=.2;listen(overhead)
 close(x(step),spatial?-6:-1)
 // A moved player's new contact can be heard before the next render;
 // the physical 14-m NPC range does not change with scene zoom.
 p.x=1001
 clock.currentTime+=.2
 s.npcStep({...npc,x:1016},1)
 assert.equal(started.length,1)
 s.npcStep({...npc,x:1014},1)
 assert.equal(started.length,2)
 close(x(started.at(-1)),spatial?-13:-1)
 // Existing creature bank and woodland perch use exactly the same axes.
 s.deer('call',{x:1041,z:1001,base:3,height:1.1})
 const call=started.at(-1)
 assert.equal(started.length,3)
 assert.ok(x(call)<-.99)
 s.deer('call',{x:1101,z:1001,base:3})
 assert.equal(started.length,3)
 s.crow({x:1001,z:1024,y:9},.17)
 const crow=started.at(-1)
 assert.equal(started.length,4)
 close(x(crow),0)
 if(spatial)close(z(crow),-24)
 // Visual cutaways and boom do not remove sound occlusion. The old
 // distance filter and gain loss still apply for blocked physical cover.
 clear=false;clock.currentTime+=.2;listen(overhead)
 close(step.target.gain.value,volume*.43)
 assert.equal(step.target.target.frequency.value,1370)
 // First person restores real eye orientation, including lean and pitch,
 // even on the same audio clock tick when the view toggle occurs.
 clear=true;eye.rotation={x:0,y:0,z:0};listen(null)
 const expected=6-.42
 if(spatial){
  close(x(step),expected)
  close(z(step),-.18)
 }else close(x(step),expected/Math.hypot(expected,.18))
 assert.equal(started.length,4)
 s.scene('pause')
 clock.currentTime+=.2;s.npcStep({...npc,x:1003},1)
 assert.equal(started.length,4)
})

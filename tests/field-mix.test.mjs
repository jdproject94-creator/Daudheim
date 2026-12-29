import test from 'node:test'
import assert from 'node:assert/strict'
import {loopBounds} from '../dist/field-bank.js'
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
 const old={AudioContext:globalThis.AudioContext,fetch:globalThis.fetch}
 t.after(()=>{Object.assign(globalThis,old)})
 class Context{
  state='running';currentTime=10
  resume(){}
  createGain=node;createDelay=node;createBiquadFilter=node;createStereoPanner=node;createDynamicsCompressor=node
  createBuffer(n,len,rate){return clip(len,rate,n)}
  async decodeAudioData(name){
   if(name!=='steps.wav')return {...clip(5000,1000,2),name}
   const strip=clip(30000,1000)
   for(let i=0;i<50;i++)strip.getChannelData(0)[600*i]=i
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
 await s.primeCrow()
 assert.deepEqual(downloads,['steps.wav'])
 await Promise.all([s.primeField(),s.primeField()])
 assert.equal(downloads.length,8)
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
 assert.ok(fired.length===1&&fired[0].slot>=45)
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
 const npc={x:1,z:2,stride:1.7}
 s.npcStep(npc,1.7)
 s.npcStep({...npc,z:25},1)
 assert.equal(fired.length,0)
 s.npcStep(npc,1)
 assert.ok(fired.length===1&&fired[0].slot>=10&&fired[0].slot<15)
 s.scene('pause')
 s.step(false,0,false,false,'stone')
 assert.equal(fired.length,1)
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
 assert.equal(warmed-title,combatClips.length+34) // Two Tor samples arrive during the first yield.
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

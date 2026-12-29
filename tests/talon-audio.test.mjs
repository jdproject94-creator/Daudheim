import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {loadTalon,takes} from '../dist/talon-audio.js'
import {playTalonReload,talonCues,talonDuration} from '../dist/talon-cycle.js'

const wav=await readFile(new URL('../dist/talon.wav',import.meta.url))
const sampleRate=wav.readUInt32LE(24),length=wav.readUInt32LE(40)/2

test('SP-Talon PCM bank has separated, trimmed cuts and headroom',()=>{
 assert.equal(wav.toString('ascii',8,12),'WAVE')
 assert.equal(wav.readUInt16LE(20),1)
 assert.equal(wav.readUInt16LE(22),1)
 assert.equal(sampleRate,48000)
 assert.equal(wav.readUInt16LE(34),16)
 assert.equal(wav.length,44+length*2)
 let end=0
 const slices=Object.values(takes).flat().sort(([a],[b])=>a-b)
 for(const [at,ms] of slices){
  const start=at*48
  assert.ok(start>=end)
  end=start+ms*48
  assert.ok(end<=length)
  const sample=i=>Math.abs(wav.readInt16LE(44+2*i))
  assert.equal(sample(start),0)
  assert.equal(sample(end-1),0)
  let peak=0,attack=0
  for(let i=start;i<end;i++){
   peak=Math.max(peak,sample(i))
   if(i-start<480)attack=Math.max(attack,sample(i))
  }
  assert.ok(peak>25000&&peak<30720)
  assert.ok(attack>200,'onset within ten milliseconds')
 }
})

async function fixture(){
 const calls=[],ctx={currentTime:0},bank=new Map(),decoded={length,sampleRate}
 ctx.decodeAudioData=async data=>{
  assert.deepEqual(Buffer.from(data),wav)
  return decoded
 }
 function play(key,volume,pitch,pan,ui,interval,point,sky,loop,delay,take){
  assert.equal(key,'talon')
  const [id]=Object.entries(takes).find(([,cuts])=>
   cuts.some(([a,b])=>a/1000===take.at&&b/1000===take.duration))
  const log={id,volume,pitch,pan,point,delay,take,fades:0}
  calls.push(log)
  return ()=>log.fades++
 }
 const fetch=globalThis.fetch
 try{
  globalThis.fetch=async url=>{
   assert.ok(url.pathname.endsWith('/talon.wav'))
   return new Response(wav)
  }
  const player=await loadTalon(ctx,bank,play)
  assert.equal(bank.get('talon'),decoded)
  assert.equal(bank.size,1)
  return {...player,ctx,calls}
 }finally{globalThis.fetch=fetch}
}

test('first-round pop, indoor tails, delayed casing materials and burst variation',async()=>{
 const {ctx,calls,cue}=await fixture()
 for(const [time,surface,report,shell] of [
  [0,'stone','fieldFirst','stone'],[.1,'mud','field','mud'],[.2,'grass','field','mud'],
  [.3,'wood','room','wood'],[2.5,'metal','roomFirst','stone'],[2.6,'powder','field','mud']
 ]){
  ctx.currentTime=time
  assert.ok(cue('shot',{surface,indoor:report.startsWith('room')}))
  const [a,b]=calls.slice(-2)
  assert.equal(a.id,report)
  assert.equal(a.delay,0)
  assert.equal(b.id,shell)
  assert.ok(b.delay>.25&&b.delay<.4)
  assert.ok(b.pan>0&&b.volume<a.volume*.12)
 }
 assert.ok(calls[0].volume>calls[2].volume)
 assert.notEqual(calls[2].take.at,calls[4].take.at)
 assert.ok(calls.at(-1).volume<calls[3].volume)
})

test('launch positions may change independently of the shooter clock',async()=>{
 const {ctx,cue,calls}=await fixture(),actor={},other={}
 for(const who of [actor,other,actor]){
  const point={x:0,y:1,z:1}
  cue('shot',{point,actor:who})
  assert.equal(calls.at(-1).point,point)
  ctx.currentTime+=.1
 }
 cue('shot')
 assert.deepEqual(calls.map(c=>c.id),['fieldFirst','fieldFirst','field','fieldFirst','mud'])
})

test('handling uses immediate contacts, and stopping cancels active and scheduled voices',async()=>{
 const {cue,stop,calls}=await fixture()
 for(const id of ['equip','pull','lock','release','out','in','seat','slap','bolt','settle']){
  assert.ok(cue(id,{rate:1.2}))
  const c=calls.at(-1)
  assert.equal(c.id,id)
  assert.equal(c.delay,0)
  assert.ok(Math.abs(c.pitch-1.2)<.02)
 }
 assert.equal(cue('missing'),false)
 calls[0].take.ended()
 cue('shot')
 stop()
 stop()
 assert.equal(calls[0].fades,0)
 assert.ok(calls.slice(1).every(c=>c.fades===1))
 cue('shot')
 assert.equal(calls.at(-2).id,'fieldFirst')
})

test('reload foley varies without approaching gunfire levels',async()=>{
 const {cue,calls}=await fixture()
 cue('shot')
 const report=calls[0].volume
 for(const [,id] of talonCues){
  const cuts=takes[id].map(([at,ms])=>wav.subarray(44+96*at,44+96*(at+ms)))
  assert.ok(cuts.length>=3)
  for(const [i,x] of cuts.entries())for(const y of cuts.slice(i+1))assert.ok(!x.equals(y))
  for(let i=0;i<8;i++){
   cue(id)
   const c=calls.at(-1)
   assert.ok(c.volume>0&&c.volume<report*.4)
   if(i)assert.notEqual(c.take.at,calls.at(-2).take.at)
  }
 }
})

test('fast reloads retain natural pitch and separate contacts crossed on one frame',async()=>{
 const {cue,calls}=await fixture()
 for(const speed of [1,1.25]){
  const duration=talonDuration/speed
  for(let frame=1;frame<=28;frame++){
   playTalonReload((frame-1)/28,frame/28,duration,(id,rate,delay)=>cue(id,{rate,delay}))
  }
  assert.deepEqual(calls.map(c=>c.id),talonCues.map(([,name])=>name))
  for(const c of calls)assert.ok(Math.abs(c.pitch-1)<.011)
  for(const [id,interval] of [['out',.03],['bolt',.031]]){
   const i=calls.findIndex(c=>c.id===id)
   assert.equal(calls[i-1].delay,0)
   assert.ok(Math.abs(calls[i].delay-interval/speed)<1e-6)
  }
  calls.length=0
 }
})

test('partial Talon foley crosses only the magazine and grip cues, even at low frame rates',()=>{
 for(const frames of [7,25,110]){
  const cues=[]
  for(let i=1;i<=frames;i++)playTalonReload((i-1)/frames,i/frames,1.68,name=>cues.push(name),false)
  assert.deepEqual(cues,['release','out','in','seat','settle'])
 }
})

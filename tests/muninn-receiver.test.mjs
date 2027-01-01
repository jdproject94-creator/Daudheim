import test from 'node:test'
import assert from 'node:assert/strict'
import {calls} from '../dist/muninn-calls.js'
import {muninnReceiver} from '../dist/muninn-receiver.js?v=mock'
import {soundscape} from '../dist/sound.js'
import {rng} from '../dist/sector.js'

const flush=()=>new Promise(resolve=>setImmediate(resolve))
function rig(t,count=3){
 const samples=Array.from({length:count},(_,i)=>[2*i+.1,.63+.15*(i%7),i%2])
 if(count){
  const original=calls.splice(0,calls.length,...samples)
  t.after(()=>calls.splice(0,calls.length,...original))
 }
 const starts=[],requests=[],decodes=[],strip={}
 const param=()=>({value:0,setTargetAtTime(v,at,dt){this.value=v;this.ramp=[v,at,dt]},
  setValueAtTime(v){this.value=v},cancelScheduledValues(){}})
 function node(){
  return {connect(next){this.target=next;return next},disconnect(){this.disconnected=true},
   gain:param(),frequency:param(),Q:param(),delayTime:param(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()}
 }
 const ctx={
  destination:{},state:'running',currentTime:10,resume(){},
  createGain:node,createBiquadFilter:node,createDelay:node,
  createDynamicsCompressor(){return this.limiter=node()},
  decodeAudioData(){return new Promise(resolve=>decodes.push(()=>resolve(strip)))},
  createBufferSource(){
   return {...node(),playbackRate:{value:1},start(at,offset,duration){Object.assign(this,{at,offset,duration});starts.push(this)},
    stop(at){this.stopAt=at}}
  }
 }
 t.mock.method(globalThis,'fetch',async url=>{
  requests.push(url)
  return {ok:true,arrayBuffer:async()=>new ArrayBuffer(1)}
 })
 return {ctx,starts,requests,decodes,strip}
}

function checkRotation(heard){
 const n=calls.length,hold=Math.min(n-1,Math.ceil(n/3))
 for(let i=0;i<heard.length;i++){
  if(i%n===0)assert.equal(new Set(heard.slice(i,i+n)).size,n,'each burst plays once per shuffle')
  assert.ok(!heard.slice(Math.max(0,i-hold),i).includes(heard[i]),'recent burst repeated at '+i)
 }
}

test('Muninn mixes single bursts, replies and occasional triples without repeating recent audio',async t=>{
 const {ctx,starts,requests,decodes,strip}=rig(t,null)
 assert.ok(calls.length>=40)
 let end=0
 for(const [offset,duration,operator] of calls){
  assert.ok(operator===0||operator===1)
  assert.ok(offset>=end&&duration>0&&duration<4)
  end=offset+duration
 }
 const output={},listen=muninnReceiver(ctx,output,rng(7383))
 listen(true);listen(false);listen(true)
 await flush()
 assert.equal(requests.length,1)
 assert.match(requests[0].href,/\/muninn-radio\.mp3\?v=mock$/)
 assert.equal(decodes.length,1)
 decodes[0]();await flush()
 assert.equal(starts.length,1)
 assert.ok(starts[0].at-ctx.currentTime<.2)
 const groups=[0,0,0],heard=[],gains=[],short=[],long=[]
 let size=0
 for(let i=0;i<calls.length*24;i++){
  const source=starts[i]
  assert.equal(source.buffer,strip)
  assert.ok(!source.loop)
  gains.push(source.target.gain.value)
  assert.equal(source.playbackRate.value,1)
  assert.equal(source.target.target,output)
  assert.ok(calls.some(([at,duration])=>source.offset===at&&source.duration===duration))
  heard.push(source.offset)
  ctx.currentTime=source.at+source.duration/source.playbackRate.value
  source.onended()
  assert.ok(source.disconnected&&source.target.disconnected)
  assert.equal(starts.length,i+2)
  const gap=starts[i+1].at-ctx.currentTime
  assert.ok(++size<=3)
  if(gap<2){
   const speaker=s=>calls.find(([offset])=>s.offset===offset)[2]
   assert.notEqual(speaker(source),speaker(starts[i+1]))
   short.push(gap)
  }
  else{long.push(gap);groups[size-1]++;size=0}
 }
 checkRotation(heard)
 const [singles,pairs,triples]=groups
 assert.ok(singles>pairs&&pairs>triples&&triples>long.length*.04&&triples<long.length*.2)
 for(const [values,low,high] of [[gains,.215,.28],[short,.32,1.25],[long,4,11]]){
  assert.ok(values.every(v=>v>=low&&v<=high))
  assert.ok(Math.max(...values)-Math.min(...values)>.85*(high-low))
  assert.ok(new Set(values.map(v=>v.toFixed(3))).size>30)
 }
 listen(false)
})

// Reverse the draw order between rounds to deliberately request the last
// heard clips first. Cancel a queued clip before each actual transmission.
for(const n of [1,2,5,36,37])test('Reopening the receiver preserves a '+n+'-burst shuffle',async t=>{
 const {ctx,starts,decodes}=rig(t,n)
 let high=false
 const heard=[],listen=muninnReceiver(ctx,{},()=>high?1-Number.EPSILON:0)
 listen(true);await flush();decodes[0]();await flush()
 for(let i=0;i<n*4;i++){
  high=!!(Math.floor(i/n)%2)
  const queued=starts.at(-1)
  listen(false)
  assert.equal(queued.stopAt,ctx.currentTime)
  listen(true)
  const source=starts.at(-1)
  queued.onended()
  assert.equal(starts.at(-1),source)
  ctx.currentTime=source.at+.2
  heard.push(source.offset)
  listen(false)
  assert.ok(source.stopAt>ctx.currentTime&&source.stopAt<ctx.currentTime+.1)
  listen(true)
  source.onended()
  assert.equal(starts.length,2*i+3)
 }
 checkRotation(heard)
 assert.equal(decodes.length,1)
 listen(false)
})

test('Leaving during a reply gap cancels the rest of the group',async t=>{
 const {ctx,starts,decodes}=rig(t)
 let draw=.99
 const listen=muninnReceiver(ctx,{},()=>draw)
 listen(true);await flush();decodes[0]();await flush()
 const first=starts[0]
 ctx.currentTime=first.at+first.duration/first.playbackRate.value
 first.onended()
 const queued=starts.at(-1)
 assert.ok(queued.at-ctx.currentTime<1.25)
 listen(false)
 assert.equal(queued.stopAt,ctx.currentTime)
 draw=0
 listen(true)
 queued.onended()
 assert.equal(starts.length,3)
 const single=starts[2]
 ctx.currentTime=single.at+single.duration/single.playbackRate.value
 single.onended()
 assert.ok(starts[3].at-ctx.currentTime>=4)
 listen(false)
})

test('A failed request retries on re-entry and decoding after exit cannot start a transmission',async t=>{
 const {ctx,starts,requests,decodes}=rig(t)
 const listen=muninnReceiver(ctx,{})
 globalThis.fetch.mock.mockImplementationOnce(async()=>({ok:false}))
 listen(true);await flush()
 assert.equal(decodes.length,0)
 listen(false);listen(true);await flush()
 listen(false)
 decodes[0]();await flush()
 assert.equal(starts.length,0)
 listen(true);listen(true)
 assert.equal(starts.length,1)
 assert.equal(requests.length,1)
 assert.equal(decodes.length,1)
})

test('The radio tab alone plays through the limiter and master, respecting visibility, mute and mode changes',async t=>{
 const {ctx,starts,requests,decodes}=rig(t)
 const old={document:globalThis.document,AudioContext:globalThis.AudioContext}
 t.after(()=>Object.assign(globalThis,old))
 const doc=globalThis.document={hidden:false,addEventListener(name,fn){this[name]=fn}}
 globalThis.AudioContext=class{constructor(){return ctx}}
 // The archive uses the same mixer with the unrelated field banks disabled.
 const mix=soundscape(undefined,undefined,true)
 mix.unlock();mix.scene('pause')
 mix.volume(0);mix.scene('radio')
 assert.equal(requests.length,0)
 mix.volume(.65);await flush()
 decodes[0]();await flush()
 mix.music(.2);mix.volume(.4);mix.scene('radio')
 assert.equal(starts.length,1)
 const first=starts[0],bus=ctx.limiter.target
 assert.equal(first.target.target,ctx.limiter)
 assert.equal(bus.target,ctx.destination)
 assert.equal(bus.gain.value,.4)
 ctx.currentTime+=1
 doc.hidden=true;doc.visibilitychange()
 assert.equal(first.target.gain.ramp[0],0)
 assert.ok(first.stopAt>ctx.currentTime&&first.stopAt<ctx.currentTime+.1)
 assert.equal(bus.gain.value,0)
 mix.volume(.6)
 assert.equal(starts.length,1)
 doc.hidden=false;doc.visibilitychange()
 first.onended()
 assert.equal(starts.length,2)
 assert.notEqual(starts[1].offset,first.offset)
 ctx.currentTime+=1
 mix.volume(0)
 assert.ok(starts[1].stopAt>ctx.currentTime&&starts[1].stopAt<ctx.currentTime+.1)
 starts[1].onended()
 assert.equal(starts.length,2)
 mix.volume(.7)
 assert.equal(starts.length,3)
 ctx.currentTime+=1
 mix.scene('pause')
 assert.ok(starts[2].stopAt>ctx.currentTime)
 starts[2].onended()
 assert.equal(starts.length,3)
 assert.equal(decodes.length,1)
 assert.equal(requests.length,1)
})

test('Radio preserves world and weather gains and mutes only the score through danger, slider changes and exit',async t=>{
 const {ctx,decodes,starts}=rig(t)
 const old=globalThis.AudioContext
 t.after(()=>{globalThis.AudioContext=old})
 globalThis.AudioContext=class{constructor(){return ctx}}
 const gains=[]
 ctx.createGain=()=>{const g=ctx.createDelay();gains.push(g);return g}
 const mix=soundscape(undefined,undefined,true)
 mix.unlock()
 mix.scene('play')
 mix.music(.8)
 mix.weather(.4,false,.25)
 const [score,world]=gains.filter(g=>g.target===ctx.limiter)
 const weather=gains.find(g=>g.target?.target?.type==='lowpass')
 const before=[world.gain.value,weather.gain.value]
 assert.ok(before.every(v=>v>0))
 assert.equal(score.gain.value,.8*.56)
 mix.scene('radio');await flush()
 decodes[0]();await flush()
 assert.equal(starts.length,1)
 assert.equal(score.gain.value,0)
 assert.deepEqual([world.gain.value,weather.gain.value],before)
 mix.music(.35)
 mix.weather(.9,false,.5)
 assert.ok(weather.gain.value>before[1])
 const camera={position:{x:120,y:1.7,z:20},rotation:{x:0,y:0,z:0}}
 ctx.currentTime+=1
 mix.listen({x:120,z:20,alert:1,climate:{light:1}},camera)
 assert.equal(score.gain.value,0)
 assert.equal(world.gain.value,1)
 mix.scene('play')
 assert.equal(score.gain.value,.35*(.56*.61))
 assert.ok(starts[0].stopAt>ctx.currentTime)
 mix.scene('radio')
 mix.music(0)
 mix.scene('play')
 assert.equal(score.gain.value,0)
 assert.equal(world.gain.value,1)
})

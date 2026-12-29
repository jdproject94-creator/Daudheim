import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {playerHurt} from '../dist/player-hurt.js'
import {identity} from '../dist/lineage.js'
import {survive} from '../dist/orders.js'

const wav=readFileSync(new URL('../dist/player-hurt.wav',import.meta.url))
const rate=wav.readUInt32LE(24)
const pcm=new Int16Array(wav.buffer,wav.byteOffset+44,(wav.length-44)/2)
const strip={numberOfChannels:wav.readUInt16LE(22),duration:pcm.length/rate}
function setup(){
 const bank=new Map(),events=[]
 const reactions=playerHurt(bank,(key,level,rate,pan,ui,gap,point,sky,loop,delay,take)=>{
  const e={key,level,rate,delay,take}
  events.push(e)
  return ()=>{e.stopped=true}
 })
 return {bank,events,...reactions}
}
async function ready(t){
 const s=setup()
 let requests=0
 const prev=globalThis.fetch
 t.after(()=>{globalThis.fetch=prev})
 globalThis.fetch=async url=>{
  assert.ok(url.pathname.endsWith('/player-hurt.wav'))
  requests++
  return {ok:true,arrayBuffer:async()=>wav}
 }
 const ctx={decodeAudioData:data=>{assert.equal(data,wav);return strip}}
 await Promise.all([s.prime(ctx),s.prime(ctx)])
 await s.prime(ctx)
 assert.equal(requests,1)
 assert.equal(s.bank.get('playerHurt'),strip)
 return s
}
test('One mono strip, two player identities, three intensities, independent shuffle bags and clean boundaries',async t=>{
 const {hit,events}=await ready(t)
 assert.equal(rate,48000)
 const voices=new Set(),impacts=new Set()
 let time=0
 for(const gender of [0,1])for(const damage of [4,11,24]){
  const p={identity:identity({gender}),hp:50},row=[]
  for(let i=0;i<15;i++){
   hit(time,p,damage)
   time+=2
   const [impact,voice]=events.splice(0)
   assert.equal(voice.rate,1)
   assert.ok(voice.delay>0&&voice.delay<.08)
   assert.equal(voice.level,damage===4?.17:damage===11?.235:.295)
   assert.equal(voice.take.at>=4.703,gender===1)
   assert.notEqual(voice.take.at,row.at(-1))
   row.push(voice.take.at)
   if(i%3===2)assert.equal(new Set(row.slice(-3)).size,3)
   for(const [e,seen] of [[voice,voices],[impact,impacts]]){
    const {at,duration}=e.take
    const start=Math.round(at*rate),end=Math.round((at+duration)*rate)
    assert.ok(end<pcm.length)
    assert.equal(pcm[start],0)
    assert.equal(pcm[end-1],0)
    const samples=pcm.subarray(start,end)
    assert.ok(samples.some(x=>Math.abs(x)>8000))
    assert.ok(samples.every(x=>Math.abs(x)<31000))
    seen.add(at)
   }
  }
 }
 assert.equal(voices.size,18)
 assert.equal(impacts.size,6)
})
test('Incoming rounds keep impact feedback without piling up vocals or leaving a queued reaction',async t=>{
 const {hit,events,reset}=await ready(t)
 const p={hp:42,identity:identity({gender:1})}
 hit(0,p,0,'shot')
 assert.equal(events.length,0)
 for(const time of [0,.01,.24,.45,.67,.88])hit(time,p,4,'shot')
 assert.equal(events.length,6)
 const voice=events[1]
 assert.equal(voice.level,.275)
 assert.equal(voice.delay,.085)
 assert.equal(events.filter(e=>e.delay).length,1)
 reset()
 assert.ok(voice.stopped)
 hit(.89,{hp:0},3,'shot')
 assert.equal(events.at(-1).level,.325)
 assert.ok(events.at(-1).take.at>=10.207&&events.at(-1).take.at<11.57)
})
test('Exposure and hunger have no physical thump and cannot loop on each tick',async t=>{
 const {hit,events}=await ready(t)
 const p={hp:100,hunger:0,thirst:80,sleep:80,skills:{survival:0},sprint:0,attrition:0}
 for(let time=0;time<=3;time++)hit(time,p,10,'exposure')
 assert.equal(events.length,1)
 const sound={hurt:(...args)=>hit(p.hp===97?6:12,...args)}
 survive(p,5.1,{},sound);survive(p,5.1,{},sound)
 assert.equal(p.hp,94)
 assert.equal(events.length,2)
 assert.equal(events.at(-1).level,.11)
 hit(13,p,16,'shot')
 assert.equal(events.length,4)
})
test('Missing or corrupt voice audio keeps the impact only and allows another load',async t=>{
 const s=setup(),prev=globalThis.fetch
 t.after(()=>{globalThis.fetch=prev})
 globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>wav})
 await s.prime({decodeAudioData:()=>({...strip,duration:1})})
 s.hit(0,{},15,'shot')
 assert.deepEqual(s.events.map(e=>e.key),['hurt'])
 await s.prime({decodeAudioData:()=>strip})
 assert.equal(s.bank.size,1)
 assert.equal(s.events.length,1)
})
test('Each identity has six dedicated gunshot cries with clean tails and no immediate repeats',async t=>{
 const {hit,events}=await ready(t)
 const distinct=new Set()
 let now=0
 for(const gender of [0,1])for(const damage of [10,16]){
  const offsets=[]
  for(let i=0;i<9;i++){
   hit(now,{identity:{gender},hp:65},damage,'shot')
   now+=2.6
   const [,voice]=events.splice(0)
   assert.equal(voice.rate,1)
   assert.equal(voice.level,damage===16?.325:.275)
   const {at,duration}=voice.take
   assert.ok(duration>=.25&&duration<=.55,'Gunshots should be a single short cry')
   assert.ok(at>=9.059&&at+duration<=strip.duration)
   assert.equal(at>=11.57,gender===1)
   assert.notEqual(at,offsets.at(-1))
   offsets.push(at)
   if(i%3===2)assert.equal(new Set(offsets.slice(-3)).size,3)
   const samples=pcm.subarray(Math.round(at*rate),Math.round((at+duration)*rate))
   assert.equal(samples[0],0)
   assert.equal(samples.at(-1),0)
   assert.ok(samples.some(x=>Math.abs(x)>8000))
   assert.ok(samples.every(x=>Math.abs(x)<31000))
   // The final 10 ms should have faded at least 40 dB below the crest.
   const peak=Math.max(...samples.map(Math.abs))
   assert.ok(samples.subarray(-rate/100).every(x=>Math.abs(x)<peak*.01))
   distinct.add(at)
  }
 }
 assert.equal(distinct.size,12)
})
test('A shot interrupts a minor injury and protects the new cry through follow-up hits',async t=>{
 const {hit,events}=await ready(t)
 hit(0,{},4,'hit')
 hit(.23,{},13,'shot')
 hit(.51,{},24,'shot')
 hit(1.43,{},5,'hit')
 const voices=events.filter(e=>e.delay)
 assert.equal(voices.length,2)
 assert.ok(voices[0].stopped)
 assert.ok(!voices[1].stopped)
 assert.equal(voices[1].level,.275)
})

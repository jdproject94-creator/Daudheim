import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {slices,loadStK} from '../dist/stk-bank.js'
import {stkHandling} from '../dist/stk-audio.js'
import {audition} from '../dist/inspect-audio.js'
import {sampleStK} from '../dist/stk-motion.js'
import {Group} from '../dist/lib/three.module.min.js'
import {guns,stkTactical} from '../dist/arsenal.js'
import {drawRifle} from '../dist/rifle-clock.js'

test('StK partial exchange never pulls the handle and adopts the same magazine contacts',()=>{
 const hand=new Group(),base=new Group(),mag=new Group(),bolt=new Group(),trigger=new Group()
 const model={mag,bolt,left:{hand},trigger}
 let grasp=0
 hand.userData.grasp=(_,latch)=>grasp=latch
 function sample(time,empty,check=false,kick=0){
  base.position.set(0,0,0);base.quaternion.identity()
  sampleStK(base,model,check?0:time/(empty?guns.stk47.reload:stkTactical),check,time,kick,empty)
  return bolt.position.z
 }
 assert.equal(sample(2.2,true),8.45)
 for(let i=0;i<=180;i++){
  const t=stkTactical*i/180
  sample(t,true)
  const prev=mag.position.clone()
  assert.equal(sample(t,false,false,t?.24:0),0)
  assert.equal(grasp,0)
  assert.ok(mag.position.distanceTo(prev)<1e-6)
 }
 assert.equal(sample(17.6,false,true),8.45)
 assert.equal(sample(17.82,false,true),0)
 assert.equal(sample(0,false,false,1),8.45)
})
test('viewer uses the game event clock, including wrap and multi-shot frames',()=>{
 const log=[],sound={
  shot(id){log.push(id)},cue(key){if(key.startsWith('stk-'))log.push(key)},
  handling(profile,from,to,empty){
   assert.equal(profile,stkHandling)
   for(const [at,name] of empty?profile.emptyCues:profile.cues)
    if(from<at&&at<=to)log.push(name)
  }
 }
 for(const [clip,duration] of [['Reload',stkTactical],['Empty reload',guns.stk47.reload],['Inspect',19.45-drawRifle],['Burst',1.8],['Aimed burst',1.8],['Fire',1.4]]){
  log.length=0
  for(let i=0;i<9;i++)audition(sound,clip,duration,i*duration/9,(i+1)*duration/9)
  audition(sound,clip,duration,duration,.02)
  if(clip==='Fire'||clip==='Burst'||clip==='Aimed burst')assert.deepEqual(log,Array(clip==='Fire'?1:5).fill('stk47'))
  else if(clip==='Inspect')assert.deepEqual(log,['stk-reach','stk-pull','stk-snap','stk-reach'])
  else {
   assert.deepEqual(log.filter(n=>n==='snap'||n==='pull'),clip==='Reload'?[]:['pull','snap'])
   for(const n of ['release','scrape','pouch','seat','slap'])assert.equal(log.filter(s=>s===n).length,1)
  }
 }
})
test('StK bank contains distinct audible cuts with bounded peaks and silent borders',async t=>{
 const data=await readFile(new URL('../dist/stk47.wav',import.meta.url))
 assert.equal(data.toString('ascii',0,4),'RIFF')
 assert.equal(data.readUInt16LE(22),1);assert.equal(data.readUInt32LE(24),32000)
 const signal=new Int16Array(data.buffer,data.byteOffset+44,(data.length-44)/2)
 let end=0
 const cuts=new Set()
 for(const [name,[start,ms]] of Object.entries(slices)){
  assert.ok(start>=end)
  end=start+ms
  assert.ok(end*32<=signal.length)
  const cut=signal.subarray(start*32,end*32)
  let peak=0
  for(const v of cut)peak=Math.max(peak,Math.abs(v))
  assert.ok(peak>12000&&peak<32767,name)
  assert.ok(Math.abs(cut[0])<200&&Math.abs(cut.at(-1))<200,name)
  // Catch truncated decays even if the final sample happens to cross zero.
  for(const v of cut.slice(-128))assert.ok(Math.abs(v)<330,name+' tail')
  cuts.add(cut.slice(320,960).join())
 }
 assert.equal(cuts.size,17)
 for(const name of ['equip','dry','selector'])assert.ok(slices['stk-'+name])
 for(const [,key] of stkHandling.emptyCues)assert.ok(slices['stk-'+key])
 const saved=globalThis.fetch
 t.after(()=>globalThis.fetch=saved)
 globalThis.fetch=async url=>new Response(await readFile(url))
 const ctx={
  decodeAudioData:async()=>({sampleRate:32000,getChannelData:()=>signal}),
  createBuffer:(_,size)=>{const channel=new Float32Array(size);return {getChannelData:()=>channel}}
 }
 const bank=new Map([['stk-pull',null]])
 await loadStK(ctx,bank)
 assert.equal(bank.size,17)
 for(const [key,clip] of bank)assert.equal(clip.getChannelData().length,32*slices[key][1])
})

test('StK reports leave headroom through a full magazine with overlapping tails',async()=>{
 const data=await readFile(new URL('../dist/stk47.wav',import.meta.url))
 const signal=new Int16Array(data.buffer,data.byteOffset+44,(data.length-44)/2)
 const gap=Math.round(guns.stk47.delay*32000)
 for(const family of ['stk','stkfar']){
  const mix=new Float32Array(30*gap+48000)
  for(let i=0;i<30;i++){
   const [start,ms]=slices['report:'+family+(i%3)]
   const clip=signal.subarray(start*32,(start+ms)*32)
   const rate=[.962,1.036,1,.986,1.014][i%5]
   for(let j=0;j*rate<clip.length;j++)mix[i*gap+j]+=clip[Math.floor(j*rate)]/32768
  }
  const peak=mix.reduce((p,x)=>Math.max(p,Math.abs(x)),0)
  assert.ok(peak<1,family+' peak '+peak)
 }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {period,strike} from '../dist/blitz.js'
import {thunderStrike,loadBlitz} from '../dist/wunder-audio.js'
import {regions} from '../dist/sector.js'
import {survey,advance,clearance,surface} from '../dist/anomaly-fields.js'

test('Blitz leaders stay inside the moving footprint and terminate on terrain or water',()=>{
 const land=regions()
 survey(land)
 const fields=land.fields.filter(f=>f.core.kind===0)
 assert.ok(fields.length>1)
 let sloped=0
 for(const f of fields)for(let j=0;j<72;j++){
  const c=advance(f,j*period/24+7200),h=c.blitz
  const x=c.x+h.dx,z=c.z+h.dz
  assert.ok(clearance(c,x,z)<0)
  assert.equal(h.yGround,surface(x,z))
  if(Math.abs(c.y-h.yGround)>.4)sloped++
  assert.equal(c.damage,15)
  assert.equal(c.pulse,1)
 }
 assert.ok(sloped>0)
})

test('one report per leader, no duplicate echoes, no catch-up barrage after a long frame',()=>{
 const reports=[],e={},c={key:0,x:4,z:2,radius:5.8}
 function tick(t){
  c.blitz=strike(c,t,{yGround:3})
  thunderStrike(e,c,34.3,.62,(key,gain,pitch,pan,ui,interval,point,sky,loop,delay,take)=>{
   reports.push({key,gain,point,delay,take})
   return ()=>{}
  })
 }
 tick(.02)
 const original={...c.blitz}
 const first=reports[0]
 assert.ok(Math.abs(first.delay-.08)<1e-6)
 assert.equal(first.gain,.54*.62)
 c.x=55
 tick(.14)
 assert.equal(reports.length,1)
 assert.equal(c.blitz.seed,original.seed)
 assert.deepEqual(first.point,{x:4+original.dx,y:4.75,z:2+original.dz})
 for(let i=3;i*.05<period;i++)tick(i*.05)
 assert.equal(reports.length,7)
 assert.equal(new Set(reports.map(r=>r.key)).size,4)
 for(const r of reports)r.take.ended()
 assert.equal(e.tails.size,0)
 tick(period*1500+.31)
 assert.equal(reports.length,7)
 tick(period*1500+.40)
 assert.equal(reports.length,8)
 assert.deepEqual(strike(c,.02,{yGround:3}),original)
})

test('thunder bank splits into a loop and four distinct cleanly gated mono clips',async t=>{
 const wav=readFileSync(new URL('../dist/blitz.wav',import.meta.url))
 assert.equal(wav.readUInt16LE(22),1)
 assert.equal(wav.readUInt16LE(34),16)
 const rate=wav.readUInt32LE(24)
 assert.equal(rate,32000)
 const pcm=Float32Array.from(new Int16Array(wav.buffer,wav.byteOffset+44,(wav.length-44)/2),v=>v/32768)
 const bank=new Map(),old=globalThis.fetch
 t.after(()=>{globalThis.fetch=old})
 globalThis.fetch=async url=>({ok:url.pathname.endsWith('/blitz.wav'),arrayBuffer:()=>wav})
 const ctx={
  decodeAudioData:()=>({numberOfChannels:1,length:pcm.length,sampleRate:rate,getChannelData:()=>pcm}),
  createBuffer(n,length){const data=new Float32Array(length);return {getChannelData:()=>data}}
 }
 await loadBlitz(ctx,bank)
 const bed=bank.get('drone:blitz').getChannelData()
 assert.equal(bed.length,6*rate)
 assert.ok(Math.abs(bed.at(-1)-bed[0])<.03)
 // A quiet electrical field should be audible when the short reports die.
 const rms=x=>Math.sqrt(x.reduce((sum,v)=>sum+v*v,0)/x.length)
 assert.ok(rms(bed)>.05&&rms(bed)<.08)
 const unique=new Set()
 for(let i=0;i<4;i++){
  const clip=bank.get('surge:blitz'+i).getChannelData()
  assert.equal(clip.length,.8*rate)
  assert.equal(clip[0]+clip.at(-1),0)
  assert.ok(clip.every(x=>Math.abs(x)<.94)&&clip.some(x=>Math.abs(x)>.9))
  const attack=rms(clip.subarray(0,rate/10))
  assert.ok(attack>5*rms(bed))
  assert.ok(rms(clip.subarray(.5*rate))<.07*attack)
  assert.ok(rms(clip.subarray(.7*rate))<.005)
  unique.add(clip[900])
 }
 assert.equal(unique.size,4)
})

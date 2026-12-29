import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadBoar} from '../dist/boar-audio.js'
import {boarGore,boarRam} from '../dist/boar-combat.js'
import {takes} from '../dist/boar-takes.js'

const wav=readFileSync(new URL('../dist/boar.wav',import.meta.url))
const sr=wav.readUInt32LE(24)
const strip={numberOfChannels:wav.readUInt16LE(22),sampleRate:sr,length:wav.readUInt32LE(40)/2}

test('mono boar clips have clean edges, headroom and accents on the attack clock',()=>{
 assert.equal(wav.toString('ascii',8,12),'WAVE')
 assert.equal(wav.readUInt16LE(34),16)
 assert.equal(strip.numberOfChannels,1)
 assert.equal(sr,48000)
 assert.equal(wav.length,44+strip.length*2)
 const pcm=new Int16Array(wav.buffer,wav.byteOffset+44,strip.length)
 let last=0
 for(const [id,rows] of Object.entries(takes)){
  assert.ok(rows.length>=2)
  for(const [at,duration] of rows){
   const a=Math.round(at*sr),end=a+Math.round(duration*sr)
   assert.ok(a>=last&&end<=pcm.length)
   assert.equal(pcm[a],0)
   assert.equal(pcm[end-1],0)
   last=end
   let peak=0,best=0,time=0,power=0
   const window=sr*.02
   for(let i=a;i<end;i++){
    peak=Math.max(peak,Math.abs(pcm[i]))
    power+=pcm[i]**2
    if(i>=a+window)power-=pcm[i-window]**2
    if(power>best){time=(i-a-window/2)/sr;best=power}
   }
   assert.ok(peak>6000&&peak<30000,id+' peak '+peak)
   if(id==='charge')assert.ok(Math.abs(time-boarRam.duration*boarRam.launch)<.05)
   if(id==='gore')assert.ok(Math.abs(time-boarGore.duration*boarGore.contact)<.05)
  }
 }
})

test('boar and viewer use the same strip and separate hoof contacts from moving calls',async t=>{
 const bank=new Map(),played=[],ctx={currentTime:10,decodeAudioData:async bytes=>{assert.equal(bytes,wav);return strip}}
 t.mock.method(globalThis,'fetch',async url=>({ok:true,arrayBuffer:()=>{assert.ok(url.pathname.endsWith('/boar.wav'));return wav}}))
 const sampler=await loadBoar(ctx,bank,(key,volume,rate,pan,ui,interval,point,sky,loop,delay,v)=>{
  assert.equal(bank.get(key),strip)
  const sound={v,point,volume,rate}
  played.push(sound)
  return ()=>sound.faded=true
 })
 for(const [id,rows] of Object.entries(takes))for(const [at,duration] of rows){
  sampler.cue(id,null,null)
  const {v,point,rate}=played.at(-1)
  assert.equal(point,null)
  assert.deepEqual([v.at,v.duration],[at,duration])
  if(id==='charge'||id==='gore')assert.equal(rate,1)
  v.ended()
 }
 played.length=0
 const camera={position:{x:0,z:0}},a={x:0,z:3,base:2},b={x:0,z:35}
 const emit=(id,actor=a)=>sampler.cue(id,actor,camera)
 emit('grunt',b);emit('step',b);emit('warn',{x:0,z:45})
 assert.equal(played.length,0)
 emit('grunt');emit('warn');emit('charge');emit('charge',b);emit('step');emit('impact')
 assert.equal(played.length,6)
 assert.ok(played[0].faded&&played[1].faded)
 assert.ok(!played[2].faded&&played[2].volume>played[3].volume)
 assert.equal(played[2].point,a)
 a.z=2
 assert.equal(played[4].point.z,3)
 emit('hurt');emit('hurt');emit('death');emit('warn');emit('hurt')
 assert.deepEqual(played.slice(6).map(s=>s.v.id),['hurt','death'])
 assert.ok(played[2].faded&&played[6].faded)
 sampler.stop(a)
 assert.ok(played.every(s=>s.v.actor===a?s.faded:!s.faded))
 sampler.stop()
 assert.ok(played.every(s=>s.faded))
})

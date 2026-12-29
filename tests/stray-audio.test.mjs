import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {soundscape} from '../dist/sound.js'
import {biteCues,strayPresence,pawCues} from '../dist/stray-audio.js'
import {biteRate,biteHit} from '../dist/stray-motion.js'
import {takes} from '../dist/stray-takes.js'

test('attack sounds follow the combat clock across frame skips without mutating actors',()=>{
 const m=Object.freeze({hp:1,attack:.22,walk:1,cry:0,chase:true})
 for(const fps of [10,30,60,144]){
  const events=[],sound={stray(id,actor){assert.equal(actor,m);events.push([id,t])}}
  let t=.001
  biteCues(sound,-1,t,m)
  const step=biteRate/fps
  while(t<1){
   const from=t
   t+=step
   biteCues(sound,from,t,m)
  }
  assert.deepEqual(events.map(e=>e[0]),['windup','snap','land'])
  for(const [i,onset] of [[1,biteHit-.043*biteRate],[2,.695-.014*biteRate]]){
   assert.ok(events[i][1]>=onset&&events[i][1]<onset+step)
  }
 }
})

test('close breaths, pain and death follow observed movement and injury',()=>{
 const events=[],sound={stray(id){events.push(id)}}
 const m={hp:10,walk:0,hit:0,death:0,cry:0}
 strayPresence(sound,m,14)
 strayPresence(sound,{...m,chase:true},5)
 strayPresence(sound,{...m,attack:.4},5)
 strayPresence(sound,m,5)
 strayPresence(sound,{...m,walk:1},6)
 strayPresence(sound,{...m,hit:1},6)
 strayPresence(sound,{...m,hit:.95},6)
 strayPresence(sound,{...m,hit:1,hp:0},6)
 strayPresence(sound,{...m,hp:0,death:.01},6)
 assert.deepEqual(events,['growl','pant','hurt','death'])
})

function node(){
 const param=()=>({value:0,setTargetAtTime(v){this.value=v}})
 return {connect(n){this.target=n;return n},disconnect(){},gain:param(),frequency:param(),Q:param(),delayTime:param(),
  playbackRate:param(),pan:param(),threshold:param(),knee:param(),attack:param(),ratio:param(),release:param()}
}
test('audition and play share a lazy mono strip, pan dog calls, and release voices on pause or pool return',async t=>{
 const fired=[],downloads=[]
 const old={AudioContext:globalThis.AudioContext,fetch:globalThis.fetch}
 t.after(()=>Object.assign(globalThis,old))
 let ctx
 globalThis.AudioContext=class{
  constructor(){ctx=this}
  state='running';currentTime=10
  resume(){}
  createGain=node;createDelay=node;createBiquadFilter=node;createStereoPanner=node;createDynamicsCompressor=node
  createBuffer(n,len,rate){const data=new Float32Array(len);return {getChannelData:()=>data,sampleRate:rate,length:len,numberOfChannels:n}}
  async decodeAudioData(bytes){
   if(!bytes)return this.createBuffer(1,30000,1000)
   assert.equal(bytes.toString('ascii',8,12),'WAVE')
   return this.createBuffer(bytes.readUInt16LE(22),bytes.readUInt32LE(40)/2,bytes.readUInt32LE(24))
  }
  createBufferSource(){
   return {...node(),start(_,at,duration){this.clip=[at,duration];fired.push(this)},stop(at){this.stopAt=at}}
  }
 }
 globalThis.fetch=async url=>{
  downloads.push(url.pathname)
  return {ok:true,arrayBuffer:()=>url.pathname.endsWith('/stray.wav')?readFileSync(url):null}
 }
 const s=soundscape(undefined,undefined,true)
 s.scene('audition')
 s.unlock()
 assert.equal(downloads.length,0)
 await Promise.all([s.primeStray(),s.primeStray()])
 assert.equal(downloads.length,1)
 for(const id of Object.keys(takes)){
  if(id==="paw"){
   // Finish the vocal audition before starting the separate paw bank.
   s.stopStray()
   for(const v of fired){assert.ok(v.stopAt>ctx.currentTime&&v.stopAt<ctx.currentTime+.06);v.onended()}
   fired.length=0
  }
  for(const clip of takes[id]){
   s.stray(id)
   assert.deepEqual(fired.at(-1).clip,clip)
  }
 }
 assert.equal(new Set(fired.map(s=>s.buffer)).size,1)
 s.stopStray()
 for(const source of fired){
  assert.ok(source.stopAt>ctx.currentTime&&source.stopAt<ctx.currentTime+.06)
  source.onended()
 }
 fired.length=0
 const camera={position:{x:0,y:1.6,z:0},rotation:{x:0,y:0,z:0}}
 s.listen({climate:{}},camera,false,0,null,{},()=> 'dirt')
 await s.primeField()
 s.scene('play')
 const a={type:'dog',x:-4,z:2},b={type:'dog',x:4,z:3}
 s.stray('pant',a)
 s.stray('growl',b)
 s.stray('windup',{x:35,z:0})
 assert.equal(fired.length,1)
 assert.ok(fired[0].target.target.target.pan.value<0)
 s.cue('dog',.22,1,0,b)
 assert.ok(fired[1].target.target.target.pan.value>0)
 assert.deepEqual(fired[1].clip,takes.bark[0])
 s.stray('hurt',a)
 assert.ok(fired[0].stopAt>10)
 s.stopStray(b)
 assert.ok(fired[1].stopAt>10&&!fired[2].stopAt)
 s.stray('paw',{x:19,z:0},1,'dirt')
 assert.equal(fired.length,3)
 for(const [surface,id] of [['grass','paw'],['stone','claw'],['mud','squelch']]){
  s.stray('paw',a,1,surface)
  assert.deepEqual(fired.at(-1).clip,takes[id][0])
  assert.ok(fired.at(-1).target.target.target.pan.value<0)
 }
 assert.ok(!fired[2].stopAt)
 for(let i=0;i<16;i++)s.stray('paw',b,1,'wood')
 assert.equal(fired.length,10)
 s.stray('snap',a)
 assert.deepEqual(fired.at(-1).clip,takes.snap[0])
 s.scene('pause')
 assert.ok(fired[2].stopAt>10)
 s.stray('growl',b)
 assert.equal(fired.length,11)
 assert.ok(fired.slice(3).every(v=>v.stopAt>10))
})

test('Corpse Hound contacts track wrapped strides, never stationary, biting or dead actors',()=>{
 for(const run of [false,true])for(const fps of [10,24,60,144]){
  const calls=[],sound={stray:(...args)=>calls.push(args)},m={hp:63}
  for(let frame=0;frame<fps;frame++){
   const a=frame*2.5/fps+.9
   pawCues(sound,m,a%1,a%1+2.5/fps,run)
  }
  assert.equal(calls.length,10)
  assert.ok(calls.every(([id,actor,w])=>id==='paw'&&actor===m&&w>0))
  pawCues(sound,m,.25,.25,run)
  pawCues(sound,{hp:1,attack:.4},0,1,run)
  pawCues(sound,{hp:0},0,1,run)
  assert.equal(calls.length,10)
 }
})

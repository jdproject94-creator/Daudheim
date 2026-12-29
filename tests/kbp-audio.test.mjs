import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {kbpAudio,kbpCuts,playKbpReload} from '../dist/kbp-audio.js'
import {kbpDuration,kbpTactical,kbpEvents} from '../dist/kbp-cycle.js'
import {audition} from '../dist/inspect-audio.js'
import {takes} from '../dist/talon-audio.js'

const wav=await readFile(new URL('../dist/kbp9.wav',import.meta.url))
const sampleRate=wav.readUInt32LE(24),length=wav.readUInt32LE(40)/2

test('KBP-9 bank is mono PCM with isolated, fast-onset cuts and headroom',()=>{
 assert.equal(wav.toString('ascii',8,12),'WAVE')
 assert.equal(wav.readUInt16LE(20),1)
 assert.equal(wav.readUInt16LE(22),1)
 assert.equal(sampleRate,48000)
 assert.equal(wav.readUInt16LE(34),16)
 assert.equal(wav.length,44+length*2)
 let end=0
 for(const [at,ms] of Object.values(kbpCuts).flat().sort(([a],[b])=>a-b)){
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
  assert.ok(attack>200)
 }
})

test('viewer and game follow retained reload contacts even on slow frames and boosted reloads',()=>{
 for(const empty of [true,false])for(const fps of [7,25,120])for(const speed of [1,1.25]){
  const duration=(empty?kbpDuration:kbpTactical)/speed,clip=empty?'Empty reload':'Reload'
  const calls=[],sound={kbpReload:(a,b,d,e)=>playKbpReload(a,b,d,name=>calls.push(name),e)}
  for(let i=0;i/fps<duration;i++)audition(sound,clip,duration,i/fps,Math.min(duration,(i+1)/fps),'pm')
  assert.deepEqual(calls,Object.keys(kbpEvents).slice(0,empty?7:4))
 }
 const pair=[]
 playKbpReload(1.96/kbpDuration,2.05/kbpDuration,kbpDuration,(name,delay)=>pair.push([name,Math.round(delay*1000)]))
 assert.deepEqual(pair,[['releaseSlide',0],['close',58]])
 const shots=[]
 audition({shot:id=>shots.push(id)},'Fire',1,.27,.3,'pm')
 assert.deepEqual(shots,['pm'])
})

test('bank retries a short decode, alternates spatial shots, and cancels outstanding voices',async t=>{
 const calls=[],bank=new Map()
 let stopped=0
 const audio=kbpAudio(bank,(...args)=>{calls.push(args);return ()=>stopped++})
 assert.equal(audio.shot(),false)
 audio.reload(0,.12,kbpDuration,true)
 assert.equal(calls.pop()[0],'mechanism-release')
 t.mock.method(globalThis,'fetch',async()=>new Response(wav))
 await assert.rejects(audio.prime({decodeAudioData:async()=>({length:1000,sampleRate})}),/Truncated/)
 const ctx={decodeAudioData:async()=>({length,sampleRate})}
 await Promise.all([audio.prime(ctx),audio.prime(ctx)])
 assert.equal(fetch.mock.callCount(),2)
 const point={x:2,y:3,z:4}
 for(let i=0;i<6;i++)audio.shot(null,1,1,0,point)
 audio.shot('tube')
 for(const [i,args] of calls.entries()){
  const take=args[10]
  assert.equal(args[0],'kbp9')
  assert.ok((i===6?kbpCuts.quiet:kbpCuts.shot).some(([at,ms])=>take.at===at/1000&&take.duration===ms/1000))
  if(i<6)assert.equal(args[6],point)
  if(i)assert.notEqual(take.at,calls[i-1][10].at)
 }
 const talon=await readFile(new URL('../dist/talon.wav',import.meta.url))
 function power(file,cuts,level){
  return cuts.map(([ms])=>{
   let sum=0
   for(let i=0;i<75*48;i++)sum+=(level*file.readInt16LE(44+2*(ms*48+i)))**2
   return sum
  })
 }
 const pistol=Math.min(...power(wav,kbpCuts.shot,calls[0][1]))
 assert.ok(pistol>Math.max(...power(talon,takes.field,.72)))
 assert.ok(pistol>Math.max(...power(wav,kbpCuts.quiet,calls.at(-1)[1])))
 calls[0][10].ended()
 audio.stop()
 audio.stop()
 assert.equal(stopped,calls.length-1)
})

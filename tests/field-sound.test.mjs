import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile,readdir} from 'node:fs/promises'
import {splitContacts} from '../dist/field-bank.js'
import {tracks} from '../dist/music.js'

const dist=new URL('../dist/',import.meta.url)
const surfaces=['wood','stone','metal','gravel','dirt','grass','mud','powder','water','snow','ice','cinder','wet']
const habitats=['forest','night','rain','water','inn','wind']

test('the field bank contains five distinct, prompt, cleanly faded cuts per surface and crow',async()=>{
 const wav=await readFile(new URL('field/steps.wav',dist))
 const groups=[...surfaces,'crow'],rate=24000,frames=rate*29
 assert.equal(wav.toString('ascii',0,4),'RIFF')
 assert.equal(wav.toString('ascii',8,16),'WAVEfmt ')
 assert.equal(wav.readUInt16LE(20),1,'PCM')
 assert.equal(wav.readUInt16LE(22),1,'mono')
 assert.equal(wav.readUInt32LE(24),rate)
 assert.equal(wav.readUInt16LE(34),16)
 const start=wav.indexOf('data',36)+8
 assert.ok(start>=44)
 assert.equal(wav.readUInt32LE(start-4),frames*2)
 // Feed the packed PCM to the same slicer that populates the game's bank.
 const pcm=Float32Array.from({length:frames},(_,i)=>wav.readInt16LE(start+i*2)/32768)
 const bank=new Map()
 const ctx={createBuffer(channels,n,sampleRate){
  assert.ok(n===rate*.4||n===rate*.6)
  assert.deepEqual([channels,sampleRate],[1,rate])
  const data=new Float32Array(n)
  return {getChannelData:()=>data}
 }}
 splitContacts(ctx,bank,{sampleRate:rate,getChannelData:()=>pcm})
 const cuts=[]
 let offset=0
 for(const name of groups)for(let take=0;take<5;take++){
  const label=name+' '+(take+1),length=rate*(name==='crow'?.6:.4)
  const samples=bank.get('sole:'+name+take).getChannelData(0)
  assert.deepEqual(samples,pcm.subarray(offset,offset+length),label+' slice position')
  offset+=length
  let peak=0,energy=0,attack=0,tail=0
  for(let i=0;i<length;i++){
   const v=samples[i]
   peak=Math.max(peak,Math.abs(v))
   energy+=v*v
   if(i<rate*.09)attack+=v*v
   if(i>=length-rate*.01)tail=Math.max(tail,Math.abs(v))
  }
  assert.ok(peak>.35&&peak<.98,label+' peak '+peak)
  assert.ok(Math.sqrt(attack/(rate*.09))>.01,label+' late attack')
  assert.ok(Math.abs(samples[0])<.001&&tail<.001,label+' audible cut edge')
  // Reject gain-only copies, including those accidentally filed under a
  // different material. Silence in the padding contributes no similarity.
  for(const other of cuts){
   let dot=0
   for(let i=0;i<Math.min(length,other.samples.length);i++)dot+=samples[i]*other.samples[i]
   assert.ok(Math.abs(dot)<.995*Math.sqrt(energy*other.energy),label+' duplicates '+other.label)
  }
  cuts.push({samples,energy,label})
 }
})

// Check actual encoded files and their titles, without requiring an external
// decoder. The field_mix.py export writes an ID3v2 tag before the first frame.
async function checkMP3(url,title){
 const bytes=await readFile(url)
 assert.ok(bytes.length>100000,url.pathname+' truncated')
 assert.equal(bytes.toString('ascii',0,3),'ID3')
 const start=10+bytes.subarray(6,10).reduce((n,b)=>n*128+b,0)
 assert.ok(bytes.subarray(10,start).includes(title+'\0'),url.pathname+' title')
 assert.equal(bytes.readUInt16BE(start)&0xffe6,0xffe2,url.pathname+' Layer III frame')
}

test('the archive links all score files and six habitat loops, and lists every walking surface',async t=>{
 const html=await readFile(new URL('soundcheck.html',dist),'utf8')
 const values=key=>Array.from(html.matchAll(new RegExp('data-'+key+'="([^"]+)"','g')),m=>m[1])
 assert.deepEqual(values('step'),surfaces)
 assert.deepEqual(values('loop'),habitats)
 assert.deepEqual(values('call'),['normal','alarm'])
 assert.match(html,/src="soundcheck\.js\?v=[a-f0-9]+"/)
 // Observe the URLs assigned by the actual player without requesting
 // playback or starting the Web Audio graph.
 const players=[]
 const row={classList:{toggle(){}},setAttribute(){},querySelector(){return this},querySelectorAll(){return [{},{}]}}
 const nodes=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],{children:[]}]))
 nodes.track.content={firstElementChild:{cloneNode:()=>row}}
 nodes.tracks.append=()=>{}
 const globals={
  document:{getElementById:id=>nodes[id]},window:{addEventListener(){}},
  Audio:class{constructor(){players.push(this)}addEventListener(){}}
 }
 for(const [key,value] of Object.entries(globals)){
  const original=Object.getOwnPropertyDescriptor(globalThis,key)
  t.after(()=>{if(original)Object.defineProperty(globalThis,key,original);else delete globalThis[key]})
  globalThis[key]=value
 }
 await import('../dist/soundcheck.js')
 const files=tracks.map(t=>t.id+'.mp3')
 const shipped=await readdir(new URL('music/',dist))
 assert.deepEqual(shipped.filter(file=>file.endsWith('.mp3')).sort(),[...files].sort())
 assert.deepEqual(players.map(p=>p.src.href),files.map(file=>new URL('music/'+file,dist).href))
 for(const [i,p] of players.entries())await checkMP3(p.src,tracks[i].title)
 for(const loop of habitats){
  const file=loop==='water'?'waterbed':loop
  await checkMP3(new URL('field/'+file+'.mp3',dist),file)
 }
})

test('canopy exchanges cover the mastered recording once per pass and reject short files',async()=>{
 const {loadChatter,chatterLengths}=await import('../dist/field-bank.js')
 await checkMP3(new URL('field/chatter.mp3',dist),'chatter')
 const pcm=new Float32Array(38050).fill(.25)
 const bank=new Map(),mono={numberOfChannels:1,duration:38.05,sampleRate:1000,getChannelData:()=>pcm}
 await assert.rejects(loadChatter(null,bank,async()=>({...mono,duration:6})))
 assert.equal(bank.size,0)
 await loadChatter(null,bank,async()=>mono)
 let end=0
 for(const length of chatterLengths){
  const start=end;end+=length
  assert.equal(pcm[start],.25,'call attack unchanged')
  assert.equal(pcm[end-521],.25,'body unchanged')
  assert.ok(pcm[end-260]>.11&&pcm[end-260]<.14,'gentle middle of fade')
  assert.ok(pcm[end-50]<.006,'fades before cut')
  assert.equal(pcm[end-1],0,'silent endpoint')
  for(let i=end-519;i<end;i++)assert.ok(pcm[i]<=pcm[i-1],'monotonic fade')
 }
 const next=bank.get('takes:chatter'),history=[]
 for(let cycle=0;cycle<30;cycle++){
  const pass=[]
  for(let i=0;i<9;i++){
   const take=next()
   assert.ok(!history.slice(-3).includes(take.at))
   history.push(take.at);pass.push(take)
  }
  let ms=0
  for(const [i,take] of pass.sort((a,b)=>a.at-b.at).entries()){
   assert.equal(take.at,ms/1000)
   assert.equal(take.duration,chatterLengths[i]/1000)
   ms+=chatterLengths[i]
  }
  assert.equal(ms/1000,mono.duration)
 }
})

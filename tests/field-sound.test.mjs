import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile,readdir} from 'node:fs/promises'
import {splitContacts} from '../dist/field-bank.js'
import {tracks} from '../dist/music.js'

const dist=new URL('../dist/',import.meta.url)
const surfaces=['wood','stone','metal','gravel','dirt','grass','mud','powder','water']
const habitats=['forest','night','rain','water','inn','wind']

test('the field bank contains five distinct, prompt, cleanly faded cuts per surface and crow',async()=>{
 const wav=await readFile(new URL('field/steps.wav',dist))
 const groups=[...surfaces,'crow'],rate=24000,length=rate*.6
 assert.equal(wav.toString('ascii',0,4),'RIFF')
 assert.equal(wav.toString('ascii',8,16),'WAVEfmt ')
 assert.equal(wav.readUInt16LE(20),1,'PCM')
 assert.equal(wav.readUInt16LE(22),1,'mono')
 assert.equal(wav.readUInt32LE(24),rate)
 assert.equal(wav.readUInt16LE(34),16)
 const start=wav.indexOf('data',36)+8
 assert.ok(start>=44)
 assert.equal(wav.readUInt32LE(start-4),groups.length*5*length*2)
 // Feed the packed PCM to the same slicer that populates the game's bank.
 const pcm=Float32Array.from({length:groups.length*5*length},(_,i)=>wav.readInt16LE(start+i*2)/32768)
 const bank=new Map()
 const ctx={createBuffer(channels,n,sampleRate){
  assert.deepEqual([channels,n,sampleRate],[1,length,rate])
  const data=new Float32Array(n)
  return {getChannelData:()=>data}
 }}
 splitContacts(ctx,bank,{sampleRate:rate,getChannelData:()=>pcm})
 const cuts=[]
 for(const name of groups)for(let take=0;take<5;take++){
  const label=name+' '+(take+1),offset=cuts.length*length
  const samples=bank.get('sole:'+name+take).getChannelData(0)
  assert.deepEqual(samples,pcm.subarray(offset,offset+length),label+' slice position')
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
   for(let i=0;i<length;i++)dot+=samples[i]*other.samples[i]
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

test('the archive links all six score files and six habitat loops, and lists every walking surface',async t=>{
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

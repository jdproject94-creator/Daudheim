import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {splitCanteen,cuts} from '../dist/canteen-audio.js'
import {eating} from '../dist/field-audio.js'

test('The canteen bank has two complete takes per field gesture and a separate counter pour',async()=>{
 const wav=await readFile(new URL('../dist/field/canteen.wav',import.meta.url))
 assert.equal(wav.toString('ascii',0,4),'RIFF')
 assert.equal(wav.readUInt16LE(22),1)
 assert.equal(wav.readUInt32LE(24),48000)
 assert.equal(wav.readUInt16LE(34),16)
 const start=wav.indexOf('data',36)+8,bank=new Map()
 const pcm=Float32Array.from({length:(wav.length-start)/2},(_,i)=>wav.readInt16LE(start+2*i)/32768)
 assert.equal(pcm.length,48*cuts.reduce((n,[,ms])=>n+ms,0))
 const ctx={createBuffer(c,n,sr){
  assert.equal(c,1)
  assert.equal(sr,48000)
  const samples=new Float32Array(n)
  return {getChannelData:()=>samples}
 }}
 splitCanteen(ctx,bank,{sampleRate:48000,getChannelData:()=>pcm})
 assert.equal(bank.size,cuts.length)
 for(const [name,b] of bank){
  const samples=b.getChannelData(0)
  let peak=0
  for(const v of samples)peak=Math.max(peak,Math.abs(v))
  assert.ok(peak>.6&&peak<.94,name)
  assert.equal(samples[0],0)
  assert.equal(samples.at(-1),0)
 }
 for(const timeline of [eating.water,eating.refill]){
  let last=0
  for(const [phase,key] of timeline){
   assert.ok(phase>last&&phase<1)
   last=phase
   const [a,b]=[0,1].map(take=>bank.get('canteen:'+key+take).getChannelData(0))
   assert.notDeepEqual(a,b)
  }
 }
 assert.ok(bank.has('canteen:pour0'))
})

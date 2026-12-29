import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {eating} from '../dist/field-audio.js'
import {cuts} from '../dist/meal-audio.js'
import {splitStrip} from '../dist/provision-cuts.js'

const ctx={createBuffer(channels,length,rate){
 assert.equal(channels,1)
 const data=new Float32Array(length)
 return {sampleRate:rate,getChannelData:()=>data}
}}
const ms=cuts.reduce((n,[,size])=>n+size,0)
test('All four meals have two mastered, distinct takes per contact with clean cuts',async()=>{
 const buf=await readFile(new URL('../dist/field/meals.wav',import.meta.url))
 assert.equal(buf.readUInt32LE(24),48000)
 assert.equal(buf.readUInt16LE(22),1)
 assert.equal(buf.readUInt16LE(34),16)
 const start=buf.indexOf('data',36)+8,bank=new Map()
 assert.equal(buf.length-start,ms*96)
 const pcm=Float32Array.from({length:ms*48},(_,i)=>buf.readInt16LE(start+i*2)/32768)
 splitStrip(ctx,bank,{sampleRate:48000,getChannelData:()=>pcm},cuts,'meals')
 const played=new Set()
 for(const id of ['ration','roast','stew','porridge']){
  let last=0
  for(const [t,key,level] of eating[id]){
   assert.ok(t>last&&t<1&&level>0&&level<.35)
   last=t
   const pair=[0,1].map(i=>{
    const name='meals:'+key+i
    played.add(name)
    const data=bank.get(name).getChannelData(0)
    assert.equal(data[0],0);assert.equal(data.at(-1),0)
    let peak=0
    for(const x of data)peak=Math.max(peak,Math.abs(x))
    assert.ok(peak>.62&&peak<.94)
    return data
   })
   assert.notDeepEqual(...pair)
  }
 }
 assert.equal(played.size,cuts.length)
})
test('Device-rate boundaries partition the entire master and short downloads fail before inserting a take',()=>{
 const bank=new Map(),rate=44100
 const strip=n=>({sampleRate:rate,getChannelData:()=>new Float32Array(n)})
 const frames=Math.round(rate*ms/1000)
 assert.throws(()=>splitStrip(ctx,bank,strip(frames-40),cuts,'meals'),/Short/)
 assert.equal(bank.size,0)
 splitStrip(ctx,bank,strip(frames),cuts,'meals')
 assert.equal([...bank.values()].reduce((n,b)=>n+b.getChannelData(0).length,0),frames)
})

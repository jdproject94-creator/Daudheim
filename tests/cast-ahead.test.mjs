import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {castAhead} from '../dist/cast-ahead.js'
import {m01HeadMap,m01Map,pool} from '../dist/m01-look.mjs'
import {identity} from '../dist/lineage.js'
import {Worker} from '../tools/thread-adapter.mjs'

const profile=i=>({...identity(pool.toIdentity({},{gender:i%2,face:(i>>1)%8,hair:i%9,
 beard:i*3%8,mustache:i%7,hairColor:(i*3)%7,eyes:i%5})),asleep:i%6===0,toneIndex:i%12,nightshirt:i%3===0})
const digest=tex=>createHash('sha256').update(tex.image.data).digest('hex')

test('cast maps preserve v214 pixels across sleep, tint and both atlas sizes',()=>{
 assert.equal(digest(m01HeadMap(profile(0))),'b64fbfd567cf7f013b761141116df866434933fb3927f7048ffc1731c2fda918')
 assert.equal(digest(m01HeadMap(profile(5))),'e3f0133ae2bb2a9203127fd18a7959f4de79c6a8d632fc8a538bb9283d3d1fc2')
 assert.equal(digest(m01Map(profile(11))),'f3618c804ca9fc4691a1d4042332bcc9e0043eadd5ebdea2d0cf61696c4ccf41')
})

test('a transferred portrait matches the normal path, with no wait on a miss',async t=>{
 const worker=new Worker(new URL('../dist/cast-ahead.js',import.meta.url))
 worker.thread.ref()
 t.after(()=>worker.terminate())
 const done=new Promise((ok,fail)=>{worker.thread.once('message',ok);worker.thread.once('error',fail)})
 const stats={},cache=castAhead(new Map(),stats,()=>worker),p=profile(11)
 cache.plan([{key:'crew',profile:p}])
 assert.equal(cache.take('crew'),undefined)
 await done
 const data=cache.take('crew')
 assert.deepEqual(data,m01HeadMap(p).image.data)
 assert.equal(m01HeadMap(p,data).image.data,data)
 assert.equal(cache.take('crew'),undefined)
 assert.equal(stats.faceLate,1)
 assert.equal(stats.faceHits,1)
})

test('forecast supersedes old work, skips resident maps, bounds buffers and falls back',()=>{
 const sent=[],cached=new Set(['resident']),stats={}
 const w={postMessage:p=>sent.push(p),terminate:()=>{}}
 const cache=castAhead(cached,stats,()=>w)
 const plan=(...names)=>cache.plan(names.map(key=>({key,profile:key})))
 const reply=()=>w.onmessage({data:new Uint8Array(512*512*4)})
 plan('resident','near','far')
 plan('near','left','left','right')
 assert.deepEqual(sent,['near'])
 cached.add('near')
 reply()
 assert.equal(cache.take('near'),undefined)
 reply();reply()
 assert.deepEqual(sent,['near','left','right'])
 plan(...Array.from({length:20},(_,i)=>'npc'+i))
 for(let i=0;i<8;i++)reply()
 assert.equal(sent.length,11)
 assert.equal(cache.take('left'),undefined)
 assert.ok(cache.take('npc7'))
 w.onerror()
 plan('new')
 assert.equal(sent.length,11)
 assert.equal(cache.take('npc1'),undefined)
 assert.ok(stats.faceFailed)
 assert.equal(castAhead(cached,{},()=>{throw Error('blocked')}),undefined)
})

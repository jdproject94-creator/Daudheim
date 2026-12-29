import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {makePlaylist,tracks} from '../dist/music.js'

// The audio clock is the only clock. Fetch, decode and all transitions
// complete deterministically without Web Audio, media files or real timers.
async function rig(t,{menu=false,hold=[],missing=[]}={}){
 const fetches=[],starts=[],announcements=[],requests=[],intervals=new Set()
 const flush=()=>new Promise(resolve=>setImmediate(resolve))
 function gain(){
  const events=[]
  return {events,connect(){return this},disconnect(){this.disconnected=true},gain:{
   setTargetAtTime(value,at){events.push([value,at])},
   setValueAtTime(value,at){events.push([value,at])},
   linearRampToValueAtTime(value,at){events.push([value,at])},
   cancelScheduledValues(at){while(events.length&&events.at(-1)[1]>=at)events.pop()}
  }}
 }
 const ctx={
  state:'running',currentTime:0,createGain:gain,
  async decodeAudioData(id){
   if(hold.includes(id))await new Promise(release=>requests.push({id,release}))
   return {id,duration:160}
  },
  createBufferSource(){
   return {
    connect(node){this.channel=node;return node},disconnect(){this.disconnected=true},
    start(at){this.at=at;this.end=at+this.buffer.duration;starts.push(this)},
    stop(at){this.end=at}
   }
  }
 }
 t.mock.method(globalThis,'setInterval',fn=>{intervals.add(fn);return fn})
 t.mock.method(globalThis,'clearInterval',fn=>intervals.delete(fn))
 t.mock.method(globalThis,'fetch',async(url,{signal})=>{
  const id=url.pathname.match(/\/music\/(\w+)\.mp3$/)[1]
  fetches.push({id,signal})
  return {ok:!missing.includes(id),arrayBuffer:async()=>id}
 })
 async function at(time){
  ctx.currentTime=time
  for(const s of starts)if(s.end<=time)s.onended?.()
  for(const fn of intervals)fn()
  await flush()
 }
 const playlist=makePlaylist(ctx,{},gain(),id=>announcements.push(id),menu,()=>.999)
 const ids=()=>starts.map(s=>s.buffer.id)
 const runs=()=>fetches.map(f=>f.id)
 await flush()
 return {...playlist,at,flush,ids,runs,ctx,announcements,starts,fetches,requests,intervals}
}

test('the title preload and selector refer to all six field tracks',async()=>{
 assert.deepEqual(tracks,[
  {id:'tor',title:'Tor at Twilight'},
  {id:'birch',title:'Birch Smoke'},
  {id:'messel',title:'Below Messel'},
  {id:'iron',title:'Reed Iron'},
  {id:'ferry',title:'Ferry Road'},
  {id:'afterlight',title:'Afterlight'}
 ])
 const html=await readFile(new URL('../dist/index.html',import.meta.url),'utf8')
 assert.deepEqual(html.match(/music\/\w+\.mp3/g),['music/tor.mp3'])
 assert.ok(html.includes('>'+tracks[0].title+'</span>'))
})

test('the menu and Eighth Horn share the same decode and playhead',async t=>{
 const p=await rig(t,{menu:true,hold:['tor']})
 p.setMenu(false)
 p.setMenu(true)
 assert.deepEqual(p.runs(),['tor'])
 p.requests[0].release();await p.flush()
 await p.at(44)
 p.setMenu(false);p.follow('tor');p.choose('tor')
 await p.at(112)
 p.setMenu(true);p.setMenu(false)
 assert.deepEqual(p.ids(),['tor'])
 assert.equal(p.starts[0].at,0)
 assert.deepEqual(p.runs(),['tor'])
 assert.deepEqual(p.announcements,['tor'])
})

test('the late preload rotates without repeats and makes an equal-power blend',async t=>{
 const p=await rig(t)
 await p.at(135.9)
 assert.deepEqual(p.runs(),['tor'])
 await p.at(136)
 assert.deepEqual(p.runs(),['tor','birch'])
 assert.deepEqual(p.ids(),['tor'])
 await p.at(152)
 assert.deepEqual(p.ids(),['tor','birch'])
 const [a,b]=p.starts
 for(let i=0;i<=24;i++){
  const [u,time]=a.channel.events.at(i-25),[v,at]=b.channel.events[i]
  assert.equal(time,at)
  assert.ok(Math.abs(u*u+v*v-1)<1e-9)
 }
 await p.at(160)
 assert.ok(a.disconnected&&a.channel.disconnected)
 for(const second of [288,304,312,440,456])await p.at(second)
 assert.deepEqual(p.ids(),['tor','birch','messel','iron'])
 assert.ok(Math.abs(p.starts[3].at-p.starts[2].end-1.6)<1e-6)
 for(const second of [602,618,754,770])await p.at(second)
 assert.deepEqual(p.ids(),tracks.map(t=>t.id))
})

test('brief crossings are ignored and an explicit selection lasts its piece',async t=>{
 const p=await rig(t)
 await p.at(20);p.follow('birch')
 await p.at(24);p.follow('tor')
 await p.at(28);p.follow('birch')
 await p.at(34);p.follow('birch');await p.flush()
 assert.deepEqual(p.ids(),['tor','birch'])
 p.choose('birch')
 await p.at(42);p.follow('messel')
 await p.at(45);p.follow('messel')
 await p.at(170)
 assert.deepEqual(p.runs(),['tor','birch','messel'])
 assert.deepEqual(p.ids(),['tor','birch'])
 await p.at(186)
 assert.deepEqual(p.ids(),['tor','birch','messel'])
 await p.at(209);p.follow('tor')
 await p.at(216);p.follow('tor');await p.flush()
 assert.deepEqual(p.ids(),['tor','birch','messel','tor'])
})

test('manual selection promotes a preload and cancelled decodes cannot displace it',async t=>{
 const p=await rig(t,{hold:['messel']})
 await p.at(136)
 p.choose('birch')
 assert.deepEqual(p.runs(),['tor','birch'])
 assert.deepEqual(p.ids(),['tor','birch'])
 p.choose('messel');await p.flush()
 p.choose('birch')
 assert.ok(p.fetches.at(-1).signal.aborted)
 p.requests[0].release();await p.flush()
 assert.deepEqual(p.ids(),['tor','birch'])
 await p.at(138)
 assert.ok(p.starts[0].disconnected)
 p.ctx.state='closed';await p.at(139)
 assert.equal(p.intervals.size,0)
})

test('tension can enter early, and an interrupted blend never schedules invalid gains',async t=>{
 const p=await rig(t)
 p.follow('messel')
 await p.at(2.9);p.follow('messel');await p.flush()
 assert.deepEqual(p.ids(),['tor'])
 await p.at(3);p.follow('messel');await p.flush()
 await p.at(5);p.choose('birch');await p.flush()
 assert.deepEqual(p.ids(),['tor','messel','birch'])
 for(const src of p.starts)for(const [level,at] of src.channel.events){
  assert.ok(level>=0&&level<=1)
  assert.ok(at>=src.at&&at<=src.end)
 }
 await p.at(7)
 assert.ok(p.starts.slice(0,2).every(s=>s.disconnected))
})

test('missing media tries each alternative at most once, then recovers on manual selection',async t=>{
 const missing=tracks.map(t=>t.id)
 const p=await rig(t,{missing})
 await p.at(200)
 assert.deepEqual(p.runs(),missing)
 assert.deepEqual(p.ids(),[])
 missing.length=0
 p.choose('birch');await p.flush()
 assert.deepEqual(p.ids(),['birch'])
})

test('changing location while the matching cue plays keeps its playhead and retargets the preload',async t=>{
 const p=await rig(t)
 await p.at(152)
 assert.deepEqual(p.ids(),['tor','birch'])
 await p.at(270);p.follow('birch')
 await p.at(288)
 assert.deepEqual(p.runs(),['tor','birch','messel'])
 p.follow('birch');await p.flush()
 assert.deepEqual(p.ids(),['tor','birch'])
 assert.equal(p.starts[1].at,152)
 await p.at(289);await p.at(304)
 assert.deepEqual(p.ids(),['tor','birch','tor'])
})
test('a failed manual choice leaves the existing voice and selector in sync',async t=>{
 const p=await rig(t,{missing:['birch']})
 p.choose('birch');await p.flush()
 assert.deepEqual(p.ids(),['tor'])
 assert.deepEqual(p.announcements,['tor','tor'])
 await p.at(152)
 assert.deepEqual(p.ids(),['tor','messel'])
})

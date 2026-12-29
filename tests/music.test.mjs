import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {makePlaylist,tracks} from '../dist/music.js'
import {inNiflheim,inMuspelheim} from '../dist/biomes.js'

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
    start(at,offset=0){this.at=at;this.offset=offset;this.end=at+this.buffer.duration-offset;starts.push(this)},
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

const rotation=['tor','birch','messel','iron','ferry','afterlight']
test('the Niflheim score covers the Vale beyond the moraine, including its rift and eastern edge',()=>{
 assert.equal(inNiflheim(0,-1330),false)
 assert.equal(inNiflheim(0,-1331),true)
 assert.equal(inNiflheim(63,-1440),true)
 assert.equal(inNiflheim(-86,-1380),true)
 assert.equal(inNiflheim(550,-1240),true)
 for(const [x,z] of [[0,-1000],[1250,-850],[-1335,-12],[0,1435],[0,0]])
  assert.equal(inNiflheim(x,z),false)
})

test('Skardaz covers the Volcanic Foothills and the whole rift, including the tip in Sulfur Fields',()=>{
 assert.equal(inMuspelheim(0,1330),false)
 assert.equal(inMuspelheim(0,1331),true)
 assert.equal(inMuspelheim(550,1240),true)
 assert.equal(inMuspelheim(135,1392),true)
 assert.equal(inMuspelheim(135,1297),true)
 assert.equal(inMuspelheim(135,1296),false)
 assert.equal(inMuspelheim(184,1310),true)
 for(const [x,z] of [[204,1310],[0,1000],[1180,850],[-1335,12],[0,-1435],[0,0]])
  assert.equal(inMuspelheim(x,z),false)
})

test('the selector includes both regional cues and the title preloads only the Tor',async()=>{
 assert.deepEqual(tracks,[
  {id:'tor',title:'Tor at Twilight'},
  {id:'birch',title:'Birch Smoke'},
  {id:'messel',title:'Below Messel'},
  {id:'iron',title:'Reed Iron'},
  {id:'ferry',title:'Ferry Road'},
  {id:'afterlight',title:'Afterlight'},
  {id:'drift',title:'Beneath the Drift'},
  {id:'skardaz',title:'Skardaz'}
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
 assert.deepEqual(p.ids(),rotation)
 // Neither regional cue can slip into the shuffle at the end of a bag.
 await p.at(906)
 assert.deepEqual(p.runs(),[...rotation,'tor'])
})

async function followAt(p,time,id){
 await p.at(time)
 p.follow(id)
 await p.flush()
}

for(const region of ['drift','skardaz'])test(region+' requires half a second on entry and exit and uses seven-second fades',async t=>{
 const p=await rig(t)
 await followAt(p,1,region)
 await followAt(p,1.49,region)
 assert.deepEqual(p.runs(),['tor'])
 await followAt(p,1.5,region)
 assert.deepEqual(p.ids(),['tor',region])
 assert.equal(p.starts[0].end,8.5)
 assert.deepEqual(p.starts[1].channel.events.at(-1),[1,8.5])
 await followAt(p,9,'birch')
 await followAt(p,9.49,'birch')
 assert.deepEqual(p.ids(),['tor',region])
 await followAt(p,9.5,'birch')
 assert.deepEqual(p.ids(),['tor',region,'birch'])
 assert.equal(p.starts[1].end,16.5)
 assert.deepEqual(p.starts[2].channel.events.at(-1),[1,16.5])
 // Ordinary travel still respects the current piece's minimum play time.
 await followAt(p,10,'tor')
 await followAt(p,16,'tor')
 assert.equal(p.ids().at(-1),'birch')
 await followAt(p,25.5,'tor')
 assert.equal(p.ids().at(-1),'tor')
 await followAt(p,26,region)
 await followAt(p,26.5,region)
 assert.deepEqual(p.ids(),['tor',region,'birch','tor',region])
 assert.equal(p.starts.at(-1).loop,true)
})

test('crossing between the two regions replaces the loop and cancels a stale Skardaz decode',async t=>{
 const hold=['skardaz'],p=await rig(t,{hold})
 await followAt(p,1,'skardaz');await followAt(p,1.5,'skardaz')
 assert.equal(p.requests[0]?.id,'skardaz')
 await followAt(p,2,'drift');await followAt(p,2.5,'drift')
 assert.ok(p.fetches[1].signal.aborted)
 hold.length=0
 p.requests[0].release();await p.flush()
 assert.deepEqual(p.ids(),['tor','drift'])
 assert.equal(p.starts[1].loop,true)
 await followAt(p,10,'skardaz');await followAt(p,10.5,'skardaz')
 assert.deepEqual(p.ids(),['tor','drift','skardaz'])
 assert.equal(p.starts[1].end,17.5)
 assert.equal(p.starts[2].loop,true)
 await followAt(p,150,'skardaz');await followAt(p,163,'skardaz')
 assert.deepEqual(p.runs(),['tor','skardaz','drift','skardaz'])
 await followAt(p,164,'drift');await followAt(p,164.5,'drift')
 assert.equal(p.starts.at(-1).loop,true)
 assert.deepEqual(p.announcements,['tor','drift','skardaz','drift'])
})

test('manually choosing the Vale cue in Muspelheim plays it once before Skardaz resumes',async t=>{
 const p=await rig(t)
 await followAt(p,1,'skardaz');await followAt(p,1.5,'skardaz')
 await p.at(10);p.choose('drift');await p.flush()
 assert.deepEqual(p.ids(),['tor','skardaz','drift'])
 assert.equal(p.starts[2].loop,false)
 await followAt(p,30,'skardaz');await followAt(p,146,'skardaz')
 assert.equal(p.ids().at(-1),'drift')
 await followAt(p,162,'skardaz')
 assert.deepEqual(p.ids(),['tor','skardaz','drift','skardaz'])
 assert.equal(p.starts.at(-1).loop,true)
})

test('an interrupted Vale decode cannot start on exit or prevent a later visit',async t=>{
 const hold=['drift'],p=await rig(t,{hold})
 await followAt(p,3,'drift')
 await followAt(p,3.5,'drift')
 assert.equal(p.requests[0]?.id,'drift')
 await followAt(p,4,'tor')
 await followAt(p,4.5,'tor')
 assert.ok(p.fetches[1].signal.aborted)
 hold.length=0
 p.requests[0].release();await p.flush()
 assert.deepEqual(p.ids(),['tor'])
 assert.deepEqual(p.announcements,['tor'])
 await followAt(p,5,'drift')
 await followAt(p,5.5,'drift')
 assert.deepEqual(p.ids(),['tor','drift'])
 assert.equal(p.starts[1].loop,true)
})

test('a quick reversal and re-entry during the fades keep both playheads without refetching',async t=>{
 const p=await rig(t)
 for(const [time,id] of [[6,'drift'],[6.5,'drift'],[7.5,'tor'],[8,'tor'],[9,'drift'],[9.5,'drift']])
  await followAt(p,time,id)
 assert.deepEqual(p.runs(),['tor','drift'])
 assert.deepEqual(p.ids(),['tor','drift','tor','drift'])
 assert.equal(p.starts[2].offset,8)
 assert.equal(p.starts[3].offset,3)
 assert.equal(p.starts[3].loop,true)
 for(const voice of p.starts.slice(2))assert.ok(voice.channel.events[0][0]>0)
 const [outgoing,incoming]=p.starts.slice(-2)
 for(const [i,[gain]] of incoming.channel.events.entries()){
  const [out]=outgoing.channel.events.at(i-25)
  assert.ok(Math.abs(out*out+gain*gain-1)<1e-9)
 }
})

test('a missing field file on exit falls back to an available regular piece',async t=>{
 const p=await rig(t,{missing:['birch']})
 await followAt(p,1,'drift');await followAt(p,1.5,'drift')
 await followAt(p,20,'birch');await followAt(p,20.5,'birch')
 assert.deepEqual(p.runs(),['tor','drift','birch','tor'])
 assert.equal(p.starts.at(-1).loop,false)
 assert.equal(p.starts[1].end,27.5)
})

test('the Vale loops at the source without preloading the shuffle, then menu resets it',async t=>{
 const p=await rig(t)
 await followAt(p,0,'drift')
 await followAt(p,.5,'drift')
 assert.deepEqual(p.ids(),['tor','drift'])
 assert.equal(p.starts[1].loop,true)
 // This mock does not advance looping playheads past the first buffer.
 await followAt(p,137,'drift')
 await followAt(p,153,'drift')
 assert.deepEqual(p.runs(),['tor','drift'])
 p.setMenu(true);await p.flush()
 await followAt(p,154,'drift')
 await followAt(p,155,'drift')
 assert.deepEqual(p.ids(),['tor','drift','tor'])
 assert.ok(!p.starts[2].loop)
 p.setMenu(false)
 await followAt(p,156,'drift')
 assert.equal(p.ids().at(-1),'tor')
 await followAt(p,156.5,'drift')
 assert.deepEqual(p.ids(),['tor','drift','tor','drift'])
})

test('a manual field track in Niflheim plays once, then returns to the looping Vale cue',async t=>{
 const p=await rig(t)
 await followAt(p,0,'drift')
 await followAt(p,.5,'drift')
 await p.at(9);p.choose('iron');await p.flush()
 assert.deepEqual(p.ids(),['tor','drift','iron'])
 assert.ok(!p.starts[2].loop)
 await followAt(p,20,'drift')
 await followAt(p,145,'drift')
 assert.deepEqual(p.ids(),['tor','drift','iron'])
 await followAt(p,161,'drift')
 assert.deepEqual(p.ids(),['tor','drift','iron','drift'])
 assert.equal(p.starts.at(-1).loop,true)
 assert.deepEqual(p.announcements,p.ids())
})

test('a short Vale crossing leaves the Tor alone, but the player can request Drift anywhere',async t=>{
 const p=await rig(t)
 await followAt(p,1,'drift')
 await followAt(p,1.4,'tor')
 await followAt(p,3,'tor')
 assert.deepEqual(p.runs(),['tor'])
 p.choose('drift');await p.flush()
 assert.deepEqual(p.ids(),['tor','drift'])
 assert.ok(!p.starts[1].loop)
 await p.at(139);await p.at(155)
 assert.deepEqual(p.ids(),['tor','drift','tor'])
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
 assert.deepEqual(p.runs(),rotation)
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

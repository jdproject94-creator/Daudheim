import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {wardPlayback,wardCuts,otherCuts,cycleCuts} from '../dist/ward-audio.js'
import {ward,beginLoad,advanceLoad,cycle} from '../dist/ward-field.js'
import {wardTrack,loadTime,inserted} from '../dist/ward-motion.js'
import {audition} from '../dist/inspect-audio.js'
import {splitStrip} from '../dist/provision-cuts.js'

test('The visible pump hits both stops in the contact window, in play and inspection',()=>{
 for(const hz of [30,60,120,144]){
  const p={wardCycle:1,gear:{first:'wardbore'},gun:'first',wardShot:'wardbore'}
  const live=[],review=[]
  for(let i=1;i<=hz;i++){
   cycle(p,1/hz,{cue:key=>live.push([key,i/hz])})
   audition({cue:key=>review.push([key,i/hz])},'Fire',1.48,.28+(i-1)/hz,.28+i/hz,'wardbore')
  }
  for(const hits of [live,review]){
   assert.deepEqual(hits.map(x=>x[0]),['ward:back','ward:forward'])
   for(const [i,target] of [.39,.65].entries()){
    const t=hits[i][1]+.18
    assert.ok(Math.abs(t-target)<=1/hz+1e-8)
    assert.ok(Math.abs(wardTrack(0,t).stroke-(i?0:10.4))<.01)
   }
  }
 }
})
test('Each seat follows its own transfer across frame rates and handling speeds',()=>{
 for(const n of [1,2,3,4,5])for(const handling of [.7,1,1.25])for(const dt of [1/144,.016,.041,.29,9]){
  const p={mag:{wardbore:5-n},shells:n,handling}
  assert.ok(beginLoad(p,'wardbore',ward))
  const events=[]
  while(p.reload){
   p.reload=Math.max(0,p.reload-dt)
   advanceLoad(p,'wardbore',ward,{cue:key=>{
    events.push(key)
    if(key==='ward:seat'){
     assert.equal(p.mag.wardbore,5-n+events.filter(x=>x===key).length)
     assert.ok(p.mag.wardbore<=5-n+inserted((1-p.reload/p.reloadTime)*loadTime(n),n))
    }
   }})
  }
  const count=key=>events.filter(x=>x==='ward:'+key).length
  assert.equal(count('seat'),n);assert.equal(count('leave'),1);assert.equal(count('return'),1)
  if(dt<.05)assert.equal(count('guide'),n)
 }
})
test('Stowing and cancelling skip future movement cues',()=>{
 const p={wardCycle:1,gear:{first:'stk47'},gun:'first',wardShot:'wardbore',wardLoad:{n:3},reload:0}
 cycle(p,1,{cue:()=>assert.fail('stowed movement')})
 assert.equal(p.wardLoad,null)
})
test('48 kHz take boundaries and attack headroom survive packing, fallbacks are independent',async()=>{
 const bank=new Map(),log=[],player=wardPlayback(bank,(...args)=>log.push(args))
 assert.equal(player.report(),false)
 player.contact('ward:seat');assert.equal(log.pop()[0],'action-shell')
 for(const [kind,cuts] of [['wardbore',wardCuts],['ward-take',otherCuts],['ward-cycle',cycleCuts]]){
  const bytes=await readFile(new URL('../dist/field/'+kind+'.wav',import.meta.url))
  assert.equal(bytes.readUInt32LE(24),48000);assert.equal(bytes.readUInt16LE(22),1)
  const data=bytes.indexOf('data')+8
  const samples=Float32Array.from({length:(bytes.length-data)/2},(_,i)=>bytes.readInt16LE(data+i*2)/32768)
  assert.equal(samples.length,cuts.reduce((n,[,ms])=>n+48*ms,0))
  splitStrip({createBuffer(ch,len){const y=new Float32Array(len);return {getChannelData:()=>y}}},bank,{sampleRate:48000,getChannelData:()=>samples},cuts,kind)
  for(const [key] of cuts){
   const y=bank.get(kind+':'+key).getChannelData()
   assert.ok(Math.abs(y[0])<.001&&Math.abs(y.at(-1))<.001)
   const peak=y.reduce((p,v)=>Math.max(p,Math.abs(v)),0)
   assert.ok(peak>.1&&peak<=.89)
   if(key.startsWith('back')||key.startsWith('forward')){
    let best=0,at=0
    for(let j=0;j<y.length;j+=240){
     const power=y.subarray(j,j+240).reduce((s,v)=>s+v*v,0)
     if(power>best){best=power;at=j/48000}
    }
    assert.ok(Math.abs(at-.18)<.016,key+' contact '+at)
   }
  }
  if(kind!=='ward-cycle')assert.equal(player.report(),false)
 }
 assert.ok(player.report())
 assert.equal(log.pop()[0],'ward-cycle:close0')
 const point={x:0,y:1.6,z:-45}
 for(const i of [0,1,2,0]){
  player.report(.16,.97,0,point)
  const remote=log.pop()
  assert.equal(remote[0],'ward-cycle:far'+i)
  assert.equal(remote[6],point)
  player.report()
  assert.equal(log.pop()[0],'ward-cycle:close'+((i+1)%3))
  for(const stroke of ['back','forward']){
   player.contact('ward:'+stroke)
   assert.equal(log.pop()[0],'ward-cycle:'+stroke+i)
  }
 }
 for(let i=0;i<6;i++)player.contact('ward:seat')
 assert.equal(new Set(log.map(a=>a[0])).size,6)
})

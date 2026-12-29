import test from 'node:test'
import assert from 'node:assert/strict'
import {habitat} from '../dist/habitat.js'
import {conditions,rng} from '../dist/sector.js'

const sunny=()=>({...conditions(0,240),light:1})
function session({trees=true,depth=()=>0}={}){
 const p={x:-320,z:384,hp:100,climate:sunny(),wildlife:{}}
 const sectors=new Map(),wild={list:[],flockNear:false},calls=[],levels=[]
 // Straddle four cells, including negative world coordinates.
 if(trees){
  for(let x=p.x-30;x<=p.x+30;x+=6)for(let z=p.z-30;z<=p.z+30;z+=6){
   const id=Math.floor(x/32)+2048*Math.floor(z/32)
   if(!sectors.has(id))sectors.set(id,[])
   sectors.get(id).push(x,z,2,1,0,1)
  }
  for(const [id,cell] of sectors)sectors.set(id,Float32Array.from(cell))
 }
 let time=0
 const sound={
  habitat(mix){levels.push({...mix})},
  crow(source,gain,rate,alarm){calls.push({time,source,gain,rate,alarm})}
 }
 const update=habitat(sound,sectors,wild,depth,rng(432))
 function step(dt=.3,room=null,cover=false){
  time+=dt;update(p,dt,room,cover)
  return levels.at(-1)
 }
 return {p,step,levels,calls,wild}
}
test('the mix is throttled, interpolates under cover and reserves the inn for the Eighth Horn',()=>{
 let reads=0
 const {step,p,levels}=session({depth:()=>{reads++;return 0}})
 p.climate.rain=.7
 const open=step(0)
 for(let n=0;n<29;n++)step(.01)
 assert.equal(levels.length,1)
 assert.equal(reads,51)
 const awning=step(.02,null,true)
 assert.ok(awning.rain<open.rain&&awning.rain>.46*open.rain)
 const sheltered=step(.3,{name:'The Eighth Horn'},true)
 assert.ok(sheltered.inn>0&&sheltered.inn<1)
 assert.ok(sheltered.wind<open.wind&&sheltered.rain<awning.rain)
 const quiet=step(5,{name:'Wayfarer’s house'},true)
 assert.ok(quiet.inn<.001&&quiet.forest<.001)
 assert.equal(reads,102,'no shoreline probes inside')
 p.inMessel=true
 const pit=step(0)
 assert.equal(pit.rain,.85)
 assert.equal(pit.inn+pit.night+pit.forest+pit.water,0)
 assert.equal(reads,102,'Messel must not query Daudheim terrain')
})
test('the tree index, actual bank and day/night cycle shape the stereo layers',()=>{
 const {step,p}=session({depth:(x,z)=>z>=390?1:0})
 const edge=step(0)
 assert.ok(edge.forest>.95&&edge.water>.1&&edge.water<1)
 assert.equal(edge.night,0)
 p.climate.light=0;p.z=395
 const dark=step(5)
 assert.ok(dark.water>.99&&dark.night>.95&&dark.forest<edge.forest*.25)
 p.z=245
 const field=step(5)
 assert.ok(field.forest<.01&&field.water<.01&&field.wind>dark.wind)
})
test('ambient crows call from fixed canopy positions at irregular intervals without raising a wildlife alarm',()=>{
 const {step,p,calls}=session()
 for(let n=0;n<900;n++)step()
 assert.ok(calls.length>=4&&calls.length<13)
 let previous=0
 const gaps=[]
 for(const {time,source,gain,rate,alarm} of calls){
  const d=Math.hypot(source.x-p.x,source.z-p.z)
  assert.ok(d>=16&&d<=36)
  assert.equal((source.x-p.x)%6===0&&(source.z-p.z)%6===0,true)
  assert.equal(source.y,8.9)
  assert.ok(gain>=.13&&gain<=.20&&rate>=.9&&rate<=1.08)
  assert.equal(alarm,false)
  if(previous){gaps.push(time-previous);assert.ok(time-previous>=23&&time-previous<=63.4)}
  previous=time
 }
 assert.ok(Math.max(...gaps)-Math.min(...gaps)>2)
 assert.deepEqual(p.wildlife,{})
 assert.notEqual(calls[0].source,calls[1].source)
})
test('flocks, bad weather, darkness, nearby threats and gunshots take priority over canopy calls',()=>{
 const {step,p,calls,wild}=session()
 step(0)
 wild.flockNear=true;step(75);wild.flockNear=false
 p.alert=.6;step(75);p.alert=0
 wild.list=[{active:true,hp:50,chase:true,distance:15}];step(75);wild.list=[]
 p.climate.light=0;step(75);p.climate.light=1
 p.climate.rain=.65;step(75);p.climate.rain=0
 p.climate.pale=1;step(75);p.climate.pale=0
 step(75,{name:'Hut'});step(7.8)
 p.kick=1;step(.02);p.kick=0;step(6)
 assert.equal(calls.length,0)
 step(3)
 assert.equal(calls.length,1,'the woods should recover after danger')
 step(700)
 assert.equal(calls.length,2,'never replay a backlog')
 const meadow=session({trees:false})
 meadow.step(0);meadow.step(100)
 assert.equal(meadow.calls.length,0)
})
test('all campaign weather transitions produce six normalized gains',()=>{
 const {step,p}=session({depth:()=>.5})
 for(let t=0;t<4300;t+=13){
  p.climate=conditions(t)
  const mix=step(.31)
  assert.equal(Object.keys(mix).length,6)
  for(const n of Object.values(mix))assert.ok(n>=0&&n<=1)
 }
})

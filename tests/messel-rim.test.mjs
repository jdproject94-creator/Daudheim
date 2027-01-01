import test from 'node:test'
import assert from 'node:assert/strict'
import {atDoor,board,ride,restoreLift,liftState,rimPhysics,pitDepth} from '../dist/messel-route.js'
import {rimYard} from '../dist/messel-rim.js'
import {sampleLog,plaqueEntry} from '../dist/threshold.js'
import {createMovement} from '../dist/game-movement.js'
import {createInteraction} from '../dist/main-interaction.js'
import {createTravel} from '../dist/game-travel.js'
import {perimeter} from '../dist/crossing.js'

function scene(){
 const walls=[],noop=()=>{}
 const rim=rimYard({walls,blocker:(x,z,w,d)=>walls.push({x,z,w,d}),
  box:noop,beam:noop,pipe:noop,notice:noop,panel:noop,shape:noop,flare:noop,finish:noop},()=>.42)
 const p={inMessel:true,rim:false,x:9.74,z:-14.3,y:0,vy:0,yaw:0,pitch:0,lore:[],st:80,maxSt:90,speed:1,
  stance:0,lean:0,walk:0,stride:0,ads:0,gait:0,sprint:0,rest:0,climate:{effects:{}}}
 const runtime={p,pitClock:0,lastStep:0,pit:{rim,depth:pitDepth,atLift:atDoor,atReader:noop,atSamples:noop},pitPhys:perimeter([{x:13.4,z:-14.3,w:5.31,d:5.15}])}
 const sound={step:noop,obelisk:noop}
 const {move}=createMovement({runtime,lab:{state:{pace:1}},sound})
 const {resonance}=createTravel({runtime,sound,pulse:noop,crossers:noop,actions:{focus:noop},gates:{focus:noop},land:{},stories:{}})
 const {interact}=createInteraction({cfg:{},app:{p,mode:'play'},show:id=>assert.equal(id,'samples'),checkpoint:noop})
 function use(what){p.focus=null;resonance();assert.equal(p.focus?.what,what);interact()}
 function walk(x,z){
  for(let i=0;i<3500;i++){
   const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
   if(d<.04)return
   move(1/60,{forward:-dz/d,right:dx/d})
  }
  assert.fail('Blocked at '+p.x+', '+p.z+' approaching '+x+', '+z)
 }
 return {runtime,p,use,walk}
}

test('ride, walk the span both ways, read the plaque twice, board at the rim and return',()=>{
 const {runtime,p,use,walk}=scene()
 const trip=()=>{
  use('lift')
  assert.ok(p.hoist)
  for(let i=0;p.hoist&&i<2700;i++){
   p.pitTime=runtime.pitClock+=1/60
   ride(p,p.pitTime)
   assert.equal(p.y,liftState(p.pitTime).deck)
   if(i%60===0){
    const saved={...runtime,p:structuredClone(p)}
    restoreLift(saved)
    assert.deepEqual(saved.p,p)
   }
  }
  assert.equal(p.hoist,null)
 }
 trip()
 assert.equal(p.rim,true)
 walk(10.52,-17.9);walk(13.4,-17.9);walk(13.4,-160);walk(7,-160);walk(7,-163)
 use('plaque');use('plaque')
 assert.deepEqual(p.lore,[plaqueEntry])
 assert.match(sampleLog(true),/229 metres/)
 assert.match(sampleLog(),/small horse/)
 walk(4,-160);walk(4,-127);walk(4,-160);walk(13.4,-160)
 walk(13.4,-201);walk(13.4,-17.9);walk(10.52,-17.9);walk(10.52,-14.3)
 trip()
 assert.equal(p.rim,false)
 assert.equal(runtime.pitPhys.blocked(p.x,p.z),false)
 assert.ok(!runtime.steppedIn)
})

test('deck, gates and rim stay safe over arbitrary cycle seeks',()=>{
 const {runtime,p}=scene()
 for(let i=0;i<880;i++){
  const t=i/10,s=liftState(t)
  if(s.gate)assert.equal(s.deck,0)
  if(s.rimGate)assert.equal(s.deck,pitDepth)
  for(const down of [true,false]){
   const rt={p:{...p,rim:down,x:10.52},pitClock:t}
   board(rt)
   assert.equal(liftState(rt.pitClock)[down?'rimGate':'gate'],1)
  }
 }
 const {blocked}=runtime.pit.rim
 for(const [x,z] of [[18,-205],[15.3,-94],[10.9,-19.3],[4,-125],[-4,-178],[7,-165],[13,-14]])assert.ok(blocked(x,z))
 assert.equal(rimPhysics([]).blocked(13.4,-84),false)
 Object.assign(p,{rim:true,x:0,z:0})
 restoreLift(runtime)
 assert.ok(!blocked(p.x,p.z))
})

test('the same operative exits the coach, crosses the rim, descends and enters the stone',async()=>{
 const {Scene}=await import('../dist/lib/three.module.min.js')
 const {pitActors}=await import('../dist/pit-actors.js')
 const world=new Scene(),shift=pitActors(world,[])
 const agent=world.getObjectByName('Maren Haag · Field Operative')
 const check=(t,test)=>{
  shift.update(t)
  assert.ok(agent.visible&&test(agent.position),t+' '+agent.position.toArray())
 }
 check(50,p=>p.x>16.7&&p.z===-202&&p.y===280)
 check(96,p=>p.z< -80&&p.z> -150&&p.y===280)
 check(158,p=>Math.abs(p.x-13.4)<1&&p.y===280)
 check(168,p=>p.y===liftState(168).deck&&p.y>0&&p.y<280)
 check(184,p=>p.y===0&&p.x<12)
 check(204,p=>p.y===0&&p.z> -4.04&&p.z< -3.8)
 check(205,p=>p.y>.4&&p.z> -3&&p.z< -2)
 shift.update(209)
 assert.equal(agent.visible,false)
})

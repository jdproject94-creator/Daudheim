import test from 'node:test'
import assert from 'node:assert/strict'
import {entersStone,stone} from '../dist/crossing.js'
import {passage,walkView,gateTime,gateStairs,steps,throughGate} from '../dist/gate-walk.js'
import {createTravel} from '../dist/game-travel.js'
import {pitActors} from '../dist/pit-actors.js'
import {Scene,Raycaster,Vector3} from '../dist/lib/three.module.min.js'
import {obelisk} from '../dist/obelisk.js'

for(const inMessel of [false,true])for(const face of [1,-1]){
 const origin=inMessel?0:stone.z
 const player=()=>({inMessel,hp:100,crossings:0,elapsed:0,seen:new Set(),known:new Set(),
  x:.66,y:0,z:origin+face*3.85,yaw:face>0?0:Math.PI,pitch:.22,lean:.35,stance:1})
 test('a grounded step starts one passage at '+origin+' facing '+face,()=>{
  const p=player(),inward=q=>entersStone(q,0,-face*.08)
  assert.ok(inward(p))
  for(const field of ['fall','scene','skin','consume','swap','opening','rim','hoist','vy','y'])
   assert.equal(inward({...p,[field]:1}),false,field)
  assert.equal(inward({...p,x:.84}),false)
  assert.equal(inward({...p,hp:0}),false)
  const s=passage(p,origin)
  let prev=walkView(s)
  for(let i=1;i<=144;i++){
   s.age=i*gateTime/144
   const v=walkView(s)
   assert.ok(v.d<prev.d&&v.shroud>=prev.shroud&&Math.abs(v.eye-prev.eye)<.04)
   if(v.d<2.6)assert.ok(Math.abs(v.x)<.04)
   if(v.d<2.16)assert.ok(v.shroud>.98)
   prev=v
  }
  assert.equal(prev.shroud,1)
 })
 test('one realm change, five footsteps and one sound at '+origin+' facing '+face,()=>{
  const p=player(),reset=()=>{},system={reset,clear:reset}
  const runtime={p,pit:{},pitClock:0,t:10,steppedIn:true}
  const events=[]
  const view=createTravel({runtime,render:reset,turns:system,inertia:system,
   sound:{step:()=>events.push('step'),cue:id=>events.push(id)},
   ui:{checkpoint:id=>events.push(id),crossed:()=>events.push('arrival')},
   land:{dens:[],wildSites:[],fields:[],ruins:[],features:[],indoors:()=>false},
   phys:{blocked:()=>false,crowd:{begin:reset}},actions:system,rounds:system,outgoing:system,
   life:system,hostiles:system,wild:system,deer:system,smallGame:system,signs:system,
   rider:system,stories:system,extras:system,populate:reset,indexBodies:reset})
  if(!inMessel&&face===1){
   p.life={passage:{at:0,z:stone.z+4.8}}
   assert.equal(view.cross(),false)
   assert.equal(runtime.steppedIn,false)
   p.elapsed=3.1;runtime.steppedIn=true
  }
  assert.ok(view.cross())
  assert.equal(view.cross(),false)
  const dt=face===1?1/15:1/144
  for(let i=0;i<Math.floor(gateTime/dt);i++)view.walkGate(dt)
  assert.equal(p.crossings,0)
  assert.equal(p.inMessel,inMessel)
  view.walkGate(dt);view.walkGate(dt)
  assert.equal(p.inMessel,!inMessel)
  assert.equal(p.crossings,1)
  assert.equal(p.scene,null)
  assert.equal(runtime.gateClear,1)
  assert.equal(events.filter(a=>a==='step').length,5)
  assert.deepEqual(events.filter(a=>a!=='step'),inMessel?['hazeIn','crossing','arrival']:['hazeOut','arrival'])
  if(inMessel)assert.ok(Math.hypot(p.x,p.z)>155)
  else assert.equal(p.z,15.6)
 })
}

test('each visible tread matches the foot registry, both faces and both realms',()=>{
 for(const origin of [0,stone.z]){
  const base=origin?16:0,profile=gateStairs(origin,base)
  const model=obelisk(null,0,origin,!origin)
  model.root.position.y=base
  model.root.updateMatrixWorld(true)
  const frame=model.root.getObjectByName('Mimir field array')
  const stoneBody=model.root.getObjectByName('Black stone')
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0))
  const {position,course}=frame.geometry.attributes
  for(const face of [1,-1]){
   let previous=Infinity
   for(let i=0;i<steps.count;i++){
    const edge=steps.edge-steps.run*i
    let width=0,front=0
    for(let k=0;k<position.count;k++){
     if(course.getZ(k)!==i+1||face*position.getZ(k)<0)continue
     width=Math.max(width,Math.abs(position.getX(k)))
     front=Math.max(front,face*position.getZ(k))
    }
    assert.ok(width<previous&&width>=steps.width-.05)
    assert.ok(front<=edge+1e-6&&front>edge-.016)
    previous=width
    // Probe across the usable width, including the rear joint where
    // the solid wall used to jut through the last two stair courses.
    for(const x of [-.76,-.13,0,.13,.76])for(const dz of [.068,.16,steps.run-.009]){
     const z=origin+face*(edge-dz)
     const hit=profile(x,z)
     assert.equal(hit.index,i)
     ray.ray.origin.set(x,base+1.01,z)
     const surface=ray.intersectObjects([frame,stoneBody])[0]
     assert.equal(surface?.object.name,frame.name)
     assert.ok(Math.abs(surface.point.y-hit.y)<.0001)
    }
   }
  }
  model.update(5,1,1,8,1,0)
  const mist=model.root.getObjectByName('Threshold mist')
  assert.deepEqual(mist.material.uniforms.gateWake.value.toArray(),[1,0])
  assert.equal(mist.visible,true)
  model.update(6,1,1,8)
  assert.equal(mist.visible,false)
 }
})

test('the pit queue enters north and leaves south without a light burst or an east-wall spawn',()=>{
 const scene=new Scene(),crew=pitActors(scene,[])
 assert.equal(crew.gateBusy(64,1),true)
 assert.equal(crew.gateBusy(64,-1),false)
 assert.equal(crew.gateBusy(68.4,1),false)
 assert.equal(crew.gateBusy(19.06,-1),true)
 assert.equal(crew.gateBusy(20.31,-1),false)
 const inbound=scene.getObjectByName('Anja Wolf · Field Operative · returnee')
 const outbound=scene.getObjectByName('Kurt Behr · Field Operative')
 for(const [time,person,sign] of [[65,inbound,1],[19.06,outbound,-1]]){
  crew.update(time+1.25)
  const v=throughGate(sign===1?4.32:4.04,1.25,sign===1)
  assert.ok(person.visible&&Math.abs(person.position.z-sign*v.d)<.0001)
  assert.ok(person.position.y>.2&&Math.abs(person.position.x)<.001)
  assert.ok(crew.wakes[sign===1?'south':'north']>0)
  assert.equal(person.getObjectByName('Charcoal haze'),undefined)
 }
})

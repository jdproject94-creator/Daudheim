import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3,Box3,PerspectiveCamera} from '../dist/lib/three.module.min.js'
import {advanceDuck,postureDrop,kneeWeight} from '../dist/posture.js'
import {scouting} from '../dist/optics.js'
import {recognition} from '../dist/recognition.js'
import {factions} from '../dist/factions.js'
import {ground} from '../dist/terrain.js'

const near=(a,b,tolerance=1e-8)=>assert.ok(Math.abs(a-b)<tolerance,`${a} vs ${b}`)
test('cover is reversible on a 650 ms clock with one smoothstep',()=>{
 const m={duckPhase:0,duck:0}
 advanceDuck(m,true,.1625)
 near(m.duck,.15625)
 advanceDuck(m,false,.1625)
 near(m.duck,0)
 for(let i=0;i<39;i++)advanceDuck(m,true,1/60)
 near(m.duck,1)
 near(kneeWeight(1,0),1)
 near(postureDrop(1),.45)
 near(postureDrop(1,.325),.375)
 near(kneeWeight(1,.65),0)
 near(postureDrop(1,1),.3)
})
test('far silhouette lowers the rear knee and both boot soles stay on the ground',()=>{
 const m={x:97,z:0,active:true,s:{id:1},team:3,index:1,root:new Group(),model:{root:new Group()},hp:100,recoil:0,walk:0,duck:1,stride:0,rest:0,facing:0}
 const update=scouting(new Group(),null,null,[m])
 update({x:0,z:0},0)
 m.root.updateMatrixWorld(true)
 const {body,legs}=m.lite
 near(body.position.y,.44)
 for(const {knee} of legs)near(new Box3().setFromObject(knee,true).min.y,0,.004)
 const [rear,lead]=legs.map(({knee})=>knee.getWorldPosition(new Vector3()))
 assert.ok(rear.y<.1&&rear.z<0&&lead.y>.4&&lead.z>.3)
 m.walk=1
 update({x:0,z:0},0)
 near(body.position.y,.59)
 update({x:0,z:0,viewZoom:.5},0)
 assert.ok(m.model.root.visible&&!m.lite.root.visible)
})
test('cover probes, moving targets and stationary identification share the same drop',()=>{
 const scene=new Group(),cam=new PerspectiveCamera()
 let from,to
 const phys={trace(ray,len){from=ray.origin.y;to=from+ray.direction.y*len;return len}}
 const hostile=factions(scene,{walls:[],features:[],shadow:()=>new Group()},phys,{},{})
 const m={x:0,z:-10,duck:1,walk:1,human:true,hp:99,active:true,root:new Group()}
 hostile.sees({x:0,z:0,duck:1},m,{})
 near(from-ground(0,0),1.46-.45)
 near(to-ground(0,-10),1.31-.3)
 m.root.position.z=-10
 cam.position.y=1.61
 const view=recognition(new Group(),phys,cam,[m])
 const p={x:0,z:0}
 view.identify(p)
 assert.equal(p.contact?.actor,m)
 m.walk=0
 view.identify(p)
 assert.equal(p.contact,null)
})

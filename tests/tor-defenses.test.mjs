import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3,Ray,Box3} from '../dist/lib/three.module.min.js'
import {torGates} from '../dist/tor-gates.js'
import {bastions} from '../dist/bastion.js'
import {ground} from '../dist/terrain.js'
import {collision} from '../dist/movement.js'
import {firstDusk,quietDen,regions} from '../dist/sector.js'
import {wildSites} from '../dist/wildlife.js'
import {destinations} from '../dist/atlas.js'

test('The opening perimeter ends at first dusk and never applies to an older expedition',()=>{
 const land=regions(),sites=[...land.dens,...wildSites(land)]
 const p={elapsed:0,torClearUntil:firstDusk}
 const quiet=sites.filter(s=>quietDen(p,s))
 assert.deepEqual(new Set(quiet.map(s=>s.type)),new Set(['dog','boar','hollow','shambler']))
 assert.ok(quiet.every(s=>!quietDen({elapsed:0},s)))
 assert.equal(quietDen(p,{x:98,z:0}),false)
 p.elapsed=firstDusk
 assert.ok(!sites.some(s=>quietDen(p,s)))
 assert.ok(!JSON.stringify(destinations({known:new Set()})).includes("Ward"))
})
for(const s of [-1,1])test((s<0?'West':'East')+' track follows both leaves, stops shots and reverses for pedestrians',()=>{
 const scene=new Group(),walls=[],cues=[]
 const gates=torGates(scene,walls,{cue(...args){cues.push(args)}})
 const phys=collision(walls),x=42.65*s
 const p={x:s*40,z:0,yaw:-s*Math.PI/2}
 const advance=(n,actors=[])=>{for(let i=0;i<n;i++)gates.update(p,1/60,actors)}
 const ray=new Ray(new Vector3(40*s,1.55,0),new Vector3(s,0,0))
 const use=()=>{p.focus=null;gates.focus(p);assert.equal(p.focus?.what,'gate');p.focus.use()}
 gates.reset(p)
 assert.ok(phys.blocked(x,0))
 assert.ok(phys.trace(ray,5)<3)
 use()
 const gate=scene.getObjectByName(s>0?'Ostwald':'Westwald')
 const leaves=[-1,1].map(j=>gate.getObjectByName('Sliding plate '+j))
 for(let k=0;k<170;k++){
  advance(1)
  for(const leaf of leaves){
   leaf.updateWorldMatrix(true,true)
   const b=new Box3().setFromObject(leaf,true),edge=Math.min(Math.abs(b.min.z),Math.abs(b.max.z))
   assert.ok(b.min.y>.07&&b.max.y<2.56)
   assert.ok(Math.max(Math.abs(b.min.z),Math.abs(b.max.z))<5.76)
   ray.origin.z=Math.sign(b.min.z+b.max.z)*(edge+.05)
   assert.ok(phys.trace(ray,5)<3)
   if(edge>.08){
    ray.origin.z=Math.sign(b.min.z+b.max.z)*(edge-.05)
    assert.equal(phys.trace(ray,5),5)
   }
  }
 }
 for(let i=-24;i<=24;i++)assert.equal(phys.blocked(x,i/10,.32,0,2.5),false)
 assert.ok(phys.blocked(x,0,.32,0,2.65))
 assert.ok(phys.blocked(-x,0))
 p.x=x
 advance(670)
 assert.equal(phys.blocked(x,0),false)
 p.x=45*s;p.yaw*=-1
 use();advance(59)
 const npc={x,z:0,hp:100,active:true,human:true}
 advance(225,[npc])
 assert.equal(phys.blocked(x,0),false)
 advance(600)
 assert.ok(phys.blocked(x,0))
 assert.equal(cues.length,4)
 assert.ok(cues.every(([name,,,,point])=>name==='gateRoll'&&point.x===x))
 advance(180,[npc]);assert.ok(phys.blocked(x,0))
 npc.ally=true
 advance(180,[npc]);assert.equal(phys.blocked(x,0),false)
 gates.reset({x,z:0});assert.equal(phys.blocked(x,0),false)
})
test('Only north and south have firing bays. The rear entrance, room, and muzzle sweep are clear',()=>{
 const walls=[],guns=bastions(new Group(),walls),phys=collision(walls)
 assert.deepEqual(guns.map(g=>g.angle),[0,Math.PI])
 for(const gun of guns){
  const {x,y,z,angle}=gun,c=Math.cos(angle)
  for(let i=19;i<=33;i++){
   const v=z-i*.1*c
   assert.ok(!phys.blocked(x,v,.3,0,2.08),'rear aisle '+i)
   assert.ok(Math.abs(ground(x,v)-(y-1.583))<.05)
  }
  assert.ok(phys.blocked(x,z+.25*c))
  for(let j=-12;j<=12;j++)for(const pitch of [-.53,-.27,0,.14])for(const kick of [0,1]){
   gun.aim(1.023*j/12,pitch,kick)
   const barrel=gun.muzzle.getWorldPosition(new Vector3())
   const origin=new Vector3(x,y,z),dir=barrel.sub(origin),d=dir.length()
   assert.ok(phys.trace(new Ray(origin,dir.normalize()),d)>=d-.001,'muzzle '+j+' '+pitch)
  }
 }
})

import {test} from 'node:test'
import assert from 'node:assert/strict'
import {patrolModel} from '../dist/patrol.js'
import {captureFall,animateFall} from '../dist/ragdoll.js'
import {ground} from '../dist/terrain.js'

const land={indoors:()=>false}
function run(){
 const model=patrolModel(3)
 model.root.position.set(0,ground(0,0),0)
 const d={human:true,team:3,facing:.2,x:0,z:0}
 const m={model,root:model.root,ready:.7,phase:.4,death:0,recoil:.3,walk:1,duck:.15,pitch:.1,hit:0,stride:.7,facing:.2}
 model.pose(m,.23);model.root.updateMatrixWorld(true)
 assert.ok(captureFall(d,m))
 const {mesh,advance}=animateFall(d,land,null,()=>model)
 const p=()=>mesh.skeleton.bones.flatMap(b=>[...b.position.toArray(),...b.quaternion.toArray()])
 return {d,p,advance}
}
test('Animated patrols blend into the fixed-step ragdoll with identical results at 30 Hz and 120 Hz',()=>{
 const a=run(),b=run()
 const before=a.p()
 a.advance(0);assert.deepEqual(a.p(),before)
 a.advance(1/60)
 assert.ok(a.p().every(Number.isFinite))
 assert.ok(before.some((v,i)=>a.p()[i]!==v))
 assert.ok(Math.max(...before.map((v,i)=>Math.abs(a.p()[i]-v)))<.06)
 for(let i=1;i<=15;i++)a.advance(i/30)
 for(let i=1;i<=60;i++)b.advance(i/120)
 assert.deepEqual(a.p(),b.p())
 a.advance(3);b.advance(3)
 assert.deepEqual(a.d.pose,b.d.pose);assert.equal(a.d.motion,undefined)
})

test('A v50 Field Operative restores the new hip draw once, retaining every existing joint',()=>{
 const {d}=run()
 const old=d.pose.slice(0,-10)
 const head=old.slice(0,7)
 old.splice(7,3,7120,7330,7630)
 d.pose=old.slice()
 const restore=()=>animateFall(d,land,null,()=>patrolModel(3))
 const {mesh}=restore()
 assert.equal(mesh.skeleton.bones.at(-1).name,'hips')
 assert.deepEqual(d.pose.slice(0,10),head.concat([10000,10000,10000]))
 assert.deepEqual(d.pose.slice(10,-10),old.slice(10))
 assert.deepEqual(d.pose.slice(-10),old.slice(80,90))
 const migrated=d.pose.slice()
 assert.ok(restore())
 assert.deepEqual(d.pose,migrated)
})

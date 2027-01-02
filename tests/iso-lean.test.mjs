import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,PerspectiveCamera} from '../dist/lib/three.module.min.js'
import {overheadLean,isometric} from '../dist/isometric.js'
import {collision} from '../dist/movement.js'
const p={x:0,z:22,y:0,yaw:0,stance:0,hp:100}
test('overhead lean eases toward either side, stops at a solid obstruction, and does not sneak the player around it',()=>{
 const left=overheadLean(p,0,-1,.25,()=>false),right=overheadLean(p,0,1,.25,()=>false)
 assert.ok(left<-.97&&right>.97)
 const wall=collision([{x:.30,z:22,w:.1,d:3,y:0,h:3}])
 const blocked=overheadLean(p,0,1,.25,wall.player.blocked)
 assert.ok(blocked>=0&&blocked<.45)
 assert.equal(p.x,0);assert.equal(p.z,22)
 assert.ok(overheadLean({...p,sprint:1},right,1,.25,()=>false)<.025)
 assert.ok(overheadLean(p,right,0,.25,()=>false)<.025)
})
test('Q/E lean slides the view without changing bearing, player position or middle mouse orbit',t=>{
 globalThis.document={body:{classList:{toggle(){}}}}
 t.after(()=>delete globalThis.document)
 const actor={root:new Scene()},cam=new PerspectiveCamera(70,16/9,.03,380),phys={trace:(r,n)=>n,player:{blocked:()=>false}}
 const rig=isometric(new Scene(),null,null,{actor},phys,cam,{getBoundingClientRect:()=>({left:0,top:0,width:1280,height:720})})
 const q={...p}
 for(let n=0;n<120;n++)rig.step(q,1/60,{})
 const bearing=rig.bearing,base=rig.camera.position.clone()
 for(let n=0;n<120;n++)rig.step(q,1/60,{lean:1})
 assert.equal(rig.bearing,bearing);assert.ok(rig.camera.position.distanceTo(base)>.23)
 assert.ok(q.isoLean>.99);assert.equal(q.x,p.x);assert.equal(q.z,p.z)
 for(let n=0;n<120;n++)rig.step(q,1/60,{})
 assert.ok(rig.camera.position.distanceTo(base)<.001)
 rig.orbit(.6);for(let n=0;n<120;n++)rig.step(q,1/60,{})
 assert.ok(Math.abs(rig.bearing-bearing-.6)<1e-5)
 rig.enabled=false;rig.step(q,1/60,{lean:1})
 assert.equal(q.isoLean,0)
})

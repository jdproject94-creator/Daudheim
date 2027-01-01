import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from '../dist/lib/three.module.min.js'
import {freeAim} from '../dist/free-aim.js'
import {weaponInertia} from '../dist/weapon-inertia.js'
import {guns} from '../dist/arsenal.js'
import {compatible,fittings} from '../dist/rig.js'
import {viewer} from './talon-viewer.mjs'

test('hip bores follow the reticle through two-axis turns, walking and direction changes',async t=>{
 const {eye,gun,sample}=await viewer(t)
 const inertia=weaponInertia(gun.root,{}),cam=new PerspectiveCamera(75,16/9)
 const dt=1/60,free=freeAim(),cover={free,lift:0,side:0,proximity:0,kg:3.8}
 for(const [weapon,g] of Object.entries(guns)){
  if(g.ammo==='arrows')continue
  for(const muzzle of [null,...Object.keys(fittings).filter(k=>fittings[k][0]==='muzzle'&&compatible(weapon,k))]){
   free.reset();inertia.reset()
   const p={hp:100,gear:{val:weapon},gun:'val',yaw:0,pitch:0,ads:0,lean:0,walk:1,gait:1,stance:0,sprint:0}
   let peak=0
   for(let i=0;i<90;i++){
    const yaw=p.yaw,pitch=p.pitch,dx=Math.sin(.14*i)*.012,dy=Math.cos(.13*i)*.008
    p.yaw+=dx;p.pitch+=dy
    inertia.look(dx,dy,dt);free.step(p,{},{},dt,yaw,pitch)
    cam.rotation.set(p.pitch,p.yaw,.15,'YXZ');free.project(cam)
    inertia.travel(p.yaw,dt,0,1,false,false,0,0,0,0,false)
    inertia.advance(dt,g.weightKg||1);inertia.pose(p,cover,dt)
    sample({weapon,time:i*dt,dt,walk:1,stride:i*.18,mounts:{muzzle},cover})
    const tip=gun.muzzle.getWorldPosition(new Vector3()),axis=new Vector3(0,0,-1).transformDirection(gun.receiver.matrixWorld)
    const point=tip.addScaledVector(axis,(-10-tip.z)/axis.z).project(eye)
    peak=Math.max(peak,Math.hypot(960*(point.x-free.left/50),540*(point.y-1+free.top/50)))
   }
   t.diagnostic(weapon+' '+(muzzle||'stock')+' peak error in pixels '+peak)
   assert.ok(peak<.25)
  }
 }
})

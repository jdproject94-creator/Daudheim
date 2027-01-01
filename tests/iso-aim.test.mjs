import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {isoAim} from '../dist/iso-aim.js'
import {magazine} from '../dist/ballistics.js'
import {collision} from '../dist/movement.js'
import {ground} from '../dist/terrain.js'

const vec=(...p)=>new T.Vector3(...p)
function cursorAt(point,span,yaw,offset){
 const c=new T.OrthographicCamera(-span*.9,span*.9,span/2,-span/2,.18,66)
 c.rotation.set(-.856,yaw,0,'YXZ')
 c.position.copy(point).addScaledVector(c.getWorldDirection(vec()),-34)
 c.position.add(offset)
 c.updateMatrixWorld()
 const ndc=point.clone().project(c)
 return new T.Ray(vec(ndc.x,ndc.y,-1).unproject(c),c.getWorldDirection(vec()))
}
function setup(phys,targets=[],filter){
 const p={x:0,z:0,y:0,hp:100,yaw:0,pitch:0,stance:0}
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(),flash=new T.Group()
 const sight=isoAim(scene,{actor:{rifle:'stk47',model:{flash}}},phys,cam,targets,filter)
 const laser=scene.getObjectByName('Field laser'),pos=laser.geometry.attributes.position
 function point(cursor,clipped){
  sight.step(p,cursor,true,{aim:true},1/60,clipped)
  // Simulate a movement substep before camera, cover and shooting.
  p.x+=.035;p.z-=.029
  sight.track(p)
  cam.position.set(p.x,ground(p.x,p.z)+p.y+1.67-.59*p.stance,p.z)
  cam.rotation.set(p.pitch,p.yaw,0,'YXZ')
  flash.position.copy(cam.position).addScaledVector(cam.getWorldDirection(vec()),.7)
  flash.position.y-=.09
  sight.draw(p)
 }
 return {p,cam,sight,flash,laser,pos,point}
}
function simulate(phys,targets,cam){
 const ray=new T.Ray(),sphere=new T.Sphere(),impact=vec()
 let victim
 const rounds=magazine(phys,targets,ray,(c,r)=>{
  const hit=ray.intersectSphere(sphere.set(c,r),vec())
  return hit?hit.distanceTo(ray.origin):Infinity
 },d=>ray.at(d,impact),m=>{victim=m})
 rounds.fire({velocity:600,dmg:1,pen:200,drag:0},0,cam)
 for(let i=0;i<4;i++)rounds.update(1/120)
 return {victim,impact}
}
test('projected cursor, animated muzzle laser and unspread round agree on sloped ground after moving',()=>{
 for(const slope of [-.23,0,.21]){
  const surface=new T.Plane(vec(-slope,1,0).normalize(),0)
  const phys={trace:(ray,len)=>Math.min(len,ray.distanceToPlane(surface)??Infinity)}
  const {p,cam,flash,laser,pos,point}=setup(phys)
  for(const yaw of [-2.1,0,.9,2.86])for(const zoom of [4.6,9,22])for(const dir of [-1,1]){
   p.y=dir===1?.9:0;p.stance=dir===1?1:0
   const x=zoom*.39*dir,target=vec(x,x*slope,-zoom*.33)
   point(cursorAt(target,zoom,yaw,vec(zoom*.17,0,zoom*.23*dir)))
   assert.ok(laser.visible)
   assert.equal(laser.material.color.getHex(),0xff3628)
   assert.ok(vec().fromBufferAttribute(pos,0).distanceTo(flash.position)<.0001)
   assert.ok(vec().fromBufferAttribute(pos,1).distanceTo(target)<.0001)
   const {impact}=simulate(phys,[],cam)
   assert.ok(impact.distanceTo(target)<zoom/640,JSON.stringify([impact,target,p]))
  }
 }
})
test('pick uses the same posed head volume as a round, skipping concealed contacts',()=>{
 const phys=collision([])
 const head=new T.Group(),root=new T.Group()
 root.position.set(0,0,-6);root.add(head);head.position.set(.025,1.59,0)
 const m={x:0,z:-6,human:true,hp:90,active:true,root,head}
 let seen=true
 const {point,cam,pos,p,sight}=setup(phys,[m],()=>seen)
 const cursor=cursorAt(head.getWorldPosition(vec()),8,.85,vec(2,0,-1))
 point(cursor)
 const hit=simulate(phys,[m],cam)
 assert.equal(hit.victim,m)
 assert.ok(hit.impact.distanceTo(vec().fromBufferAttribute(pos,1))<.005)
 const yaw=p.yaw
 sight.step(p,cursorAt(vec(5,0,3),8,2.2,vec()),true,{},1,undefined,false)
 assert.equal(p.yaw,yaw)
 seen=false
 point(cursor)
 assert.ok(vec().fromBufferAttribute(pos,1).y<.01)
})
test('cutaway filters cursor only, and visible obstruction stops beam and bullet at the same wall',()=>{
 const phys=collision([{x:0,y:2.3,z:-6,w:6,h:.26,d:5},{x:0,y:0,z:-3,w:3,h:2.2,d:.25}])
 const ray=new T.Ray(vec(0,12,-6),vec(0,-1,0))
 assert.ok(phys.trace(ray,15)<10)
 assert.ok(phys.trace(ray,15,undefined,(_,y)=>y>=2)>11)
 assert.ok(phys.trace(ray,15)<10)
 const {point,cam,pos,p,sight,laser}=setup(phys)
 point(cursorAt(vec(0,0,-6),8,Math.PI,vec()),(_,y)=>y>=2.3)
 const hit=simulate(phys,[],cam)
 assert.ok(Math.abs(hit.impact.z+2.875)<.001,JSON.stringify([hit.impact,p,vec().fromBufferAttribute(pos,1)]))
 assert.ok(hit.impact.distanceTo(vec().fromBufferAttribute(pos,1))<.005)
 p.reload=1;sight.draw(p);assert.ok(!laser.visible)
})

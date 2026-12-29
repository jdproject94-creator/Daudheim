import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,PerspectiveCamera,Ray,Sphere,Vector3} from '../dist/lib/three.module.min.js'
import {magazine} from '../dist/ballistics.js'

function actor(distance,props={}){
 const root=new Group(),head=new Group()
 root.position.set(3,0,7-distance)
 head.position.y=1.6
 root.add(head)
 return {x:3,z:7-distance,active:true,hp:100,human:true,head,root,...props}
}

// Compare the actual projectile sweep, impact and damage on its first substep.
function fireAcross(targets,wall=48,height=1.6){
 const cam=new PerspectiveCamera(),dt=.02,gun={velocity:600,dmg:1,pen:200,drag:0}
 cam.position.set(3,height,7)
 const ray=new Ray(cam.position.clone(),new Vector3(0,-4.905*dt,-gun.velocity).normalize())
 const shot=new Ray(),sphere=new Sphere(),point=new Vector3()
 const effects=[]
 const rounds=magazine({trace:(_,len)=>Math.min(wall,len)},targets,shot,(p,r)=>{
  return shot.intersectSphere(sphere.set(p,r),point)?point.distanceTo(shot.origin):Infinity
 },d=>effects.push(['impact',d]),(m,dmg)=>effects.push(['damage',m,dmg]),(_,d)=>effects.push(['sweep',d]))
 rounds.fire(gun,0,cam)
 rounds.update(dt)
 assert.ok(shot.equals(ray))
 assert.equal(effects[0][0],'sweep')
 return {depth:effects[0][1],hits:effects}
}

test('the round stops on the first hittable head and skips allies, hidden and downed actors',()=>{
 const target=Object.freeze(actor(6)),hidden=actor(3)
 hidden.root.visible=false
 const {depth,hits}=fireAcross([actor(9),hidden,actor(1,{active:false}),actor(2,{ally:true}),actor(4,{hp:0}),target])
 assert.ok(Math.abs(depth-(6-.197))<.001)
 assert.deepEqual(hits.slice(1),[['impact',depth],['damage',target,3.3]])
})

test('cover stops rounds while a torso in front of it still takes a shot',()=>{
 const target=actor(6)
 target.head.position.z=-.7
 const {depth,hits}=fireAcross([target],5)
 assert.equal(depth,5)
 assert.deepEqual(hits.slice(1),[['impact',5]])
 const torso=fireAcross([target],6.5,1.425)
 assert.ok(torso.depth<6.5)
 assert.deepEqual(torso.hits.slice(1),[['impact',torso.depth],['damage',target,1]])
})

test('rotor and posed stag hits stop a round before the next actor',()=>{
 const drone=actor(5,{type:'drone',drone:true,human:false,radius:.15,rotors:[]})
 drone.rotors.push(drone.head)
 const {depth,hits}=fireAcross([actor(8),drone])
 assert.ok(Math.abs(depth-(5-.14))<.001)
 assert.deepEqual(hits.slice(1),[['impact',depth],['damage',drone,1]])
 let dissolved=0
 const stag=actor(4,{stag:true,sweep:ray=>ray.direction.z<0?3.7:Infinity,dissolve:()=>dissolved++})
 assert.deepEqual(fireAcross([drone,stag]),{depth:3.7,hits:[['sweep',3.7]]})
 assert.equal(dissolved,1)
})

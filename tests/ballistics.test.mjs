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

// Match the gravity-adjusted direction of the first substep for exact
// comparisons. A sight query on a round in flight must not change its path.
function fireAcross(targets,wall=48,height=1.6){
 const cam=new PerspectiveCamera(),dt=.02,gun={velocity:600,dmg:1,pen:200,drag:0}
 cam.position.set(3,height,7)
 const ray=new Ray(cam.position.clone(),new Vector3(0,-4.905*dt,-gun.velocity).normalize())
 const shot=new Ray(),sphere=new Sphere(),point=new Vector3()
 const effects=[],traces=[]
 const rounds=magazine({trace:(_,len)=>{traces.push(len);return Math.min(wall,len)}},targets,shot,(p,r)=>{
  effects.push('test')
  return shot.intersectSphere(sphere.set(p,r),point)?point.distanceTo(shot.origin):Infinity
 },d=>effects.push(['impact',d]),(m,dmg)=>effects.push(['damage',m,dmg]),(_,d)=>effects.push(['sweep',d]))
 const before=ray.clone(),previous=shot.clone()
 rounds.fire(gun,0,cam)
 const depth=rounds.aimDepth(ray,wall)
 assert.equal(rounds.aimDepth(ray,0),0)
 assert.deepEqual(traces,[])
 assert.equal(rounds.aimDepth(ray),depth)
 assert.deepEqual(traces,[141])
 const miss=new Ray(cam.position.clone(),new Vector3(1,0,0))
 assert.equal(rounds.aimDepth(miss,wall),wall)
 assert.ok(ray.equals(before)&&shot.equals(previous))
 assert.deepEqual(effects,[])
 rounds.update(dt)
 assert.ok(shot.equals(before))
 const hits=effects.filter(Array.isArray)
 assert.deepEqual(hits[0],['sweep',depth])
 return {depth,hits}
}

test('sight stops on the first hittable head and skips allies, hidden and downed actors',()=>{
 const target=Object.freeze(actor(6)),hidden=actor(3)
 hidden.root.visible=false
 const {depth,hits}=fireAcross([actor(9),hidden,actor(1,{active:false}),actor(2,{ally:true}),actor(4,{hp:0}),target])
 assert.ok(Math.abs(depth-(6-.197))<.001)
 assert.deepEqual(hits.slice(1),[['impact',depth],['damage',target,3.3]])
})

test('cover caps convergence while a torso in front of it still takes a shot',()=>{
 const target=actor(6)
 target.head.position.z=-.7
 const {depth,hits}=fireAcross([target],5)
 assert.equal(depth,5)
 assert.deepEqual(hits.slice(1),[['impact',5]])
 const torso=fireAcross([target],6.5,1.425)
 assert.ok(torso.depth<6.5)
 assert.deepEqual(torso.hits.slice(1),[['impact',torso.depth],['damage',target,1]])
})

test('rotor and posed stag sweeps participate in aiming without applying effects',()=>{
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

test('only the sight skips poses beside, behind or past the clear segment',()=>{
 const side=actor(5),behind=actor(-6),far=actor(11)
 side.x=side.root.position.x=10
 let reads=0
 for(const {head} of [side,behind,far]){
  const world=head.getWorldPosition.bind(head)
  head.getWorldPosition=p=>{reads++;return world(p)}
 }
 const targets=[actor(5),side,behind,far]
 const ray=new Ray(new Vector3(3,1.6,7),new Vector3(0,0,-1))
 const rounds=magazine({},targets)
 assert.ok(rounds.aimDepth(ray,141)<5)
 assert.equal(reads,0)
 fireAcross(targets)
 assert.equal(reads,3)
 // Between movement and posing, the model may still occupy its old spot.
 const moved=actor(6)
 moved.x+=10
 assert.ok(magazine({},[moved]).aimDepth(ray,141)<6)
})

test('the full range sight retains corner contacts on diagonal and vertical rays',()=>{
 const target=actor(0),rounds=magazine({},[target])
 const ray=new Ray(new Vector3(3,1.6,7),new Vector3(1,0,-1).normalize())
 for(const direction of [ray.direction,new Vector3(0,1,0)]){
  ray.direction.copy(direction)
  const center=ray.at(140,new Vector3())
  // At the corner of the XZ padding the root is over 4 m off the line.
  target.x=center.x+2.99;target.z=center.z+2.99
  target.root.position.set(target.x,center.y-1.6,target.z)
  target.head.position.set(-2.99,1.6,-2.99)
  assert.ok(Math.abs(rounds.aimDepth(ray,141)-(140-.197))<1e-8)
 }
})

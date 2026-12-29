import test from 'node:test'
import assert from 'node:assert/strict'
import {MeshBVH} from 'three-mesh-bvh'
import {Group,MeshPhongMaterial,Vector3,Triangle,Matrix4} from '../dist/lib/three.module.min.js'
import {supportHand} from '../dist/field-arms.js'
import {stkModel,stkOptic,stkGlassHeight,stkGlassZ} from '../dist/stk-model.js'
import {sampleStK,stkPose} from '../dist/stk-motion.js'
import {stkStroke} from '../dist/stk-cycle.js'
import {guns,stkTactical} from '../dist/arsenal.js'

const V=(...p)=>new Vector3(...p)
const near=(a,b)=>assert.ok(a.distanceTo(b)<1e-5,a.toArray()+' vs '+b.toArray())
function rig(){
 const base=new Group(),gun=new Group(),parts=stkModel(gun)
 const left=supportHand(gun,Array.from({length:5},()=>new MeshPhongMaterial()),false,true)
 const model={...parts,left}
 function sample(t,empty=true,inspect=false){
  base.position.setScalar(0);base.quaternion.identity()
  sampleStK(base,model,inspect?0:t/(empty?guns.stk47.reload:stkTactical),inspect,t,0,empty)
  gun.updateMatrixWorld(true)
  return {base,wrist:left.socket}
 }
 return {...parts,hand:left.hand,sample}
}
test('Paddle unlocks before extraction. Both magazines pivot around the front lip',()=>{
 const {sample,release,mag,hand}=rig(),front=V(0,-5.7,-16.13)
 for(const empty of [false,true]){
  sample(.48,empty)
  assert.equal(release.rotation.x,.31)
  assert.equal(mag.rotation.x,0)
  for(const t of [.51,.54,.56,1.49,1.54,1.59,1.62]){
   sample(t,empty)
   assert.ok(mag.rotation.x>0)
   near(mag.localToWorld(front.clone()),front)
   near(hand.position,mag.localToWorld(V(0,-15.2,-14.5)))
  }
  sample(1.58,empty)
  assert.ok(release.rotation.x>0&&release.rotation.x<.31)
  sample(1.66,empty)
  assert.equal(release.rotation.x,0)
  assert.equal(mag.rotation.x,0)
  near(mag.position,V())
 }
})
test('The empty reload uses the Talon cant and keeps the hand seated through the pull',()=>{
 const {sample,hand}=rig()
 // The hand moves up from the seated magazine while the rifle stays canted.
 // Only the short tug moves the rifle before it settles back into the grip.
 for(const t of [1.82,1.94,2.03,2.13,2.19,2.24,2.28]){
  const {base,wrist}=sample(t)
  const {rack}=stkPose(t,true)
  near(base.position,V(-1.25-.55*rack,-2.5-.36*rack,-4.25+1.13*rack))
  near(V().setFromEuler(base.rotation),V(-.047-.023*rack,.287-.045*rack,-.25-.053*rack))
  if(t>=1.99){
   const palm=V(),p=hand.children[0].geometry.attributes.position
   for(let i=63;i<71;i++)palm.add(V().fromBufferAttribute(p,i))
   assert.ok(Math.abs(palm.multiplyScalar(.125).distanceTo(wrist)-10.12)<1e-5)
  }
 }
 sample(1.872) // Halfway between magazine and handle.
 near(hand.position,V(-8.4,-8.4,-18.65))
})
test('Support thumb contacts the released paddle and the index follows the left handle until release',()=>{
 const {sample,release,bolt,hand}=rig()
 const glove=hand.children[0].geometry.attributes.position
 const {index,attributes:{position}}=release.geometry
 const tri=new Triangle(),v=V(),nearest=V()
 for(const t of [.4,.45,.48,.51]){
  sample(t)
  let gap=Infinity
  for(let j=0;j<index.count;j+=3){
   tri.a.fromBufferAttribute(position,index.getX(j))
   tri.b.fromBufferAttribute(position,index.getX(j+1))
   tri.c.fromBufferAttribute(position,index.getX(j+2))
   // Last four six-sided thumb rings include their shared UV seam.
   for(let i=glove.count-28;i<glove.count;i++){
    v.fromBufferAttribute(glove,i).applyMatrix4(hand.matrix)
    release.worldToLocal(v)
    gap=Math.min(gap,v.distanceTo(tri.closestPointToPoint(v,nearest)))
   }
  }
  assert.ok(gap<.15,'thumb gap in cm at '+t+'s = '+gap)
 }
 for(const [t,inspect] of [[1.99,false],[2.12,false],[2.19,false],[2.24,false],[17.4,true],[17.6,true],[17.74,true]]){
  sample(t,true,inspect)
  near(hand.position,bolt.localToWorld(V(-4,2,-10.8)))
 }
 sample(2.295)
 assert.equal(bolt.position.z,0)
 assert.ok(hand.position.x<-4&&hand.position.z>-10.8+stkStroke*.89)
 sample(0)
 near(hand.position,V(0,0,-34))
 assert.equal(hand.quaternion.w,1)
})
test('Glove arcs clear receiver and optic on entry and return, including reverse seeks',()=>{
 const {hand,sample}=rig()
 const p=hand.children[0].geometry.attributes.position,v=V(),scratch={}
 for(const [start,end,empty,inspect] of [[1.74,2.65,true,false],[1.74,stkTactical,false,false],[16.72,18.24,false,true]]){
  for(let frame=0;frame<=120;frame++){
   const t=end-(end-start)*frame/120
   sample(t,empty,inspect)
   const s=stkPose(inspect?0:t,empty,inspect,t,0,scratch)
   if(!empty&&!inspect)assert.equal(s.rack,0)
   if(s.latch===1&&s.rack===1)assert.equal(s.follow,1)
   for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).applyMatrix4(hand.matrix)
    if(v.z<=-21.5||v.z>=8.1)continue
    const receiver=Math.abs(v.x)<1.83&&v.y>-5.55&&v.y<.75
    const cover=Math.abs(v.x)<2.45&&v.y>=.75&&v.y<3.65
    const optic=v.z>-12.1&&v.z<-2.1&&Math.abs(v.x)<2.58&&v.y>4&&v.y<10
    if(receiver||cover||optic)assert.fail('glove intersection at '+t+'s, vertex '+i)
   }
  }
 }
})

// Compare actual triangles after skinning. A socket distance alone cannot
// catch a fingertip cutting through the side of the knob on the return.
test('StK palm and all five digits clear the weapon through the complete exchange and inspection',()=>{
 const {hand,sample,...parts}=rig(),optic=new Group()
 optic.position.set(0,stkGlassHeight,stkGlassZ)
 hand.parent.add(optic)
 parts.optic=stkOptic(optic).housing
 const tree=g=>new MeshBVH(g,{indirect:true})
 const glove=tree(hand.children[0].geometry)
 const objects=Object.values(parts).map(m=>[m,tree(m.geometry)])
 const matrix=new Matrix4()
 const intersectsTriangles=(a,b)=>a.intersectsTriangle(b)
 // Sample the short pad release at higher resolution as the hand
 // crosses the last pressed rib on the way to the charging knob.
 for(const [start,end,empty,inspect,hz=120] of [[0,guns.stk47.reload,true,false],[1.74,stkTactical,false,false],[16.72,18.24,false,true],[1.74,1.81,true,false,600]]){
  const n=Math.ceil((end-start)*hz)
  for(let i=0;i<=n;i++){
   const t=start+(end-start)*i/n
   sample(t,empty,inspect)
   glove.refit()
   for(const [part,other] of objects){
    matrix.copy(hand.matrixWorld).invert().multiply(part.matrixWorld)
    assert.ok(!glove.bvhcast(other,matrix,{intersectsTriangles}),part.name+' crossed the glove at '+t)
   }
  }
 }
})

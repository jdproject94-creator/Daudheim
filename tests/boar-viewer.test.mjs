import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from '../dist/lib/three.module.min.js'
import {fauna} from '../dist/inspect-fauna.js'

const boar=()=>fauna.find(e=>e.id==='boar').create()
const views=[.56,.76,1.33,1.92,3.6]

// Match the stage's 30° lens and orbit basis. Project the actual deformed
// mesh, including the ear tips, toes and tail, at every review orientation.
function lens(detail,aspect){
 const {at,distance,aspect:width,yaw,pitch}=detail
 const camera=new PerspectiveCamera(30,aspect,.01,100)
 camera.position.setFromSphericalCoords(distance/Math.min(1,aspect/width),Math.PI/2-pitch,yaw)
 camera.position.add(new Vector3(...at));camera.lookAt(...at)
 camera.updateMatrixWorld()
 return camera
}
test('wild boar stays in frame through both attacks and all movement clips',()=>{
 const model=boar(),v=new Vector3(),world=new Vector3()
 for(const clip of ['Idle','Walk','Gallop','Charge','Tusk toss']){
  const cameras=model.angles.flatMap(view=>views.map(aspect=>({view,aspect,camera:lens(model.camera(clip,view),aspect),x:0,y:0})))
  for(let j=0;j<=24;j++){
   model.pose(clip,model.clips[clip]*j/24)
   model.root.updateMatrixWorld(true)
   model.root.traverseVisible(o=>{
    if(!o.isMesh)return
    const p=o.geometry.attributes.position
    for(let i=0;i<p.count;i++){
     world.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld)
     for(const a of cameras){
      v.copy(world).project(a.camera)
      a.x=Math.max(a.x,Math.abs(v.x))
      a.y=Math.max(a.y,Math.abs(v.y))
     }
    }
   })
  }
  for(const {view,aspect,x,y} of cameras)assert.ok(x<.93&&y<.93&&Math.max(x,y)>.45,clip+" "+view+" "+aspect+" "+x+" "+y)
 }
})
test('boar audition separates thrust and impact events and crosses markers once',()=>{
 const model=boar(),events=[]
 const sound={boar:id=>events.push(id)}
 for(const [clip,start,land] of [['Charge','charge','impact'],['Tusk toss','gore','step']]){
  const d=model.clips[clip]
  events.length=0
  for(let i=0;i<60;i++)model.audition(sound,clip,d,d*i/60,d*(i+1)/60)
  assert.equal(events[0],start)
  assert.equal(events.filter(id=>id===land).length,1)
  assert.equal(events.filter(id=>id===start).length,1)
  assert.equal(model.markers[clip].length,4)
 }
})

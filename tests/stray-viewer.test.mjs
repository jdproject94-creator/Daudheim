import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from '../dist/lib/three.module.min.js'
import {fauna} from '../dist/inspect-fauna.js'
import {biteRate} from '../dist/stray-motion.js'

const dog=()=>fauna.find(e=>e.id==='dog').create()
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
test('the six reference poses, strike contact and intervening frames stay inside portrait and landscape views',()=>{
 const model=dog(),duration=model.clips.Bite,stages=model.markers.Bite
 assert.equal(duration,1/biteRate)
 assert.deepEqual(stages.map(([label])=>label),['Ready','Wind-up','Leap','Strike','Land','Recovery'])
 assert.deepEqual(model.angles.slice(1),['Front','Left','Back','Right'])
 const frames=new Set([...stages.map(row=>row[1]),.55,...Array.from({length:41},(_,i)=>i/40)])
 const v=new Vector3(),world=new Vector3()
 for(const clip of ['Idle','Bite']){
  const cameras=model.angles.flatMap(view=>views.map(aspect=>({view,aspect,camera:lens(model.camera(clip,view),aspect),x:0,y:0})))
  for(const f of frames){
   model.pose(clip,model.clips[clip]*f)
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
  for(const {view,aspect,x,y} of cameras){
   assert.ok(x<.877&&y<.843,clip+' '+view+' '+aspect+' frame bounds '+x+', '+y)
   assert.ok(Math.max(x,y)>.5,clip+' '+view+' '+aspect+' too small')
  }
 }
})
test('stray auditions use the combat cue clock and suppress repeated barks on a short loop',()=>{
 const m=dog(),heard=[],sound={stray(id){heard.push(id)}}
 const d=m.clips.Bite
 m.audition(sound,'Bite',d,0,.3*d,100)
 assert.deepEqual(heard,['windup'])
 m.audition(sound,'Bite',d,.3*d,.96*d,680)
 m.audition(sound,'Bite',d,.96*d,d,710)
 assert.deepEqual(heard,['windup','snap','land'])
 const g=m.clips.Gallop
 for(let i=0;i<5;i++)m.audition(sound,'Gallop',g,i?.91*g:0,.07*g,1000+i*g*1000)
 assert.equal(heard.filter(x=>x==='bark').length,1)
 for(const [clip,id] of [['Walk','pant'],['Idle','growl'],['Flinch','hurt'],['Death','death']]){
  m.audition(sound,clip,m.clips[clip],0,.02,4300)
  assert.equal(heard.at(-1),id)
 }
})

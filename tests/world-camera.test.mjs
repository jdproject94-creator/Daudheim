import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {FieldScene} from '../dist/field-scene.js'
import {landscapeSteps} from '../dist/land.js'
import {finishSteps} from '../dist/loading-steps.js'
import {conditions} from '../dist/sector.js'
import {anomalies} from '../dist/anomalies.js'

function canvas(t){
 const {document,Path2D}=globalThis
 const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
 const ctx=new Proxy({createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
  createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,measureText:()=>({width:20})
 },{get:(o,k)=>o[k]??(()=>{})})
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 globalThis.Path2D=class {}
 t.after(()=>{Object.assign(globalThis,{document,Path2D})})
}

// Build the shipping landscape directly. Supply only the drawing surface for
// its procedural textures. Check the submitted mesh ranges without a GPU.
test('terrain, scenery, forest and weather follow the lens while the lamp stays with aim',t=>{
 canvas(t)
 const scene=new FieldScene(),aim=new T.PerspectiveCamera(65,1,.045,192),view=aim.clone()
 aim.position.set(0,1.67,0)
 view.position.set(.014,1.66,.02)
 const land=finishSteps(landscapeSteps(scene,view,true,true,aim))
 const {torch,U,sun,spot}=land.illumination
 const [sky,,floor]=land.outdoors
 const terrain=floor.getObjectByName('Dornwald sandstone uplands').geometry
 const masonry=[]
 scene.traverse(o=>{if(o.geometry?.userData?.offlineIndex)masonry.push(o.geometry)})
 assert.ok(masonry.length)
 const climate={...conditions(0),rain:0,pale:0,puddles:0,cinder:0}
 function frame(yaw){
  view.rotation.y=yaw
  land.update(2,0,true,false,climate)
  assert.ok(sky.position.equals(view.position))
  assert.equal(land.walls.treeView.x,view.position.x)
  assert.equal(land.walls.treeView.z,view.position.z)
  assert.ok(U.handOrigin.value.equals(aim.localToWorld(torch.position.clone())))
  assert.ok(terrain.drawRange.count>0)
  return {
   floor:terrain.index.array.slice(0,terrain.drawRange.count),
   town:masonry.map(g=>g.drawRange.count)
  }
 }
 const front=frame(0),back=frame(Math.PI)
 assert.notDeepEqual(back.floor,front.floor)
 assert.notDeepEqual(back.town,front.town)
 assert.deepEqual(frame(0),front)
 // Turning the gameplay eye alone must not select a new batch or upload
 // the stationary terrain again. Only the rendered view drives culling.
 const version=terrain.index.version
 aim.rotation.y=Math.PI
 assert.deepEqual(frame(0),front)
 assert.equal(terrain.index.version,version)
 const room=land.rooms.find(r=>r.name==='Feast Hall')
 const ash=scene.getObjectByName('Valley ash and cinders')
 aim.position.set(room.doorX+1,1.67,room.doorZ)
 climate.cinder=1
 for(const offset of [1,-1,1]){
  view.position.set(room.doorX+offset,1.85,room.doorZ)
  land.update(2,0,true,false,climate)
  assert.equal(ash.visible,offset>0)
 }
 const renderer={shadowMap:{render(){}},getDrawingBufferSize:v=>v.set(640,360)}
 land.illumination.bind(renderer)
 land.illumination.update(2)
 for(const light of [sun,spot,torch])light.shadow.map={}
 view.rotation.y=.5
 land.illumination.update(2.001)
 assert.ok(sun.shadow.needsUpdate)
 assert.equal(torch.shadow.needsUpdate,false)
 aim.rotation.y+=.5
 land.illumination.update(2.002)
 assert.ok(torch.shadow.needsUpdate)

 const {zoneRange}=sky.material.uniforms
 assert.equal(zoneRange,land.waterFX.material.uniforms.zoneRange)
 view.position.set(0,25,1320)
 land.update(3,0,false,false,climate)
 assert.equal(zoneRange.value.z,.85)
 assert.equal(zoneRange.value.x,1.15)
 // Normal view now streams distant terrain and trees, without optic zoom.
 const originalFog=climate.fog
 view.position.set(0,3,0);view.rotation.y=0;view.fov=65;view.far=384
 view.position.opticZoom=0;view.updateProjectionMatrix()
 land.update(3.1,0,false,false,{...climate,fog:.011,warm:0})
 assert.ok(land.walls.treeView.far>=256)
 assert.ok(land.walls.treeView.fadeEnd>land.walls.treeView.fadeStart)
 assert.ok(floor.children.some(o=>o.name==='Distant highlands'&&o.visible&&o.geometry.drawRange.count>0))
 land.update(3.2,0,false,false,{...climate,fog:.045,warm:0})
 assert.ok(land.walls.treeView.far<100)
 climate.fog=originalFog
 view.position.set(0,25,1320);land.update(3.3,0,false,false,climate)
 const framing=zoneRange.value.clone()
 view.position.y+=1
 view.rotation.y+=Math.PI
 view.fov=32
 view.updateProjectionMatrix()
 land.update(4,0,false,false,climate)
 assert.ok(framing.equals(zoneRange.value))
})

test('turning culls distant Wunders without changing contact or sound',t=>{
 canvas(t)
 const scene=new FieldScene(),view=new T.PerspectiveCamera(65,1,.045,192)
 view.position.set(400,1.85,200)
 const fields=[{x:400,z:200,variant:0},{x:400,z:286,variant:1}]
 const heard=[]
 const simulate=anomalies(scene,{fields},{fields:list=>heard.push(list.length)},null,null,view)
 const p={x:400,z:200,elapsed:1,hp:100}
 for(const field of fields)field.drift=0
 for(const yaw of [0,Math.PI,0]){
  view.rotation.y=yaw
  simulate(p,1)
  assert.equal(scene.children.filter(o=>o.name==='Wunder'&&o.visible).length,yaw?2:1)
  assert.equal(p.hazard,fields[0].core)
 }
 assert.deepEqual(heard,[2,2,2])
})

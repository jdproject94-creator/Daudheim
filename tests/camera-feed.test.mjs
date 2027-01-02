import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {feedName,feedReadout,sensorResponse} from '../dist/camera-feed.js'
import {viewSwitch,viewFeedSignal} from '../dist/view-switch.js'
import {settings} from '../dist/gear.js'
import {ashPrint} from '../dist/ash-print.js'

test('opt in without a hotkey and follow the recorder through interruptions',()=>{
 const node={hidden:true,firstElementChild:{},lastElementChild:{}},draw=feedReadout(node)
 const p={hp:90,firstTape:2,recorder:{total:1}},saved=structuredClone(p)
 assert.match(settings({}),/id="cameraFeed"><option value="off" selected/)
 assert.match(settings({cameraFeed:true}),/id="cameraFeed">.*value="on" selected/)
 draw(p,{})
 assert.ok(node.hidden)
 for(const viewMode of ['first','isometric']){
  for(const state of [{},{firstTape:1},{recorder:null},{inMessel:true},{opening:true},{swap:true},{scene:{}},{fall:true},{hp:0}]){
   draw({...p,...state},{cameraFeed:true,viewMode})
   assert.equal(!node.hidden&&node.lastElementChild.textContent==='REC',!Object.keys(state).length)
   assert.equal(node.firstElementChild.textContent,feedName(viewMode==='isometric'))
  }
 }
 draw(p,{cameraFeed:false})
 assert.ok(node.hidden)
 assert.deepEqual(p,saved)
})
test('the existing handoff identifies the camera at each side of the covered frame',()=>{
 let mode='first',labels=[]
 const sw=viewSwitch({allowed:()=>true,read:()=>mode,apply:m=>mode=m,prepare(){},finish(){},paint(){},
  signal:(phase,to)=>labels.push(viewFeedSignal(phase,to,true).feed)})
 for(let t of [0,500]){
  sw.request(t);sw.before(t+108);sw.after(t+109);sw.before(t+308)
  assert.equal(sw.busy,false)
 }
 assert.deepEqual(labels,[false,true,true,false].map(feedName))
})
test('the field exposure response settles and reduced motion freezes temporal noise',()=>{
 const update=sensorResponse(),v=new T.Vector2()
 update(v,1,1,0,false,false)
 update(v,1.1,1,0,true,false)
 assert.ok(v.y<0&&v.y>-.018)
 for(let i=2;i<25;i++)update(v,1+i*.1,1,0,true,false)
 assert.ok(Math.abs(v.y)<.0001)
 update(v,4,1,1,false,true)
 assert.deepEqual(v.toArray(),[0,0])
})
test('both projections reuse the final pass, with the original shader restored on disable',()=>{
 const cfg={softWobble:true},renderer={setClearColor(){},setRenderTarget(){},clear(){},render(){}}
 let mat
 const fx=ashPrint(renderer,cfg,{enabled:()=>true,render(s,c,w,d,m){mat=m;return true}})
 fx.resize(640,360)
 const draw=c=>fx.draw(new T.Scene(),c,null,null,1,null,{t:5})
 const eye=new T.PerspectiveCamera()
 draw(eye)
 const base=mat
 assert.equal(base.defines.CAMERA_FEED,undefined)
 cfg.cameraFeed=true
 draw(eye)
 const feed=mat
 assert.equal(mat.defines.CAMERA_FEED,1)
 assert.equal(mat.uniforms.parallelView.value,false)
 draw(new T.OrthographicCamera())
 assert.equal(mat,feed)
 assert.equal(mat.uniforms.parallelView.value,true)
 cfg.cameraFeed=false
 draw(eye)
 assert.equal(mat,base)
 fx.dispose()
})
test('projection handoff blends for 150 ms without moving the projection or fading on toggles',()=>{
 const v=new T.Vector3(),sample=sensorResponse()
 const read=(t,drone,reduced=false)=>{sample(v,t,1,0,false,reduced,drone);return v.z}
 assert.equal(feedName(false),'MIMIR F-42 | FIELD CAM')
 assert.equal(read(0,false),0)
 assert.equal(read(.1,true),0)
 assert.ok(Math.abs(read(.175,true)-.5)<1e-6)
 assert.equal(read(.26,true),1)
 assert.equal(read(.3,false),1)
 assert.ok(Math.abs(read(.375,false)-.5)<1e-6)
 assert.equal(read(.46,false),0)
 assert.equal(read(.48,true,true),1)
 assert.equal(read(5,false),0)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {OrthographicCamera,Vector3} from '../dist/lib/three.module.min.js'
import {doorLabelModel,indexDoorLabels,doorLabels} from '../dist/iso-door-labels.js'
import {portals} from '../dist/interior-cutaway.js'
const flat=()=>0
function camera(span=12){
 const c=new OrthographicCamera(-span*.8,span*.8,span*.5,-span*.5,.18,70)
 c.position.set(0,25,25);c.lookAt(0,0,0);c.updateProjectionMatrix();c.updateMatrixWorld(true)
 return c
}
const at=(x,z,name='The Ninth Horn',room={})=>({x,z,root:{},room:{name,x,z,w:4,d:4,...room}})
const player={x:0,y:0,z:0}
test('spatial index returns nearby real entrances on either side of cell seams; sealed rooms excluded',()=>{
 const doors=[at(2.9,0),at(-4.8,0),at(50,50),at(0,0,'Locked',{sealed:true})]
 assert.deepEqual(indexDoorLabels(doors)(player).map(q=>q.d),[2.9,4.8])
 assert.ok(indexDoorLabels(doors)({x:-7,z:0}).some(q=>q.door===doors[1]))
})
test('closed and open moving door states share stable projected labels, fade with approach distance and rotate correctly',()=>{
 const door=at(2.2,1),c=camera(),model=doorLabelModel([door],(_,len)=>len,flat)
 const initial=model.step(player,c,0)[0]
 assert.equal(initial.text,'The Ninth Horn');assert.equal(initial.kind,'DOOR')
 const anchor=new Vector3(2.2,2.48,1).project(c)
 assert.ok(Math.abs(initial.x-(50+50*anchor.x))<1e-8)
 assert.ok(Math.abs(initial.y-(50-50*anchor.y))<1e-8)
 door.amount=1
 assert.deepEqual(model.step(player,c,.15)[0],initial)
 c.position.set(25,25,0);c.lookAt(0,0,0);c.updateMatrixWorld(true)
 const rotated=model.step(player,c,.016)[0]
 assert.notEqual(rotated.x,initial.x)
 assert.ok(Math.abs(rotated.x-(50+50*new Vector3(2.2,2.48,1).project(c).x))<1e-8)
 const distant={x:-2.65,y:0,z:1},faint=model.step(distant,c,.2)[0]
 assert.ok(faint.opacity<.5&&faint.opacity>0)
 assert.equal(model.step({x:-5.3,y:0,z:1},c,.2).length,0)
})
test('unrelated physical wall blocks the door locator, while a leaf at the doorway does not',()=>{
 const door=at(3,0),c=camera()
 let wall=1.3,traceCalls=0
 const model=doorLabelModel([door],(ray,len)=>{
  traceCalls++
  return ray.origin.y<2?Math.min(wall,len):len
 },flat)
 assert.equal(model.step(player,c,0).length,0)
 wall=2.7
 assert.equal(model.step(player,c,.13).length,1,'own closed door lies beyond trimmed proof ray')
 const calls=traceCalls
 for(let i=0;i<5;i++)model.step(player,c,.016)
 assert.equal(traceCalls,calls,'no fresh obstruction scan per frame')
 model.clear();model.step(player,c,0)
 assert.ok(traceCalls>calls)
 const blockedCamera=doorLabelModel([door],(ray,len)=>ray.origin.y>2?Math.min(2,len):len,flat)
 assert.equal(blockedCamera.step(player,c,0).length,0,'unrelated foreground building occludes label')
})
test('labels are bounded and use same live hall, freight and flap portal data',()=>{
 const hall=at(2,0)
 const freight={name:'Longhouse Logistics',freight:true,x:0,z:0,w:6,d:6,doorX:3,doorZ:0}
 const fstate={name:'Cargo receiving',x:-3,z:0,amount:0}
 const tent={name:'Shelter',fly:'tent',x:0,z:4,w:3,d:3,doorX:0,doorZ:2.5}
 const land={rooms:[hall.room,freight,tent],freight:{entries:[fstate]}}
 const flap={room:tent,amount:1}
 const doors=portals(land,{doors:[hall]},{doors:{entries:[flap]}})
 assert.ok(doors.includes(hall));assert.equal(doors[1].state,fstate);assert.equal(doors[2].flap,true)
 const markers=doorLabelModel(doors.concat(at(3,3),at(-3,-3),at(0,-4)),(_,len)=>len,flat).step(player,camera(),0)
 assert.ok(markers.length<=3)
 assert.ok(markers.some(m=>m.kind==='DOOR'))
 assert.ok(markers.some(m=>m.kind==='FLAP')||markers.some(m=>m.text==='Cargo receiving'))
})
test('the HUD pool clears on mode exit without creating or moving DOM nodes',()=>{
 const root={children:Array.from({length:3},()=>({style:{},hidden:false}))}
 globalThis.document={getElementById:id=>id==='isoDoorLabels'?root:null}
 try{
  const view=doorLabels({rooms:[]},null,null,{trace:(_,len)=>len})
  view.draw(player,camera(),.016,false)
  assert.ok(root.children.every(el=>el.hidden))
  view.draw(player,camera(),.016,true)
  assert.ok(root.children.every(el=>el.hidden))
 }finally{delete globalThis.document}
})

import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {viewLighting} from '../dist/view-light.js'
import {travelStep} from '../dist/movement.js'
import {conditions} from '../dist/sector.js'
import {rainCover} from '../dist/rain-cover.js'
import {tavern} from '../dist/tavern.js'
import {person} from '../dist/appearance.js'
import {residents} from '../dist/hearth-stories.js'

test('the returning patrol has three distinct grounded seats, conversations and continuous roof cover',()=>{
 const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
 const ctx=new Proxy({createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
  createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,measureText:()=>({width:20})
 },{get:(o,k)=>o[k]??(()=>{})})
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 globalThis.Path2D=class {}
 const scene=new T.Scene(),walls=[],bar=tavern(scene,walls)
 const tile=rainCover(scene,{},[])
 tile.bind()
 tile.update({x:4.76,z:18.36})
 // Cross the edge of the real canopy and step back into the open.
 const walker={x:0,z:18.36,y:0,yaw:0,stance:0,climate:conditions(720)}
 const land={indoors:()=>null,shelterMap:tile}
 for(const [x,pace] of [[0,.8],[3.6,1],[0,.8]]){
  walker.x=x
  assert.equal(travelStep(walker,land,1,0,1,false,{}).speed,pace)
 }
 const visitors=[]
 bar.root.traverse(o=>{
  const c=o.userData.contact
  if(!c?.returning)return
  visitors.push(person(c))
  assert.ok(c.seated)
  assert.ok(Math.abs(new T.Box3().setFromObject(o,true).min.y)<.005)
  assert.ok(tile.at(o.position.x,o.position.z)>2.26)
  assert.match(residents[c.name][0],/Altland/)
 })
 assert.equal(visitors.length,3)
 for(const key of ['name','face','hair'])assert.equal(new Set(visitors.map(v=>v[key])).size,3)
 const shelter=bar.root.getObjectByName('Eighth Horn · courtyard shelter')
 assert.ok(shelter.geometry.attributes.position.count/3<580)
 assert.equal(shelter.material.map.minFilter,T.NearestFilter)
 assert.ok(walls.every(w=>!(Math.abs(w.x-3.62)<.35+w.w/2&&Math.abs(w.z-22.73)<.35+w.d/2)))
})
test('view lights track the player yaw, bound close spill and respond to roofs, weather, muzzle flash and darkness',()=>{
 const scene=new T.Scene(),cam=new T.PerspectiveCamera()
 const U={blod:{value:0},skyKey:{value:new T.Vector3(0,1,0)},practicalLight:{value:[new T.Vector4(1,.3,.12,4)]},reflectionLamps:{value:[new T.Vector3(1,0,0)]}}
 const hemi=new T.HemisphereLight(),sun=new T.DirectionalLight(),muzzle=new T.PointLight(0xffb165,0)
 const tick=viewLighting(scene,cam,{U,hemi,sun,torch:{intensity:0},muzzle,slots:[{distance:6,decay:1.9}]},{update(){},covered(){return false}})
 const [sky,key,flash,local]=scene.children
 tick(0,false)
 const day=sky.intensity,lit=key.intensity
 assert.ok(local.position.x>1)
 cam.rotation.y=Math.PI
 tick(.04,false)
 assert.ok(local.position.x<-1)
 cam.position.set(1.09,.19,-.44)
 tick(.08,false)
 assert.ok(local.intensity>0&&local.intensity<8)
 hemi.intensity=.62
 U.blod.value=1
 tick(.11,false)
 assert.ok(sky.intensity<day&&sky.color.r>sky.color.b)
 tick(.15,true)
 assert.ok(key.intensity<lit&&key.intensity>lit*.2)
 muzzle.intensity=4
 tick(.94,true)
 assert.ok(key.intensity<lit*.2&&flash.intensity>0)
 U.practicalLight.value[0].w=0
 tick(1,true)
 assert.equal(local.intensity,0)
})

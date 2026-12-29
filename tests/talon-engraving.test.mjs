import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Raycaster,Vector3,NearestFilter} from '../dist/lib/three.module.min.js'
import {talonModel} from '../dist/talon-model.js'

test('Talon markings read forward on both flanks, flush with the receiver',()=>{
 const {body}=talonModel(new Group())
 const map=body.material.map
 assert.equal(map.magFilter,NearestFilter)
 assert.equal(map.image.width,256)
 for(const d of [-1,1]){
  const sample=(u,v)=>{
   const ray=new Raycaster(new Vector3(d*5,(250-v)*.11,(u-550)*.11),new Vector3(-d,0,0))
   const [hit]=ray.intersectObject(body)
   assert.ok(Math.abs(hit.point.x-d*19*.11)<1e-5)
   assert.equal(hit.face.normal.x,d)
   return hit.uv
  }
  for(const v of [265.2,275.2]){
   const left=sample(436+9*d,v),right=sample(436-9*d,v)
   assert.ok(right.x>left.x)
   assert.ok(Math.abs((right.x-left.x)*map.image.width-36)<1e-4)
   sample(407,v)
  }
 }
})

test('Talon die strokes sit between dark cuts and restrained steel highlights',()=>{
 const {body}=talonModel(new Group())
 const {width,data}=body.material.map.image
 const pixel=(x,y)=>data.slice(4*(width*y+x),4*(width*y+x+1))
 for(const [u,v,w,h] of [[0,201,96,14],[200,234,54,18]]){
  let incisions=0
  for(let y=v;y<v+h;y+=2)for(let x=u;x<u+w;x+=2){
   const [r,g,b,a]=pixel(x,y)
   assert.equal(a,255)
   assert.ok(Math.abs(r-g)<=4&&Math.abs(b-g)<=4)
   const edge=pixel(x+1,y+1)[0]
   if(r===edge)continue
   assert.ok(r<=5&&edge>40&&edge<110)
   incisions++
  }
  assert.ok(incisions>50)
 }
})

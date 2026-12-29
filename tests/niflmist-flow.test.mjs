import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,PerspectiveCamera} from '../dist/lib/three.module.min.js'
import {northX,northZ,gustSpeed} from '../dist/north-wind.js'
import {mistField} from '../dist/wind-field.js'
import {paleWind} from '../dist/pale-winds.js'
import {groundTrails} from '../dist/wind-trails.js'

const climate={pale:1,wind:1,light:1},origin={x:0,z:0}
const south=(dx,dz)=>dz>2*Math.abs(dx)
test('Niflmist advects actual ground density south from the ice shelf',()=>{
 assert.ok(south(northX,northZ)&&Math.abs(Math.hypot(northX,northZ)-1)<1e-6)
 assert.equal(gustSpeed(10,0),0)
 const scene=new Scene(),step=mistField(scene),field=scene.userData.valleyMist
 step(0,origin,climate,true)
 const {data,width}=field.map.image,initial=data.slice()
 for(let i=1;i<=4;i++)step(i/14,origin,climate,true)
 // Compare the transported parcels to upwind samples about one metre away.
 function error(dx,dz){
  let sum=0
  for(let z=10;z<width-10;z++)for(let x=10;x<width-10;x++){
   sum+=Math.abs(data[4*(x+z*width)+3]-initial[4*(x-dx+(z-dz)*width)+3])
  }
  return sum
 }
 const downwind=error(0,1)
 assert.ok(downwind<Math.min(error(0,-1),error(1,0),error(0,0)))
})

test('a building downwind diverts mist to both sides and keeps its interior clear',()=>{
 const scene=new Scene(),step=mistField(scene),field=scene.userData.valleyMist
 const wall=(x,z)=>z>=1&&z<=5&&Math.abs(x)<=2
 step(0,origin,climate,true,wall,{at:(x,z)=>x>=5&&z>=0?20:-100})
 assert.ok(field.turn(-2,0)>0&&field.turn(2,0)<0)
 assert.equal(field.air(0,3),0)
 assert.equal(field.air(6,2),0)
 assert.ok(field.air(0,-3)>0)
})

test('windblown flecks travel south and disappear under cover or when the front ends',()=>{
 const scene=new Scene(),cam=new PerspectiveCamera(),step=paleWind(scene,cam,true)
 const motes=scene.children.find(o=>o.isMesh),{position,color}=motes.geometry.attributes
 step(0,climate,false)
 const first=position.array.slice()
 step(.2,climate,false)
 let moved=0,seen=0
 for(let i=0;i<position.count;i+=3){
  if(color.getW(i)<=0)continue
  const pointsSouth=south(position.getX(i+1)-position.getX(i),position.getZ(i+1)-position.getZ(i))
  if(pointsSouth&&south(position.getX(i)-first[3*i],position.getZ(i)-first[3*i+2]))moved++
  seen++
 }
 assert.ok(seen>0&&moved>.9*seen)
 step(.3,climate,false,()=>true)
 for(let i=0;i<color.count;i++)assert.equal(color.getW(i),0)
 for(const [c,enclosed] of [[climate,true],[{...climate,pale:0},false]]){
  step(.4,c,enclosed)
  assert.ok(!motes.visible)
  assert.equal(scene.userData.valleyMist.volume,0)
 }
})

test('near-ground streamers advance on the same axis as the flecks',()=>{
 const draw=groundTrails(),cam=new PerspectiveCamera()
 const fog={time:0,travel:0,turn:()=>0,floor:()=>0,air:()=>1}
 let geometry
 const renderer={setRenderTarget(){},setClearColor(){},clear(){},render(scene){geometry=scene.children[0].geometry}}
 function knots(travel){
  fog.travel=travel
  draw(renderer,cam,{width:640,height:360},fog)
  const {knot}=geometry.attributes
  return Array.from({length:geometry.instanceCount},(_,i)=>[knot.getX(i),knot.getZ(i)])
 }
 // Match nearby centres independently of clipping at the edge of the pass.
 const before=knots(0).filter((_,i)=>i%11===0),after=knots(.1)
 const moved=before.filter(([x,z])=>after.some(([a,b])=>b-z<.2&&south(a-x,b-z)))
 draw.dispose()
 assert.ok(before.length>0&&moved.length>.9*before.length)
})

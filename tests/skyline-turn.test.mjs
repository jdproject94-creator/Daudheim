import test from 'node:test'
import assert from 'node:assert/strict'
import {scenicTurn} from '../dist/land.js'
import {OrthographicCamera,PerspectiveCamera} from '../dist/lib/three.module.min.js'
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
const pi=Math.PI,deg=x=>x*pi/180
function camera(){
 const c=new OrthographicCamera();c.userData.fieldOverhead=true;return c
}
test('small/dynamic turns are attenuated, all cardinal bearings recover at rest',()=>{
 const c=camera(),s={};let t=0;scenicTurn(s,c,t)
 for(const angle of [90,180,270,360]){
  const start=c.rotation.y
  let moved=0
  for(let i=1;i<=54;i++){
   c.rotation.y=start+deg(90*i/54);t+=1/60
   const lag=scenicTurn(s,c,t)
   assert.ok(lag>=0&&lag<=deg(12)+1e-9)
   if(i===5)moved=deg(90*i/54)-lag
  }
  assert.ok(moved<deg(5),'the first 8° of rotation is visibly damped')
  c.rotation.y=deg(angle)
  for(let i=0;i<48;i++){t+=1/60;scenicTurn(s,c,t)}
  assert.ok(Math.abs(wrap(s.bearing-c.rotation.y))<.0002)
 }
})
test('reversals and seams never exceed 12° or wind around the sky',()=>{
 const c=camera(),s={};let t=1;c.rotation.y=deg(179);scenicTurn(s,c,t)
 for(const dir of [1,-1,1,-1])for(let i=0;i<45;i++){
  c.rotation.y=wrap(c.rotation.y+dir*deg(2));t+=1/60
  assert.ok(Math.abs(scenicTurn(s,c,t))<=deg(12)+1e-9)
 }
 for(let i=0;i<60;i++){t+=1/60;scenicTurn(s,c,t)}
 assert.ok(Math.abs(wrap(s.bearing-c.rotation.y))<.0001)
})
test('stationary aim, zoom, travel, pause and mode-switch do not animate the sky',()=>{
 const c=camera(),s={};c.rotation.y=deg(35);let t=1
 assert.equal(scenicTurn(s,c,t),0)
 for(let i=0;i<20;i++){
  c.position.set(i*3,i,-i*2);c.top=10+i*.5;c.rotation.x=-.2-i*.01;t+=1/60
  assert.equal(scenicTurn(s,c,t),-0)
 }
 c.rotation.y+=.5;t+=10;assert.equal(scenicTurn(s,c,t),0)
 c.rotation.y+=.1;t+=1/60;assert.ok(scenicTurn(s,c,t)>0)
 assert.equal(scenicTurn(s,new PerspectiveCamera(),t),0)
 c.rotation.y=0;t+=1/60;assert.equal(scenicTurn(s,c,t),0)
})

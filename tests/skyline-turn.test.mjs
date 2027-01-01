import test from 'node:test'
import assert from 'node:assert/strict'
import {scenicSkyRay,skylineHalfAngle,scenicSkyGLSL} from '../dist/scenic-sky.js'
import {scenicOrbitScale,cameraSpan} from '../dist/isometric.js'
const {sin,cos,atan2,hypot,PI}=Math
const deg=x=>x*PI/180
const close=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`)
const wrap=x=>atan2(sin(x),cos(x))
test('the scenic lens uses the actual camera bearing at all cardinal directions and aspects',()=>{
 for(const aspect of [9/16,1,4/3,16/9,2.39])for(const bearing of [-PI,-PI/2,0,PI/2,PI])for(const pitch of [.14,.18,.3,.856]){
  for(const x of [-1,-.8,-.4,0,.4,.8,1])for(const y of [-.5,0,.5]){
   const ray=scenicSkyRay(x,y,aspect,pitch,bearing)
   close(hypot(...ray),1)
   close(wrap(atan2(ray[0],-ray[2])+bearing-x*skylineHalfAngle(aspect)),0)
  }
 }
})
test('world meridians obey the same actual camera turn, with no temporal settling',()=>{
 const aspect=16/9,pitch=.14
 for(const bearing0 of [0,PI/2,PI,-PI/2]){
  const fixed=scenicSkyRay(0,.45,aspect,pitch,bearing0)
  for(const turn of [-70,-40,-20,-5,0,5,20,40,70]){
   const bearing=bearing0+deg(turn)
   const x=deg(turn)/skylineHalfAngle(aspect)
   scenicSkyRay(x,.45,aspect,pitch,bearing).forEach((v,i)=>close(v,fixed[i]))
  }
 }
})
test('turn reversals, repeated samples and the angle seam never add skyline drift',()=>{
 const aspect=16/9,pitch=.14
 const sample=(b)=>scenicSkyRay(.42,.4,aspect,pitch,b)
 const a=sample(deg(179.9)),b=sample(deg(-180.1))
 a.forEach((v,i)=>close(v,b[i]))
 const initial=sample(.6)
 for(let i=0;i<360;i++)sample(wrap(.6+deg(i)))
 assert.deepEqual(sample(.6),initial)
 assert.doesNotMatch(scenicSkyGLSL,/horizonAzimuthOffset|skyTurn|\bt\b/)
})
test('scenic rotation slows the entire camera uniformly while normal and shoulder orbit stay unchanged',()=>{
 for(const s of [cameraSpan.min,cameraSpan.walkMin,cameraSpan.start,cameraSpan.overhead])assert.equal(scenicOrbitScale(s),1)
 assert.equal(scenicOrbitScale(cameraSpan.max),.55)
 let prev=1
 for(let s=cameraSpan.overhead;s<=cameraSpan.max;s+=.01){
  const a=scenicOrbitScale(s);assert.ok(a<=prev+1e-9&&prev-a<.002);prev=a
 }
})

test('real camera input rotates proportionally more slowly in panoramic mode for both keyboard and drag',async t=>{
 const T=await import('../dist/lib/three.module.min.js')
 const {isometric}=await import('../dist/isometric.js')
 globalThis.document={body:{classList:{toggle(){}}}};t.after(()=>delete globalThis.document)
 function rig(wide){
  const c=isometric(new T.Scene(),null,null,{actor:{root:new T.Scene()}},{trace:(r,n)=>n},new T.PerspectiveCamera(70,16/9,.03,380),{getBoundingClientRect:()=>({left:0,top:0,width:1280,height:720})})
  const p={x:0,z:22,y:0,hp:100,yaw:0,pitch:0,stance:0}
  const tick=input=>c.step(p,1/60,input)
  if(wide)c.zoom(999)
  for(let i=0;i<400;i++)tick({})
  return {c,tick}
 }
 const measure=(wide,drag)=>{
  const {c,tick}=rig(wide),start=c.bearing
  if(drag){c.orbit(.6);for(let i=0;i<90;i++)tick({})}
  else {for(let i=0;i<60;i++)tick({lean:-1});for(let i=0;i<90;i++)tick({})}
  return c.bearing-start
 }
 const ratioKey=measure(true,false)/measure(false,false)
 const ratioDrag=measure(true,true)/measure(false,true)
 close(ratioKey,.55,1e-5);close(ratioDrag,.55,1e-5)
})

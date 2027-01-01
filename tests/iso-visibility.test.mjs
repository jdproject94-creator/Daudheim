import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {landscapeReveal,fieldFogScale,markLandscapeMaterials,setLandscapeEdge} from '../dist/iso-visibility.js'
import {worldGrid} from '../dist/world-grid.js'

const camera=()=>{
 const c=new T.OrthographicCamera(-16,16,10,-10,.18,260)
 c.userData.fieldOverhead=true
 c.userData.operatingPoint=new T.Vector3(8,2,10)
 c.userData.foliageAim=new T.Vector4(48,2,10,1)
 c.userData.horizonWeight=1
 c.position.set(8,30,42);c.lookAt(8,2,10);c.updateMatrixWorld()
 return c
}
function settle(c,weather=.011,t=0,n=60){
 for(let i=0;i<n;i++)landscapeReveal(c,weather,t+i/60)
 return c.userData.landscapeReveal.clone()
}

test('directional landscape relief is soft and bounded, and clear weather gets more ordinary range without altering gameplay fog',()=>{
 const c=camera(),reveal=settle(c)
 assert.ok(Math.abs(reveal.w-.84)<1e-9)
 assert.ok(Math.abs(reveal.z-.26)<1e-4)
 assert.ok(Math.abs(fieldFogScale(50,0,reveal)-.6216)<1e-4)
 assert.equal(fieldFogScale(0,50,reveal),.84)
 assert.equal(fieldFogScale(-50,0,reveal),.84)
 assert.equal(fieldFogScale(3,0,reveal),.84)
 const shoulder=fieldFogScale(50,30,reveal)
 assert.ok(shoulder>.6216&&shoulder<.84)
 const dense=settle(c,.035,1)
 assert.equal(dense.w,1);assert.equal(dense.z,0)
})

test('pivot, pan and travel preserve world direction; reversals fade through zero; release, indoor and first person clear the window',()=>{
 const c=camera(),reveal=settle(c)
 c.rotation.y+=Math.PI/2;c.position.x+=30;c.updateMatrixWorld()
 assert.ok(settle(c,.011,1).sub(reveal).length()<1e-4)
 c.userData.operatingPoint.x+=4;c.userData.foliageAim.x+=4
 assert.ok(settle(c,.011,2).sub(reveal).length()<1e-4)
 c.userData.foliageAim.x=c.userData.operatingPoint.x-40
 const changes=[]
 for(let i=0;i<40;i++)changes.push(landscapeReveal(c,.011,3+i/60).clone())
 assert.ok(changes.some(v=>v.z<.045))
 assert.ok(changes.at(-1).x<-.99)
 c.userData.foliageAim.w=0
 const released=settle(c,.011,4)
 assert.ok(released.z<.0001)
 assert.deepEqual(landscapeReveal(c,.011,5,true).toArray(),[0,0,0,1])
 assert.deepEqual(landscapeReveal(new T.PerspectiveCamera(),.011,5).toArray(),[0,0,0,1])
})

test('ordinary gaze is wider and weaker, and blends smoothly back from focused aim without changing weather or back-facing haze',()=>{
 const c=camera()
 const {operatingPoint:p,foliageAim:aim}=c.userData
 c.userData.foliageLook=new T.Vector4(p.x+30,p.y,p.z,1)
 aim.w=0
 const look=settle(c)
 assert.ok(Math.abs(look.z-.17)<1e-5)
 assert.ok(Math.abs(fieldFogScale(50,0,look)-.6972)<1e-4)
 assert.equal(fieldFogScale(-50,0,look),.84)
 assert.equal(fieldFogScale(3,0,look),.84)
 aim.w=1
 const focused=settle(c,.011,1)
 assert.ok(fieldFogScale(50,0,focused)<fieldFogScale(50,0,look))
 assert.ok(fieldFogScale(30,46,look)<fieldFogScale(30,46,focused),'ordinary look reaches a wider shoulder')
 aim.w=0
 assert.ok(landscapeReveal(c,.011,2).z>.24,'release should not abruptly close the opening')
 assert.ok(settle(c,.011,2+1/60).sub(look).length()<1e-4)
 c.userData.foliageLook.set(p.x-30,p.y,p.z,1)
 const frames=Array.from({length:50},(_,i)=>landscapeReveal(c,.011,3+i/60).clone())
 assert.ok(frames.some(v=>v.z<.025))
 assert.ok(frames.at(-1).x<-.99)
 const dense=settle(c,.035,4)
 assert.equal(dense.z,0);assert.equal(dense.w,1)
 assert.deepEqual(landscapeReveal(c,.011,5,true).toArray(),[0,0,0,1])
})

test('wide scenic camera fades its actual far clip edge, ordinary view and first person do not',()=>{
 const c=camera(),edge=new T.Vector3(),reveal=settle(c)
 setLandscapeEdge(edge,c)
 assert.deepEqual(edge.toArray(),[228,257,1])
 assert.ok(fieldFogScale(50,0,reveal,254,edge)>2)
 assert.ok(fieldFogScale(50,0,reveal,210,edge)<fieldFogScale(50,0,reveal))
 assert.equal(fieldFogScale(8,0,reveal,210,edge),fieldFogScale(8,0,reveal))
 assert.ok(Math.abs(fieldFogScale(80,0,reveal,210,edge)/fieldFogScale(80,0,reveal)-.88)<1e-9)
 c.userData.horizonWeight=0
 setLandscapeEdge(edge,c)
 assert.equal(edge.z,0)
})

test('only static marked landscape materials receive the extra relief hook; actor materials retain their existing ordinary fog',()=>{
 const c=camera(),scene=new T.Scene(),land=new T.Mesh(new T.BoxGeometry(),new T.MeshLambertMaterial())
 scene.add(land);markLandscapeMaterials(scene)
 const actor=new T.Mesh(new T.BoxGeometry(),new T.MeshLambertMaterial())
 scene.add(actor)
 settle(c)
 const results=[]
 const renderer={renderBufferDirect(cam,s,g,m){
  const shader={uniforms:{},vertexShader:T.ShaderLib.lambert.vertexShader}
  m.onBeforeCompile(shader,this)
  results.push({m,shader})
 },render(s,cam){for(const o of s.children)this.renderBufferDirect(cam,s,o.geometry,o.material,o)}}
 const grid=worldGrid(renderer)
 grid.draw(scene,c,false)
 assert.match(results[0].shader.vertexShader,/fieldFogScale\(horizontal,-mvPosition.z\)/)
 assert.ok(results[0].shader.uniforms.fieldReveal)
 assert.doesNotMatch(results[1].shader.vertexShader,/fieldReveal|fieldFogScale/)
 assert.ok(results[1].shader.uniforms.fieldFogOrigin)
 grid.dispose()
})

import assert from 'node:assert/strict'
import test from 'node:test'
import {Ray,Vector3,PerspectiveCamera,Scene} from '../dist/lib/three.module.min.js'
import {collision} from '../dist/movement.js'
import {ground} from '../dist/terrain.js'
import {rainCover} from '../dist/rain-cover.js'
import {expeditionProp} from '../dist/expedition-kit.js'
import {openSky,skyGaze,exposureStep} from '../dist/sky-gaze.js'
const unobstructed={trace:(r,n)=>n}

test('solid wall, open frame, window and roof edge',()=>{
 const ray=new Ray(new Vector3(0,ground(0,0)+1.55,0),new Vector3(0,.24,-1).normalize())
 const wall={x:0,z:-2,w:5,d:.2,h:4,y:0}
 assert.equal(openSky(ray,collision([wall])),false)
 const frame=collision([{...wall,h:1},{...wall,y:2.5,h:1.5}])
 assert.equal(openSky(ray,frame,(_,z)=>z> -2?ray.origin.y+1:-10000),true)
 assert.equal(openSky(ray,frame,(_,z)=>z> -2?ray.origin.y+.3:-10000),false)
 assert.equal(openSky(ray,collision([])),true)
 ray.direction.set(0,.1,-1).normalize()
 assert.equal(openSky(ray,unobstructed),false)
})

test('canvas above the player blocks the gaze',()=>{
 const scene=new Scene(),cover=rainCover(scene,{},[])
 scene.add(expeditionProp('tent'))
 cover.bind()
 const ray=new Ray(new Vector3(0,1.5,0),new Vector3(0,1,0))
 assert.equal(openSky(ray,unobstructed,cover.staticAt),false)
 ray.origin.x=10
 assert.equal(openSky(ray,unobstructed,cover.staticAt),true)
})

test('a glance during the rupture persists briefly and can kill inside a safe zone',()=>{
 const cam=new PerspectiveCamera(),tablet={active:false},p={hp:100,emission:{left:17,sheltered:true}}
 const tick=skyGaze({riftAxis:new Vector3(0,.6,-.8)},unobstructed,cam,tablet)
 cam.rotation.x=.65
 tick(p,1)
 assert.ok(!p.skyDose)
 p.emission.left=16
 tablet.active=true
 tick(p,1)
 assert.ok(!p.skyDose)
 tablet.active=false
 tick(p,.5)
 assert.equal(p.skyBurn,1)
 cam.rotation.x=0
 tick(p,1)
 assert.ok(p.skyBurn>0&&p.skyBurn<1)
 tick(p,2)
 assert.equal(p.skyBurn,0)
 cam.rotation.x=.65
 for(let i=0;i<240;i++)tick(p,1/60)
 assert.equal(p.hp,100)
 const restored=structuredClone(p)
 for(let i=0;i<60;i++)tick(restored,1/60)
 assert.ok(Math.abs(restored.hp-62)<=1)
 for(let i=0;i<60;i++)tick(restored,1/60)
 assert.equal(restored.hp,0)
})
test('averting eyes stops damage immediately and recovers gradually',()=>{
 const p={hp:100}
 exposureStep(p,true,5)
 exposureStep(p,false,.5)
 assert.equal(p.hp,62)
 assert.ok(p.skyDose>4)
 exposureStep(p,false,6)
 assert.equal(p.skyDose,0)
 assert.equal(p.skyBurn,0)
})

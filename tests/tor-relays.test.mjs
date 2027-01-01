import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../dist/lib/three.module.min.js'
import {obelisk} from '../dist/obelisk.js'
import {monument} from '../dist/monument.js'
import {roadRelays} from '../dist/tor-relays.js'
import {ascent,descent} from '../dist/tor-profile.js'
function rig(){
 const root=new T.Group(),lights=[],walls=[],hits=[]
 const k={root,lights,V:(...p)=>new T.Vector3(...p),canvas:()=>new T.Texture(),wall:(...p)=>walls.push(p),surface(){},range(){}}
 const deck=roadRelays(k)
 for(const z of [-31.87,-41,-51,-61,-71,-88,-108,-118]){
  const y=z<=-88?descent(z):ascent(z)
  for(const s of [-1,1])(z<=-88?deck.standard:deck.add)(s*(z<=-88?2.99:4.12),z,y,s,y/4)
 }
 const {control,update}=deck.finish()
 let t=0
 control.strike=(l,vol,pitch)=>hits.push({z:l.z,side:l.side,t,pitch,vol})
 function step(z,x=0,dt=.05,inside=false,h=1.64,night=true){
  update(t+=dt,{x,y:h+(z<=-88?descent(z):ascent(z)),z},inside,.67,night)
 }
 return {root,lights,hits,step,walls}
}
for(const speed of [1.25,3.65,7.8])test('ordered triggers in both directions on both routes at '+speed+' m/s',()=>{
 for(const [start,end,list] of [[-22,-76.15,[-31.87,-41,-51,-61,-71]],[-128,-84,[]]]){
  const {step,hits,lights}=rig()
  const count=Math.ceil(Math.abs(end-start)/speed*40)
  for(let i=0;i<=2*count;i++){
   step(start+(end-start)*(1-Math.abs(1-i/count)),0,.025)
   assert.ok(lights.every(l=>Number.isFinite(l.power)&&l.power>=0))
  }
  const order=list.concat(list.slice().reverse())
  assert.deepEqual(hits.map(h=>h.z),order)
  assert.ok(hits.every(h=>h.vol<.16))
 }
})
test('stopping at boundary, leaning, nearby hillside and entering buildings',()=>{
 const {step,lights,hits}=rig()
 for(let n=0;n<31;n++){step(-35,6);step(-35,0,.03,false,14)}
 assert.equal(hits.length,0)
 for(let n=0;n<300;n++)step(-33.15+.31*Math.sin(n*.17),.3)
 assert.equal(hits.length,2)
 for(let n=0;n<50;n++)step(-35,0,.05,true)
 assert.ok(lights.every(l=>l.power===0))
 for(let n=0;n<25;n++)step(-68)
 for(let n=0;n<240;n++)step(-76.45+.15*Math.sin(n))
 assert.equal(hits.filter(a=>a.z===-71).length,1)
})
test('one banner batch, one effect batch and only south-facing plinths',()=>{
 const {root,walls,step,lights}=rig()
 assert.equal(root.children.length,2);assert.equal(walls.length,10)
 assert.equal(lights.length,10)
 assert.ok(walls.every(w=>w[2]>-80&&w[3]===1.34&&w[4]===3.79&&w[5]===1.31))
 const [cloth,glow]=root.children
 assert.equal(cloth.geometry.index.count,16*6*6*6)
 assert.equal(glow.material.uniforms.power.value.length,10)
 assert.equal(glow.material.forceSinglePass,true)
 for(const m of root.children)for(const a of Object.values(m.geometry.attributes))assert.ok(a.array.every(Number.isFinite))
 step(-15);assert.equal(glow.visible,false)
 step(-25);step(-25);assert.equal(glow.visible,true)
 step(-180);assert.equal(glow.visible,false)
})
test('the positional sample is mono PCM with a soft attack and a clean tail',()=>{
 const file=readFileSync(new URL('../dist/tor-relay.wav',import.meta.url))
 assert.equal(file.readUInt16LE(22),1);assert.equal(file.readUInt32LE(24),24000)
 const start=file.indexOf('data',36)+8
 let peak=0,tail=0,attack=0
 for(let i=start;i<file.length;i+=2){
  const x=Math.abs(file.readInt16LE(i))/32768
  peak=Math.max(x,peak)
  if(i<start+960)attack=Math.max(x,attack)
  if(i>file.length-480)tail=Math.max(x,tail)
 }
 assert.ok(attack<.026&&peak>.08&&peak<.45&&tail<.004)
})

test('daytime is silent, a pair uses the same phase throughout ignition and fades out at dawn',()=>{
 const {step,hits,lights}=rig()
 for(let i=0;i<80;i++)step(-45,0,.02,false,1.65,false)
 assert.equal(hits.length,0)
 assert.ok(lights.every(l=>l.power===0))
 for(let i=0;i<180;i++){
  step(-45,0,.02,false,1.65,i<80)
  for(let n=0;n<10;n+=2){
   assert.equal(lights[n].power,lights[n+1].power)
   assert.ok(lights[n].state.equals(lights[n+1].state))
  }
  if(i===79)assert.ok(lights[2].power>4)
 }
 assert.equal(hits.length,2)
 assert.ok(lights.every(l=>l.power===0))
})
test('eight low spotlights stay within the existing approach boundary on both sides of the crossing',()=>{
 for(const earth of [true,false]){
  const {root}=obelisk(null,0,0,earth)
  const frame=root.getObjectByName('Mimir field array')
  frame.geometry.computeBoundingBox()
  const {min,max}=frame.geometry.boundingBox
  assert.ok(min.y>=0&&max.y<.97)
  for(const axis of ['x','z'])assert.ok(min[axis]>=-monument.apron&&max[axis]<=monument.apron)
  assert.equal(root.getObjectByName('Corona').geometry.attributes.traits.array.filter((n,i)=>i%3===1&&n===0).length,8*4)
 }
})

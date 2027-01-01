import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {tavern} from '../dist/tavern.js'
import {guest} from '../dist/raben-guests.js'
import {profile,issued} from '../dist/wardrobe.js'
import {pool,catalog} from '../dist/m01-catalog.mjs'
import {residents} from '../dist/hearth-stories.js'
import {publicFaction} from '../dist/sector.js'
import {buildVillage} from '../dist/village.js'
import {hornMural} from '../dist/horn-mural.js'

const canvasMock=()=>{
 const canvases=[]
 globalThis.Path2D=class {}
 globalThis.document={createElement:()=>{
  const calls=[],pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
  const ctx=new Proxy({fillRect(...args){calls.push(['rect',this.fillStyle,...args])},fillText(...args){calls.push(['text',this.fillStyle,...args])},
   createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),createLinearGradient:()=>ctx,
   createRadialGradient:()=>ctx,measureText:()=>({width:20})
  },{get:(o,k)=>o[k]??(()=>{})})
  const c={calls,getContext:()=>ctx};canvases.push(c);return c
 }}
 return canvases
}
test('the original sign dies read Ninth Horn, eight brass dashes and one red dash; roof atlas is unmarked',()=>{
 const canvases=canvasMock(),bar=tavern(new T.Scene(),[],true,null,true)
 const sign=canvases.find(c=>c.width===1024&&c.height===1024).calls
 assert.ok(sign.some(c=>c[0]==='text'&&c[2]==='THE NINTH HORN'))
 assert.equal(sign.filter(c=>c[0]==='rect'&&c[3]===101&&c[4]===9&&c[5]===5&&c[1]==='#ad8151').length,8)
 assert.equal(sign.filter(c=>c[0]==='rect'&&c[3]===101&&c[4]===9&&c[5]===5&&c[1]==='#994b32').length,1)
 const street=canvases.find(c=>c.width===224&&c.height===180).calls
 assert.ok(street.some(c=>c[0]==='text'&&c[2]==='THE NINTH'))
 const roof=bar.yard.getObjectByName('Ninth Horn · courtyard shelter').material.map.image.calls
 assert.ok(!roof.some(c=>c[0]==='text'&&c[2]==='08'||c[0]==='rect'&&c[1]==='#6b3029'))
 assert.ok(roof.some(c=>c[0]==='rect'&&c[1]==='#585650'))
 assert.ok(!bar.inside.children.some(o=>o.isSprite&&Math.abs(o.position.x-15.41)<.02&&Math.abs(o.position.z-24.957)<.65&&o.scale.x>1.7))
})
test('Henrik has the authored civilian face, buzz cut and full beard, with a reserved stool and Daudfolk affiliation',()=>{
 const p=profile({name:'Henrik Weiss',group:'Ninth Horn',team:10}),preset=pool.fromProfile(p)
 assert.equal(p.gender,0);assert.equal(p.toneIndex,2)
 assert.equal(catalog.hair[preset.hair],'Crew cut');assert.equal(catalog.beard[preset.beard],'Heavy full')
 assert.match(residents[p.name].join(' '),/two weeks/)
 assert.match(residents[p.name].join(' '),/stool/)
 assert.equal(publicFaction('Remnant'),'Daudfolk')
 assert.equal(issued({name:p.name,group:'Ninth Horn',team:10}).body,'winter')
})
test('patrons reuse the real bottle, lift it to the lips and keep their original clothing',()=>{
 const V=(...a)=>new T.Vector3(...a)
 for(let i=0;i<15;i++){
  const a=guest(i,0,i<3?.814:i>=12?.468:.495,0,0),period=11.3+i*.91
  const bottle=a.root.getObjectByName('Horn Helles bottle')
  assert.ok(bottle.getObjectByName('Braunglas'))
  const t=(2.5-7.4-i*2.11+period*8)%period
  a.pose(t);a.root.updateMatrixWorld(true)
  const mouth=a.root.getObjectByName('Visage').parent.localToWorld(V(0,-.066,.094))
  assert.ok(bottle.getWorldPosition(V()).distanceTo(mouth)<.001)
  const c=a.root.userData.contact
  assert.equal(c.faction,i<12?'Remnant':'Merc')
  assert.equal(a.root.userData.kit.k,i<12?10:3)
 }
})
test('the Tor no longer has utility pole collision or their street lamps; house lanterns remain',()=>{
 canvasMock()
 const town=buildVillage(new T.Scene(),[],null,null,true)
 const poles=[[-5.87,27],[-5.76,8],[-5.95,-12],[-5.68,-30],[5.799,14.18]]
 for(const [x,z] of poles)assert.ok(!town.walls.some(w=>Math.abs(w.x-x)<.015&&Math.abs(w.z-z)<.015&&w.h>6))
 assert.ok(!town.chimneys.some(c=>c.index===1))
 assert.ok(town.chimneys.some(c=>c.index===0))
 // The independent house and ceremonial fixtures are retained.
 assert.ok(town.lights.some(l=>l.private&&l.window))
 for(const [x,z] of [[-5.87,27],[-5.95,-12],[5.799,14.18]])assert.ok(!town.lights.some(l=>Math.hypot(l.x-x,l.z-z)<3&&l.y>4))
})
test('the blade painting produces an opaque native pixel texture',()=>{
 let result
 hornMural({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:x=>result=x},320,144)
 assert.equal(result.data.length,320*144*4)
 for(let i=3;i<result.data.length;i+=4)assert.equal(result.data[i],255)
})
test('Ninth Horn joinery stays outside the door, hinged to both front casings and on the scenery grid',()=>{
 canvasMock()
 const town=buildVillage(new T.Scene(),[],null,null,true)
 const room=town.rooms.find(r=>r.name==='The Ninth Horn')
 const material=name=>town.root.children.find(o=>o.material?.name===name)
 const shell=material('Ninth Horn • weathered shell'),panes=material('Ninth Horn • lantern panes')
 assert.equal(shell.material.map,panes.material.map)
 assert.equal(panes.material.userData.rainPane,true)
 assert.equal(shell.material.map.magFilter,T.NearestFilter)
 assert.equal(shell.geometry.userData.offlineIndex.length,shell.geometry.index.count)
 for(const mesh of [shell,panes]){
  const {position,uv,color}=mesh.geometry.attributes
  assert.equal(uv.count,position.count)
  assert.ok(uv.array.every(n=>n>=0&&n<=1))
  assert.ok(color.array.every(Number.isFinite))
 }
 const p=shell.geometry.attributes.position
 // Sample the completed world mesh in metres from the street entrance.
 const vertices=Array.from({length:p.count},(_,i)=>({
  x:p.getZ(i)-room.doorZ,y:p.getY(i),out:room.doorX-p.getX(i)
 }))
 assert.ok(!vertices.some(v=>Math.abs(v.x)<.81&&v.y>.09&&v.y<2.25&&v.out>0))
 for(const side of [-1,1]){
  const jamb=room.d*.278+1.37/2
  const leaf=vertices.filter(v=>v.x*side>jamb&&v.out>.213&&v.out<.28&&v.y>.91&&v.y<.92)
  const xs=leaf.map(v=>v.x*side)
  assert.ok(Math.max(...xs)-Math.min(...xs)>=1.37)
  for(const y of [1.04,2.17]){
   const pin=vertices.filter(v=>Math.abs(v.x*side-jamb)<.06&&Math.abs(v.y-y)<.08)
   assert.ok(pin.some(v=>v.out<.16)&&pin.some(v=>v.out>.32))
  }
 }
})

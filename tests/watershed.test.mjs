import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from '../dist/lib/three.module.min.js'
import {bridges,bridgeAt,trace,reaches,crown,ring} from '../dist/hydrology.js'
import {water,ground,bed,waterline,dryBed} from '../dist/terrain.js'
import {stairProfile} from '../dist/stair-profile.js'
import {trestles} from '../dist/river-works.js'
import {stepSurface} from '../dist/step-surface.js'
import {biome,frozenHost} from '../dist/biomes.js'
import {fieldEntry,views} from '../dist/field-views.js'
import {paths} from '../dist/routes.js'
import {regions,places} from '../dist/sector.js'
import {hideouts} from '../dist/camp-sites.js'
import '../dist/landmarks.js'
import '../dist/expedition.js'

test('complete channel centre lines remain submerged after the last building foundation',()=>{
 assert.deepEqual(ring[0],ring.at(-1))
 let area=0
 for(let i=1;i<ring.length;i++)area+=ring[i][0]*ring[i-1][1]-ring[i][1]*ring[i-1][0]
 assert.ok(Math.abs(area)/2>745000)
 for(const line of reaches)trace(line,(x,z)=>{
  assert.ok(bed(x,z)<waterline,'dry cut at '+x+', '+z)
  if(line===reaches[0])assert.ok(Math.hypot(x,z)>410)
 })
 for(const p of [...places,...hideouts,...regions().ruins])assert.equal(water(p.x,p.z),0,p.id||p.name)
 assert.equal(water(36,861),0)
 assert.ok(dryBed(36,861)>.95)
 assert.ok(frozenHost(-84,-1320)&&ground(-84,-1320)>waterline)
})
test('a continuous mix along both axes and the diagonal passes from woodland to the right realm',()=>{
 for(const [x,z,zone] of [[1,0,'e'],[-1,0,'w'],[0,1,'s'],[0,-1,'n']]){
  assert.equal(biome(x*514,z*514).mid,1)
  assert.equal(biome(x*1200,z*1200)[zone],1)
  for(const bend of [-1,0,1]){
   let last=biome(0,0)
   for(let i=1;i<1480;i++){
    const b=biome((x+bend*z)*i,(z+bend*x)*i)
    assert.ok(Math.abs(b.mid+b.n+b.s+b.e+b.w-1)<1e-6)
    for(const k of ['mid','n','s','e','w'])assert.ok(Math.abs(b[k]-last[k])<.017)
    last=b
   }
  }
 }
})
test('deck planks, reverse traversal, landing surfaces and culling share the same span',()=>{
 const sc=new Scene(),walls=[],feet=stairProfile(),show=trestles(sc,walls,feet)
 assert.equal(sc.children.length,20)
 for(const [i,b]of bridges.entries()){
  show(b,115);assert.ok(sc.children[i].visible)
  assert.equal(bridgeAt(b.x,b.z),b)
  for(const dir of [-1,1]){
   let last=0
   for(let t=-b.half-1;t<=b.half+1;t+=.125){
    const u=t*dir,x=b.x+b.ew*u,z=b.z+(1-b.ew)*u
    const y=ground(x,z)
    assert.ok(Math.abs(y-last)<.02,b.name+' step '+t)
    if(Math.abs(t)<b.half){
     assert.equal(stepSurface(null,x,z),'wood')
     assert.ok(Math.abs(feet(x,z,y).y-crown(b,u))<.016)
    }
    last=y
   }
  }
 }
 show(bridges[0],0);assert.ok(sc.children.every(o=>!o.visible))
})
test('every crossing carries at least one complete patrol or supply route with no double-backs',()=>{
 const used=new Set()
 for(const [a,b,line]of paths){
  const seen=new Set()
  for(let i=2;i<line.length;i+=2){
   const x=line[i-2],z=line[i-1],u=line[i]-x,v=line[i+1]-z,n=Math.ceil(Math.hypot(u,v)*2)
   for(let k=0;k<=n;k++){
    const X=x+u*k/n,Z=z+v*k/n
    assert.ok(water(X,Z)<=.026,a+'/'+b)
   }
   for(const span of bridges){
    const start=span.ew?x-span.x:z-span.z,d=span.ew?u:v
    if((start<0)===(start+d<0))continue
    const q=span.ew?z-span.z-v*start/d:x-span.x-u*start/d
    if(Math.abs(q)>span.width)continue
    assert.ok(!seen.has(span),a+'/'+b+' repeats '+span.name)
    seen.add(span);used.add(span)
   }
  }
 }
 assert.equal(used.size,bridges.length)
})
test('the field survey offers only named, dry playable starts',()=>{
 for(const q of views){
  const p=fieldEntry(q.id)
  assert.equal(water(p.x,p.z),0)
  assert.ok(Number.isFinite(p.pitch+p.yaw))
 }
 assert.equal(fieldEntry('unknown'),undefined)
})

test('all timber decks share the darker authored grain without bright painted wheel stripes',()=>{
 const scene=new Scene();trestles(scene,[],{register(){}})
 assert.equal(scene.children.length,bridges.length)
 const map=scene.children[0].material.map
 assert.ok(scene.children.every(mesh=>mesh.material.map===map))
 let a=0,b=0,na=0,nb=0
 for(let y=0;y<32;y++)for(let x=0;x<128;x++){
  const lane=Math.abs(Math.abs(x-64)-18),red=map.image.data[(y*128+x)*4]
  if(lane<4+Math.sin(y*.25)){a+=red;na++}
  else if(lane>=6&&lane<12){b+=red;nb++}
 }
 assert.ok(Math.abs(a/na-b/nb)<3,'Former wheel lane should match nearby plank grain')
})

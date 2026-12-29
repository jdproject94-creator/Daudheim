import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {hideouts} from '../dist/camp-sites.js'
import {district,fortification} from '../dist/field-works.js'
import {expeditionProp} from '../dist/expedition-kit.js'
import {fieldEntry,views} from '../dist/field-views.js'
import {stories} from '../dist/records.js'
import {staticClearance} from '../tools/road-clearance.mjs'

test('field views include a photograph and a dry, unobstructed approach to each working yard',()=>{
 const world=staticClearance({vegetation:true})
 assert.equal(new Set(views.map(a=>a.id)).size,views.length)
 for(const a of views){
  const {x,z}=fieldEntry(a.id)
  assert.equal(world.blocked(x,z,.34,0,1.78),false,a.name)
  const photo=readFileSync(new URL('../dist/survey/'+a.id+'.jpg',import.meta.url))
  assert.equal(photo.readUInt16BE(),0xffd8,a.id)
  assert.equal(photo.readUInt16BE(photo.length-2),0xffd9,a.id)
 }
 // The torn hoop at both sites must keep crouched eyes out, including
 // after the quarter turn. The unpowered lab door must still admit a visitor.
 for(const a of stories.filter(s=>s.art==='spur'||s.art==='abandonedLab')){
  const north=a.art==='abandonedLab'
  const x=a.x+(north?-6.39:6.55),z=a.z+(north?2.65:-1.35),sign=north?1:-1
  assert.ok(world.blocked(x-sign*1.55,z-sign*.99,.315,0,1.18),a.name)
  if(north)for(let step=0;step<88;step++){
   assert.equal(world.blocked(a.x-4.43,a.z+1-step*.075,.34,0,1.8),false,a.name+' lab door')
  }
 }
})

test('the cold lab has its own shell, retains the open room and leaves both staffed labs powered',()=>{
 const abandoned=expeditionProp('stationSix','Scientist'),active=expeditionProp('bunker','Scientist')
 assert.deepEqual(abandoned.userData.walls,active.userData.walls)
 assert.equal(abandoned.userData.lights.length,0)
 assert.equal(abandoned.children.length,1)
 assert.ok(active.userData.lights.length>0)
 assert.equal(active.children.length,2)
})

test('watch fittings stay on the surveyed flank or shrine and skip the inner woodland',()=>{
 const original=expeditionProp('tent').children[0].material,keys=new Set()
 let shrines=0
 for(const [i,site] of hideouts.entries()){
  const fittings=[]
  fortification(site,i,(k,x,z)=>{if(k.startsWith('watch/'))fittings.push([k,x,z])})
  if(district(site)==='mid'){assert.equal(fittings.length,0);continue}
  assert.equal(fittings.length,1)
  const [k,x,z]=fittings[0],m=expeditionProp(k,site.team)
  keys.add(k)
  if(site.type==='zealot'){shrines++;assert.equal(x,0);assert.equal(z,-4.46)}
  else assert.equal(Math.abs(x),7.52)
  assert.equal(m.children[0].material,original)
  assert.equal(m.children[0].geometry,expeditionProp(k,site.team).children[0].geometry)
  for(const {geometry} of m.children){
   const {position,uv}=geometry.attributes
   assert.ok(position.array.every(Number.isFinite),k)
   assert.ok(uv.array.every(v=>v>=0&&v<=1),k)
  }
  for(const b of m.userData.walls)assert.ok(b.w>0&&b.h>0&&b.d>0,k)
 }
 assert.equal(keys.size,89)
 assert.equal(shrines,15)
})

test('patrol cameras inside the wire have a photograph and cannot become player starts',async()=>{
 const {patrolViews}=await import('../dist/field-views.js')
 const seen=new Set()
 for(const v of patrolViews){
  const site=hideouts.find(h=>h.id===v.id.replace(/-rest$/,''))
  assert.equal(site.type,'outlaw')
  assert.ok(Math.hypot(v.x-site.x,v.z-site.z)<3)
  assert.equal(fieldEntry(v.id),undefined)
  assert.equal(v.observe,true)
  assert.equal(seen.has(v.id),false)
  seen.add(v.id)
  const photo=readFileSync(new URL('../dist/survey/'+v.id+'.jpg',import.meta.url))
  assert.equal(photo.readUInt16BE(),0xffd8)
  assert.equal(photo.readUInt16BE(photo.length-2),0xffd9)
 }
 assert.equal(seen.size,8)
})

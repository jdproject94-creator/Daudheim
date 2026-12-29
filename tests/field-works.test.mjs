import assert from 'node:assert/strict'
import test from 'node:test'
import {Scene,Group,Box3} from '../dist/lib/three.module.min.js'
import {places,regions} from '../dist/sector.js'
import {water,ground,waterline} from '../dist/terrain.js'
import {reserved,bridges} from '../dist/hydrology.js'
import {hideouts} from '../dist/camp-sites.js'
import {expedition} from '../dist/expedition.js'
import {expeditionProp} from '../dist/expedition-kit.js'
import {stories} from '../dist/records.js'
import {scenes,stations} from '../dist/field-works.js'
import {buildVillage} from '../dist/village.js'
import {collision} from '../dist/movement.js'
import {buildLandmarks} from '../dist/landmarks.js'
import {field} from '../dist/field.js'

test('saved patrol and camp numbers stay dry including their alarm perimeter',()=>{
 assert.equal(hideouts.length,115)
 for(const [i,h] of hideouts.entries()){
  assert.equal(h.id,'post-'+i)
  assert.ok(!reserved(h.x,h.z,22),h.id)
  assert.ok(!bridges.some(b=>Math.hypot(h.x-b.x,h.z-b.z)<52))
  for(let j=0;j<24;j++)assert.equal(water(h.x+22*Math.cos(j*Math.PI/12),h.z+22*Math.sin(j*Math.PI/12)),0,h.id)
 }
})

test('regional kit reuses its material and opaque atlas with UVs inside the painted area',()=>{
 const mat=expeditionProp('bunker').children[0].material
 const pieces=new Set('culvert siltShed orchard cairn iceRig coreRig condenser frost winch scale snowFence ashFence woodFence broken memorial frostLab steamLine kiln'.split(' '))
 for(const [piece] of [...scenes.weir,...scenes.ashVillage])pieces.add(piece)
 for(const piece of pieces){
  const a=expeditionProp(piece),b=expeditionProp(piece),mesh=a.children[0]
  assert.equal(mesh.material,mat)
  assert.equal(mesh.geometry,b.children[0].geometry)
  const {position:p,uv}=mesh.geometry.attributes
  const {width,height,data}=mat.map.image
  for(let i=0;i<p.count;i++){
   assert.ok(Number.isFinite(p.getX(i)+p.getY(i)+p.getZ(i)),piece)
   const u=Math.floor(width*uv.getX(i)),v=Math.floor(height*uv.getY(i))
   assert.equal(data[(u+v*width)*4+3],255,piece)
  }
 }
})

test('the weir loses a storey in the flood and Unterbrand rises only in fragments',()=>{
 for(const a of stories.filter(p=>p.art==='ashVillage'||p.art==='weir')){
  const flood=a.art==='weir',y=flood?waterline:ground(a.x,a.z)
  const ruins=scenes[a.art].filter(([kind])=>!['aqueduct','coreRig','struck','cargo'].includes(kind))
  assert.equal(ruins.length,flood?5:8)
  const heights=new Set()
  for(const [kind,x,z] of ruins){
   const m=expeditionProp(kind,'Scientist'),box=new Box3().setFromObject(m)
   assert.ok(y+box.min.y<ground(a.x+x,a.z+z),kind+' footings')
   assert.ok(box.max.y>.1&&box.max.y<3.15,kind+' profile')
   assert.ok(m.userData.walls.length>0,kind+' contact')
   heights.add(Math.round(box.max.y*100))
   if(flood&&z< -6)assert.ok(box.max.y<1,kind+' beyond the arches')
  }
  assert.ok(heights.size>=5)
 }
})

test('live field scenes have walk-in lab doors, unobstructed service counters, journal sites and salvage',t=>{
 const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
 const ctx=new Proxy({createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
  createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,measureText:()=>({width:20})
 },{get:(o,k)=>o[k]??(()=>{})})
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 globalThis.Path2D=class {}
 t.after(()=>{delete globalThis.document;delete globalThis.Path2D})
 const scene=new Scene();scene.fog={density:.01}
 const world=regions(),town=buildVillage(scene,world.ruins)
 const land={...world,...town,addRoom:r=>town.rooms.push(r),features:[],shadow:()=>new Group(),indoors:()=>false}
 buildLandmarks(land)
 const sites=expedition(scene,land,{cue(){}},{notify(){}})
 const phys=collision(land.walls)
 const clear=(x,z,r=.315)=>!phys.blocked(x,z,r,0,1.74)
 for(const a of places.filter(p=>p.kind==='camp')){
  assert.ok(clear(a.x,a.z+.74),a.name+' counter')
  if(!stations[a.id])continue
  const room=town.rooms.find(q=>q.name===a.name)
  assert.ok(room)
  for(let z=-5.18;z<-.3;z+=.08)assert.ok(clear(a.x,a.z+z),a.name+' door '+z)
  const p={x:a.x-6.3,z:a.z-4.88}
  sites.focus(p)
  assert.equal(p.focus?.obj?.id,'field-'+stations[a.id].note)
 }
 for(const a of stories.filter(p=>scenes[p.art])){
  const root=scene.getObjectByName(a.name)
  assert.ok(root)
  const p={x:a.x,z:a.z+1}
  assert.ok(clear(p.x,p.z),a.name+' access')
  sites.focus(p);assert.equal(p.focus.obj.id,a.id)
  if(a.art==='weir'){
   assert.equal(root.position.y,waterline)
   assert.ok(water(p.x,p.z)>1.1)
   for(const x of [-11.7,-3.9,3.9])for(let z=-9;z<0;z+=.125)
    assert.ok(clear(a.x+x,a.z+z),'weir channel')
   for(const [,x,z] of scenes.weir.slice(1))assert.ok(!clear(a.x+x,a.z+z),'swimmer inside roof')
   for(let i=-3;i<=3;i++){
    const foot=a.x+i*7.8,z=a.z-6
    const depths=[-1,1].flatMap(s=>[-1,1].map(t=>water(foot+s*.88,z+t*1.08)))
    assert.ok(Math.max(...depths)<3.1 && Math.min(...depths)>0,'submerged foundation')
    assert.ok(Math.max(...depths)-Math.min(...depths)<.15,'stable pier footing')
   }
  }else{
   assert.equal(root.position.y,ground(a.x,a.z))
   assert.equal(water(p.x,p.z),0)
   if(a.art==='ashVillage'){
    assert.ok(phys.blocked(a.x+4.21,a.z-2.01,.315,0,1.21),'tent canopy at crouch height')
    // A player could previously jump the base and land inside the closed
    // shed, drilling platform, collapsed tent or case. Test the actual jump.
    for(const [x,z,dx,dz] of [[-12,15.06,0,-1],[-1.94,-.24,0,-1],[.54,-3.45,1,0],[-4.39,1.34,0,-1]]){
     for(const fps of [60,120,240]){
      const actor={x:a.x+x,z:a.z+z,stance:0}
      assert.ok(clear(actor.x,actor.z))
      let height=0,v=4.55
      for(let i=0;i<fps;i++){
       v-=13/fps;height=Math.max(0,height+v/fps)
       phys.move(actor,dx*3.68/fps,dz*3.68/fps,.315,height,1.77)
      }
      assert.ok(clear(actor.x,actor.z),'trapped at '+[x,z,fps])
     }
    }
   }
  }
 }
 const jobs=field(scene,land,phys,{},{},{},null,{focus:()=>null})
 for(const c of jobs.cache)assert.ok(clear(c.x,c.z,.37),c.name)
})

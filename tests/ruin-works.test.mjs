import assert from 'node:assert/strict'
import test from 'node:test'
import {regions} from '../dist/sector.js'
import {district} from '../dist/field-works.js'
import {ruinWorks} from '../dist/ruin-works.js'
import {ground,water,seams} from '../dist/terrain.js'
import {collision} from '../dist/movement.js'
import {crest} from '../dist/rift-crowns.js'
import {expedition} from '../dist/expedition.js'
import {NearestFilter,Box3,Scene,Vector3} from '../dist/lib/three.module.min.js'

const sites=regions().ruins

test('regional wreckage leaves the historic register and woodland intact',()=>{
 const records=structuredClone(sites),counts={n:0,e:0,s:0,w:0}
 const profiles=new Set(),purposes=new Set(),materials=new Set()
 for(const [i,site] of sites.entries()){
  const model=ruinWorks(site,i),name=site.name
  if(i<30){
   assert.equal(model,null,name)
   continue
  }
  counts[district(site)]++
  assert.equal(model.name,name)
  purposes.add(name.split(' ')[1])
  const {geometry,material}=model
  materials.add(material)
  geometry.computeBoundingBox()
  const {min,max}=geometry.boundingBox
  assert.ok(min.y<0&&max.y>4,name)
  profiles.add([geometry.index.count,max.y,min.x,max.x].join(','))
  const {position,uv}=geometry.attributes
  for(let v=0;v<position.count;v++){
   const x=position.getX(v),y=position.getY(v),z=position.getZ(v)
   if(!Number.isFinite(x+y+z))assert.fail(name+' invalid vertex')
   const u=uv.getX(v)*256%64,t=uv.getY(v)*128%64
   if(!(u>=1&&u<64&&t>=1&&t<64))assert.fail(name+' unpadded atlas edge')
  }
  const replay=ruinWorks({...site},i)
  assert.deepEqual(position.array,replay.geometry.attributes.position.array,name)
  assert.deepEqual(model.userData.walls,replay.userData.walls,name)
 }
 assert.equal(profiles.size,71)
 assert.equal(purposes.size,7)
 assert.equal(materials.size,1)
 assert.equal([...materials][0].map.magFilter,NearestFilter)
 assert.deepEqual(counts,{n:18,e:16,s:22,w:15})
 assert.deepEqual(sites,records)
})

test('old foundations stay planted and clear of the salvage yard at every orientation',()=>{
 const walls=[]
 for(const [i,site] of sites.entries()){
  const model=ruinWorks(site,i)
  if(!model)continue
  const base=ground(site.x,site.z)
  for(const b of model.userData.walls){
   const x=site.x+b.x,z=site.z+b.z
   walls.push({...b,x,z,y:base+b.y-ground(x,z)})
   if(b.y>0)continue
   for(const a of [-1,1])for(const d of [-1,1]){
    const X=x+b.w*.5*a,Z=z+b.d*.5*d
    assert.equal(water(X,Z),0,site.name)
    assert.ok(ground(X,Z)>=base+b.y,site.name)
   }
  }
 }
 const phys=collision(walls)
 for(const site of sites.slice(30)){
  const {x,z,name}=site
  for(let u=-3.5;u<=3.5;u+=.25)for(let v=-3;v<=6;v+=.25)
   if(phys.blocked(x+u,z+v,.35))assert.fail(name+' obstructed yard')
  // At the continuous upper bound for the standard jump, descent
  // must never strand the player inside masonry or timber.
  for(let u=-8;u<=8;u+=.125)for(let v=-8;v<=8;v+=.125){
   if(phys.blocked(x+u,z+v,.315,0,1.77)&&!phys.blocked(x+u,z+v,.315,.79625,1.77))
    assert.fail(name+' jump trap at '+[u,v])
  }
 }
})

test('uprights and braces protect a standing or crouched eye on either side of the arches',()=>{
 for(const [i,site] of sites.entries()){
  const model=ruinWorks(site,i)
  if(!model)continue
  const {position}=model.geometry.attributes,index=model.geometry.index.array
  const covers=model.userData.walls.filter(b=>b.y<1.77&&b.y+b.h>.07)
  // Sample through the height band as well as at authored vertices.
  // The middle of a timber can cross the camera while both ends are safe.
  for(let j=0;j<index.length;j+=3){
   const a=index[j],b=index[j+1],c=index[j+2]
   const low=Math.min(position.getY(a),position.getY(b),position.getY(c))
   const high=Math.max(position.getY(a),position.getY(b),position.getY(c))
   if(high<.94||low>1.75)continue
   for(let p=0;p<=10;p++)for(let q=0;q<=10-p;q++){
    const sample=axis=>(position.getComponent(a,axis)*(10-p-q)+position.getComponent(b,axis)*p+position.getComponent(c,axis)*q)/10
    const y=sample(1)
    if(y<.94||y>1.75)continue
    const x=sample(0),z=sample(2)
    if(!covers.some(b=>Math.hypot(Math.max(0,Math.abs(x-b.x)-b.w/2),Math.max(0,Math.abs(z-b.z)-b.d/2))<.315))
     assert.fail(site.name+' exposed head contact at '+[x,y,z])
   }
  }
 }
})

test('Eberstadt Relais keeps both cases and the pickup between the fangs of Niflheim',t=>{
 const context=new Proxy({},{get:()=>()=>{}})
 globalThis.document={createElement:()=>({getContext:()=>context})}
 t.after(()=>{delete globalThis.document})
 const scene=new Scene(),ice=[],land={...regions(),rooms:[],walls:[],lights:[],features:[],addRoom(r){this.rooms.push(r)}}
 crest(seams[0],0,[],[],ice)
 expedition(scene,land,{cue(){}},{notify(){}})
 const site=land.ruins[95],group=scene.getObjectByName(site.name).parent
 group.updateWorldMatrix(true,true)
 const cargo=group.children.filter(o=>o.name==='Messel / cargo')
 const pickup=group.children.find(o=>o.getObjectByName('Impound • 195'))
 assert.equal(cargo.length,2)
 assert.ok(pickup)
 for(const object of [pickup,...cargo,scene.getObjectByName(site.name)]){
  const bb=new Box3().setFromObject(object)
  for(const q of ice){
   const a=new Vector3(q.x-q.w/2,ground(q.x,q.z)+q.y,q.z-q.d/2)
   assert.ok(!bb.intersectsBox(new Box3(a,a.clone().add(new Vector3(q.w,q.h,q.d)))),object.name)
  }
 }
 const phys=collision([...ice,...land.walls])
 for(let j=0;j<=24;j++){
  const f=j/24
  assert.ok(!phys.blocked(site.x-1.76*f,site.z+3.7-1.17*f,.36))
 }
})

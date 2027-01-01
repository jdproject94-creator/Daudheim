import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {wunderNames,wunderText,wunderViewerId} from '../dist/wunder-names.js'
import {regions,safe,torWunderClearance,torWunderAnchorMin} from '../dist/sector.js'
import {disturbance,materialKit} from '../dist/anomaly-effects.js'
import {advance,boundary,clearance,position,surface} from '../dist/anomaly-fields.js'
import {anomalies} from '../dist/anomalies.js'
import {seedArtifacts,recoverFinds,disturb} from '../dist/detector.js'
import {crown} from '../dist/undr-crowns.js'
import {earthPrint} from '../dist/earth-print.js'
import {salvageAtlas} from '../dist/patina.js'

const map=regions(),tau=Math.PI*2
const positions=map.fields.map(f=>[f.x,f.z])
seedArtifacts(map)
const samples=Array.from({length:8},(_,i)=>map.fields.find(f=>f.core.kind===i))
test('Wunders preserve survey pins and keep their entire sweep away from protected areas and artifacts',()=>{
 assert.deepEqual(map.fields.map(f=>[f.x,f.z]),positions)
 assert.deepEqual([...new Set(map.fields.map(f=>f.core.name))].sort(),[...wunderNames].sort())
 for(const [i,f] of samples.entries()){
  assert.equal(f.name,wunderNames[i])
  assert.equal(f.phenomenon,f.core.name)
  assert.equal(f.core.variant,[0,1,2,0,1,2,0,2][i])
 }
 assert.ok(map.fields.filter(f=>f.artifact).length>100)
 for(const f of map.fields){
  if(f.artifact)for(const g of map.fields)
   assert.ok(Math.hypot(f.artifact.x-g.x,f.artifact.z-g.z)>=g.reach+1.28)
  for(let t=0;t<48;t++){
   const c=advance(f,4.87*t)
   assert.ok(c.radius>=1.35&&c.peak<=7.4&&c.height>=6&&c.height<=13)
   assert.ok(Math.hypot(f.x-c.x,f.z-c.z)+c.radius<=f.reach+1e-6)
   for(let i=0;i<12;i++){
    const a=tau*i/12,r=boundary(c,a),x=c.x+r*Math.cos(a),z=c.z+r*Math.sin(a)
    assert.ok(!safe(x,z))
    assert.ok(Math.abs(clearance(c,x,z))<1e-8)
   }
  }
 }
})
test('Tor and central woodland remain Wunder-free while field identities and outer distribution persist',()=>{
 const rebuilt=regions()
 assert.equal(rebuilt.fields.length,639)
 assert.deepEqual(rebuilt.fields.map(f=>[f.x,f.z,f.variant]),map.fields.map(f=>[f.x,f.z,f.variant]))
 const moved=map.fields.filter(f=>f.torBoundaryPrevious)
 assert.ok(moved.length>0)
 for(const f of map.fields){
  assert.ok(Math.hypot(f.x,f.z)>=torWunderAnchorMin)
  assert.ok(Math.hypot(f.x,f.z)-f.reach>=torWunderClearance)
  if(f.torBoundaryPrevious){
   assert.ok(Math.hypot(f.torBoundaryPrevious.x,f.torBoundaryPrevious.z)<torWunderAnchorMin)
   assert.ok(Math.hypot(f.x,f.z)<742)
  }
 }
 assert.ok(regions(true).fields.some(f=>Math.hypot(f.x,f.z)<torWunderClearance))
})
test('Pulse warnings lead expansion and replay identically after time jumps',()=>{
 for(const f of samples.slice(6)){
  const at=u=>(9+u-f.phase)/(f.speed*.51)
  const warn={...advance(f,at(.44))},hit={...advance(f,at(.72))}
  assert.ok(warn.warn>.99&&warn.pulse===0&&warn.radius===1.35)
  assert.ok(Math.abs(hit.radius-hit.peak)<1e-9)
  assert.ok(hit.damage>warn.damage&&hit.warn===0)
  advance(f,25000)
  assert.deepEqual(advance(f,at(.44)),warn)
 }
})
test('A formerly safe exposed item can be recovered without rerolling the award',()=>{
 const p={x:0,z:0,boltLog:{},boltFinds:{0:{key:0,id:'relic',bolt:true,x:samples[0].x,z:samples[0].z}}}
 recoverFinds(p,map)
 const a=p.boltFinds[0]
 assert.equal(a.id,'relic')
 for(const f of map.fields)assert.ok(Math.hypot(a.x-f.x,a.z-f.z)>=f.reach+1.12)
 const before={...a};recoverFinds(p,map);assert.deepEqual(a,before)
 const f=samples[3]
 assert.equal(disturb(p,f,map,null,()=>0),'found')
 assert.equal(disturb(p,f,map,null,()=>0),'spent')
})
test('Nearest edge wins overlaps. Passing through an indentation misses the actor and the player.',t=>{
 const ctx={createRadialGradient:()=>({addColorStop(){}}),fillRect(){}}
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 t.after(()=>delete globalThis.document)
 const land={fields:[{x:400,z:200,variant:0},{x:400,z:200,variant:2}]}
 const s=new T.Scene(),sim=anomalies(s,land,{cue(){}},null),p={x:400,z:200,elapsed:1,hp:100}
 const one=land.fields[0],two=land.fields[1]
 // Hold the two anchors still to isolate the contact boundary.
 one.drift=two.drift=0
 one.phase=Math.PI/6-one.core.turn;two.phase=-two.core.turn
 p.x=404.7;two.x=two.core.x=410.5
 assert.equal(sim.danger(p),two.core)
 const m={x:p.x,z:p.z,hp:100,active:true}
 sim.touch(p,[m],.01);assert.equal(m.hit,1)
 two.x=two.core.x=430
 assert.equal(sim.danger(p),null)
 assert.ok(p.undrGap>0)
 const o={x:p.x,z:p.z,hp:100,active:true}
 sim.touch(p,[o],.01);assert.equal(o.hit,undefined)
 one.phase=-one.core.turn
 assert.equal(sim.danger(p),one.core)
 sim(p,1)
 assert.ok(s.children.some(m=>m.visible))
})
test('Pooled Wunders have no terrain outlines, ground stamps or discarded effigies',()=>{
 const g=new T.Group(),shape=crown(g,null)
 const [rock,fire,light]=g.children,attr=fire.geometry.attributes.position
 for(const f of samples){
  for(const time of [0,1.81,7.31,23.76]){
   const c=advance(f,time)
   shape(c,time,4)
   assert.equal(rock.visible,[2,6].includes(c.kind))
   assert.equal(fire.visible,[0,1,2,5,6].includes(c.kind))
   assert.equal(light.visible,[0,1,2,6].includes(c.kind))
   for(const m of [rock,fire]){
    const geo=m.geometry
    assert.ok(geo.drawRange.count<=geo.attributes.position.count)
    assert.equal(m.visible,geo.drawRange.count>0)
    for(const attr of Object.values(geo.attributes))assert.ok(attr.array.every(Number.isFinite))
   }
   let hits=0
   for(let j=0;j<fire.geometry.drawRange.count;j++){
    const x=c.x+attr.getX(j),z=c.z+attr.getZ(j)
    if(Math.abs(clearance(c,x,z))<1e-4&&Math.abs(c.y+attr.getY(j)-surface(x,z))<.2)hits++
   }
   assert.equal(hits,0)
   assert.equal(fire.geometry.attributes.position,attr)
  }
 }
})
test('The soil print has private storage and sharp filtering, leaving the shared sky sampler untouched',()=>{
 const data=new Uint8Array(512*512*4).fill(128),src=new T.DataTexture(data,512,512)
 const tex=earthPrint(src)
 assert.notEqual(data,tex.image.data);assert.ok(data.every(x=>x===128))
 for(const m of [tex,salvageAtlas()]){
  assert.equal(m.magFilter,T.NearestFilter);assert.equal(m.minFilter,T.NearestFilter)
  assert.equal(m.generateMipmaps,false)
  assert.ok(m.image.data.some(x=>x<80))
 }
})

test('A diving needle cannot strike beyond the current perimeter',()=>{
 const f=samples[6],group=new T.Group(),draw=crown(group,null)
 for(const phase of [.44,.56,.72,.85]){
  const t=(8+phase-f.phase)/(.51*f.speed),c=advance(f,t)
  draw(c,t,4)
  const {position:v}=group.children[0].geometry.attributes
  // Each of 16 suspended spindles starts at the low tip.
  for(let i=0;i<16*150;i+=150){
   const x=v.getX(i)+c.x,y=v.getY(i)+c.y,z=v.getZ(i)+c.z
   if(y-surface(x,z)<.5)assert.ok(clearance(c,x,z)<0)
   if(phase===.72)assert.ok(Math.abs(y-surface(x,z)-.38)<.0001)
  }
 }
})

test('All field anchors have moving patrols and continuous velocity through turns and time skips',()=>{
 const step=.0001
 for(const f of map.fields){
  assert.ok(f.drift>0)
  const T=tau/f.stride
  let min=Infinity,max=0
  for(let j=0;j<36;j++){
   const t=T*j/36,c=position(f,t,{}),before=position(f,t-step,{}),after=position(f,t+step,{}),lap=position(f,t+T,{})
   assert.ok(Math.hypot(c.x-lap.x,c.z-lap.z)<1e-8)
   assert.ok(Math.abs(c.vx-(after.x-before.x)/(step*2))<.00001)
   assert.ok(Math.abs(c.vz-(after.z-before.z)/(step*2))<.00001)
   const speed=Math.hypot(c.vx,c.vz)
   min=Math.min(min,speed);max=Math.max(max,speed)
  }
  assert.ok(max>min*2&&min>0)
 }
})
test('All eight Wunders respond to world fog, sky and Blodrain, with fewer distant vertices and no distant cinders',t=>{
 const ctx={createRadialGradient:()=>({addColorStop(){}}),fillRect(){}}
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 t.after(()=>delete globalThis.document)
 const scene=new T.Scene(),fx=disturbance(scene,materialKit()),rock=fx.group.getObjectByName('Wunder • mantle')
 const u=rock.material.uniforms,ash=fx.group.getObjectByProperty('isPoints',true)
 assert.equal(fx.group.children.length,1)
 const [mantle,fire,focus,smoke,sprite,strands,motes,stones]=fx.group.children[0].children
 const sky={fog:{value:.023},day:{value:.1},aurora:{value:.56},haze:{value:new T.Color(0x625864)}}
 for(const f of samples){
  advance(f,4.6)
  fx.draw(f,4.6,6,{blod:.96},sky)
  assert.equal(u.night.value,.9)
  assert.equal(u.red.value,.96)
  assert.equal(u.curtain.value,.56)
  assert.equal(u.fogK.value,.023)
  assert.ok(u.haze.value.equals(sky.haze.value))
  assert.ok(ash.visible&&ash.geometry.drawRange.count>=300)
  const k=f.core.kind
  assert.equal(motes,ash)
  assert.equal(strands.visible,[2,5,6].includes(k))
  assert.equal(stones.visible,[1,2,5,7].includes(k))
  assert.equal(sprite.visible,[0,1,2,6].includes(k))
  assert.ok(smoke.visible&&smoke.geometry.drawRange.count>0)
  const count=mantle.geometry.drawRange.count+fire.geometry.drawRange.count+smoke.geometry.drawRange.count
  advance(f,7)
  fx.draw(f,7,126,{light:1})
  assert.equal(u.red.value,0)
  assert.equal(u.night.value,0)
  assert.ok(u.fade.value>0&&u.fade.value<1)
  assert.ok(!ash.visible&&mantle.geometry.drawRange.count+fire.geometry.drawRange.count+smoke.geometry.drawRange.count<count)
 }
})

test('Metal and stone remain compact across pulse phases',()=>{
 const g=new T.Group(),draw=crown(g,null)
 const [mantle,fire,light]=g.children
 for(const f of samples){
  const {core}=f
  if(![2,6].includes(core.kind))continue
  for(const t of [0,.24,1.4,3.35,7.1,16.5,33,237]){
   const c=advance(f,t)
   draw(c,t,7)
   const geo=mantle.geometry,v=geo.attributes.position
   let top=0
   for(let i=0;i<geo.drawRange.count;i++){
    top=Math.max(top,v.getY(i))
    assert.ok(Math.hypot(v.getX(i),v.getZ(i))<7.5)
   }
   assert.ok(top>c.height*.6&&top<c.height*1.09,f.phenomenon)
   assert.ok(light.position.y<c.height)
   assert.equal(mantle.material.uniforms.invHeight.value,1/c.height)

  }
 }
})

test('Galdr and Nadel share the two remaining pixel tiles without bleeding between them',()=>{
 const group=new T.Group(),draw=crown(group,null),mesh=group.children[0]
 const {pigment}=mesh.material.uniforms
 assert.equal(pigment.value.magFilter,T.NearestFilter)
 assert.equal(pigment.value.generateMipmaps,false)
 const other=new T.Group()
 crown(other,null)
 assert.equal(other.children[0].material.uniforms.pigment.value,pigment.value)
 assert.equal(pigment.value.image.width,192)
 for(const f of [samples[2],samples[6]]){
  draw(advance(f,0),0,5)
  const {uv}=mesh.geometry.attributes,tiles=new Set()
  for(let i=0;i<mesh.geometry.drawRange.count;i++){
   if(uv.getX(i)>0)tiles.add(Math.floor(uv.getX(i)*2))
  }
  assert.deepEqual([...tiles],[f.core.kind===2?0:1])
 }
})
test('Old viewer links and saved labels follow the renames without touching the landmark',()=>{
 const old=['Arc bloom','Ember well','Gravity fault','Nattvev','Caustic bank','Gallows wind','Needle storm','Drumhead']
 for(const [i,label] of old.entries()){
  const id=text=>'artifact-'+text.toLowerCase().replaceAll(' ','-')
  assert.equal(wunderViewerId(id(label)),id(wunderNames[i]))
  assert.equal(wunderText(label+' at 123 E.'),wunderNames[i]+' at 123 E.')
 }
 assert.equal(wunderText('Kiln Nine'),'Kiln Nine')
 assert.equal(wunderText('Fire Gut at 14 W.'),'Kiln at 14 W.')
 assert.equal(wunderText('Kiln at 14 W.'),'Kiln at 14 W.')
 assert.equal(wunderViewerId('artifact-fire-gut'),'artifact-kiln')
 assert.equal(wunderViewerId('artifact-kiln'),'artifact-kiln')
})
test('Webb retains the fourth field identity and upgrades saved waypoints and relay reports',async()=>{
 const {fresh,stats}=await import('../dist/gear.js')
 const {initRun}=await import('../dist/orders.js')
 const {snapshot,restore}=await import('../dist/vault.js')
 const {conditions}=await import('../dist/sector.js')
 const f=samples[3]
 assert.equal(f.phenomenon,'Webb')
 assert.equal(f.core.name,'Webb')
 const land={features:[f],ruins:[],dens:[],fields:[f],indoors:()=>true}
 function player(){
  const p=fresh()
  initRun(p);stats(p)
  return Object.assign(p,{elapsed:0,x:0,z:0,yaw:0,hp:100,opening:false,climate:conditions(0),known:new Set(),seen:new Set(),ledger:[]})
 }
 const old=player(),next=player()
 old.pin={name:'Wire ghost',x:f.x,z:f.z}
 old.cacheState={...old.cacheState,lastRelay:'Wire ghost at 123 W, 81 S.'}
 const save=JSON.parse(JSON.stringify(snapshot(old,land,0)))
 save.data.known=['Arc bloom@'+Math.round(f.x*10)+','+Math.round(f.z*10)]
 restore(next,save,land,0,()=>{})
 assert.ok(next.known.has(f))
 assert.deepEqual(next.pin,{name:'Webb',x:f.x,z:f.z})
 assert.equal(next.cacheState.lastRelay,'Webb at 123 W, 81 S.')
})

function previewEffect(t){
 const ctx={createRadialGradient:()=>({addColorStop(){}}),fillRect(){}}
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 t.after(()=>delete globalThis.document)
 return disturbance(new T.Scene(),materialKit())
}

test('Blitz keeps the lightning origin inside dense black smoke across detail levels',t=>{
 const fx=previewEffect(t),f=samples[0]
 const [,bolt,,smoke]=fx.group.children[0].children
 const {position:soot,color,spread}=smoke.geometry.attributes
 const v=bolt.geometry.attributes.position
 for(const distance of [7,48,93])for(const time of [0,1.42,12.34,8640]){
  const c=advance(f,time)
  fx.draw(f,time,distance,{wind:.72})
  assert.ok(soot.getY(0)>.7*c.height&&soot.getY(0)<.78*c.height)
  assert.ok(color.getW(0)>.9&&color.getZ(0)<.025)
  assert.ok(Math.hypot(spread.getX(0),spread.getY(0))>2)
  const count=bolt.geometry.drawRange.count
  assert.ok(count>0&&count<=v.count)
  // Read the tip of the last crossed ribbon of the primary channel.
  const k=((distance<56?32:16)-1)*24
  const tip=['getX','getY','getZ'].map(axis=>(v[axis](k+2)+v[axis](k+5))*.5)
  const {dx,dz,yGround}=c.blitz
  assert.ok(Math.hypot(tip[0]-dx,tip[1]+c.y-yGround,tip[2]-dz)<.001)
  // The centre billow undulates vertically by up to 8 cm.
  for(const axis of ['getX','getY','getZ'])
   assert.ok(Math.abs(soot[axis](0)-(v[axis](0)+v[axis](1))*.5)<(axis==='getY'?.081:.001))
 }
})

test('Rekrut debris settles before the next pulse and replays after pool reuse',t=>{
 const fx=previewEffect(t),f=samples[7],stones=fx.group.getObjectByProperty('isInstancedMesh',true)
 function sample(beat){
  const time=(8+beat-f.phase)/(.51*f.speed)
  advance(f,time)
  fx.draw(f,time,7,{wind:.45})
  return stones.instanceMatrix.array.slice(0,stones.count*16)
 }
 assert.equal(sample(.1).length,0)
 const airborne=sample(.62)
 assert.ok(airborne.length>=16*12&&airborne.every(Number.isFinite))
 assert.equal(sample(.999).length,0)
 assert.equal(samples[1].name,'Kiln')
 advance(samples[1],4)
 fx.draw(samples[1],4,7,{wind:.22})
 assert.deepEqual(sample(.62),airborne)
})

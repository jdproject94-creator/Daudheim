import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {forest,extendCanopyAim,canopyAimReach,canopyOpeningRadius} from '../dist/forest.js'
import {timber} from '../dist/timber.js'
import {BARK_WIDTH,BARK_HEIGHT} from '../dist/cambium.js'
import {CUTS,SPRAY,GUTTER} from '../dist/woodcut.js'

import {bridgeAt} from '../dist/hydrology.js'
import {paths} from '../dist/routes.js'
import {campSites} from '../dist/camp-sites.js'
import {exits} from '../dist/camp-routes.js'
import {collision} from '../dist/movement.js'
import {ground} from '../dist/terrain.js'
import {frozenHost} from '../dist/biomes.js'
import {biomeTexture} from '../dist/biome-texture.js'

// Supply the pixel store for the procedural atlases. Browser QA checks the
// actual canvas projections.
function canvas(){
 const tile={},context={
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  putImageData(im){tile.pixels=im.data},
  createRadialGradient(){return context},createLinearGradient(){return context},
  addColorStop(){},lineTo(){},beginPath(){},moveTo(){},stroke(){},fill(){},
  rect(){},clip(){},save(){},restore(){},translate(){},scale(){},fillRect(){},
  quadraticCurveTo(){},transform(){},drawImage(){}
 }
 tile.getContext=()=>context
 return tile
}
const walls=[]
globalThis.document={createElement:canvas}
const types=forest(new T.Group(),walls,[],false,true)
delete globalThis.document
test('all six species have paired geometry, bounded UVs and a shared bark seam',()=>{
 assert.equal(types.length,6)
 assert.equal(walls.trunkTable.length,12)
 for(const [type,{near,far}] of types.entries()){
  for(const parts of [near,far]){
   const painted=parts.filter(([,m])=>m.userData.valleySurface)
   assert.equal(painted.length,2)
   for(const [g,m] of painted){
    const {uv,position,color}=g.attributes
    assert.equal(uv.count,position.count)
    assert.equal(color.count,position.count)
    assert.ok(position.array.every(Number.isFinite))
    assert.ok(g.index.array.every(i=>i<position.count))
    for(let i=0;i<uv.count;i++)assert.ok(uv.getX(i)*6>=type-.00001&&uv.getX(i)*6<=type+1.00001)
    assert.equal(m.map.magFilter,T.NearestFilter)
   }
   const budget=parts===far?30:850
   assert.ok(parts.reduce((sum,[g])=>sum+g.index.count/3,0)<=budget)
  }
  const bark=near.find(([,m])=>m.userData.valleySurface==='wood')[1].map.image
  assert.equal(bark.width,BARK_WIDTH*6)
  assert.equal(bark.height,BARK_HEIGHT)
  for(let y=0;y<bark.height;y++){
   const p=(bark.width*y+type*BARK_WIDTH)*4,q=p+4*(BARK_WIDTH-1)
   assert.deepEqual(bark.pixels.slice(p,p+4),bark.pixels.slice(q,q+4))
  }
  const spray=near.find(([,m])=>m.userData.valleySurface==='leaf')[1].map.image
  assert.equal(spray.width,6*SPRAY)
  assert.equal(spray.height,CUTS*SPRAY)
  for(let i=0;i<CUTS;i++){
   let count=0,anchored=false
   for(let y=0;y<SPRAY;y++)for(let x=0;x<SPRAY;x++){
    if(!spray.pixels[4*(x+type*SPRAY+(y+i*SPRAY)*spray.width)+3])continue
    assert.ok(x>=GUTTER&&y>=GUTTER&&x<SPRAY-GUTTER&&y<SPRAY-GUTTER)
    if(type<3?x===GUTTER&&Math.abs(y-SPRAY/2)<2:y===SPRAY-1-GUTTER&&Math.abs(x-SPRAY/2)<2)anchored=true
    count++
   }
   assert.ok(anchored,'root '+type+' cut '+i)
   assert.ok(count>SPRAY**2*.04&&count<SPRAY**2*.79)
  }
 }
})
test('leaf planes keep the printed aspect even at bent, foreshortened tips',()=>{
 const read=(p,i)=>new T.Vector3().fromBufferAttribute(p,i)
 for(const {near} of types){
  const [g]=near.find(([,m])=>m.userData.valleySurface==='leaf')
  const p=g.attributes.position
  for(let i=0;i<p.count;i+=4){
   for(const j of [1,3]){
    const a=read(p,i+j),u=read(p,i).sub(a),v=read(p,i+2).sub(a)
    const x=u.lengthSq(),y=v.lengthSq(),delta=Math.hypot(x-y,2*u.dot(v))
    // Ratio of largest to smallest world length per texel.
    const aspect=Math.sqrt((x+y+delta)/(x+y-delta))
    assert.ok(aspect<1.3, 'aspect '+aspect)
   }
  }
 }
})
test('town stems are stable and the old birch over the road uses the main trunk for hits',()=>{
 assert.equal(walls.length,65)
 const old=walls.find(w=>w.x===-9.74)
 assert.equal(old.trunk.sides,7)
 assert.ok(old.trunk.bounds.min.y<0&&old.trunk.bounds.max.y>15)
 assert.equal(walls[0].w,.41349576716093905)
 assert.equal(walls.at(-1).x,-27.345233235508204)
})
test('trunk ray hits agree with the rendered mesh at both distances for each type',()=>{
 const indexed=Object.assign([],{trunkTable:walls.trunkTable})
 const physics=timber(indexed,6)
 const bounds=[-.5,-.11,-.5,.5,13,.5]
 const ray=new T.Raycaster(new T.Vector3(0,1.65,6),new T.Vector3(0,0,-1))
 for(const [type,tree] of types.entries()){
  physics.record(0,.71,type)
  for(const far of [false,true]){
   indexed.treeView={x:far?75:5,z:0,close:40}
   const [geo,mat]=(far?tree.far:tree.near).find(([,m])=>m.userData.valleySurface==='wood')
   const mesh=new T.Mesh(geo,mat)
   mesh.rotation.y=.71;mesh.updateMatrixWorld()
   const hit=ray.intersectObject(mesh)[0]
   assert.ok(hit&&hit.distance<6)
   assert.ok(Math.abs(physics.cast(0,bounds,ray.ray,20)-hit.distance)<.00001)
   assert.ok(physics.brushes(0,bounds,0,1.65,0,.12))
   assert.ok(!physics.brushes(0,bounds,1.4,1.65,0,.12))
  }
 }
})

test('the regional tree line, blast forest and solid erratics spare every road and bridge',t=>{
 globalThis.document={createElement:canvas}
 t.after(()=>{delete globalThis.document})
 const walls=[],scene=new T.Scene(),trees=forest(scene,walls,[],false)
 const boreal=[],orchard=[]
 for(const set of walls.trees.values())for(let i=0;i<set.length;i+=6){
  const x=set[i],z=set[i+1]
  assert.ok(!bridgeAt(x,z,3)&&!frozenHost(x,z))
  if(Math.abs(x)<110&&z< -752&&z> -875)boreal.push(set[i+5])
  if(Math.abs(z)<110&&x< -978&&x> -1145)orchard.push(set[i+5])
  if(Math.abs(x)<105)assert.ok(z>=-1060&&z<=1020)
 }
 assert.ok(orchard.length>100&&orchard.every(t=>t>=3))
 assert.ok(boreal.length>30&&boreal.filter(t=>t<3||t===5).length>boreal.length*.64)
 let stumps=0,stones=0
 for(const w of walls)if(w.remnant){
  assert.ok(Math.hypot(w.x,w.z)>600)
  assert.ok(!bridgeAt(w.x,w.z,3)&&!frozenHost(w.x,w.z))
  if(w.remnant==='root'){assert.ok(w.z>0);stumps++}
  else stones++
 }
 assert.ok(stumps>2000&&stones>1000)
 const phys=collision(walls)
 function clear(path){
  for(let i=2;i<path.length;i+=2){
   const dx=path[i]-path[i-2],dz=path[i+1]-path[i-1],n=Math.ceil(Math.hypot(dx,dz)/.25)
   for(let j=0;j<=n;j++){
    const x=path[i-2]+j*dx/n,z=path[i-1]+j*dz/n
    if(phys.blocked(x,z,.34))assert.fail('route blocked at '+x+','+z)
   }
  }
 }
 for(const [,,path] of paths)clear(path)
 for(const h of campSites)for(const lane of exits[h.id])clear([h.x,h.z+2.6,...lane.path.flatMap(p=>[p.x,p.z])])
 const cam=new T.PerspectiveCamera(76,1.77,.01,200)
 function visit(x,z){
  cam.position.set(x,ground(x,z)+1.6,z)
  trees.update(x,z,1,cam,.012,0,0)
 }
 visit(227,818)
 const roots=trees.root.children.filter(m=>m.name.includes('exposed roots'))
 let count=0
 for(const m of roots){
  const a=m.instanceMatrix.array
  for(let i=0;i<m.count*16;i+=16){
   const dx=a[i+12],dz=a[i+14]-1950
   const alignment=(dx*a[i+8]+dz*a[i+10])/(Math.hypot(dx,dz)*Math.hypot(a[i+8],a[i+10]))
   assert.ok(alignment>.979)
   count++
  }
 }
 assert.ok(count>5)
 const old=roots.map(m=>m.instanceMatrix.array.slice(0,m.count*16))
 visit(1296,257)
 assert.ok(trees.root.children.some(m=>m.name.includes('Moraine')&&m.count>0))
 assert.ok(roots.every(m=>m.count===0))
 visit(227,818)
 assert.deepEqual(roots.map(m=>m.instanceMatrix.array.slice(0,m.count*16)),old)
 for(const m of trees.root.children.filter(m=>m.name.startsWith('Dornwald • near')&&m.material.userData.treeSway)){
  const shader={...T.ShaderLib[m.material.isMeshBasicMaterial?'basic':'lambert'],uniforms:{}}
  m.material.onBeforeCompile(shader)
  assert.equal(shader.uniforms.forestBelts.value,biomeTexture())
  assert.ok(shader.vertexShader.indexOf('vec4 stand=')<shader.vertexShader.indexOf('vec2 downwind='))
  assert.match(shader.fragmentShader,/grove.r/)
 }
})

test('turning at W0172 S0154 keeps the same nearby trees in the sun pass',t=>{
 globalThis.document={createElement:canvas}
 t.after(()=>{delete globalThis.document})
 const x=-172,z=154,cam=new T.PerspectiveCamera(60,768/366,.045,192)
 cam.position.set(x,ground(x,z)+1.68,z)
 const walls=[],trees=forest(new T.Scene(),walls,[],false)
 const batches=trees.root.children.filter(m=>m.name.startsWith('Dornwald • near')&&m.material.userData.treeSway)
 function turn(angle,pitch){
  cam.rotation.set(-pitch*Math.PI/180,-angle*Math.PI/180,0,'YXZ')
  trees.update(x,z,1,cam,.014,365,0)
  return batches.map(m=>m.instanceMatrix.array.slice(0,m.count*16))
 }
 const first=turn(212,31)
 assert.ok(first.some(a=>a.length))
 for(const [yaw,pitch] of [[166,31],[0,24],[90,39],[290,26],[212,31]]){
  assert.deepEqual(turn(yaw,pitch),first)
 }
})

for(const soft of [false,true])test('continuous leaf coverage approaching, reversing and zooming in all five belts, software='+soft,t=>{
 globalThis.document={createElement:canvas}
 t.after(()=>{delete globalThis.document})
 const walls=[],trees=forest(new T.Scene(),walls,[],soft)
 const byLevel=tier=>trees.root.children.filter(m=>m.name==='Dornwald • '+tier+' foliage')
 const nearby=byLevel('near'),fringe=byLevel('fringe'),distant=byLevel('far')
 assert.equal(nearby.length,6)
 assert.equal(fringe.length,6)
 assert.equal(distant.length,6)
 const shaders=[nearby[0],distant[0]].map(mesh=>{
  const shader={...T.ShaderLib.basic,uniforms:{}}
  mesh.material.onBeforeCompile(shader)
  assert.match(shader.fragmentShader,/threshold<split : threshold>=split/)
  return shader
 })
 const view=shaders[0].uniforms.canopyView.value
 assert.equal(view,shaders[1].uniforms.canopyView.value)
 const cam=new T.PerspectiveCamera(62,16/9,.03,540)
 function included(mesh,u,v){
  const a=mesh.instanceMatrix.array
  for(let i=0;i<mesh.count*16;i+=16)if(a[i+12]===u&&a[i+14]===v)return true
  return false
 }
 for(const [x,z] of [[178,84],[81,-803],[790,75],[46,748],[-919,70]]){
  let best=Infinity,u,v,y,type
  for(const a of walls.trees.values())for(let i=0;i<a.length;i+=6){
   const d=(a[i]-x)**2+(a[i+1]-z)**2
   if(d<best){best=d;u=a[i];v=a[i+1];y=a[i+2];type=a[i+5]}
  }
  assert.ok(best<80**2)
  assert.equal(nearby[type].geometry.attributes.canopyTier.getX(0),1)
  assert.equal(distant[type].geometry.attributes.canopyTier.getX(0),-1)
  function move(distance,zoom){
   cam.position.set(u,y+1.68,v+distance)
   cam.position.opticZoom=zoom
   cam.fov=62-zoom*45
   cam.updateProjectionMatrix()
   trees.update(u,v+distance,1,cam,.008,1,0,0)
   assert.equal(view.y,v+distance)
   assert.ok(view.w-view.z>=10)
   if(distance<view.w)assert.ok(included(nearby[type],u,v)||included(fringe[type],u,v),'missing near at '+distance)
   if(distance>view.z)assert.ok(included(distant[type],u,v),'missing far at '+distance)
  }
  for(let i=0;i<=80;i++)move(18+Math.abs(i-40)*1.54,0)
  for(let i=0;i<=30;i++)move(74,1-Math.abs(i-15)/15)
 }
 const focus=shaders[0].uniforms.crownFocus.value
 assert.equal(focus,shaders[1].uniforms.crownFocus.value)
 assert.equal(focus.w,0)
 const overhead=new T.OrthographicCamera(-7,7,4,-4,.18,66)
 const anchor=overhead.userData.operatingPoint=new T.Vector3(-73,13,99.5)
 overhead.position.set(-92,37,108)
 overhead.lookAt(anchor);overhead.updateMatrixWorld()
 trees.update(anchor.x,anchor.z,1,overhead,.015,1,0)
 assert.ok(Math.abs(focus.x)<1e-6&&Math.abs(focus.y)<1e-6)
 assert.ok(focus.z<-20&&focus.w>=4.45&&focus.w<=6.2)
 const target=overhead.userData.aimOpening=new T.Vector4(anchor.x+8,anchor.y,anchor.z+4,1)
 const visualTarget=overhead.userData.foliageAim=target.clone()
 trees.update(anchor.x,anchor.z,1,overhead,.015,1.01,0)
 const opening=shaders[0].uniforms.crownAim.value
 const original=opening.clone()
 assert.ok(Math.hypot(opening.x,opening.y)>overhead.top*2.4&&opening.w===1)
 assert.ok(Math.hypot(opening.x,opening.y)<=Math.max(18,overhead.top*3.4)+1e-6)
 const packed=nearby.concat(fringe,distant).map(m=>m.instanceMatrix.version)
 // The aim picker may jump between a near obstacle and a far actor. The
 // cursor plane did not move; don't twitch the foliage or repack trees.
 for(let i=0;i<30;i++){
  target.set(anchor.x+8,anchor.y+(i%2?15:0),anchor.z+(i%2?20:4),1)
  trees.update(anchor.x,anchor.z,1,overhead,.015,1.02+i*.016,0)
  assert.ok(opening.clone().sub(original).length()<1e-6)
 }
 assert.deepEqual(nearby.concat(fringe,distant).map(m=>m.instanceMatrix.version),packed)
 visualTarget.set(anchor.x-8,anchor.y,anchor.z-4,1)
 trees.update(anchor.x,anchor.z,1,overhead,.015,1.5,0)
 assert.ok(opening.clone().sub(original).length()>1)
 assert.ok(opening.clone().sub(original).length()<25,'abrupt full turn of the corridor')
 const reversed=opening.clone()
 for(let i=1;i<=45;i++){
  const previous=opening.clone()
  trees.update(anchor.x,anchor.z,1,overhead,.015,1.5+i*.016,0)
  assert.ok(opening.clone().sub(previous).length()<15,'single-frame cutaway snap')
 }
 assert.ok(opening.x*original.x+opening.y*original.y<0,'cutaway failed to reach opposite direction')
 assert.ok(opening.clone().sub(reversed).length()>1)
 // Camera shift must not enlarge the player's opening at the same span.
 const radius=focus.w
 overhead.top=8;overhead.bottom=0;overhead.updateProjectionMatrix()
 trees.update(anchor.x,anchor.z,1,overhead,.015,2.25,0)
 assert.equal(focus.w,radius)
 visualTarget.w=0;trees.update(anchor.x,anchor.z,1,overhead,.015,2.26,0)
 assert.equal(opening.w,0)
 const look=overhead.userData.foliageLook=new T.Vector4(anchor.x+25,anchor.y,anchor.z,1)
 trees.update(anchor.x,anchor.z,1,overhead,.015,2.27,0)
 assert.equal(opening.w,.91)
 assert.ok(Math.hypot(opening.x,opening.y)>5&&Math.hypot(opening.x,opening.y)<=28)
 const relaxed=opening.clone()
 visualTarget.set(anchor.x+25,anchor.y,anchor.z,1)
 for(let i=0;i<50;i++)trees.update(anchor.x,anchor.z,1,overhead,.015,2.28+i/60,0)
 assert.equal(opening.w,1)
 assert.ok(Math.hypot(opening.x,opening.y)>=Math.hypot(relaxed.x,relaxed.y))
 visualTarget.w=0;look.w=0
 trees.update(anchor.x,anchor.z,1,overhead,.015,3.15,0)
 assert.equal(opening.w,0)
 const shoulder=shaders[0].uniforms.crownShoulder
 assert.equal(shoulder,shaders[1].uniforms.crownShoulder)
 assert.equal(shoulder.value,0)
 overhead.userData.shoulderWeight=.43
 trees.update(anchor.x,anchor.z,1,overhead,.015,3.18,0)
 assert.equal(shoulder.value,.43)
 assert.match(shaders[0].fragmentShader,/opening=mix\(opening,shoulderForeground\(crownOffset\),crownShoulder\)/)
 assert.match(shaders[0].fragmentShader,/smoothstep\(\.04,\.36,offset.z\)\*\(1.-smoothstep\(2.1,4.,offset.z\)\)/)
 overhead.userData.shoulderWeight=1
 trees.update(anchor.x,anchor.z,1,overhead,.015,3.2,0)
 assert.equal(shoulder.value,1)
 assert.equal(opening.w,0)
 assert.match(shaders[0].fragmentShader,/vec2 cell=mod\(floor\(gl_FragCoord.xy\),8.\)/)
 assert.match(shaders[0].fragmentShader,/#ifndef FULL_TREE_SHADOW\s+#if defined\(CROWN_SCREEN\) \|\| defined\(WOOD_SCREEN\)/)
 assert.ok(nearby.every(m=>m.material.defines?.CROWN_SCREEN))
 const trunks=trees.root.children.filter(m=>m.name==='Dornwald • near trunks')
 assert.ok(trunks.length&&trunks.every(m=>!m.material.defines?.CROWN_SCREEN&&m.material.defines?.WOOD_SCREEN))
 const stemShader={...T.ShaderLib.basic,uniforms:{}}
 trunks[0].material.onBeforeCompile(stemShader)
 assert.match(stemShader.fragmentShader,/opening\*=\.70\*smoothstep\(2\.35,5\.2,stemHeight\)/)
 assert.match(stemShader.vertexShader,/stemHeight=position.y\*length\(instanceMatrix\[1\].xyz\)/)
 assert.match(stemShader.vertexShader,/#if \(defined\(CROWN_SCREEN\) \|\| defined\(WOOD_SCREEN\)\) && !defined\(FULL_TREE_SHADOW\)/)
 trees.update(anchor.x,anchor.z,1,cam,.015,2,0)
 assert.equal(focus.w,0)
 assert.equal(shoulder.value,0)

})

test('isometric aim corridor extends beyond the pointer but never more than 38 projected metres',()=>{
 assert.ok(canopyOpeningRadius(2.3)>=4.45)
 assert.ok(canopyOpeningRadius(5.25)>canopyOpeningRadius(2.3))
 assert.equal(canopyOpeningRadius(32),6.2)
 for(const half of [2.3,4,5.25,12,24]){
  const zero=extendCanopyAim(new T.Vector3(0,0,0),half)
  assert.equal(zero.lengthSq(),0)
  const near=extendCanopyAim(new T.Vector3(4,3,-2.5),half)
  assert.ok(Math.hypot(near.x,near.y)>half*2.4||half>=12)
  assert.ok(Math.hypot(near.x,near.y)<=canopyAimReach)
  assert.ok(Math.abs(near.x/near.y-4/3)<1e-6)
  assert.ok(Math.abs(near.z/near.x+2.5/4)<1e-6)
  const far=extendCanopyAim(new T.Vector3(150,120,-30),half)
  assert.ok(Math.hypot(far.x,far.y)<=canopyAimReach+1e-6)
 }
})

test('off-camera crowns beyond the old shadow radius remain in the directional pass',async t=>{
 const {sunRig}=await import('../dist/illumination.js')
 const {sunCasterVolume}=await import('../dist/shadow-volume.js')
 globalThis.document={createElement:canvas}
 t.after(()=>{delete globalThis.document})
 const walls=[],scene=new T.Scene(),trees=forest(scene,walls,[],false)
 const cam=new T.PerspectiveCamera(60,1.77,.045,384)
 const sun=new T.DirectionalLight();scene.add(sun)
 const follow=sunRig(scene,sun,1024)
 const nearby=trees.root.children.filter(m=>m.name==='Dornwald • near trunks')
 const volume=sunCasterVolume()
 let extended=0,peak=0,peakRatio=0
 for(const [x,z] of [[-172,154],[178,84],[81,-803],[790,75],[46,748],[-919,70]]){
  cam.position.set(x,ground(x,z)+1.68,z)
  for(const elevation of [15,30,60])for(const bearing of [0,90,180,270]){
   const a=elevation*Math.PI/180,b=bearing*Math.PI/180
   const direction=new T.Vector3(Math.cos(a)*Math.cos(b),Math.sin(a),Math.cos(a)*Math.sin(b))
   cam.lookAt(cam.position.clone().sub(direction))
   follow(cam.position,direction);scene.updateMatrixWorld(true);sun.shadow.updateMatrices(sun)
   volume.set(cam.position,direction)
   trees.update(x,z,1,cam,.009,365,0,0,0,direction)
   const keys=new Set()
   let count=0,local=0
   for(const m of nearby){
    count+=m.count;local+=m.userData.localCount
    assert.ok(m.count<m.instanceMatrix.count,'caster capacity exhausted')
    for(let i=0;i<m.count*16;i+=16)keys.add(m.instanceMatrix.array[i+12]+','+m.instanceMatrix.array[i+14])
    const all=m.count
    m.onBeforeShadow(null,m,cam,new T.PerspectiveCamera())
    assert.equal(m.count,m.userData.localCount)
    m.onAfterShadow();assert.equal(m.count,all)
    m.onBeforeShadow(null,m,cam,sun.shadow.camera)
    assert.equal(m.count,all)
    m.onAfterShadow();assert.equal(m.count,all)
    m.onBeforeRender();assert.equal(m.count,m.userData.colorCount)
    m.onAfterRender();assert.equal(m.count,all)
   }
   peak=Math.max(peak,count);if(local>20)peakRatio=Math.max(peakRatio,count/local)
   for(let cx=Math.floor((x-volume.reach)/32);cx<=Math.floor((x+volume.reach)/32);cx++)for(let cz=Math.floor((z-volume.reach)/32);cz<=Math.floor((z+volume.reach)/32);cz++){
    const cell=walls.trees.get(cx+2048*cz);if(!cell)continue
    for(let i=0;i<cell.length;i+=6){
    const [u,v,h,size]=cell.subarray(i,i+4)
    const distance=(u-x)**2+(v-z)**2
    if(distance<=40**2||distance>volume.reach**2)continue
    // A point well within the actual shadow-map projection must cast.
    const uv=new T.Vector3(u,h+10.5*size,v).applyMatrix4(sun.shadow.matrix)
    if(uv.toArray().every(n=>n>.02&&n<.98)){
     assert.ok(keys.has(u+','+v),'missing directional caster at '+[u,v,elevation,bearing])
     extended++
    }
   }
   }
  }
 }
 assert.ok(extended>100)
 t.diagnostic('Retained '+extended+' previously excluded crown samples; peak '+peak+' casters, peak directional/local ratio '+peakRatio.toFixed(2))
})

test('bounded 72m isometric directional map retains packed crowns across pan and fixed-sun motion',async t=>{
 const {sunRig}=await import('../dist/illumination.js')
 const {sunCoverage,sunCasterVolume}=await import('../dist/shadow-volume.js')
 globalThis.document={createElement:canvas}
 t.after(()=>{delete globalThis.document})
 const walls=[],scene=new T.Scene(),trees=forest(scene,walls,[],false),sun=new T.DirectionalLight()
 const camera=new T.OrthographicCamera(-21.3,21.3,12,-12,.18,75),eye=new T.Vector3()
 camera.aspect=1.775;camera.userData.fieldOverhead=true;camera.userData.operatingPoint=eye;camera.userData.panOffset=new T.Vector2()
 scene.add(sun);const follow=sunRig(scene,sun,1024),volume=sunCasterVolume()
 let peak=0,verified=0
 const batches=trees.root.children.filter(m=>m.name==='Dornwald • near trunks')
 for(const [x,z] of [[-172,154],[178,84],[81,-803],[790,75],[46,748],[-919,70]])for(const [px,pz] of [[0,0],[6,4],[-6,-4]]){
  eye.set(x,ground(x,z)+1.68,z);camera.userData.panOffset.set(px,pz)
  camera.position.set(x+px-25,eye.y+26,z+pz+25);camera.lookAt(x+px,eye.y,z+pz);camera.updateMatrixWorld()
  for(const elevation of [15,60]){
   const a=elevation*Math.PI/180,key=new T.Vector3(.7*Math.cos(a),Math.sin(a),.714*Math.cos(a)).normalize(),coverage=sunCoverage(eye,camera)
   follow(coverage.center,key,coverage.extent);scene.updateMatrixWorld(true);sun.shadow.updateMatrices(sun)
   volume.set(coverage.center,key,coverage.extent)
   trees.update(x,z,1,camera,.009,365,0,0,0,key,coverage)
   assert.equal(walls.treeView.shadowDropped,0,'caster budget exhausted')
   peak=Math.max(peak,walls.treeView.shadowCasters)
   const packed=new Set()
   for(const mesh of batches){assert.ok(mesh.count<=480);for(let i=0;i<mesh.count*16;i+=16)packed.add(mesh.instanceMatrix.array[i+12]+','+mesh.instanceMatrix.array[i+14])}
   const c=coverage.center,r=volume.reach
   for(let cx=Math.floor((c.x-r)/32);cx<=Math.floor((c.x+r)/32);cx++)for(let cz=Math.floor((c.z-r)/32);cz<=Math.floor((c.z+r)/32);cz++){
    const cell=walls.trees.get(cx+2048*cz);if(!cell)continue
    for(let i=0;i<cell.length;i+=6){const [u,v,h,size]=cell.subarray(i,i+4),uv=new T.Vector3(u,h+10.5*size,v).applyMatrix4(sun.shadow.matrix)
     if(uv.toArray().every(n=>n>.02&&n<.98)){assert.ok(packed.has(u+','+v),'missing isometric crown');verified++}
    }
   }
  }
 }
 assert.ok(verified>100);t.diagnostic('iso directional crown samples '+verified+'; peak '+peak+' retained casters at unchanged capacity')
})

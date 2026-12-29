import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from '../dist/lib/three.module.min.js'
import {propAtlas,repeatedProps,sceneryGeometry,sceneryGrid} from '../dist/scenery.js'
import {rainCover} from '../dist/rain-cover.js'

function fixture(){
 const scene=new T.Scene(),grid=sceneryGrid(),g=new T.BufferGeometry()
 // Three horizontal platforms, deliberately in a different order than
 // the initial view. Only the platform behind the camera is indoors.
 const pos=[]
 for(const z of [16,-16,-100])pos.push(-3,3,z-3,3,3,z-3,3,3,z+3,-3,3,z+3)
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setIndex([0,1,2,0,2,3,4,5,6,4,6,7,8,9,10,8,10,11])
 g.computeBoundingSphere()
 const mesh=new T.Mesh(g,new T.MeshLambertMaterial())
 scene.add(mesh)
 assert.ok(grid.add(mesh,6))
 const cam=new T.PerspectiveCamera(66,1.5,.04,200)
 cam.position.set(0,1,0)
 return {scene,grid,cam,g}
}

test('cell compaction preserves the complete sight and rain index and avoids stationary uploads',()=>{
 const {scene,grid,cam,g}=fixture(),original=g.index.array.slice()
 grid.update(cam.position,cam,false,.04)
 assert.equal(g.drawRange.count,6)
 assert.deepEqual(g.index.array.slice(0,6),original.slice(6,12))
 const version=g.index.version
 grid.update(cam.position,cam,false,.04)
 assert.equal(g.index.version,version)
 const rain=rainCover(scene,{},[])
 rain.bind();rain.update(cam.position)
 assert.equal(rain.at(0,16),3)
 assert.equal(rain.at(0,-16),3)
 grid.update(cam.position,cam,false,.008)
 assert.equal(g.drawRange.count,12)
 assert.deepEqual(g.userData.offlineIndex,original)
 grid.update(cam.position,cam,true,.008)
 assert.equal(g.drawRange.count,6)
 assert.deepEqual(g.index.array.slice(0,6),original.slice(0,6))
 grid.update(cam.position,cam,false,.008)
 assert.equal(g.drawRange.count,12)
 cam.lookAt(0,1,10)
 grid.update(cam.position,cam,false,.008)
 assert.equal(g.drawRange.count,6)
 assert.deepEqual(g.index.array.slice(0,6),original.slice(0,6))
 grid.update({x:0,z:0},null,false,.008)
 assert.equal(g.drawRange.count,18)
})

test('oriented stakes and rotated cases retain gameplay corners, rain tops and authored RNG state',()=>{
 const scene=new T.Scene(),props=repeatedProps(new T.MeshLambertMaterial())
 const V=(...v)=>new T.Vector3(...v)
 let calls=0
 const random=()=>{calls++;return .1}
 const sample=(type,x)=>props.block(type,V(x,1,0),V(0,0,-2),V(0,2,0),V(.5,0,0),0x665533,1,.4,random)
 sample('crates',0);sample('crates',1);sample('stakes',3)
 props.pebble(.3,.4,.1);props.flush(scene)
 assert.equal(calls,36)
 const crates=scene.getObjectByName('Village • crates')
 assert.equal(crates.count,2)
 assert.ok(crates.isInstancedMesh)
 assert.equal(crates.geometry.attributes.plate.count,2)
 assert.equal(crates.geometry.attributes.tileUv.count,2)
 const cpu=sceneryGeometry(crates)
 assert.equal(cpu,sceneryGeometry(crates))
 assert.equal(cpu.attributes.position.count,16)
 assert.equal(cpu.index.count,72)
 assert.deepEqual(cpu.boundingBox.min.toArray(),[-.25,0,-1])
 assert.deepEqual(cpu.boundingBox.max.toArray(),[1.25,2,1])
 const rain=rainCover(scene,{},[])
 rain.bind();rain.update(V(0,1,0))
 assert.equal(rain.at(0,0),2)
 props.update({x:0,z:-65},false,.015)
 assert.ok(crates.visible)
 assert.equal(scene.getObjectByName('Village • rocks').visible,false)
 props.update({x:0,z:-65,opticZoom:1},false,.009)
 assert.ok(scene.getObjectByName('Village • rocks').visible)
 props.update({x:0,z:0},true,.018)
 assert.equal(crates.visible,false)
 props.update({x:0,z:0},false,.018)
 assert.ok(crates.visible)
})

test('packed prop atlas retains crisp texels and wraps each repeating UV inside its own tile',t=>{
 const prev=globalThis.document
 t.after(()=>{if(prev===undefined)delete globalThis.document;else globalThis.document=prev})
 const drawn=[]
 const ctx={drawImage:(...args)=>drawn.push(args),fillRect(){}}
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 const plain={},wood={map:{image:'wood'}},iron={map:{image:'iron'}}
 const {material,tiles}=propAtlas([plain,wood,iron])
 assert.equal(material.map.minFilter,T.NearestFilter)
 assert.equal(material.map.magFilter,T.NearestFilter)
 assert.equal(material.map.generateMipmaps,false)
 assert.deepEqual(drawn,[['wood',128,128,128,128],['iron',0,0,128,128]])
 assert.equal(tiles.get(iron),2)
 const shader={...T.ShaderLib.lambert,uniforms:{}}
 material.onBeforeCompile(shader)
 assert.match(shader.fragmentShader,/fract\(vMapUv\)/)
 assert.match(shader.vertexShader,/attribute float plate/)
 assert.ok(shader.uniforms.fleckMap.value.isTexture)
})

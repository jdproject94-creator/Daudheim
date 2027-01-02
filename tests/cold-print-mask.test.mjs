import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {coldPrintProtected,withPrintStencil,worldGrid} from '../dist/world-grid.js'
import {ashPrint} from '../dist/ash-print.js'

test('world hierarchy classifies contacts, player kit and loot without changing scenery',()=>{
 const scene=new T.Scene(),actor=new T.Group(),loot=new T.Group(),nested=new T.Group()
 actor.userData.contact={name:'Visitor'};loot.userData.coldPrintProtected=true
 const mat=new T.MeshBasicMaterial(),geo=new T.PlaneGeometry()
 const a=new T.Mesh(geo,mat),b=new T.Mesh(geo,mat),c=new T.Mesh(geo,mat)
 scene.add(actor,loot,c);actor.add(nested);nested.add(a);loot.add(b)
 assert.equal(coldPrintProtected(a),true)
 assert.equal(coldPrintProtected(b),true)
 assert.equal(coldPrintProtected(c),false)
})

test('stencil changes only depth-winning geometry and restores shared material even after error',()=>{
 const mat=new T.MeshBasicMaterial()
 const original=[mat.stencilWrite,mat.stencilRef,mat.stencilFail,mat.stencilZFail,mat.stencilZPass,mat.stencilWriteMask]
 assert.throws(()=>withPrintStencil(mat,true,()=>{
  assert.equal(mat.stencilWrite,true);assert.equal(mat.stencilRef,1)
  assert.equal(mat.stencilZFail,T.KeepStencilOp);assert.equal(mat.stencilZPass,T.ReplaceStencilOp)
  throw Error('render fail')
 }))
 assert.deepEqual([mat.stencilWrite,mat.stencilRef,mat.stencilFail,mat.stencilZFail,mat.stencilZPass,mat.stencilWriteMask],original)
})

test('shared scenery and character draw separate stencil classes only during Cold Print',()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(),material=new T.MeshBasicMaterial(),geo=new T.PlaneGeometry()
 const world=new T.Mesh(geo,material),actor=new T.Mesh(geo,material)
 actor.userData.coldPrintProtected=true;scene.add(world,actor)
 const calls=[]
 const renderer={renderBufferDirect(c,s,g,m){calls.push([m.stencilWrite,m.stencilRef])},render(s,c){for(const o of s.children)this.renderBufferDirect(c,s,geo,o.material,o)}}
 const grid=worldGrid(renderer)
 grid.draw(scene,camera,false,true)
 assert.deepEqual(calls,[[true,0],[true,1]])
 calls.length=0
 grid.draw(scene,camera,false,false)
 assert.deepEqual(calls,[[false,0],[false,0]])
 grid.dispose()
})

test('Cold Print exports the world visibility bit while respecting the premultiplied kit and other display modes',()=>{
 const calls=[],cfg={coldPrint:true,softWobble:true,lighting:'compat'}
 const r={setClearColor(){},setRenderTarget(t){this.target=t},clear(){},render(s){calls.push({target:this.target,material:s.children[0]?.material,ref:s.children[0]?.material?.stencilRef})}}
 const print=ashPrint(r,cfg),scene=new T.Scene(),cam=new T.PerspectiveCamera()
 print.resize(480,240);print.draw(scene,cam,null,null,.6)
 const stamps=calls.filter(c=>c.material?.uniforms?.value)
 assert.deepEqual(stamps.map(c=>c.ref),[0,1])
 assert.equal(stamps[0].target.depthTexture.format,T.DepthStencilFormat)
 const final=calls.at(-1).material
 assert.equal(final.uniforms.protectedPixels.value,stamps[0].target.texture)
 assert.match(final.fragmentShader,/printMode==2\?max\(texture2D\(protectedPixels,p\)\.a,clamp\(kit\.a/)
 cfg.coldPrint=false;calls.length=0;print.draw(scene,cam,null,null,.6)
 assert.equal(calls.filter(c=>c.material?.uniforms?.value).length,0)
 print.dispose()
})


test('materialized recoverable artifact visuals use the same protection without revealing hidden objects',async()=>{
 const {crystals}=await import('../dist/detector.js')
 const scene=new T.Scene(),artifacts=crystals(scene,new T.Texture())
 assert.equal(artifacts.length,4)
 for(const {root} of artifacts){
  assert.equal(root.visible,false)
  assert.equal(coldPrintProtected(root),true)
  root.traverse(o=>{if(o.isMesh&&o.material.depthWrite)assert.equal(coldPrintProtected(o),true)})
 }
})

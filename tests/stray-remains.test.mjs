import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from '../dist/lib/three.module.min.js'

import {makeBeast} from '../dist/actors.js'
import {ground} from '../dist/terrain.js'
import {captureFall,animateFall} from '../dist/ragdoll.js'
import {traces} from '../dist/remains.js'

const land={indoors:()=>false}
function coat(model){
 const uv=[],materials=new Set()
 model.root.traverseVisible(o=>{
  if(!o.isMesh)return
  materials.add(o.material)
  uv.push(...o.geometry.attributes.uv.array)
 })
 assert.equal(materials.size,1)
 const [material]=materials
 assert.equal(material.name,'strayHide')
 return {material,uv:Float32Array.from(uv)}
}

test('a mid-strike kill and its saved fall retain all twelve joints and one shared coat atlas',()=>{
 const model=makeBeast('dog')
 model.pose({attack:.488,time:.35})
 model.root.position.y=ground(0,0)
 const {material,uv}=coat(model)
 for(const head of [false,true]){
  const d={type:'dog',x:0,z:0,facing:0}
  assert.ok(captureFall(d,{...model,impact:{head}}))
  assert.equal(d.pose.length,120)
  const {mesh,advance}=animateFall(d,land)
  assert.ok(mesh.material===material)
  assert.deepEqual(mesh.geometry.attributes.uv.array,uv)
  advance(3)
  assert.equal(d.motion,undefined)
  assert.ok(d.pose.every(Number.isFinite))
  const restored=animateFall(structuredClone(d),land)
  assert.ok(restored.mesh.material===material&&restored.mesh.geometry===mesh.geometry)
 }
})

test('a pooled offscreen corpse keeps its UVs and resets the material when reused for another species',()=>{
 const scene=new Scene(),render=traces(scene,land),{material,uv}=coat(makeBeast('dog'))
 const drop=entry=>render({x:0,z:0,elapsed:4,drops:[{...entry,x:1,z:0,until:10}]},4)
 drop({type:'dog'})
 const shell=scene.children[0].children.find(o=>o.geometry?.userData.searchPoints)
 const geometry=shell.geometry
 assert.ok(shell.material===material)
 assert.deepEqual(geometry.attributes.uv.array,uv)
 drop({type:'boar'})
 assert.ok(shell.material===makeBeast('boar').head.children.find(o=>o.isMesh).material&&shell.geometry!==geometry)
 drop({name:'Corpse Hound'})
 assert.ok(shell.material===material&&shell.geometry===geometry)
 drop({name:'Stray dog'})
 assert.ok(shell.material===material&&shell.geometry===geometry)
})

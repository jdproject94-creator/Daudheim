import test from 'node:test'
import assert from 'node:assert/strict'
import {shiftWeatherGrid} from '../dist/ashfall.js'
import {readablePlayerMaterial} from '../dist/world-grid.js'
import * as T from '../dist/lib/three.module.min.js'
import {ground,waterline} from '../dist/terrain.js'
test('weather window reuses exact overlapping world heights on each direction and teleport',t=>{
 const n=160,previous=new Float32Array(n*n),next=new Float32Array(n*n)
 const at=(x,z)=>Math.max(waterline,ground(x*.5+.25,z*.5+.25))
 for(let j=0;j<n;j++)for(let i=0;i<n;i++)previous[j*n+i]=at(i,j)
 for(const [dx,dz] of [[8,0],[0,-8],[8,8],[-8,-12],[400,0]]){
  const count=shiftWeatherGrid(previous,next,n,dx,dz,(i,j)=>at(i+dx,j+dz))
  assert.equal(count,n*n-Math.max(0,n-Math.abs(dx))*Math.max(0,n-Math.abs(dz)))
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)assert.equal(next[j*n+i],Math.fround(at(i+dx,j+dz)))
  if(dx===8&&dz===0)t.diagnostic(count+' terrain queries instead of '+n*n+' for a normal 4 m crossing (95% reduction)')
 }
})
test('operative readability is a separate material, reusing the source program without mutating shared NPC art',()=>{
 const m=new T.MeshLambertMaterial({color:0x42729a})
 m.onBeforeCompile=()=>{}
 const old=m.emissive.clone(),f=readablePlayerMaterial(m)
 assert.notEqual(f,m);assert.equal(f.customProgramCacheKey(),m.customProgramCacheKey())
 assert.ok(f.emissive.r>old.r&&m.emissive.equals(old))
 assert.equal(readablePlayerMaterial(m),f)
 const basic=new T.MeshBasicMaterial()
 assert.equal(readablePlayerMaterial(basic),basic)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {posts} from '../dist/cast-issue.js'
import {issued,profile,sealed} from '../dist/wardrobe.js'
import {pool,catalog} from '../dist/m01-catalog.mjs'
import {person} from '../dist/appearance.js'
import {identity} from '../dist/lineage.js'

test('All issued human identities are stable under a change of hat and all faces occur unmasked',()=>{
 const visible=catalog.gender.map(()=>new Set())
 let count=0
 for(const [group,rows] of Object.entries(posts)) for(const [name,team] of rows){
   const row={name,team,group},p=profile(row), k=pool.fromProfile(p)
   assert.deepEqual(profile({...row,hat:'cap'}),p,name)
   if(!sealed(issued(row).helmet)) visible[k.gender].add(k.face)
   count++
 }
 assert.equal(count,646)
 for(const faces of visible) assert.deepEqual(faces,new Set(catalog.face.keys()))
})

test('M01 creator choices round-trip through player identity and appearance',()=>{
 let count=0
 for(const gender of catalog.gender.keys()) for(const face of catalog.face.keys())
 for(const hair of catalog.hair.keys()) for(const hairColor of catalog.hairColor.keys())
 for(const eyes of catalog.eyes.keys()) for(const beard of gender?[0]:catalog.beard.keys())
 for(const mustache of gender?[0]:catalog.mustache.keys()){
   const chosen={gender,face,hair,hairColor,eyes,beard,mustache}
   const saved=identity(pool.toIdentity({name:'M01'},chosen))
   assert.deepEqual(pool.fromProfile(person({...saved,player:true})),chosen)
   count++
 }
 assert.equal(count,143640)
})

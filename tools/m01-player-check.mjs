import {items} from '../dist/gear.js'
import {bindPlayerLook} from '../dist/field-look.js'
import {identity} from '../dist/lineage.js'
import {fitting,clips} from '../dist/m01-motion.mjs'
import {pool} from '../dist/m01-catalog.mjs'
import assert from 'node:assert/strict'
const slot=k=>[null,...Object.keys(items).filter(i=>items[i][1]===k)]
const v=slot('vest'),h=slot('hood'),r=slot('pack')
let poses=0,outfits=0
const n=Number(process.argv[2]||4)
for(const gender of [0,1]){
 const a=fitting(3),wear=bindPlayerLook(a.model)
 const profile=identity(pool.toIdentity({name:'Test'},{gender,face:1,eyes:0,hair:gender?7:2,beard:gender?0:5,mustache:gender?0:6,hairColor:1}))
 for(const vest of v)for(const hood of h)for(const pack of r){
  wear({gear:{vest,hood,pack},identity:profile})
  assert.equal(!!a.root.getObjectByName('Backpack'),!!pack)
  assert.equal(!!a.root.getObjectByName('Visage'),!['hood','breach'].includes(hood))
  assert.equal(a.model.head.userData.gender,gender)
  outfits++
  for(const clip of clips)for(let i=0;i<=n;i++){
   a.pose(clip,i/n)
   a.root.traverseVisible(o=>{
    if(!o.matrixWorld.elements.every(Number.isFinite))throw Error([vest,hood,pack,clip,i,o.name].join(' '))
   })
   poses++
  }
 }
 a.dispose()
}
console.log({v,h,r,outfits,poses})

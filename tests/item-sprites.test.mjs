import test from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {fileURLToPath} from 'node:url'
import {items,itemIcon,kitImage} from '../dist/gear.js'
import {sprites} from '../dist/sprite-index.js'
import {partIcon} from '../dist/rig.js'
import {tapeIcon} from '../dist/field-tapes.js'

test('every catalog entry has art, and belt, merchant and loot icons agree',()=>{
 for(const id of Object.keys(items)){
  const svg=itemIcon(id)
  assert.match(svg,/<svg.*<image/s,id)
  assert.equal(kitImage(id),svg,id)
 }
 for(const i of [12,13,14])assert.match(partIcon(i),/field-sprites.png/)
 assert.notEqual(tapeIcon('fieldTape01'),tapeIcon('fieldTape02'))
 assert.notEqual(itemIcon('val',{optic:'K4'}),itemIcon('val'))
})

test('the baked atlas has one visible, unclipped model per indexed cell',async()=>{
 const {data,info}=await sharp(fileURLToPath(new URL('../dist/field-sprites.png',import.meta.url))).raw().toBuffer({resolveWithObject:true})
 assert.deepEqual([info.width,info.height,info.channels],[512,64*Math.ceil(Object.keys(sprites).length/8),4])
 const seen=new Set()
 for(const [id,[i,top,bottom]] of Object.entries(sprites)){
  assert.ok(!seen.has(i),id)
  seen.add(i)
  let pixels=0
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
   const alpha=data[4*((Math.floor(i/8)*64+y)*512+i%8*64+x)+3]
   if(!alpha)continue
   assert.ok(y>=top&&y<bottom&&x>0&&x<63,id)
   pixels++
  }
  assert.ok(pixels>100,id)
 }
})

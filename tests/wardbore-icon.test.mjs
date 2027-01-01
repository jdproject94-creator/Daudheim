import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
import {wardProfile} from '../tools/wardbore-icon.mjs'
import {fresh,stats,use,inventory,itemIcon,register} from '../dist/gear.js'
import {receive} from '../dist/orders.js'
import {editBar} from '../dist/hotbar-view.js'

test('Wardbore PNG master and lossless runtime portrait preserve the current approved mesh render',async()=>{
 const files=['../art/inventory/wardbore-profile.png','../dist/wardbore-profile.webp']
 const images=await Promise.all(files.map(file=>sharp(fileURLToPath(new URL(file,import.meta.url))).raw().toBuffer({resolveWithObject:true})))
 for(const {data,info} of images){
  const {width,height,channels}=info
  assert.deepEqual([width,height,channels],[380,100,4])
  // A later model or atlas change must require a deliberate portrait rebuild.
  assert.ok(data.equals(wardProfile()),'Stale Wardbore portrait. Run node tools/wardbore-icon.mjs')
  let solid=0
  for(let i=0;i<width*height;i++){
   const alpha=data[4*i+3]
   if(i%width===0||i%width===width-1||i<width||i>=width*(height-1))assert.equal(alpha,0,'clipped portrait or opaque matte')
   if(alpha===255)solid++
  }
  assert.ok(solid>width*height*.12,'missing weapon surface')
 }
 assert.ok(images[0].data.equals(images[1].data),'Runtime conversion changed the transparent PNG pixels')
})

test('equipped, packed and serialized Wardbores use the same portrait as the hotbar',()=>{
 const art=itemIcon('wardbore')
 assert.match(art,/<image [^>]*href="wardbore-profile.webp"/)
 assert.doesNotMatch(art,/<path\b/)
 const p=fresh()
 stats(p)
 receive(p,'wardbore')
 assert.ok(use(p,'wardbore','second'))
 const equipped=inventory(p,'wardbore',true)
 assert.match(equipped,/<button data-slot="second"[^>]*data-id="wardbore"[^>]*>.*?wardbore-profile.webp/)
 assert.ok(equipped.includes(itemIcon('stk47')),'missing established inventory benchmark')
 assert.ok(editBar(p,'wardbore').includes(art))
 assert.ok(use(p,'wardbore'))
 assert.ok(inventory(p,'wardbore',true).includes(art))
 const serial='wardbore~97071'
 assert.ok(register(serial))
 p.bag.push(serial)
 assert.equal(itemIcon(serial),art)
 assert.match(inventory(p,serial,true),/<button [^>]*data-id="wardbore~97071"[^>]*>.*?wardbore-profile.webp/)
})

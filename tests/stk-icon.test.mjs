import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {stkProfile} from '../tools/stk-icon.mjs'
import sharp from 'sharp'
import {fresh,inventory,itemIcon,register,stats} from '../dist/gear.js'
import {assignKit} from '../dist/lineage.js'
import {guns} from '../dist/arsenal.js'

test('StK-47 iron and holo profiles are complete, transparent sprites for the HUD and shops',async()=>{
 const images=[]
 for(const optic of [undefined,'holo1']){
  const art=itemIcon('stk47',optic?{optic}:undefined)
  assert.match(art,/viewBox="0 0 380 100"/)
  assert.doesNotMatch(art,/7\.62|kg|tier9|mass9|<text/)
  const file=art.match(/<image [^>]*href="([^"]+)"/)[1]
  const {data,info}=await sharp(fileURLToPath(new URL('../dist/'+file,import.meta.url))).raw().toBuffer({resolveWithObject:true})
  const {width,height,channels}=info
  assert.deepEqual([width,height,channels],[380,100,4])
  // A mesh or texture revision must never silently leave the previous gun on the HUD.
  assert.ok(data.equals(stkProfile(!!optic)),'Stale StK profile. Run node tools/stk-icon.mjs')
  let solid=0
  for(let i=0;i<width*height;i++){
   const a=data[4*i+3]
   if(i%width===0||i%width===width-1||i<width||i>=width*(height-1))assert.equal(a,0,'clipped profile')
   if(a===255)solid++
  }
  assert.ok(solid>width*height*.12,'missing rifle')
  images.push(data)
 }
 assert.ok(!images[0].equals(images[1]),'missing fitted optic')
 assert.match(itemIcon('m43'),/<image .*href="field-sprites.png"/)
 assert.notEqual(itemIcon('m43'),itemIcon('warsaw'))
})

test('equipped and serialized StK-47 tiles show the correct caliber, weight, tier and fitted sight',()=>{
 const p=fresh()
 assignKit(p,{start:0})
 stats(p)
 const id='stk47~923'
 register(id)
 p.bag.push(id)
 p.mounts[id]={optic:'holo1'}
 const html=inventory(p,'stk47',true)
 const tiles=[...html.matchAll(/<button [^>]*issue9[^>]*>.*?<\/button>/g)].map(m=>m[0])
 assert.equal(tiles.length,2)
 assert.equal(guns.stk47.caliber,'7.62x39mm')
 assert.equal(guns.stk47.weightKg,3.8)
 for(const [i,tile] of tiles.entries()){
  const key=i?id:'stk47'
  assert.ok(tile.includes('data-id="'+key+'"'))
  assert.ok(tile.includes(itemIcon(key,p.mounts[key])))
  assert.match(tile,/7\.62x39mm<\/span><\/em><span class="mass9">3\.8 kg<\/span>/)
  const tier=Number(tile.match(/piece g(\d)/)[1])
  assert.ok(tile.includes('class="tier9" aria-hidden="true">'+'<i></i>'.repeat(tier)+'</span>'))
 }
 assert.ok(html.includes(itemIcon('pm')))
 assert.match(itemIcon('val'),/SP-TALON/)
})

test('the FM-500 shares one complete textured portrait across equipment, cargo and HUD',async()=>{
 const {knifeProfile}=await import('../tools/fm500-icon.mjs')
 const {icon}=await import('../dist/icons.js')
 const art=itemIcon('knife')
 assert.equal(art,icon('knife'))
 assert.match(art,/viewBox="0 0 380 100"/)
 const file=art.match(/<image [^>]*href="([^"]+)"/)[1]
 const data=await sharp(fileURLToPath(new URL('../dist/'+file,import.meta.url))).raw().toBuffer()
 assert.ok(data.equals(knifeProfile()),'Regenerate the knife portrait with tools/fm500-icon.mjs')
 let solid=0
 for(let i=0;i<38000;i++){
  if(i%380===0||i%380===379||i<380||i>=37620)assert.equal(data[4*i+3],0)
  if(data[4*i+3]===255)solid++
 }
 assert.ok(solid>13000)
 const p=fresh()
 assignKit(p,{start:0})
 stats(p)
 assert.ok(inventory(p,'knife',true).includes(art))
 p.gear.knife=null;p.bag.push('knife')
 assert.ok(inventory(p,'knife',true).includes(art))
})

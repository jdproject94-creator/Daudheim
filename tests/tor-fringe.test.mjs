import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import '../dist/expedition.js'
import {wreckWalls} from '../dist/caches.js'
import {bed,ground,meadow,mineral,waterline} from '../dist/terrain.js'
import {regions,northRoad} from '../dist/sector.js'
import {collision} from '../dist/movement.js'
import {paths} from '../dist/routes.js'

test('the Tor and both approaches retain the surveyed v190 relief and soil',()=>{
 // One-metre grid from cf38af50, after the camps, stories and recorders
 // have levelled their sites. Store the digest instead of a second raster.
 const grid=Buffer.alloc(177*248*10)
 let i=0
 for(let z=-160;z<=87;z++)for(let x=-88;x<=88;x++){
  i=grid.writeFloatLE(bed(x,z),i)
  i=grid.writeFloatLE(ground(x,z),i)
  grid[i++]=meadow(x,z)
  grid[i++]=mineral(x,z)
 }
 assert.equal(createHash('sha256').update(grid).digest('hex'),
  '807ff2a064027853e3f4b97dc3cd3964f835ea0c29943686dc542786fa319ba4')
 assert.equal(ground(93,-145),4.205928802490234,'Wayside Bell')
 assert.equal(ground(54,-172),.8337039351463318,'The Buried Giant')
 // The new channel is out beyond the woodland. This is a dry saddle.
 for(let z=-230;z<=-60;z+=2)for(let x=0;x<=195;x+=2)
  assert.ok(bed(x,z)>waterline,'water at '+x+','+z)
})

test('the south gate pickup keeps its facing and leaves the approach clear',()=>{
 const land={...regions(),walls:[],features:[]}
 wreckWalls(land)
 const {walls}=land
 assert.ok(walls.some(w=>w.x===4.152786188592652&&w.z===68&&w.d===4.22))
 assert.ok(walls.some(w=>w.x===4.152786188592652&&w.z===68.179&&w.y===.95))
 assert.ok(!walls.some(w=>w.d===4.22&&northRoad(w.x,w.z)))
 const phys=collision(walls)
 const [,,line]=paths.find(([a,b])=>a==='camp-1'&&b==='vesna')
 for(let i=2;i<line.length;i+=2){
  const x=line[i-2],z=line[i-1],u=line[i]-x,v=line[i+1]-z
  const n=Math.ceil(Math.hypot(u,v)*10)
  for(let j=0;j<=n;j++)assert.ok(!phys.blocked(x+u*j/n,z+v*j/n,.44))
 }
})

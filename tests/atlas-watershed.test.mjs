import assert from 'node:assert/strict'
import test from 'node:test'
import {places,broker,survey,LIMIT} from '../dist/sector.js'
import {districts,localityAt} from '../dist/biomes.js'
import {stories} from '../dist/records.js'
import {bridges,ring} from '../dist/hydrology.js'
import {bed,waterline} from '../dist/terrain.js'
import {freightLines} from '../dist/wayprint.js'
import {destinations,locality,chartNames,threshold,prepareChart} from '../dist/atlas.js'
import {drawTerrain,contourInterval} from '../dist/drone-chart.js'
import {terminal} from '../dist/pda.js'

function traveler(x=0,z=0){
 return {x,z,yaw:0,known:new Set(),seen:new Set(),climate:{},guide:broker,firstTape:2}
}
test('locality prefers named sites and falls back to the real belts, not the old woodland',()=>{
 assert.equal(locality(traveler()),'The Tor')
 assert.equal(locality(threshold),'Messel Obelisk')
 assert.equal(locality(traveler(-86,-1320)),'The Frozen Host')
 for(const a of [...places,...bridges])assert.equal(locality(a),a.name)
 for(const [x,z] of [[-1013,34],[995,-235],[67,-869],[53,1280],[0,318]]){
  assert.equal(locality(traveler(x,z)),localityAt(x,z))
 }
})
test('bridge names and archive destinations require field discovery, while broad regions remain printed',()=>{
 const p=traveler()
 const before=destinations(p)
 const labels=zoom=>{
  const names=[]
  chartNames(p,zoom,1,n=>names.push(n),()=>false)
  return names
 }
 assert.ok(!before.opts.includes('Surveyed bridges'))
 assert.equal(labels(2).length,0)
 assert.deepEqual(labels(0).sort(),['OUROBOROS',...Object.values(districts).map(list=>list[0].toUpperCase())].sort())
 const witness=stories.find(o=>o.art==='weir'),station=places.find(o=>o.id==='rim-7')
 for(const a of [station,witness])assert.ok(!before.catalog.includes(a))
 for(const b of bridges){
  p.x=b.x;p.z=b.z
  survey(p,{features:[]})
  assert.ok(destinations(p).catalog.includes(b))
  assert.ok(labels(2).includes(b.name))
 }
 p.known.add(witness);p.known.add(station)
 const after=destinations(p)
 assert.ok(after.catalog.includes(station))
 assert.ok(after.catalog.includes(witness))
 assert.equal(new Set(after.catalog).size,after.catalog.length)
})

// Record the game's Canvas2D commands without a native window. This checks
// the live terminal, including clipping order, destination focus and input.
test('Muninn uses surveyed freight tracks and bridge timbers, the gate road and the carved catchment',async t=>{
 let raster,clipped=false
 const paths=[],draws=[],labels=[],stack=[],spans=[]
 globalThis.Path2D=class {
  lines=[]
  moveTo(x,z){this.lines.push([x,z])}
  lineTo(x,z){this.lines.at(-1).push(x,z)}
 }
 const ctx=new Proxy({
  save(){stack.push(clipped)},
  restore(){clipped=stack.pop()},
  clip(){clipped=true},
  createRadialGradient(){return {addColorStop(){}}},
  measureText(n){return {width:n.length*6}},
  fillText(name){labels.push(name)},
  drawImage(sheet){draws.push(sheet)},
  stroke(path){if(path?.lines.length)paths.push({path,clipped})},
  fillRect(x,z,w,d){if(this.fillStyle==='#917253')spans.push({x,z,w,d,clipped})},
  createImageData(width,height){return {width,height,data:new Uint8ClampedArray(width*height*4)}},
  putImageData(pixels){raster=pixels}
 },{get:(o,k)=>o[k]??(()=>{})})
 const dom=new Map()
 const querySelector=id=>{
  if(!dom.has(id))dom.set(id,{style:{},querySelector,querySelectorAll:()=>[],setAttribute(){},replaceChildren(...buttons){this.buttons=buttons},blur(){}})
  return dom.get(id)
 }
 globalThis.window={devicePixelRatio:1}
 globalThis.document={createElement:()=>({dataset:{},getContext:()=>ctx})}
 t.after(()=>{delete globalThis.document;delete globalThis.window;delete globalThis.Path2D})
 const canvas=querySelector('#survey')
 Object.assign(canvas,{clientWidth:1000,clientHeight:640,getContext:()=>ctx,parentElement:querySelector('.chart'),
  getBoundingClientRect:()=>({width:1000,height:640,left:0,top:0}),setPointerCapture(){}})
 const b=bridges[0],p=traveler(b.x,b.z)
 survey(p,{features:[]})
 const game={rooms:[],walls:[],mark(key){
  assert.equal(key,'pin')
  p.guide=p.pin;p.nav={name:p.pin.name}
 }}
 const overlay={querySelector}
 const progress=[]
 await prepareChart(f=>progress.push(f))
 assert.ok(progress.every((f,i)=>f>=0&&f<1&&(!i||f>progress[i-1])))
 const prepared=raster
 assert.equal(prepared.width,LIMIT) // One sample per two-metre terrain cell
 await prepareChart(()=>assert.fail('repeated chart preparation'))
 terminal(overlay,'map',p,game)
 assert.equal(raster,prepared)
 const rows=querySelector('div')
 const bridge=rows.buttons.find(button=>button.textContent===b.name)
 assert.ok(bridge)
 const room={name:'Watch house',x:b.x+10,z:b.z,w:6,d:4,doorX:b.x+7,doorZ:b.z}
 game.rooms.push(room)
 rows.onclick({target:{closest:()=>bridge}})
 assert.deepEqual(p.pin,{x:b.x,z:b.z,name:b.name})
 const house=rows.buttons.find(button=>button.textContent===room.name)
 assert.ok(house)
 rows.onclick({target:{closest:()=>house}})
 assert.deepEqual(p.pin,{x:room.doorX,z:room.doorZ,name:room.name})
 game.rooms.pop()
 p.pin=null;p.nav=null
 paths.length=0;spans.length=0
 terminal(overlay,'map',p,game)
 assert.match(querySelector('.flight').textContent,/MIMIR.*UAV.*contours/)
 const [streets,tracks]=paths
 assert.ok(paths.every(o=>o.clipped))
 assert.deepEqual(tracks.path.lines,freightLines)
 assert.ok(streets.path.lines.some(line=>line.some((x,i)=>!(i%2)&&Math.abs(x)<.5&&line[i+1]===0)))
 for(const line of streets.path.lines)for(let i=0;i<line.length;i+=2)
  assert.ok(Math.hypot(line[i],line[i+1])<=205)
 assert.deepEqual(spans,bridges.map(o=>({x:-o.half,z:-o.width,w:2*o.half,d:2*o.width,clipped:true})))
 const deckClick={clientX:500,clientY:320,isPrimary:true,button:0}
 canvas.onpointerdown(deckClick);canvas.onpointerup(deckClick)
 assert.deepEqual(p.pin,{x:b.x,z:b.z,name:b.name})
 const picker=querySelector('#destination')
 picker.value=String(destinations(p).catalog.indexOf(b))
 picker.onchange()
 assert.ok(querySelector('#routeNote').textContent.includes(2*b.half+' m'))
 querySelector('#wideChart').onclick()
 assert.ok(draws.every(sheet=>sheet===draws[0]))
 assert.equal(stack.length,0)
 for(const [k,list] of Object.entries(districts))assert.ok(labels.includes(list[0].toUpperCase()),'district '+k)
 function ink(x,z){
  const n=raster.width,i=Math.floor((x+LIMIT)*n/(2*LIMIT)),j=Math.floor((z+LIMIT)*n/(2*LIMIT))
  return raster.data.slice(4*(i+j*n),4*(i+j*n)+3)
 }
 for(const [x,z] of ring){
  assert.ok(bed(x,z)<waterline)
  assert.ok(ink(x,z)[2]-ink(x,z)[0]>54)
 }
 assert.ok(ink(-86,-1320)[1]>ink(125,-1100)[1])
 assert.ok(ink(36,861)[0]>ink(36,861)[2])
 // Every endpoint lies on the real triangle at its stated elevation.
 // Check the coastline as well as a steep portion of the Grey Fells.
 for(const scale of [.7,1.7,5]){
  let banks=0,levels=0,vertices=[]
  const context={
   save(){},restore(){},drawImage(){},fill(){},arc(){},beginPath(){vertices=[]},
   moveTo(x,z){vertices.push([x,z])},lineTo(x,z){vertices.push([x,z])},
   stroke(){
    assert.equal(vertices.length%2,0)
    for(const [x,z] of vertices){
     const h=bed(x,z),step=contourInterval(scale)
     assert.ok(Number.isFinite(h))
     if(Math.abs(h-waterline)<1e-5)banks++
     else{assert.ok(h>0&&Math.abs(h/step-Math.round(h/step))<1e-5);levels++}
    }
   }
  }
  drawTerrain(context,scale,b.x-60,b.x+60,b.z-60,b.z+60)
  drawTerrain(context,scale,900,1060,-340,-190)
  assert.ok(banks>10&&levels>100)
 }
})

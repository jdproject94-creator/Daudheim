import test from 'node:test'
import assert from 'node:assert/strict'
import {NearestFilter,SRGBColorSpace,Scene,Group,Vector3,Sphere,Ray,PerspectiveCamera} from '../dist/lib/three.module.min.js'
import {hareSites,hares} from '../dist/hares.js'
import {ground,water} from '../dist/terrain.js'
import {dist,safe,broker,regions} from '../dist/sector.js'
import {districtAt,localityAt} from '../dist/biomes.js'
import {snapshot,restore} from '../dist/vault.js'
import {fauna} from '../dist/inspect-fauna.js'
import {collision} from '../dist/movement.js'
import {magazine} from '../dist/ballistics.js'
import {guns} from '../dist/arsenal.js'
import {createLoot} from '../dist/game-loot.js'
import {field} from '../dist/field.js'
import {stock,initRun,quote,trade} from '../dist/orders.js'
import {itemIcon,fresh} from '../dist/gear.js'

function setup(sound={}){
 const scene=new Scene(),phys=collision([])
 const land={...regions(),features:[],dens:[],walls:[],shadow:()=>new Group(),indoors:()=>false}
 const sites=hareSites(land,phys),herd=hares(scene,land,phys,sound,sites.slice(0,1))
 const p=fresh()
 initRun(p)
 Object.assign(p,{x:82,z:90,elapsed:12,ledger:[],known:new Set(),seen:new Set(),stance:1})
 herd.reset(p)
 const world=field(scene,land,phys,{pickup(){}},{},{},{},{focus:()=>null})
 function load(){
  const saved=JSON.parse(JSON.stringify(snapshot(p,land,0)))
  initRun(p)
  restore(p,saved,land,0,()=>{})
  herd.reset(p)
 }
 return {p,land,phys,herd,sites,m:herd.list[0],world,load}
}
test('dry meadow homes and a bounded independent rig pool',()=>{
 const {sites,land,phys,herd,m}=setup()
 assert.equal(sites[0].id,'hare:82:81')
 assert.deepEqual(sites,hareSites(land,phys))
 assert.deepEqual(new Set(sites.map(a=>districtAt(a.x,a.z))),new Set(['mid','w']))
 assert.ok(sites.length>=60&&m.active&&m.passive)
 for(const a of sites){
  assert.ok(!safe(a.x,a.z)&&water(a.x,a.z)<.025&&['mid','w','e'].includes(districtAt(a.x,a.z)))
  for(const b of sites)if(a!==b)assert.ok(dist(a,b)>=86)
 }
 for(const b of herd.list){
  assert.equal(b.mesh.geometry,m.mesh.geometry)
  assert.equal(b.mesh.material,m.mesh.material)
 }
})
test('alarm during a hop, flight around a barrier, wound and alarm persist',()=>{
 const {m,herd,phys,p,load}=setup()
 const blocked=phys.blocked
 phys.blocked=(x,z,...args)=>z<80.5||blocked(x,z,...args)
 herd.alert(p,3)
 assert.ok(!m.alarm)
 herd.alert(p,20)
 for(let i=0;i<150;i++){
  if(i===22)herd.alert(p,22)
  p.elapsed+=1/60;herd.update(p,1/60,p.elapsed)
  assert.ok(m.z>=80.49&&m.active)
 }
 assert.ok(dist(m,m.home)>4)
 herd.strike(m,3,p)
 const {x,z,hp,alarm}=m
 load()
 assert.deepEqual([m.x,m.z,m.hp,m.alarm],[x,z,hp,alarm])
})
test('model viewer uses the complete hop and returns to the same crouch',async()=>{
 const rig=await fauna.find(f=>f.id==='european-hare').create()
 const body=rig.root.getObjectByName('body')
 assert.equal(rig.markers.Hop.length,8)
 for(const [clip,duration] of Object.entries(rig.clips)){
  for(let i=0;i<=60;i++){
   rig.pose(clip,i*duration/60)
   rig.root.updateMatrixWorld(true)
   rig.root.traverse(b=>assert.ok(b.matrixWorld.elements.every(Number.isFinite)))
  }
 }
 rig.pose('Hop',0);const y=body.position.y
 rig.pose('Hop',rig.clips.Hop*.54);assert.ok(body.position.y>y+.12)
 rig.pose('Hop',rig.clips.Hop);assert.equal(body.position.y,y)
 rig.dispose()
})
for(const gun of ['bow','stk47'])test(gun+' impact, save before landing, skin once, sell and restore',()=>{
 const {m,herd,phys,p,world,load}=setup()
 const cam=new PerspectiveCamera(),shot=new Ray(),sphere=new Sphere(),hit=new Vector3()
 cam.position.set(p.x,ground(p.x,p.z)+1.1,p.z)
 cam.lookAt(m.body.getWorldPosition(new Vector3()))
 const rounds=magazine(phys,herd.list,shot,(point,radius)=>{
  sphere.center.copy(point);sphere.radius=radius
  return shot.intersectSphere(sphere,hit)?shot.origin.distanceTo(hit):Infinity
 },()=>{},(actor,amount)=>{
  assert.equal(actor,m)
  herd.strike(m,amount,p)
  if(!m.hp)world.drop(p,m)
 })
 rounds.fire(guns[gun],0,cam)
 for(let i=0;i<45;i++)rounds.update(1/120)
 assert.equal(m.hp,0)
 assert.ok(p.drops[0].motion)
 load()
 assert.ok(!m.active)
 const [drop]=p.drops
 p.elapsed+=4
 world.display(p,p.elapsed,herd.list)
 assert.ok(!drop.motion&&drop.pose.every(Number.isFinite))
 Object.assign(p,{x:drop.x,z:drop.z+1.4,yaw:0,pitch:-.78,stance:0})
 assert.equal(world.focus(p)?.what,'drop')
 let view
 const noop=()=>{}
 const loot=createLoot({world,runtime:{p},sound:{drawKnife:noop,cue:noop,slash:noop},
  guide:noop,ui:{notify:noop,onLoot:v=>{view=v}}})
 p.gear.knife=null;loot.inspect();assert.ok(!p.skin)
 p.gear.knife='knife';loot.inspect();assert.ok(p.skin)
 p.hurt=.6;loot.skin(.05);assert.ok(!p.skin&&!drop.skinned)
 p.hurt=0;loot.inspect();loot.skin(2.66)
 assert.ok(view)
 assert.ok(drop.skinned&&world.take(p,view,-1))
 assert.ok(!world.take(p,view,-1))
 load()
 assert.deepEqual([p.smallGameMeat,p.hareHide,p.gameMeat,p.damagedMeat],[1,1,0,0])
 for(const [a,id] of [[broker,'smallGameMeat'],[{faction:'Remnant'},'hareHide']]){
  assert.ok(stock(p,a,'sell').includes(id))
  assert.ok(quote(p,a,id,true).cost>0)
  assert.match(itemIcon(id),/<svg/)
 }
 const before=p.credits
 const merchant={faction:'Remnant',x:broker.x,z:broker.z,id:'test'}
 Object.assign(p,{x:broker.x,z:broker.z})
 assert.ok(trade(p,broker,'smallGameMeat','sell'))
 assert.ok(trade(p,merchant,'hareHide','sell'))
 assert.ok(p.credits>before+24&&!p.hareHide&&!p.smallGameMeat)
 Object.assign(p,{x:drop.x,z:drop.z})
 p.elapsed+=750;herd.reset(p);assert.ok(!m.active)
 p.z+=50;herd.reset(p);assert.ok(m.active&&m.hp===m.maxHP)
})

test('eastern homes need living trees in Birch Rise and do not change older home keys',()=>{
 const {land,phys,sites}=setup()
 const trees=land.walls.trees=new Map()
 function plant(type){
  for(let i=12;i<=24;i++)for(let j=-18;j<=18;j++){
   const data=[]
   for(let u=0;u<32;u+=8)for(let v=0;v<32;v+=8)data.push(i*32+u,j*32+v,0,1,0,type)
   trees.set(i+2048*j,data)
  }
 }
 plant(5)
 assert.deepEqual(hareSites(land,phys),sites)
 plant(3)
 const all=hareSites(land,phys),east=all.slice(sites.length)
 assert.deepEqual(all.slice(0,sites.length),sites)
 assert.ok(east.length>0&&east.length<=12)
 for(const site of east){
  assert.equal(localityAt(site.x,site.z),'Birch Rise')
  const herd=hares(new Scene(),land,phys,{},[site])
  const p={x:site.x-5,z:site.z,elapsed:0}
  herd.reset(p)
  for(let i=0;i<180;i++){
   p.elapsed+=1/30;herd.update(p,1/30,p.elapsed)
   const m=herd.list[0]
   assert.ok(['Birch Rise','Dornwald'].includes(localityAt(m.x,m.z)))
  }
 }
})

test('the nape stays joined to the shoulders while grazing and the muzzle clears the ground',async()=>{
 const rig=await fauna.find(f=>f.id==='european-hare').create()
 const mesh=rig.root.getObjectByName('Feldhase'),g=mesh.geometry
 assert.ok(rig.angles.includes('Head'))
 assert.deepEqual([rig.clips.Hop,rig.clips.Run],[.61,.36])
 const map=mesh.material.map
 assert.deepEqual([map.image.width,map.image.height],[256,256])
 assert.equal(map.image.data.length,256*256*4)
 const swatches=new Set()
 for(let i=0;i<map.image.data.length;i+=4){
  const [r,g,b,a]=map.image.data.subarray(i,i+4)
  assert.equal(a,255)
  swatches.add((r<<16)|(g<<8)|b)
 }
 assert.ok(swatches.size>40&&swatches.size<=64)
 assert.equal(map.colorSpace,SRGBColorSpace)
 assert.equal(map.magFilter,NearestFilter)
 assert.ok(map.generateMipmaps)
 assert.ok(g.attributes.uv.array.every(v=>v>=0&&v<=1))
 const bones=mesh.skeleton.bones,head=bones.findIndex(b=>b.name==='head'),body=bones.findIndex(b=>b.name==='body')
 const joint=i=>g.attributes.skinIndex.getX(i)
 const bridge=[],a=new Vector3(),b=new Vector3()
 for(let i=0;i<g.index.count;i+=3)for(let k=0;k<3;k++){
  const u=g.index.getX(i+k),v=g.index.getX(i+(k+1)%3)
  if(joint(u)===body&&joint(v)===head)bridge.push([u,v])
 }
 assert.ok(bridge.length>=8)
 let low=1
 for(let i=0;i<=120;i++){
  rig.pose('Graze',rig.clips.Graze*i/120)
  rig.root.updateMatrixWorld(true)
  for(const [u,v] of bridge){
   const gap=mesh.getVertexPosition(u,a).distanceTo(mesh.getVertexPosition(v,b))
   assert.ok(gap>.005&&gap<.18)
  }
  for(let j=0;j<g.attributes.position.count;j++)if(joint(j)===head)
   low=Math.min(low,mesh.getVertexPosition(j,a).y)
 }
 assert.ok(low>=0&&low<.02)
 rig.dispose()
})

test('alarm lifts the muzzle before flight and a moving hare sounds once on landing',()=>{
 const calls=[]
 const {p,m,herd}=setup({hareStep:(actor,run)=>calls.push([actor.phase,run])})
 p.z=m.z+15
 m.wait=5;m.feed=1
 herd.alert(p,20)
 for(let i=0;i<110&&m.phase==null;i++){
  p.elapsed+=1/60;herd.update(p,1/60,p.elapsed)
 }
 assert.ok(m.phase!=null&&m.feed<.01)
 p.z=m.z+3
 for(let i=0;i<30&&m.phase!=null;i++){
  p.elapsed+=1/60;herd.update(p,1/60,p.elapsed)
 }
 assert.equal(calls.length,1)
 assert.ok(calls[0][0]>=.81&&calls[0][0]<.86&&calls[0][1])
})

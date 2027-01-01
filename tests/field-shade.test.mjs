import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {shadeAt} from '../dist/field-shade.js'
import {conditions} from '../dist/sector.js'
import {daylight} from '../dist/daylight.js'
import {rainCover} from '../dist/rain-cover.js'
import {tavern} from '../dist/tavern.js'

function field(){
 const U={haze:{value:new T.Color()},solar:{value:new T.Vector3()},pearl:{value:new T.Vector3()}}
 const sky=daylight(U,new T.DirectionalLight(),new T.HemisphereLight())
 const p={x:0,z:0,y:0,stance:0,elapsed:0},land={solar:U.solar.value}
 function at(t){
  p.elapsed=t;p.climate=conditions(t);sky(t,0,p.climate)
  return shadeAt(land,p)
 }
 return {p,land,at}
}

test('outside the actual Ninth Horn courtyard shelter the morning shadow moves away by midday',t=>{
 const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
 const ctx=new Proxy({createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
  createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,measureText:()=>({width:20})
 },{get:(o,k)=>o[k]??(()=>{})})
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 globalThis.Path2D=class {}
 t.after(()=>{delete globalThis.document;delete globalThis.Path2D})
 const scene=new T.Scene(),U={},walls=[]
 tavern(scene,walls)
 const {p,land,at}=field(),tile=land.shelterMap=rainCover(scene,U,[])
 tile.bind()
 // Rain is streamed far from the player. Shade must still work without
 // changing the texture window or requiring a frame of rain.
 tile.update({x:500,z:500})
 const version=U.rainTop.value.version
 p.z=18.36
 assert.ok(tile.staticAt(p.x,p.z)<0)
 assert.ok(tile.staticAt(4.75,p.z)>3)
 assert.equal(at(100),true)
 p.yaw=Math.PI
 assert.equal(at(110),true)
 p.y=3
 assert.equal(at(111),false)
 p.y=0
 assert.equal(at(1750),false)
 assert.equal(at(3450),false)
 assert.equal(at(5600),false)
 assert.equal(U.rainTop.value.version,version)
})

test('a wall casts shade on opposite sides as the eclipse moves, never at night',()=>{
 const {land,p,at}=field(),scene=new T.Scene(),tile=land.shelterMap=rainCover(scene,{},[])
 const wall=new T.Mesh(new T.BoxGeometry(.33,4,8),new T.MeshBasicMaterial())
 wall.position.set(-1,2,0);scene.add(wall);tile.bind()
 p.x=-3
 assert.equal(at(100),true)
 assert.equal(at(3450),false)
 p.x=1
 assert.equal(at(100),false)
 assert.equal(at(3450),true)
 assert.equal(at(5600),false)
 p.inMessel=true
 assert.equal(at(3450),false)
})

test('packed crowns straddle the forest grid, ignoring a bare snag and a small tree out of reach',()=>{
 const {p,land,at}=field()
 p.x=30
 assert.equal(at(100),false)
 // The actual six-float ordering from forest.js. The player is in cell 0,
 // the trunk is in cell 1, the sun reaches its crown on the morning arc.
 const tree=new Float32Array([50,2,0,1,0,0])
 land.walls={trees:new Map([[1,tree]])}
 assert.equal(at(101),true)
 tree[5]=5
 assert.equal(at(102),false)
 tree[5]=0;tree[3]=.38
 assert.equal(at(103),false)
 land.townTrees=[{x:50,z:2,h:12,type:3}]
 assert.equal(at(104),true)
 assert.equal(at(3450),false)
})

test('terrain can shield a player in the south even without structures or trees',()=>{
 const {p,at}=field()
 p.x=-55;p.z=710
 assert.equal(at(100),true)
 assert.equal(at(1750),false)
})

test('shade is sampled at low frequency, resuming after movement and a time rewind',()=>{
 const {land,p,at}=field()
 let reads=0
 land.shelterMap={staticAt(){reads++;return -10000}}
 assert.equal(at(100),false)
 const initial=reads
 assert.ok(initial>0)
 for(let i=1;i<=9;i++){
  p.elapsed=100+i/60
  assert.equal(shadeAt(land,p),false)
 }
 assert.equal(reads,initial)
 p.x+=5;shadeAt(land,p)
 assert.equal(reads,2*initial)
 p.elapsed=0;shadeAt(land,p)
 assert.equal(reads,3*initial)
 p.elapsed=.18;shadeAt(land,p)
 assert.equal(reads,4*initial)
})
